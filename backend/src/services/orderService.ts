import { Types } from 'mongoose';
import { Counter } from '../models/Counter.js';
import { IOrder, IOrderItem, Order, OrderStatus } from '../models/Order.js';
import { IProduct, Product } from '../models/Product.js';
import { StockLog } from '../models/StockLog.js';
import { Setting } from '../models/Setting.js';
import { formatDateYYYYMMDDWIB } from '../utils/format.js';
import { AppError } from './stockService.js';
import { notifyLowStock, notifyNewOrder, notifyOrderCancelled } from './telegramService.js';

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  customerName: string;
  items: CreateOrderItemInput[];
  idempotencyKey?: string;
}

async function generateOrderNumber(): Promise<string> {
  const datePart = formatDateYYYYMMDDWIB(new Date());
  const key = `order:${datePart}`;
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(3, '0');
  return `TOC-${datePart}-${padded}`;
}

interface ReservedItem {
  product: IProduct;
  quantity: number;
  previousStock: number;
  currentStock: number;
}

export async function createCustomerOrder(
  input: CreateOrderInput
): Promise<{ order: IOrder; isDuplicate: boolean }> {
  const customerName = input.customerName.trim();
  const idempotencyKey = input.idempotencyKey?.trim() || undefined;

  // Idempotency check: prevent duplicate order on retried requests
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) {
      return { order: existing, isDuplicate: true };
    }
  }

  const setting = await Setting.findOne({ key: 'warung_toc_main' });
  if (setting && !setting.isAcceptingOrders) {
    throw new AppError(
      'Warung TOC sedang tutup sementara dan belum menerima pesanan baru.',
      503,
      'STORE_CLOSED'
    );
  }

  // Merge duplicate productIds in payload cleanly
  const mergedQuantities = new Map<string, number>();
  for (const item of input.items) {
    if (!Types.ObjectId.isValid(item.productId)) {
      throw new AppError('Terdapat ID produk yang tidak valid.', 400, 'INVALID_PRODUCT_ID');
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new AppError('Kuantitas produk minimal 1.', 400, 'INVALID_QUANTITY');
    }
    mergedQuantities.set(
      item.productId,
      (mergedQuantities.get(item.productId) || 0) + item.quantity
    );
  }

  if (mergedQuantities.size === 0) {
    throw new AppError('Keranjang pesanan tidak boleh kosong.', 400, 'EMPTY_CART');
  }

  // Sort productIds deterministically to avoid contention ordering issues
  const sortedEntries = Array.from(mergedQuantities.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );

  // Pre-fetch products to give accurate, helpful errors before attempting atomic reservation
  const productDocs = await Product.find({
    _id: { $in: sortedEntries.map(([id]) => id) },
  });
  const productMap = new Map(productDocs.map((p) => [p._id.toString(), p]));

  for (const [productId, quantity] of sortedEntries) {
    const prod = productMap.get(productId);
    if (!prod || !prod.isActive) {
      throw new AppError(
        prod
          ? `Produk "${prod.name}" sedang tidak aktif dan tidak dapat dipesan.`
          : 'Salah satu produk di keranjang tidak ditemukan.',
        400,
        'PRODUCT_UNAVAILABLE'
      );
    }
    if (prod.stock < quantity) {
      throw new AppError(
        prod.stock === 0
          ? `Stok "${prod.name}" sudah habis.`
          : `Stok "${prod.name}" tidak mencukupi (tersisa ${prod.stock}, diminta ${quantity}).`,
        409,
        'INSUFFICIENT_STOCK',
        { productId, productName: prod.name, availableStock: prod.stock, requested: quantity }
      );
    }
  }

  // Atomically reserve stock item by item; if any item fails under concurrent load, rollback all reserved items.
  const reserved: ReservedItem[] = [];

  const rollbackReserved = async (): Promise<void> => {
    for (const item of reserved) {
      await Product.updateOne(
        { _id: item.product._id },
        { $inc: { stock: item.quantity } }
      );
    }
  };

  try {
    for (const [productId, quantity] of sortedEntries) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          isActive: true,
          stock: { $gte: quantity },
        },
        {
          $inc: { stock: -quantity },
        },
        { new: true }
      );

      if (!updatedProduct) {
        const latest = await Product.findById(productId);
        await rollbackReserved();

        if (!latest || !latest.isActive) {
          throw new AppError(
            latest
              ? `Produk "${latest.name}" baru saja dinonaktifkan.`
              : 'Produk tidak tersedia.',
            409,
            'PRODUCT_UNAVAILABLE'
          );
        }

        throw new AppError(
          latest.stock === 0
            ? `Maaf, stok "${latest.name}" baru saja habis.`
            : `Maaf, stok "${latest.name}" tidak mencukupi (tersisa ${latest.stock}).`,
          409,
          'INSUFFICIENT_STOCK',
          {
            productId,
            productName: latest.name,
            availableStock: latest.stock,
            requested: quantity,
          }
        );
      }

      reserved.push({
        product: updatedProduct,
        quantity,
        previousStock: updatedProduct.stock + quantity,
        currentStock: updatedProduct.stock,
      });
    }

    // Build order items using latest authoritative backend prices
    const orderItems: IOrderItem[] = reserved.map((entry) => ({
      productId: entry.product._id as Types.ObjectId,
      productName: entry.product.name,
      price: entry.product.price,
      quantity: entry.quantity,
      subtotal: entry.product.price * entry.quantity,
    }));

    const totalPrice = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
    const orderNumber = await generateOrderNumber();

    let createdOrder: IOrder;
    try {
      createdOrder = await Order.create({
        orderNumber,
        customerName,
        items: orderItems,
        totalPrice,
        status: 'pending',
        notificationStatus: 'pending',
        stockRestored: false,
        idempotencyKey,
        statusHistory: [
          {
            status: 'pending',
            changedBy: 'customer',
            note: 'Pesanan dibuat oleh pelanggan',
            changedAt: new Date(),
          },
        ],
      });
    } catch (err: unknown) {
      await rollbackReserved();
      // Handle race on duplicate idempotencyKey
      if (
        idempotencyKey &&
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        const dup = await Order.findOne({ idempotencyKey });
        if (dup) {
          return { order: dup, isDuplicate: true };
        }
      }
      throw err;
    }

    // Record stock logs for every deducted product
    await StockLog.insertMany(
      reserved.map((entry) => ({
        productId: entry.product._id,
        productName: entry.product.name,
        type: 'OUT',
        quantity: entry.quantity,
        previousStock: entry.previousStock,
        currentStock: entry.currentStock,
        reason: `Pesanan #${orderNumber}`,
        referenceId: createdOrder._id,
        actor: 'system',
      }))
    );

    // Send Telegram notification AFTER order is persisted; failure never invalidates the order
    try {
      const notifResult = await notifyNewOrder(createdOrder);
      createdOrder.notificationStatus = notifResult.sent ? 'sent' : 'failed';
    } catch {
      createdOrder.notificationStatus = 'failed';
    }

    // Trigger low-stock alerts for any product that just reached/crossed its threshold
    for (const entry of reserved) {
      if (
        entry.currentStock <= entry.product.lowStockThreshold &&
        (entry.previousStock > entry.product.lowStockThreshold || entry.currentStock === 0)
      ) {
        void notifyLowStock(entry.product).catch((err) => {
          console.error('[OrderService] Low stock notification error:', err);
        });
      }
    }

    return { order: createdOrder, isDuplicate: false };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw err;
  }
}

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'completed',
  'cancelled',
];

export async function updateOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  actor: string;
  note?: string;
}): Promise<IOrder> {
  const { orderId, status, actor, note } = params;

  if (!Types.ObjectId.isValid(orderId)) {
    throw new AppError('ID pesanan tidak valid.', 400, 'INVALID_ORDER_ID');
  }

  if (!VALID_STATUSES.includes(status)) {
    throw new AppError('Status pesanan tidak valid.', 400, 'INVALID_STATUS');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
  }

  if (order.status === status) {
    return order;
  }

  if (order.status === 'completed' && status === 'cancelled') {
    throw new AppError(
      'Pesanan yang sudah selesai tidak dapat dibatalkan melalui alur normal.',
      400,
      'CANNOT_CANCEL_COMPLETED'
    );
  }

  if (order.status === 'cancelled') {
    throw new AppError(
      'Pesanan yang sudah dibatalkan tidak dapat diubah statusnya lagi.',
      400,
      'ORDER_ALREADY_CANCELLED'
    );
  }

  if (status === 'cancelled') {
    // Atomic conditional update ensures stock is restored AT MOST ONCE even under concurrent requests
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        status: { $nin: ['completed', 'cancelled'] },
        stockRestored: false,
      },
      {
        $set: {
          status: 'cancelled',
          stockRestored: true,
        },
        $push: {
          statusHistory: {
            status: 'cancelled',
            changedBy: actor,
            note: note?.trim() || 'Pesanan dibatalkan oleh admin (stok dikembalikan)',
            changedAt: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!cancelledOrder) {
      throw new AppError(
        'Pesanan tidak dapat dibatalkan (mungkin sudah selesai atau sudah dibatalkan).',
        409,
        'CANCEL_CONFLICT'
      );
    }

    // Restore stock for each item and write stock_logs
    for (const item of cancelledOrder.items) {
      const updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stock: item.quantity } },
        { new: true }
      );

      if (updatedProduct) {
        await StockLog.create({
          productId: updatedProduct._id,
          productName: updatedProduct.name,
          type: 'IN',
          quantity: item.quantity,
          previousStock: updatedProduct.stock - item.quantity,
          currentStock: updatedProduct.stock,
          reason: `Pembatalan Pesanan #${cancelledOrder.orderNumber}`,
          referenceId: cancelledOrder._id,
          actor,
        });
      }
    }

    void notifyOrderCancelled(cancelledOrder, actor).catch((err) => {
      console.error('[OrderService] Cancel notification error:', err);
    });

    return cancelledOrder;
  }

  // Normal forward/admin transition
  order.status = status;
  order.statusHistory.push({
    status,
    changedBy: actor,
    note: note?.trim() || `Status diubah menjadi ${status}`,
    changedAt: new Date(),
  });
  await order.save();

  return order;
}

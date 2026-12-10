import { Types } from 'mongoose';
import { Product, IProduct } from '../models/Product.js';
import { StockLog, StockLogType } from '../models/StockLog.js';
import { notifyLowStock } from './telegramService.js';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface AdjustStockInput {
  productId: string;
  type: StockLogType;
  quantity: number;
  reason?: string;
  lowStockThreshold?: number;
  actor: string;
}

export async function adjustProductStock(input: AdjustStockInput): Promise<{
  product: IProduct;
  log: InstanceType<typeof StockLog>;
}> {
  const { productId, type, quantity, reason, lowStockThreshold, actor } = input;

  if (!Types.ObjectId.isValid(productId)) {
    throw new AppError('ID produk tidak valid.', 400, 'INVALID_PRODUCT_ID');
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new AppError('Jumlah stok harus berupa bilangan bulat non-negatif.', 400, 'INVALID_QUANTITY');
  }

  if ((type === 'IN' || type === 'OUT') && quantity === 0) {
    throw new AppError('Jumlah penambahan/pengurangan stok minimal 1.', 400, 'INVALID_QUANTITY');
  }

  const existing = await Product.findById(productId);
  if (!existing) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }

  const previousStock = existing.stock;
  let updated: IProduct | null = null;

  if (type === 'IN') {
    const updateDoc: Record<string, unknown> = { $inc: { stock: quantity } };
    if (typeof lowStockThreshold === 'number') {
      updateDoc.$set = { lowStockThreshold };
    }
    updated = await Product.findByIdAndUpdate(productId, updateDoc, { new: true });
  } else if (type === 'OUT') {
    const updateDoc: Record<string, unknown> = { $inc: { stock: -quantity } };
    if (typeof lowStockThreshold === 'number') {
      updateDoc.$set = { lowStockThreshold };
    }
    updated = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      updateDoc,
      { new: true }
    );
    if (!updated) {
      throw new AppError(
        `Stok ${existing.name} tidak mencukupi untuk dikurangi ${quantity} (sisa stok: ${existing.stock}).`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }
  } else {
    // SET
    const setDoc: Record<string, unknown> = { stock: quantity };
    if (typeof lowStockThreshold === 'number') {
      setDoc.lowStockThreshold = lowStockThreshold;
    }
    updated = await Product.findByIdAndUpdate(productId, { $set: setDoc }, { new: true });
  }

  if (!updated) {
    throw new AppError('Gagal memperbarui stok produk.', 500, 'STOCK_UPDATE_FAILED');
  }

  const actualPrevious =
    type === 'IN'
      ? updated.stock - quantity
      : type === 'OUT'
      ? updated.stock + quantity
      : previousStock;

  const log = await StockLog.create({
    productId: updated._id,
    productName: updated.name,
    type,
    quantity: type === 'SET' ? Math.abs(updated.stock - actualPrevious) : quantity,
    previousStock: actualPrevious,
    currentStock: updated.stock,
    reason: reason?.trim() || (type === 'IN' ? 'Restock Manual' : type === 'OUT' ? 'Penyesuaian Keluar' : 'Atur Ulang Stok'),
    referenceId: null,
    actor,
  });

  // Trigger low-stock Telegram notification if stock crossed into low/zero threshold
  if (
    updated.stock <= updated.lowStockThreshold &&
    (actualPrevious > updated.lowStockThreshold || updated.stock === 0)
  ) {
    void notifyLowStock(updated).catch((err) => {
      console.error('[StockService] Low stock notification error:', err);
    });
  }

  return { product: updated, log };
}

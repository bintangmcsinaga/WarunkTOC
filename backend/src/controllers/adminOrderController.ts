import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { updateOrderStatus } from '../services/orderService.js';
import { retryOrderNotification } from '../services/telegramService.js';
import { AppError } from '../services/stockService.js';

const updateStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'completed', 'cancelled']),
  note: z.string().trim().max(250).optional(),
});

export async function getAdminOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';

    const filter: Record<string, unknown> = {};
    if (status && ['pending', 'confirmed', 'processing', 'completed', 'cancelled'].includes(status)) {
      filter.status = status;
    }
    if (search) {
      const cleaned = search.replace(/^#/, '');
      const escaped = cleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { orderNumber: { $regex: escaped, $options: 'i' } },
        { customerName: { $regex: escaped, $options: 'i' } },
      ];
    }
    if (dateFrom || dateTo) {
      const createdAt: Record<string, Date> = {};
      if (dateFrom) {
        const start = new Date(`${dateFrom}T00:00:00+07:00`);
        if (!Number.isNaN(start.getTime())) createdAt.$gte = start;
      }
      if (dateTo) {
        const end = new Date(`${dateTo}T23:59:59.999+07:00`);
        if (!Number.isNaN(end.getTime())) createdAt.$lte = end;
      }
      if (Object.keys(createdAt).length > 0) {
        filter.createdAt = createdAt;
      }
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean();

    res.json({
      success: true,
      data: orders.map((o) => ({
        id: o._id.toString(),
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        items: o.items.map((item) => ({
          productId: item.productId.toString(),
          productName: item.productName,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.subtotal,
        })),
        totalPrice: o.totalPrice,
        status: o.status,
        notificationStatus: o.notificationStatus,
        stockRestored: o.stockRestored,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminOrderDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
    }

    const [order, notificationLogs] = await Promise.all([
      Order.findById(id).lean(),
      NotificationLog.find({ orderId: id }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!order) {
      throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
    }

    res.json({
      success: true,
      data: {
        id: order._id.toString(),
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        items: order.items.map((item) => ({
          productId: item.productId.toString(),
          productName: item.productName,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.subtotal,
        })),
        totalPrice: order.totalPrice,
        status: order.status,
        notificationStatus: order.notificationStatus,
        stockRestored: order.stockRestored,
        statusHistory: order.statusHistory,
        notificationLogs: notificationLogs.map((n) => ({
          id: n._id.toString(),
          eventType: n.eventType,
          channel: n.channel,
          status: n.status,
          attempts: n.attempts,
          lastError: n.lastError,
          sentAt: n.sentAt,
          createdAt: n.createdAt,
        })),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function patchAdminOrderStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = updateStatusSchema.parse(req.body);

    const updated = await updateOrderStatus({
      orderId: id,
      status: parsed.status,
      actor: req.admin?.username || 'admin',
      note: parsed.note,
    });

    res.json({
      success: true,
      data: {
        id: updated._id.toString(),
        orderNumber: updated.orderNumber,
        customerName: updated.customerName,
        status: updated.status,
        stockRestored: updated.stockRestored,
        statusHistory: updated.statusHistory,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function postRetryOrderNotification(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
    }

    const result = await retryOrderNotification(id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

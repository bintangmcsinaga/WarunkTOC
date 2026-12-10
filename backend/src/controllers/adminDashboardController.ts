import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { getStartOfDayWIB } from '../utils/format.js';
import { computeStockStatus } from '../utils/stockStatus.js';

export async function getAdminDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const startOfToday = getStartOfDayWIB();

    const [
      todayOrders,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      cancelledOrders,
      activeProducts,
      outOfStockProducts,
      lowStockDocs,
      recentOrders,
      failedNotifications,
    ] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: { $in: ['confirmed', 'processing'] } }),
      Order.countDocuments({ status: 'completed' }),
      Order.countDocuments({ status: 'cancelled' }),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      Product.find({
        isActive: true,
        $expr: { $lte: ['$stock', '$lowStockThreshold'] },
      })
        .populate('categoryId', 'name')
        .sort({ stock: 1, name: 1 })
        .limit(10)
        .lean(),
      Order.find().sort({ createdAt: -1 }).limit(8).lean(),
      NotificationLog.countDocuments({ status: 'failed' }),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          todayOrders,
          totalOrders,
          pendingOrders,
          processingOrders,
          completedOrders,
          cancelledOrders,
          activeProducts,
          outOfStockProducts,
          lowStockCount: lowStockDocs.filter((p) => p.stock > 0).length,
          failedNotifications,
        },
        lowStockProducts: lowStockDocs.map((p) => {
          const cat = p.categoryId as unknown as { name?: string } | null;
          return {
            id: p._id.toString(),
            name: p.name,
            categoryName: cat?.name || '',
            stock: p.stock,
            lowStockThreshold: p.lowStockThreshold,
            stockStatus: computeStockStatus(p.stock, p.lowStockThreshold),
          };
        }),
        recentOrders: recentOrders.map((o) => ({
          id: o._id.toString(),
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
          totalPrice: o.totalPrice,
          status: o.status,
          notificationStatus: o.notificationStatus,
          createdAt: o.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

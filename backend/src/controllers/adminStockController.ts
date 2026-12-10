import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { StockLog } from '../models/StockLog.js';
import { adjustProductStock } from '../services/stockService.js';
import { computeStockStatus } from '../utils/stockStatus.js';

const adjustStockSchema = z.object({
  productId: z.string().min(1, 'ID produk wajib diisi.'),
  type: z.enum(['IN', 'OUT', 'SET']),
  quantity: z.coerce.number().int('Jumlah harus bilangan bulat.').min(0, 'Jumlah tidak boleh negatif.'),
  reason: z.string().trim().max(200).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
});

export async function getAdminStockList(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filterStatus = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const query: Record<string, unknown> = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.name = { $regex: escaped, $options: 'i' };
    }

    const products = await Product.find(query)
      .populate('categoryId', 'name')
      .sort({ stock: 1, name: 1 })
      .lean();

    let formatted = products.map((p) => {
      const cat = p.categoryId as unknown as { _id?: Types.ObjectId; name?: string } | null;
      return {
        id: p._id.toString(),
        name: p.name,
        categoryName: cat?.name || '',
        price: p.price,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        stockStatus: computeStockStatus(p.stock, p.lowStockThreshold),
        isActive: p.isActive,
        updatedAt: p.updatedAt,
      };
    });

    if (filterStatus === 'available' || filterStatus === 'low_stock' || filterStatus === 'out_of_stock') {
      formatted = formatted.filter((item) => item.stockStatus === filterStatus);
    }

    res.json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    next(err);
  }
}

export async function postAdminStockAdjust(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = adjustStockSchema.parse(req.body);
    const { product, log } = await adjustProductStock({
      ...parsed,
      actor: req.admin?.username || 'admin',
    });

    res.json({
      success: true,
      data: {
        product: {
          id: product._id.toString(),
          name: product.name,
          stock: product.stock,
          lowStockThreshold: product.lowStockThreshold,
          stockStatus: computeStockStatus(product.stock, product.lowStockThreshold),
        },
        log: {
          id: log._id.toString(),
          productId: log.productId.toString(),
          productName: log.productName,
          type: log.type,
          quantity: log.quantity,
          previousStock: log.previousStock,
          currentStock: log.currentStock,
          reason: log.reason,
          actor: log.actor,
          createdAt: log.createdAt,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminStockLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : '';
    const type = typeof req.query.type === 'string' ? req.query.type.trim().toUpperCase() : '';
    const limit = Math.min(Number(req.query.limit) || 100, 300);

    const filter: Record<string, unknown> = {};
    if (productId && Types.ObjectId.isValid(productId)) {
      filter.productId = new Types.ObjectId(productId);
    }
    if (type === 'IN' || type === 'OUT' || type === 'SET') {
      filter.type = type;
    }

    const logs = await StockLog.find(filter).sort({ createdAt: -1 }).limit(limit).lean();

    res.json({
      success: true,
      data: logs.map((l) => ({
        id: l._id.toString(),
        productId: l.productId.toString(),
        productName: l.productName,
        type: l.type,
        quantity: l.quantity,
        previousStock: l.previousStock,
        currentStock: l.currentStock,
        reason: l.reason,
        referenceId: l.referenceId ? l.referenceId.toString() : null,
        actor: l.actor,
        createdAt: l.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

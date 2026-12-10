import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError } from '../services/stockService.js';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi.').max(80),
  description: z.string().trim().max(300).optional().default(''),
  sortOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi.').max(80).optional(),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function getAdminCategories(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
    const counts = await Product.aggregate([
      { $group: { _id: '$categoryId', productCount: { $sum: 1 } } },
    ]);
    const countMap = new Map<string, number>(
      counts.map((c: { _id: Types.ObjectId; productCount: number }) => [c._id.toString(), c.productCount])
    );

    res.json({
      success: true,
      data: categories.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        description: c.description,
        isActive: c.isActive,
        sortOrder: c.sortOrder,
        productCount: countMap.get(c._id.toString()) || 0,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createAdminCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = categorySchema.parse(req.body);
    const category = await Category.create(parsed);

    res.status(201).json({
      success: true,
      data: {
        id: category._id.toString(),
        name: category.name,
        description: category.description,
        isActive: category.isActive,
        sortOrder: category.sortOrder,
        productCount: 0,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    }

    const parsed = categoryUpdateSchema.parse(req.body);
    const category = await Category.findByIdAndUpdate(id, { $set: parsed }, { new: true });

    if (!category) {
      throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    }

    const productCount = await Product.countDocuments({ categoryId: category._id });

    res.json({
      success: true,
      data: {
        id: category._id.toString(),
        name: category.name,
        description: category.description,
        isActive: category.isActive,
        sortOrder: category.sortOrder,
        productCount,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    }

    const linkedProducts = await Product.countDocuments({ categoryId: id });
    if (linkedProducts > 0) {
      throw new AppError(
        `Kategori masih digunakan oleh ${linkedProducts} produk. Pindahkan atau hapus produk terlebih dahulu, atau nonaktifkan kategori ini.`,
        409,
        'CATEGORY_IN_USE'
      );
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    }

    res.json({
      success: true,
      message: `Kategori "${deleted.name}" berhasil dihapus.`,
    });
  } catch (err) {
    next(err);
  }
}

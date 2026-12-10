import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { StockLog } from '../models/StockLog.js';
import { deleteLocalImageIfOwned, saveUploadedImage } from '../config/storage.js';
import { AppError } from '../services/stockService.js';
import { computeStockStatus } from '../utils/stockStatus.js';

const productBodySchema = z.object({
  name: z.string().trim().min(1, 'Nama produk wajib diisi.').max(120),
  description: z.string().trim().max(600).optional().default(''),
  image: z.string().trim().max(500).optional(),
  categoryId: z.string().min(1, 'Kategori wajib dipilih.'),
  price: z.coerce.number().min(0, 'Harga tidak boleh negatif.'),
  stock: z.coerce.number().int('Stok harus bilangan bulat.').min(0, 'Stok tidak boleh negatif.'),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(5),
  isActive: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (val === undefined) return true;
      if (typeof val === 'boolean') return val;
      return val !== 'false' && val !== '0';
    }),
});

const productUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Nama produk wajib diisi.').max(120).optional(),
  description: z.string().trim().max(600).optional(),
  image: z.string().trim().max(500).optional(),
  categoryId: z.string().min(1).optional(),
  price: z.coerce.number().min(0, 'Harga tidak boleh negatif.').optional(),
  stock: z.coerce.number().int('Stok harus bilangan bulat.').min(0, 'Stok tidak boleh negatif.').optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  isActive: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (typeof val === 'boolean') return val;
      return val !== 'false' && val !== '0';
    }),
});

function formatAdminProduct(product: {
  _id: Types.ObjectId;
  name: string;
  description: string;
  image: string;
  categoryId: unknown;
  price: number;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  const cat =
    product.categoryId && typeof product.categoryId === 'object' && '_id' in product.categoryId
      ? (product.categoryId as { _id: Types.ObjectId; name: string })
      : null;

  return {
    id: product._id.toString(),
    name: product.name,
    description: product.description,
    image: product.image,
    categoryId: cat ? cat._id.toString() : String(product.categoryId),
    categoryName: cat ? cat.name : '',
    price: product.price,
    stock: product.stock,
    lowStockThreshold: product.lowStockThreshold,
    stockStatus: computeStockStatus(product.stock, product.lowStockThreshold),
    isActive: product.isActive,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export async function getAdminProducts(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const filter: Record<string, unknown> = {};
    if (categoryId && Types.ObjectId.isValid(categoryId)) {
      filter.categoryId = new Types.ObjectId(categoryId);
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter)
      .populate('categoryId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: products.map(formatAdminProduct),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminProductDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const product = await Product.findById(id).populate('categoryId', 'name').lean();
    if (!product) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    res.json({
      success: true,
      data: formatAdminProduct(product),
    });
  } catch (err) {
    next(err);
  }
}

export async function createAdminProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = productBodySchema.parse(req.body);
    if (!Types.ObjectId.isValid(parsed.categoryId)) {
      throw new AppError('Kategori tidak valid.', 400, 'INVALID_CATEGORY');
    }

    const category = await Category.findById(parsed.categoryId);
    if (!category) {
      throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    }

    let imageUrl = parsed.image || '';
    if (req.file) {
      imageUrl = await saveUploadedImage(req.file);
    }

    const product = await Product.create({
      name: parsed.name,
      description: parsed.description,
      image: imageUrl,
      categoryId: category._id,
      price: parsed.price,
      stock: parsed.stock,
      lowStockThreshold: parsed.lowStockThreshold,
      isActive: parsed.isActive,
    });

    if (parsed.stock > 0) {
      await StockLog.create({
        productId: product._id,
        productName: product.name,
        type: 'IN',
        quantity: parsed.stock,
        previousStock: 0,
        currentStock: parsed.stock,
        reason: 'Stok Awal Produk Baru',
        actor: req.admin?.username || 'admin',
      });
    }

    const populated = await Product.findById(product._id).populate('categoryId', 'name').lean();
    res.status(201).json({
      success: true,
      data: formatAdminProduct(populated!),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const existing = await Product.findById(id);
    if (!existing) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const parsed = productUpdateSchema.parse(req.body);

    if (parsed.categoryId !== undefined) {
      if (!Types.ObjectId.isValid(parsed.categoryId)) {
        throw new AppError('Kategori tidak valid.', 400, 'INVALID_CATEGORY');
      }
      const cat = await Category.findById(parsed.categoryId);
      if (!cat) {
        throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
      }
      existing.categoryId = cat._id as Types.ObjectId;
    }

    const previousStock = existing.stock;

    if (parsed.name !== undefined) existing.name = parsed.name;
    if (parsed.description !== undefined) existing.description = parsed.description;
    if (parsed.price !== undefined) existing.price = parsed.price;
    if (parsed.lowStockThreshold !== undefined) existing.lowStockThreshold = parsed.lowStockThreshold;
    if (parsed.isActive !== undefined) existing.isActive = parsed.isActive;
    if (parsed.stock !== undefined) existing.stock = parsed.stock;

    if (req.file) {
      const oldImage = existing.image;
      existing.image = await saveUploadedImage(req.file);
      await deleteLocalImageIfOwned(oldImage);
    } else if (parsed.image !== undefined) {
      if (parsed.image !== existing.image) {
        await deleteLocalImageIfOwned(existing.image);
      }
      existing.image = parsed.image;
    }

    await existing.save();

    if (parsed.stock !== undefined && parsed.stock !== previousStock) {
      await StockLog.create({
        productId: existing._id,
        productName: existing.name,
        type: 'SET',
        quantity: Math.abs(parsed.stock - previousStock),
        previousStock,
        currentStock: parsed.stock,
        reason: 'Pembaruan Stok dari Form Produk',
        actor: req.admin?.username || 'admin',
      });
    }

    const populated = await Product.findById(existing._id).populate('categoryId', 'name').lean();
    res.json({
      success: true,
      data: formatAdminProduct(populated!),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const permanent = req.query.permanent === 'true';

    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const existing = await Product.findById(id);
    if (!existing) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    if (permanent) {
      await deleteLocalImageIfOwned(existing.image);
      await Product.deleteOne({ _id: existing._id });
      res.json({
        success: true,
        message: `Produk "${existing.name}" berhasil dihapus permanen.`,
      });
      return;
    }

    existing.isActive = false;
    await existing.save();
    res.json({
      success: true,
      message: `Produk "${existing.name}" berhasil diarsipkan (dinonaktifkan).`,
    });
  } catch (err) {
    next(err);
  }
}

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Setting } from '../models/Setting.js';
import { createCustomerOrder } from '../services/orderService.js';
import { AppError } from '../services/stockService.js';
import { computeStockStatus } from '../utils/stockStatus.js';

const createOrderSchema = z.object({
  customerName: z
    .string({ required_error: 'Nama pemesan wajib diisi.' })
    .trim()
    .min(1, 'Nama pemesan wajib diisi.')
    .max(100, 'Nama pemesan maksimal 100 karakter.'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'ID produk wajib diisi.'),
        quantity: z
          .number({ required_error: 'Kuantitas wajib diisi.' })
          .int('Kuantitas harus bilangan bulat.')
          .min(1, 'Kuantitas minimal 1.')
          .max(999, 'Kuantitas maksimal 999 per produk.'),
      })
    )
    .min(1, 'Pilih minimal satu produk untuk dipesan.'),
  idempotencyKey: z.string().max(128).optional(),
});

function formatPublicProduct(product: {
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
  };
}

export async function getPublicCategories(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    res.json({
      success: true,
      data: categories.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        description: c.description,
        sortOrder: c.sortOrder,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categoryId = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const activeCategories = await Category.find({ isActive: true }).select('_id').lean();
    const activeCategoryIds = activeCategories.map((c) => c._id);

    const filter: Record<string, unknown> = {
      isActive: true,
      categoryId: { $in: activeCategoryIds },
    };

    if (categoryId) {
      if (!Types.ObjectId.isValid(categoryId)) {
        res.json({ success: true, data: [] });
        return;
      }
      const isAllowed = activeCategoryIds.some((id) => id.toString() === categoryId);
      if (!isAllowed) {
        res.json({ success: true, data: [] });
        return;
      }
      filter.categoryId = new Types.ObjectId(categoryId);
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter)
      .populate('categoryId', 'name sortOrder')
      .sort({ name: 1 })
      .lean();

    res.json({
      success: true,
      data: products.map(formatPublicProduct),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProductDetail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const product = await Product.findOne({ _id: id, isActive: true })
      .populate('categoryId', 'name isActive')
      .lean();

    if (!product) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    const cat = product.categoryId as unknown as { _id: Types.ObjectId; name: string; isActive?: boolean } | null;
    if (cat && cat.isActive === false) {
      throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
    }

    res.json({
      success: true,
      data: formatPublicProduct(product),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const setting = await Setting.findOne({ key: 'warung_toc_main' }).lean();
    res.json({
      success: true,
      data: setting
        ? {
            storeName: setting.storeName,
            tagline: setting.tagline,
            description: setting.description,
            address: setting.address,
            openingHours: setting.openingHours,
            contactInfo: setting.contactInfo,
            isAcceptingOrders: setting.isAcceptingOrders,
            announcement: setting.announcement,
          }
        : {
            storeName: 'Warung TOC',
            tagline: 'Masakan Rumahan Hangat & Minuman Segar',
            description: 'Pesan langsung tanpa perlu akun.',
            address: 'Jl. Melati No. 18, Kecamatan Kota',
            openingHours: 'Setiap Hari, 08:00 – 21:00 WIB',
            contactInfo: 'Kasir Warung TOC',
            isAcceptingOrders: true,
            announcement: '',
          },
    });
  } catch (err) {
    next(err);
  }
}

export async function createPublicOrder(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const headerIdempotency = req.header('Idempotency-Key')?.trim();
    const idempotencyKey = headerIdempotency || parsed.idempotencyKey;

    const { order, isDuplicate } = await createCustomerOrder({
      customerName: parsed.customerName,
      items: parsed.items,
      idempotencyKey,
    });

    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      data: {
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
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawOrderNumber = (req.params.orderNumber || '').trim().replace(/^#/, '').toUpperCase();
    if (!rawOrderNumber) {
      throw new AppError('Nomor pesanan tidak valid.', 400, 'INVALID_ORDER_NUMBER');
    }

    const order = await Order.findOne({ orderNumber: rawOrderNumber }).lean();
    if (!order) {
      throw new AppError('Pesanan tidak ditemukan. Periksa kembali nomor pesanan Anda.', 404, 'ORDER_NOT_FOUND');
    }

    // Only expose minimal public order fields — never expose internal IDs or notification errors
    res.json({
      success: true,
      data: {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        items: order.items.map((item) => ({
          productName: item.productName,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.subtotal,
        })),
        totalPrice: order.totalPrice,
        status: order.status,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

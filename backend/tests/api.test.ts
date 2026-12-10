import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { ensureDefaultAdmin, ensureDefaultSettings } from '../src/services/seedService.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { Order } from '../src/models/Order.js';
import { StockLog } from '../src/models/StockLog.js';
import { NotificationLog } from '../src/models/NotificationLog.js';
import { Counter } from '../src/models/Counter.js';
import {
  resetTelegramTransport,
  setTelegramTransport,
} from '../src/services/telegramService.js';

let mongoServer: MongoMemoryServer;
const app = createApp();
let adminToken = '';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await ensureDefaultAdmin();
  await ensureDefaultSettings();

  const loginRes = await request(app)
    .post('/api/admin/auth/login')
    .send({ username: 'admin', password: 'admin123' });

  expect(loginRes.status).toBe(200);
  adminToken = loginRes.body.data.token;
});

afterAll(async () => {
  resetTelegramTransport();
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    StockLog.deleteMany({}),
    NotificationLog.deleteMany({}),
    Counter.deleteMany({}),
  ]);
  setTelegramTransport(async () => ({ ok: true }));
});

describe('Warung TOC Backend Integration Tests', () => {
  it('allows guest checkout without login, validates prices on backend, deducts stock, logs stock, and sends Telegram format', async () => {
    const sentMessages: string[] = [];
    setTelegramTransport(async (msg) => {
      sentMessages.push(msg);
      return { ok: true };
    });

    const cat = await Category.create({ name: 'Makanan', sortOrder: 1, isActive: true });
    const nasi = await Product.create({
      name: 'Nasi Goreng',
      description: 'Nasi goreng spesial',
      categoryId: cat._id,
      price: 15000,
      stock: 10,
      lowStockThreshold: 3,
      isActive: true,
    });

    const res = await request(app)
      .post('/api/orders')
      .set('Idempotency-Key', 'idem-order-1')
      .send({
        customerName: 'Bintang',
        items: [{ productId: nasi._id.toString(), quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.orderNumber).toMatch(/^TOC-\d{8}-001$/);
    expect(res.body.data.totalPrice).toBe(30000);
    expect(res.body.data.status).toBe('pending');

    // Verify stock deducted and logged
    const updatedProduct = await Product.findById(nasi._id);
    expect(updatedProduct?.stock).toBe(8);

    const logs = await StockLog.find({ productId: nasi._id });
    expect(logs).toHaveLength(1);
    expect(logs[0].type).toBe('OUT');
    expect(logs[0].previousStock).toBe(10);
    expect(logs[0].currentStock).toBe(8);

    // Verify Telegram message format
    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0]).toContain('PESANAN BARU — WARUNG TOC');
    expect(sentMessages[0]).toContain('Nama: Bintang');
    expect(sentMessages[0]).toContain('Nasi Goreng x2 — Rp30.000');
    expect(sentMessages[0]).toContain('Total: Rp30.000');

    // Verify idempotency prevents duplicate order & double stock deduction
    const retryRes = await request(app)
      .post('/api/orders')
      .set('Idempotency-Key', 'idem-order-1')
      .send({
        customerName: 'Bintang',
        items: [{ productId: nasi._id.toString(), quantity: 2 }],
      });

    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.orderNumber).toBe(res.body.data.orderNumber);
    const afterRetryProduct = await Product.findById(nasi._id);
    expect(afterRetryProduct?.stock).toBe(8);
  });

  it('prevents overselling under concurrent checkouts', async () => {
    const cat = await Category.create({ name: 'Minuman', sortOrder: 1, isActive: true });
    const kopi = await Product.create({
      name: 'Kopi Susu',
      categoryId: cat._id,
      price: 12000,
      stock: 3,
      lowStockThreshold: 2,
      isActive: true,
    });

    // Fire 3 concurrent orders each asking for 2 items (only 1 can succeed with stock=3)
    const responses = await Promise.all([
      request(app)
        .post('/api/orders')
        .send({ customerName: 'User A', items: [{ productId: kopi._id.toString(), quantity: 2 }] }),
      request(app)
        .post('/api/orders')
        .send({ customerName: 'User B', items: [{ productId: kopi._id.toString(), quantity: 2 }] }),
      request(app)
        .post('/api/orders')
        .send({ customerName: 'User C', items: [{ productId: kopi._id.toString(), quantity: 2 }] }),
    ]);

    const createdCount = responses.filter((r) => r.status === 201).length;
    const rejectedCount = responses.filter((r) => r.status === 409).length;

    expect(createdCount).toBe(1);
    expect(rejectedCount).toBe(2);

    const updated = await Product.findById(kopi._id);
    expect(updated?.stock).toBe(1);
  });

  it('persists order even when Telegram fails and supports manual notification retry', async () => {
    setTelegramTransport(async () => ({ ok: false, error: 'Telegram timeout' }));

    const cat = await Category.create({ name: 'Makanan', sortOrder: 1, isActive: true });
    const mie = await Product.create({
      name: 'Mie Goreng',
      categoryId: cat._id,
      price: 14000,
      stock: 5,
      lowStockThreshold: 2,
      isActive: true,
    });

    const createRes = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Siti',
        items: [{ productId: mie._id.toString(), quantity: 1 }],
      });

    expect(createRes.status).toBe(201);

    const savedOrder = await Order.findOne({ orderNumber: createRes.body.data.orderNumber });
    expect(savedOrder).not.toBeNull();
    expect(savedOrder?.notificationStatus).toBe('failed');

    // Now restore Telegram transport and retry via admin endpoint
    setTelegramTransport(async () => ({ ok: true }));
    const retryRes = await request(app)
      .post(`/api/admin/orders/${savedOrder!._id.toString()}/retry-notification`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.sent).toBe(true);

    const refreshedOrder = await Order.findById(savedOrder!._id);
    expect(refreshedOrder?.notificationStatus).toBe('sent');
  });

  it('restores stock exactly once on order cancellation and blocks cancelling completed orders', async () => {
    const cat = await Category.create({ name: 'Makanan', sortOrder: 1, isActive: true });
    const soto = await Product.create({
      name: 'Soto Ayam',
      categoryId: cat._id,
      price: 16000,
      stock: 10,
      lowStockThreshold: 2,
      isActive: true,
    });

    const orderRes = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Andi',
        items: [{ productId: soto._id.toString(), quantity: 3 }],
      });
    expect(orderRes.status).toBe(201);

    const order = await Order.findOne({ orderNumber: orderRes.body.data.orderNumber });
    expect((await Product.findById(soto._id))?.stock).toBe(7);

    // Cancel order
    const cancelRes = await request(app)
      .patch(`/api/admin/orders/${order!._id.toString()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');
    expect((await Product.findById(soto._id))?.stock).toBe(10);

    // Attempting to cancel again should NOT restore stock twice
    const secondCancel = await request(app)
      .patch(`/api/admin/orders/${order!._id.toString()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });
    expect(secondCancel.status).toBe(200);
    expect((await Product.findById(soto._id))?.stock).toBe(10);

    // Create another order, mark completed, then try to cancel -> must fail
    const order2Res = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Budi',
        items: [{ productId: soto._id.toString(), quantity: 1 }],
      });
    const order2 = await Order.findOne({ orderNumber: order2Res.body.data.orderNumber });

    await request(app)
      .patch(`/api/admin/orders/${order2!._id.toString()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'completed' });

    const cancelCompleted = await request(app)
      .patch(`/api/admin/orders/${order2!._id.toString()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });

    expect(cancelCompleted.status).toBe(400);
    expect(cancelCompleted.body.error.code).toBe('CANNOT_CANCEL_COMPLETED');
  });

  it('protects admin CMS routes and supports manual stock adjustments with non-negative guard', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    expect(unauth.status).toBe(401);

    const cat = await Category.create({ name: 'Camilan', sortOrder: 1, isActive: true });
    const tahu = await Product.create({
      name: 'Tahu Crispy',
      categoryId: cat._id,
      price: 9000,
      stock: 4,
      lowStockThreshold: 2,
      isActive: true,
    });

    // Reject negative stock adjustment
    const badAdjust = await request(app)
      .post('/api/admin/stock/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        productId: tahu._id.toString(),
        type: 'OUT',
        quantity: 10,
      });
    expect(badAdjust.status).toBe(409);

    // Valid IN adjustment
    const goodAdjust = await request(app)
      .post('/api/admin/stock/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        productId: tahu._id.toString(),
        type: 'IN',
        quantity: 6,
        reason: 'Restock Sore',
      });
    expect(goodAdjust.status).toBe(200);
    expect(goodAdjust.body.data.product.stock).toBe(10);
  });
});

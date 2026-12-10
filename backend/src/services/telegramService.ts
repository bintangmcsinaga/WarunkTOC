import { Types } from 'mongoose';
import { env, isTelegramConfigured } from '../config/env.js';
import { IOrder, Order } from '../models/Order.js';
import { IProduct } from '../models/Product.js';
import { NotificationEventType, NotificationLog } from '../models/NotificationLog.js';
import { formatRupiah, formatTimeWIB } from '../utils/format.js';

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Dikonfirmasi',
  processing: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function formatNewOrderMessage(order: IOrder): string {
  const itemLines = order.items
    .map((item) => `- ${item.productName} x${item.quantity} — ${formatRupiah(item.subtotal)}`)
    .join('\n');

  return [
    'PESANAN BARU — WARUNG TOC',
    '',
    `Nomor Pesanan: #${order.orderNumber}`,
    `Nama: ${order.customerName}`,
    `Waktu: ${formatTimeWIB(order.createdAt)}`,
    '',
    'Daftar Pesanan:',
    itemLines,
    '',
    `Total: ${formatRupiah(order.totalPrice)}`,
    `Status: ${ORDER_STATUS_LABEL[order.status] || order.status}`,
    '',
    'Pesanan baru telah masuk ke sistem Warung TOC.',
  ].join('\n');
}

export function formatCancelledOrderMessage(order: IOrder, actor = 'admin'): string {
  const itemLines = order.items
    .map((item) => `- ${item.productName} x${item.quantity} — ${formatRupiah(item.subtotal)}`)
    .join('\n');

  return [
    'PESANAN DIBATALKAN — WARUNG TOC',
    '',
    `Nomor Pesanan: #${order.orderNumber}`,
    `Nama: ${order.customerName}`,
    `Waktu Pembatalan: ${formatTimeWIB(new Date())}`,
    `Dibatalkan oleh: ${actor}`,
    '',
    'Daftar Item (Stok Dikembalikan):',
    itemLines,
    '',
    `Total: ${formatRupiah(order.totalPrice)}`,
    'Status: Dibatalkan',
  ].join('\n');
}

export function formatLowStockMessage(product: Pick<IProduct, 'name' | 'stock' | 'lowStockThreshold'>): string {
  const statusText = product.stock <= 0 ? 'HABIS (0)' : `STOK TERBATAS (${product.stock})`;
  return [
    'PERINGATAN STOK — WARUNG TOC',
    '',
    `Produk: ${product.name}`,
    `Sisa Stok: ${product.stock}`,
    `Batas Minimum: ${product.lowStockThreshold}`,
    `Status: ${statusText}`,
    `Waktu: ${formatTimeWIB(new Date())}`,
    '',
    'Segera lakukan penambahan stok melalui CMS Warung TOC.',
  ].join('\n');
}

export interface TelegramSendResult {
  ok: boolean;
  error?: string;
}

export type TelegramTransport = (message: string) => Promise<TelegramSendResult>;

async function defaultTelegramTransport(message: string): Promise<TelegramSendResult> {
  if (!isTelegramConfigured) {
    return {
      ok: false,
      error: 'TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum dikonfigurasi.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const url = `https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.telegramChatId,
        text: message,
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.description || `HTTP ${response.status} dari Telegram API`,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke Telegram API',
    };
  } finally {
    clearTimeout(timeout);
  }
}

let activeTransport: TelegramTransport = defaultTelegramTransport;

export function setTelegramTransport(transport: TelegramTransport): void {
  activeTransport = transport;
}

export function resetTelegramTransport(): void {
  activeTransport = defaultTelegramTransport;
}

async function dispatchAndLog(params: {
  orderId?: Types.ObjectId | null;
  productId?: Types.ObjectId | null;
  eventType: NotificationEventType;
  message: string;
}): Promise<{ logId: Types.ObjectId; sent: boolean; error: string | null }> {
  const log = await NotificationLog.create({
    orderId: params.orderId ?? null,
    productId: params.productId ?? null,
    eventType: params.eventType,
    channel: 'telegram',
    message: params.message,
    status: 'pending',
    attempts: 0,
    lastError: null,
    sentAt: null,
  });

  const result = await deliverNotificationLog(log._id);
  return {
    logId: log._id,
    sent: result.sent,
    error: result.error,
  };
}

export async function deliverNotificationLog(
  logId: Types.ObjectId | string
): Promise<{ sent: boolean; error: string | null }> {
  const log = await NotificationLog.findById(logId);
  if (!log) {
    return { sent: false, error: 'Log notifikasi tidak ditemukan' };
  }

  const sendResult = await activeTransport(log.message);
  log.attempts += 1;

  if (sendResult.ok) {
    log.status = 'sent';
    log.lastError = null;
    log.sentAt = new Date();
    await log.save();

    if (log.orderId && log.eventType === 'order_created') {
      await Order.findByIdAndUpdate(log.orderId, { notificationStatus: 'sent' });
    }
    return { sent: true, error: null };
  }

  log.status = 'failed';
  log.lastError = sendResult.error || 'Gagal mengirim notifikasi Telegram';
  await log.save();

  if (log.orderId && log.eventType === 'order_created') {
    await Order.findByIdAndUpdate(log.orderId, { notificationStatus: 'failed' });
  }
  return { sent: false, error: log.lastError };
}

export async function notifyNewOrder(order: IOrder): Promise<{ sent: boolean; error: string | null }> {
  const message = formatNewOrderMessage(order);
  const res = await dispatchAndLog({
    orderId: order._id as Types.ObjectId,
    eventType: 'order_created',
    message,
  });
  return { sent: res.sent, error: res.error };
}

export async function notifyOrderCancelled(
  order: IOrder,
  actor = 'admin'
): Promise<{ sent: boolean; error: string | null }> {
  const message = formatCancelledOrderMessage(order, actor);
  const res = await dispatchAndLog({
    orderId: order._id as Types.ObjectId,
    eventType: 'order_cancelled',
    message,
  });
  return { sent: res.sent, error: res.error };
}

export async function notifyLowStock(
  product: Pick<IProduct, '_id' | 'name' | 'stock' | 'lowStockThreshold'>
): Promise<{ sent: boolean; error: string | null }> {
  const message = formatLowStockMessage(product);
  const res = await dispatchAndLog({
    productId: product._id as Types.ObjectId,
    eventType: 'low_stock',
    message,
  });
  return { sent: res.sent, error: res.error };
}

export async function retryOrderNotification(
  orderId: Types.ObjectId | string
): Promise<{ sent: boolean; error: string | null }> {
  const latestLog = await NotificationLog.findOne({
    orderId,
    eventType: 'order_created',
  }).sort({ createdAt: -1 });

  if (latestLog) {
    return deliverNotificationLog(latestLog._id);
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return { sent: false, error: 'Pesanan tidak ditemukan' };
  }
  return notifyNewOrder(order);
}

let retryTimer: ReturnType<typeof setInterval> | null = null;

export function startNotificationRetryWorker(intervalMs = 60_000): void {
  if (retryTimer) return;
  retryTimer = setInterval(async () => {
    if (!isTelegramConfigured) return;
    try {
      const failedLogs = await NotificationLog.find({
        status: 'failed',
        attempts: { $lt: 5 },
      })
        .sort({ createdAt: 1 })
        .limit(10);

      for (const log of failedLogs) {
        await deliverNotificationLog(log._id);
      }
    } catch (err) {
      console.error('[TelegramRetryWorker] Error:', err);
    }
  }, intervalMs);
}

export function stopNotificationRetryWorker(): void {
  if (retryTimer) {
    clearInterval(retryTimer);
    retryTimer = null;
  }
}

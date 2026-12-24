import { useEffect, useState } from 'react';
import { Eye, RefreshCw, Search, Send, X } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { AdminOrder, OrderStatus } from '../../types';
import { formatDateTimeWIB, formatRupiah } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { QrCodeBox } from '../../components/common/QrCodeBox';

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'Menunggu Konfirmasi' },
  { value: 'confirmed', label: 'Dikonfirmasi' },
  { value: 'processing', label: 'Sedang Diproses' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Order Detail Drawer
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [retryingNotif, setRetryingNotif] = useState(false);

  // Confirm Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<AdminOrder | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getOrders({
        search: search || undefined,
        status: statusFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setOrders(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat pesanan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, dateFrom, dateTo]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const full = await adminApi.getOrderDetail(id);
      setDetailOrder(full);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat detail pesanan.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (order: AdminOrder, nextStatus: OrderStatus) => {
    if (nextStatus === 'cancelled') {
      setCancelTarget(order);
      return;
    }

    setUpdatingStatus(true);
    try {
      await adminApi.updateOrderStatus(order.id, nextStatus);
      showToast(`Status pesanan #${order.orderNumber} diperbarui.`);
      await loadOrders();
      if (detailOrder && detailOrder.id === order.id) {
        const refreshed = await adminApi.getOrderDetail(order.id);
        setDetailOrder(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const confirmCancelOrder = async () => {
    if (!cancelTarget) return;
    setUpdatingStatus(true);
    try {
      await adminApi.updateOrderStatus(cancelTarget.id, 'cancelled');
      showToast(`Pesanan #${cancelTarget.orderNumber} dibatalkan dan stok dikembalikan.`);
      const targetId = cancelTarget.id;
      setCancelTarget(null);
      await loadOrders();
      if (detailOrder && detailOrder.id === targetId) {
        const refreshed = await adminApi.getOrderDetail(targetId);
        setDetailOrder(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membatalkan pesanan.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleRetryTelegram = async (orderId: string) => {
    setRetryingNotif(true);
    try {
      const res = await adminApi.retryOrderNotification(orderId);
      if (res.sent) {
        showToast('Notifikasi Telegram berhasil dikirim ulang.');
      } else {
        showToast(res.error || 'Notifikasi Telegram masih gagal terkirim.', 'error');
      }
      await loadOrders();
      if (detailOrder && detailOrder.id === orderId) {
        const refreshed = await adminApi.getOrderDetail(orderId);
        setDetailOrder(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim ulang notifikasi.', 'error');
    } finally {
      setRetryingNotif(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Pesanan"
      subtitle="Pantau pesanan masuk, perbarui status pengerjaan, dan kelola pembatalan"
      actions={
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[#F7F4ED]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Segarkan
        </button>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadOrders();
          }}
          className="relative flex-1 min-w-[220px] max-w-sm"
        >
          <Search className="h-4 w-4 text-[#817B72] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. pesanan atau nama..."
            className="w-full rounded-md bg-white border border-[#D8D0C1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
          />
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        >
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Dari tanggal"
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Sampai tanggal"
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        />
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
              <tr>
                <th className="px-4 py-3 font-semibold">No. Pesanan</th>
                <th className="px-4 py-3 font-semibold">Pelanggan</th>
                <th className="px-4 py-3 font-semibold">Item</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold">Telegram</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#817B72]">
                    Memuat daftar pesanan...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#817B72]">
                    Tidak ada pesanan sesuai filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF8F3]">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-[#8B3A2B]">
                        #{order.orderNumber}
                      </div>
                      <div className="text-[11px] text-[#817B72]">
                        {formatDateTimeWIB(order.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#29251F]">
                      {order.customerName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#57514A]">
                      {order.items
                        .slice(0, 2)
                        .map((i) => `${i.productName} x${i.quantity}`)
                        .join(', ')}
                      {order.items.length > 2 && ` +${order.items.length - 2} lainnya`}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                      {formatRupiah(order.totalPrice)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold border ${
                          order.notificationStatus === 'sent'
                            ? 'bg-[#EAF3ED] text-[#39734A] border-[#C6DEC9]'
                            : order.notificationStatus === 'failed'
                            ? 'bg-[#FBECEB] text-[#B64036] border-[#EBC7C4]'
                            : 'bg-[#FDF5E3] text-[#9A630E] border-[#EED69C]'
                        }`}
                      >
                        {order.notificationStatus === 'sent'
                          ? 'Terkirim'
                          : order.notificationStatus === 'failed'
                          ? 'Gagal'
                          : 'Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void openDetail(order.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D8D0C1] bg-white hover:bg-[#EFEAE0] px-2.5 py-1.5 text-xs font-semibold text-[#29251F]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Drawer */}
      {(detailOrder || detailLoading) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDetailOrder(null)}
          />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full flex flex-col border-l border-[#E5DFD3]">
            <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-[#29251F]">
                  Detail Pesanan {detailOrder ? `#${detailOrder.orderNumber}` : ''}
                </h2>
                {detailOrder && (
                  <p className="text-xs text-[#817B72]">
                    {formatDateTimeWIB(detailOrder.createdAt)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="p-1 text-[#817B72] hover:text-[#29251F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading || !detailOrder ? (
              <div className="p-6 text-sm text-[#817B72]">Memuat detail pesanan...</div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Customer & Current Status */}
                <div className="flex items-center justify-between gap-3 rounded-md bg-[#FAF8F3] border border-[#E5DFD3] p-4">
                  <div>
                    <div className="text-xs text-[#817B72]">Nama Pelanggan</div>
                    <div className="font-bold text-base text-[#29251F]">
                      {detailOrder.customerName}
                    </div>
                  </div>
                  <OrderStatusBadge status={detailOrder.status} />
                </div>

                {/* Status Control */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#817B72]">
                    Ubah Status Pesanan
                  </label>
                  {detailOrder.status === 'cancelled' ? (
                    <div className="text-xs text-[#B64036] bg-[#FBECEB] border border-[#EBC7C4] rounded p-3">
                      Pesanan sudah dibatalkan dan stok telah dikembalikan.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {STATUS_OPTIONS.map((opt) => {
                        const disabled =
                          updatingStatus ||
                          detailOrder.status === opt.value ||
                          (detailOrder.status === 'completed' && opt.value === 'cancelled');
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={disabled}
                            onClick={() => void handleStatusChange(detailOrder, opt.value)}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold border transition-colors disabled:opacity-40 ${
                              detailOrder.status === opt.value
                                ? 'bg-[#8B3A2B] text-white border-[#8B3A2B]'
                                : opt.value === 'cancelled'
                                ? 'bg-white text-[#B64036] border-[#EBC7C4] hover:bg-[#FBECEB]'
                                : 'bg-white text-[#29251F] border-[#D8D0C1] hover:bg-[#FAF8F3]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Items */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#817B72] mb-2">
                    Daftar Item
                  </h3>
                  <div className="border border-[#E5DFD3] rounded-md overflow-hidden">
                    <ul className="divide-y divide-[#EFEAE0]">
                      {detailOrder.items.map((item, idx) => (
                        <li
                          key={idx}
                          className="px-3.5 py-2.5 flex justify-between gap-2 text-sm"
                        >
                          <div>
                            <div className="font-medium text-[#29251F]">{item.productName}</div>
                            <div className="text-xs text-[#817B72] tabular-nums">
                              {item.quantity} x {formatRupiah(item.price)}
                            </div>
                          </div>
                          <div className="font-bold tabular-nums">
                            {formatRupiah(item.subtotal)}
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="px-3.5 py-3 bg-[#FAF8F3] border-t border-[#E5DFD3] flex justify-between items-baseline">
                      <span className="font-bold text-sm">Total</span>
                      <span className="text-lg font-extrabold text-[#8B3A2B] tabular-nums">
                        {formatRupiah(detailOrder.totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Order QR Code */}
                <QrCodeBox
                  value={`${typeof window !== 'undefined' ? window.location.origin : ''}/order-status/${encodeURIComponent(detailOrder.orderNumber)}`}
                  size={148}
                  filename={`qr-pesanan-${detailOrder.orderNumber}.png`}
                  title="QR Akses Status Pesanan (Untuk Pelanggan)"
                  subtitle="Tunjukkan atau bagikan QR ini agar pelanggan dapat langsung memantau status pesanan yang sedang dibuat."
                  compact
                />

                {/* Telegram Notification Status */}
                <div className="border border-[#E5DFD3] rounded-md p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#817B72]">
                      Notifikasi Telegram
                    </h3>
                    <button
                      type="button"
                      onClick={() => void handleRetryTelegram(detailOrder.id)}
                      disabled={retryingNotif}
                      className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold bg-[#FAF8F3] border border-[#D8D0C1] hover:bg-[#EFEAE0] disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      {retryingNotif ? 'Mengirim...' : 'Kirim Ulang'}
                    </button>
                  </div>

                  {detailOrder.notificationLogs && detailOrder.notificationLogs.length > 0 ? (
                    <ul className="space-y-1.5 text-xs">
                      {detailOrder.notificationLogs.map((n) => (
                        <li
                          key={n.id}
                          className="flex flex-col gap-0.5 bg-[#FAF8F3] rounded p-2 border border-[#EFEAE0]"
                        >
                          <div className="flex justify-between">
                            <span className="font-semibold">{n.eventType}</span>
                            <span
                              className={
                                n.status === 'sent'
                                  ? 'text-[#39734A] font-semibold'
                                  : 'text-[#B64036] font-semibold'
                              }
                            >
                              {n.status} ({n.attempts}x)
                            </span>
                          </div>
                          {n.lastError && <span className="text-[#B64036]">{n.lastError}</span>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#817B72]">Belum ada catatan notifikasi.</p>
                  )}
                </div>

                {/* Status History */}
                {detailOrder.statusHistory && detailOrder.statusHistory.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#817B72] mb-2">
                      Riwayat Status
                    </h3>
                    <ul className="space-y-2 text-xs">
                      {detailOrder.statusHistory.map((h, idx) => (
                        <li
                          key={idx}
                          className="flex justify-between gap-2 border-l-2 border-[#D8D0C1] pl-3 py-0.5"
                        >
                          <div>
                            <span className="font-semibold text-[#29251F] uppercase">
                              {h.status}
                            </span>{' '}
                            <span className="text-[#817B72]">oleh {h.changedBy}</span>
                            {h.note && <div className="text-[#57514A]">{h.note}</div>}
                          </div>
                          <span className="text-[#817B72] whitespace-nowrap">
                            {formatDateTimeWIB(h.changedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Batalkan Pesanan #${cancelTarget?.orderNumber}?`}
        description="Membatalkan pesanan ini akan mengembalikan stok seluruh produk yang dipesan secara otomatis (hanya satu kali) dan mengirim notifikasi pembatalan ke Telegram."
        confirmLabel="Ya, Batalkan & Kembalikan Stok"
        variant="danger"
        loading={updatingStatus}
        onConfirm={confirmCancelOrder}
        onCancel={() => setCancelTarget(null)}
      />
    </AdminLayout>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, AlertTriangle, QrCode } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { DashboardData } from '../../types';
import { formatDateTimeWIB, formatRupiah } from '../../utils/format';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { StockBadge } from '../../components/common/StockBadge';

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = () => {
    setLoading(true);
    setError('');
    adminApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <AdminLayout
      title="Dashboard Operasional"
      subtitle="Ringkasan pesanan harian dan kondisi stok Warung TOC"
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/qr-menu"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3 py-1.5 text-sm font-semibold transition-colors"
          >
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">QR Menu</span>
          </Link>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white px-3 py-1.5 text-sm font-medium text-[#29251F] hover:bg-[#F7F4ED]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-5 rounded-md bg-[#FBECEB] border border-[#EBC7C4] p-4 text-sm text-[#B64036]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="text-sm text-[#817B72] py-10">Memuat ringkasan operasional...</div>
      ) : data ? (
        <div className="space-y-6">
          {/* Failed Notification Alert */}
          {data.summary.failedNotifications > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#FDF5E3] border border-[#EED69C] px-4 py-3 text-sm text-[#7A4E0B]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Terdapat <strong>{data.summary.failedNotifications}</strong> notifikasi Telegram yang gagal terkirim.
                </span>
              </div>
              <Link
                to="/admin/settings"
                className="font-semibold underline hover:text-[#29251F]"
              >
                Periksa Log Notifikasi
              </Link>
            </div>
          )}

          {/* Compact Operational Summary Strip (Structured Table-Like Grid, Not Floating SaaS Cards) */}
          <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#EFEAE0]">
              <div className="p-4">
                <div className="text-xs font-medium text-[#817B72]">Pesanan Hari Ini</div>
                <div className="mt-1 text-2xl font-extrabold text-[#29251F] tabular-nums">
                  {data.summary.todayOrders}
                </div>
                <div className="text-xs text-[#817B72] mt-0.5">
                  Total semua: {data.summary.totalOrders}
                </div>
              </div>

              <div className="p-4">
                <div className="text-xs font-medium text-[#817B72]">Menunggu Konfirmasi</div>
                <div className="mt-1 text-2xl font-extrabold text-[#9A630E] tabular-nums">
                  {data.summary.pendingOrders}
                </div>
                <div className="text-xs text-[#817B72] mt-0.5">
                  Diproses: {data.summary.processingOrders}
                </div>
              </div>

              <div className="p-4">
                <div className="text-xs font-medium text-[#817B72]">Pesanan Selesai</div>
                <div className="mt-1 text-2xl font-extrabold text-[#39734A] tabular-nums">
                  {data.summary.completedOrders}
                </div>
                <div className="text-xs text-[#817B72] mt-0.5">
                  Dibatalkan: {data.summary.cancelledOrders}
                </div>
              </div>

              <div className="p-4">
                <div className="text-xs font-medium text-[#817B72]">Produk Aktif</div>
                <div className="mt-1 text-2xl font-extrabold text-[#29251F] tabular-nums">
                  {data.summary.activeProducts}
                </div>
                <div className="text-xs mt-0.5">
                  <span className="text-[#B64036] font-semibold">
                    Habis: {data.summary.outOfStockProducts}
                  </span>
                  <span className="text-[#817B72]"> &middot; Menipis: {data.summary.lowStockCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Two Operational Tables */}
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
            {/* Recent Orders Table */}
            <section className="xl:col-span-3 bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5DFD3] flex items-center justify-between">
                <h2 className="font-bold text-sm text-[#29251F]">Pesanan Terbaru</h2>
                <Link
                  to="/admin/orders"
                  className="text-xs font-semibold text-[#8B3A2B] hover:underline"
                >
                  Lihat Semua &rarr;
                </Link>
              </div>

              {data.recentOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#817B72]">
                  Belum ada pesanan masuk.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">No. Pesanan</th>
                        <th className="px-4 py-2.5 font-semibold">Pelanggan</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {data.recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#FAF8F3]">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#8B3A2B] whitespace-nowrap">
                            #{order.orderNumber}
                            <div className="font-sans font-normal text-[11px] text-[#817B72] mt-0.5">
                              {formatDateTimeWIB(order.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-[#29251F]">
                            {order.customerName}
                            <div className="text-xs text-[#817B72]">{order.itemCount} item</div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                            {formatRupiah(order.totalPrice)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <OrderStatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Low Stock / Out of Stock Table */}
            <section className="xl:col-span-2 bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5DFD3] flex items-center justify-between">
                <h2 className="font-bold text-sm text-[#29251F]">Stok Menipis &amp; Habis</h2>
                <Link
                  to="/admin/stock"
                  className="text-xs font-semibold text-[#8B3A2B] hover:underline"
                >
                  Kelola Stok &rarr;
                </Link>
              </div>

              {data.lowStockProducts.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#39734A]">
                  Semua produk memiliki stok yang aman.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Produk</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Stok</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {data.lowStockProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#FAF8F3]">
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#29251F]">{p.name}</div>
                            <div className="text-xs text-[#817B72]">
                              {p.categoryName} &middot; Min: {p.lowStockThreshold}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">
                            {p.stock}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StockBadge status={p.stockStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}

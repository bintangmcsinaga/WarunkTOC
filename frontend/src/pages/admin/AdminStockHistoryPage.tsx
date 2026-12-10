import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Product, StockLogEntry } from '../../types';
import { formatDateTimeWIB } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';

export function AdminStockHistoryPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<StockLogEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productFilter, setProductFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logData, prodData] = await Promise.all([
        adminApi.getStockLogs({
          productId: productFilter || undefined,
          type: typeFilter || undefined,
        }),
        products.length > 0 ? Promise.resolve(products) : adminApi.getProducts(),
      ]);
      setLogs(logData);
      if (products.length === 0) setProducts(prodData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat stok.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productFilter, typeFilter]);

  return (
    <AdminLayout
      title="Riwayat Perubahan Stok"
      subtitle="Catatan audit seluruh mutasi stok otomatis maupun penyesuaian manual"
      actions={
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[#F7F4ED]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Segarkan
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        >
          <option value="">Semua Produk</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        >
          <option value="">Semua Tipe</option>
          <option value="IN">IN (Masuk / Kembali)</option>
          <option value="OUT">OUT (Keluar / Pesanan)</option>
          <option value="SET">SET (Atur Ulang)</option>
        </select>
      </div>

      <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
              <tr>
                <th className="px-4 py-3 font-semibold">Waktu</th>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Tipe</th>
                <th className="px-4 py-3 font-semibold text-right">Perubahan</th>
                <th className="px-4 py-3 font-semibold text-right">Stok</th>
                <th className="px-4 py-3 font-semibold">Keterangan</th>
                <th className="px-4 py-3 font-semibold">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#817B72]">
                    Memuat riwayat stok...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#817B72]">
                    Belum ada riwayat perubahan stok.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8F3]">
                    <td className="px-4 py-3 text-xs text-[#57514A] whitespace-nowrap">
                      {formatDateTimeWIB(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#29251F]">{log.productName}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-bold border ${
                          log.type === 'IN'
                            ? 'bg-[#EAF3ED] text-[#39734A] border-[#C6DEC9]'
                            : log.type === 'OUT'
                            ? 'bg-[#FBECEB] text-[#B64036] border-[#EBC7C4]'
                            : 'bg-[#FDF5E3] text-[#9A630E] border-[#EED69C]'
                        }`}
                      >
                        {log.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                      {log.type === 'IN'
                        ? `+${log.quantity}`
                        : log.type === 'OUT'
                        ? `-${log.quantity}`
                        : `=${log.currentStock}`}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums text-[#57514A] whitespace-nowrap">
                      {log.previousStock} &rarr;{' '}
                      <strong className="text-[#29251F]">{log.currentStock}</strong>
                    </td>
                    <td className="px-4 py-3 text-[#57514A]">{log.reason}</td>
                    <td className="px-4 py-3 text-xs text-[#817B72]">{log.actor}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

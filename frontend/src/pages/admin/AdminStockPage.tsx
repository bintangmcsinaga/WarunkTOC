import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Plus, Minus, SlidersHorizontal, Search, X } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Product, StockLogType } from '../../types';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { StockBadge } from '../../components/common/StockBadge';

export function AdminStockPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Quick Adjustment Modal
  const [selected, setSelected] = useState<Product | null>(null);
  const [adjType, setAdjType] = useState<StockLogType>('IN');
  const [quantity, setQuantity] = useState('10');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStock = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getStockList({
        status: statusFilter || undefined,
        search: search || undefined,
      });
      setProducts(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat stok.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const openAdjust = (product: Product, type: StockLogType) => {
    setSelected(product);
    setAdjType(type);
    setQuantity(type === 'SET' ? String(product.stock) : '5');
    setLowStockThreshold(String(product.lowStockThreshold));
    setReason('');
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await adminApi.adjustStock({
        productId: selected.id,
        type: adjType,
        quantity: Number(quantity),
        lowStockThreshold: Number(lowStockThreshold),
        reason: reason.trim() || undefined,
      });
      showToast(`Stok "${selected.name}" berhasil diperbarui.`);
      setSelected(null);
      await loadStock();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyesuaikan stok.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Stok"
      subtitle="Tambah, kurangi, atur ulang stok dan batas minimum setiap produk"
      actions={
        <Link
          to="/admin/stock-history"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white hover:bg-[#F7F4ED] px-3.5 py-2 text-sm font-semibold text-[#29251F]"
        >
          <History className="h-4 w-4" />
          Riwayat Stok
        </Link>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadStock();
          }}
          className="relative flex-1 min-w-[220px] max-w-sm"
        >
          <Search className="h-4 w-4 text-[#817B72] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk..."
            className="w-full rounded-md bg-white border border-[#D8D0C1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
          />
        </form>

        <div className="flex items-center gap-1.5">
          {[
            { value: '', label: 'Semua' },
            { value: 'out_of_stock', label: 'Habis' },
            { value: 'low_stock', label: 'Stok Terbatas' },
            { value: 'available', label: 'Tersedia' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold border transition-colors ${
                statusFilter === opt.value
                  ? 'bg-[#8B3A2B] text-white border-[#8B3A2B]'
                  : 'bg-white text-[#57514A] border-[#D8D0C1] hover:bg-[#FAF8F3]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
              <tr>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Kategori</th>
                <th className="px-4 py-3 font-semibold text-right">Stok Saat Ini</th>
                <th className="px-4 py-3 font-semibold text-right">Batas Minimum</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Penyesuaian Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Memuat data stok...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Tidak ada produk ditemukan.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-[#FAF8F3]">
                    <td className="px-4 py-3 font-semibold text-[#29251F]">
                      {product.name}
                      {!product.isActive && (
                        <span className="ml-2 text-xs font-normal text-[#817B72]">(Nonaktif)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#57514A]">{product.categoryName || '-'}</td>
                    <td className="px-4 py-3 text-right text-base font-extrabold tabular-nums">
                      {product.stock}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#817B72]">
                      {product.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StockBadge status={product.stockStatus} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAdjust(product, 'IN')}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold bg-[#EAF3ED] text-[#39734A] border border-[#C6DEC9] hover:bg-[#DCECE1]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Tambah
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjust(product, 'OUT')}
                          disabled={product.stock <= 0}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold bg-[#FBECEB] text-[#B64036] border border-[#EBC7C4] hover:bg-[#F5DCDA] disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                          Kurangi
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjust(product, 'SET')}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold bg-[#FAF8F3] text-[#29251F] border border-[#D8D0C1] hover:bg-[#EFEAE0]"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Atur
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-[#29251F]">Penyesuaian Stok</h2>
                <p className="text-xs text-[#817B72]">
                  {selected.name} (Stok saat ini: {selected.stock})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-[#817B72] hover:text-[#29251F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdjust} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#817B72] mb-1.5">
                  Jenis Perubahan
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'IN', label: 'Tambah (+)' },
                      { key: 'OUT', label: 'Kurangi (-)' },
                      { key: 'SET', label: 'Atur Ulang (=)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAdjType(opt.key)}
                      className={`rounded-md py-2 text-xs font-semibold border ${
                        adjType === opt.key
                          ? 'bg-[#8B3A2B] text-white border-[#8B3A2B]'
                          : 'bg-white text-[#57514A] border-[#D8D0C1]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">
                    {adjType === 'SET' ? 'Stok Baru' : 'Jumlah'} *
                  </label>
                  <input
                    type="number"
                    required
                    min={adjType === 'SET' ? 0 : 1}
                    max={adjType === 'OUT' ? selected.stock : undefined}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Batas Minimum</label>
                  <input
                    type="number"
                    min={0}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Catatan / Alasan</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Contoh: Restock pagi / koreksi opname"
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div className="pt-3 border-t border-[#EFEAE0] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md border border-[#D8D0C1] px-4 py-2 text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-4 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

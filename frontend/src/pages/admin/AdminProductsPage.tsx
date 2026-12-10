import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Archive, Trash2, Search, X, Upload } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Category, Product } from '../../types';
import { formatRupiah, resolveImageUrl } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { StockBadge } from '../../components/common/StockBadge';
import { ProductPlaceholder } from '../../components/common/ProductPlaceholder';
import { ConfirmModal } from '../../components/common/ConfirmModal';

interface ProductFormState {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  stock: string;
  lowStockThreshold: string;
  isActive: boolean;
  image: string;
  imageFile: File | null;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  description: '',
  categoryId: '',
  price: '',
  stock: '0',
  lowStockThreshold: '5',
  isActive: true,
  image: '',
  imageFile: null,
};

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Form Drawer/Modal
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm delete/archive
  const [confirmTarget, setConfirmTarget] = useState<{
    product: Product;
    permanent: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        adminApi.getProducts({
          search: search || undefined,
          categoryId: categoryFilter || undefined,
          status: statusFilter || undefined,
        }),
        adminApi.getCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat produk.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, statusFilter]);

  const openCreateForm = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || '',
    });
    setPreviewUrl('');
    setShowForm(true);
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      price: String(product.price),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold),
      isActive: product.isActive,
      image: product.image,
      imageFile: null,
    });
    setPreviewUrl(resolveImageUrl(product.image));
    setShowForm(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, imageFile: file }));
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description.trim());
      fd.append('categoryId', form.categoryId);
      fd.append('price', form.price);
      fd.append('stock', form.stock);
      fd.append('lowStockThreshold', form.lowStockThreshold);
      fd.append('isActive', String(form.isActive));

      if (form.imageFile) {
        fd.append('imageFile', form.imageFile);
      } else {
        fd.append('image', form.image.trim());
      }

      if (editingProduct) {
        await adminApi.updateProduct(editingProduct.id, fd);
        showToast(`Produk "${form.name}" berhasil diperbarui.`);
      } else {
        await adminApi.createProduct(fd);
        showToast(`Produk "${form.name}" berhasil ditambahkan.`);
      }

      setShowForm(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan produk.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteProduct(confirmTarget.product.id, confirmTarget.permanent);
      showToast(
        confirmTarget.permanent
          ? `Produk "${confirmTarget.product.name}" dihapus permanen.`
          : `Produk "${confirmTarget.product.name}" diarsipkan.`
      );
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus produk.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Produk"
      subtitle="Tambah, ubah, arsipkan produk dan atur harga menu Warung TOC"
      actions={
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3.5 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadData();
          }}
          className="relative flex-1 min-w-[220px] max-w-sm"
        >
          <Search className="h-4 w-4 text-[#817B72] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full rounded-md bg-white border border-[#D8D0C1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
          />
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md bg-white border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif / Arsip</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
              <tr>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Kategori</th>
                <th className="px-4 py-3 font-semibold text-right">Harga</th>
                <th className="px-4 py-3 font-semibold text-right">Stok</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Memuat data produk...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Belum ada produk.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const img = resolveImageUrl(product.image);
                  return (
                    <tr key={product.id} className="hover:bg-[#FAF8F3]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded overflow-hidden border border-[#E5DFD3] shrink-0">
                            {img ? (
                              <img
                                src={img}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ProductPlaceholder name={product.name} className="h-full w-full" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#29251F]">{product.name}</div>
                            <div className="text-xs text-[#817B72] line-clamp-1 max-w-xs">
                              {product.description || '-'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#57514A] whitespace-nowrap">
                        {product.categoryName || '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                        {formatRupiah(product.price)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="font-bold tabular-nums">{product.stock}</div>
                        <div className="text-[11px] text-[#817B72]">
                          Min: {product.lowStockThreshold}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <StockBadge status={product.stockStatus} />
                          {!product.isActive && (
                            <span className="text-[11px] font-semibold text-[#817B72]">
                              (Nonaktif)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                            className="p-1.5 rounded text-[#57514A] hover:text-[#29251F] hover:bg-[#EFEAE0]"
                            title="Edit produk"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {product.isActive && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({ product, permanent: false })
                              }
                              className="p-1.5 rounded text-[#57514A] hover:text-[#9A630E] hover:bg-[#FDF5E3]"
                              title="Arsipkan (nonaktifkan)"
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({ product, permanent: true })
                            }
                            className="p-1.5 rounded text-[#57514A] hover:text-[#B64036] hover:bg-[#FBECEB]"
                            title="Hapus permanen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Slide-Over Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => !saving && setShowForm(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white h-full flex flex-col border-l border-[#E5DFD3]">
            <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
              <h2 className="font-bold text-base text-[#29251F]">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                className="p-1 text-[#817B72] hover:text-[#29251F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Nasi Goreng Spesial"
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Kategori *</label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                >
                  <option value="" disabled>
                    Pilih kategori
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Deskripsi singkat menu..."
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Harga (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={500}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Stok *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Batas Min.</label>
                  <input
                    type="number"
                    min={0}
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">Foto Produk</label>
                <div className="flex items-start gap-4">
                  <div className="h-20 w-24 rounded-md overflow-hidden border border-[#E5DFD3] shrink-0">
                    {previewUrl ? (
                      <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <ProductPlaceholder name={form.name || 'TOC'} className="h-full w-full" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0C1] bg-[#FAF8F3] hover:bg-[#EFEAE0] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      Unggah Gambar (JPG/PNG/WebP)
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={form.image}
                      onChange={(e) => {
                        setForm({ ...form, image: e.target.value, imageFile: null });
                        setPreviewUrl(resolveImageUrl(e.target.value));
                      }}
                      placeholder="Atau tempel URL gambar..."
                      className="w-full rounded-md border border-[#D8D0C1] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8B3A2B]"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 accent-[#8B3A2B]"
                />
                <span className="text-sm font-medium text-[#29251F]">
                  Aktifkan produk (tampilkan di katalog pelanggan)
                </span>
              </label>

              <div className="pt-4 border-t border-[#E5DFD3] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="rounded-md border border-[#D8D0C1] bg-white px-4 py-2 text-sm font-medium hover:bg-[#F7F4ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={confirmTarget?.permanent ? 'Hapus Produk Permanen?' : 'Arsipkan Produk?'}
        description={
          confirmTarget?.permanent
            ? `Produk "${confirmTarget.product.name}" akan dihapus permanen dari database. Riwayat pesanan lama tetap aman.`
            : `Produk "${confirmTarget?.product.name}" akan dinonaktifkan dan tidak lagi muncul pada katalog pelanggan.`
        }
        confirmLabel={confirmTarget?.permanent ? 'Hapus Permanen' : 'Arsipkan'}
        variant={confirmTarget?.permanent ? 'danger' : 'primary'}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </AdminLayout>
  );
}

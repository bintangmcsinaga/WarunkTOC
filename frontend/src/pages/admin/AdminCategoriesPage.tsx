import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Category } from '../../types';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmModal } from '../../components/common/ConfirmModal';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getCategories();
      setCategories(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat kategori.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setShowModal(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setSortOrder(String(cat.sortOrder));
    setIsActive(cat.isActive ?? true);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      if (editing) {
        await adminApi.updateCategory(editing.id, payload);
        showToast(`Kategori "${payload.name}" diperbarui.`);
      } else {
        await adminApi.createCategory(payload);
        showToast(`Kategori "${payload.name}" ditambahkan.`);
      }
      setShowModal(false);
      await loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan kategori.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteCategory(deleteTarget.id);
      showToast(`Kategori "${deleteTarget.name}" dihapus.`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus kategori.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Kategori"
      subtitle="Atur pengelompokan dan urutan kategori menu"
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3.5 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Tambah Kategori
        </button>
      }
    >
      <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
              <tr>
                <th className="px-4 py-3 font-semibold w-20">Urutan</th>
                <th className="px-4 py-3 font-semibold">Nama Kategori</th>
                <th className="px-4 py-3 font-semibold">Deskripsi</th>
                <th className="px-4 py-3 font-semibold text-right">Jumlah Produk</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Memuat kategori...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#817B72]">
                    Belum ada kategori.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#FAF8F3]">
                    <td className="px-4 py-3 font-bold tabular-nums text-[#817B72]">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#29251F]">{cat.name}</td>
                    <td className="px-4 py-3 text-[#57514A]">{cat.description || '-'}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {cat.productCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      {cat.isActive ? (
                        <span className="inline-flex rounded px-2 py-0.5 text-xs font-semibold bg-[#EAF3ED] text-[#39734A] border border-[#C6DEC9]">
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex rounded px-2 py-0.5 text-xs font-semibold bg-[#EFEAE0] text-[#817B72] border border-[#D8D0C1]">
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="p-1.5 rounded text-[#57514A] hover:text-[#29251F] hover:bg-[#EFEAE0]"
                        title="Edit kategori"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1.5 rounded text-[#57514A] hover:text-[#B64036] hover:bg-[#FBECEB] ml-1"
                        title="Hapus kategori"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
              <h2 className="font-bold text-base text-[#29251F]">
                {editing ? 'Edit Kategori' : 'Tambah Kategori'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#817B72] hover:text-[#29251F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Kategori *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Makanan Berat"
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Deskripsi</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsi singkat kategori..."
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Urutan Tampil</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#8B3A2B]"
                />
                <span className="text-sm font-medium">Aktifkan kategori</span>
              </label>

              <div className="pt-3 border-t border-[#EFEAE0] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-md border border-[#D8D0C1] px-4 py-2 text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-4 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Kategori?"
        description={`Kategori "${deleteTarget?.name}" akan dihapus permanen. Pastikan tidak ada produk yang masih menggunakan kategori ini.`}
        confirmLabel="Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}

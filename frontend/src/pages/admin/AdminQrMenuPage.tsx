import { useEffect, useMemo, useState } from 'react';
import { Printer, QrCode, RotateCcw, Clock, MapPin } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Category, StoreSettings } from '../../types';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { QrCodeBox } from '../../components/common/QrCodeBox';
import { TocLogo } from '../../components/common/TocLogo';
import { useToast } from '../../context/ToastContext';

export function AdminQrMenuPage() {
  const { showToast } = useToast();
  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002';

  const [baseUrl, setBaseUrl] = useState(defaultOrigin);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [tableLabel, setTableLabel] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [store, setStore] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getCategories(), adminApi.getSettings()])
      .then(([cats, settingsRes]) => {
        setCategories(cats.filter((c) => c.isActive !== false));
        setStore(settingsRes.store);
      })
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Gagal memuat data warung.', 'error');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const menuUrl = useMemo(() => {
    const cleanBase = baseUrl.trim().replace(/\/+$/, '') || defaultOrigin;
    if (selectedCategoryId) {
      return `${cleanBase}/?category=${encodeURIComponent(selectedCategoryId)}`;
    }
    return `${cleanBase}/`;
  }, [baseUrl, defaultOrigin, selectedCategoryId]);

  const filename = useMemo(() => {
    const slugParts = ['qr-menu-warung-toc'];
    if (selectedCategory) {
      slugParts.push(selectedCategory.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    }
    if (tableLabel.trim()) {
      slugParts.push(tableLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    }
    return `${slugParts.join('-')}.png`;
  }, [selectedCategory, tableLabel]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout
      title="QR Code Menu"
      subtitle="Generate, unduh, dan cetak QR Code agar pelanggan dapat langsung mengakses katalog menu"
      actions={
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3.5 py-2 text-sm font-semibold transition-colors print:hidden"
        >
          <Printer className="h-4 w-4" />
          Cetak Poster QR
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Configuration Panel (hidden when printing) */}
        <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-lg p-5 space-y-4 print:hidden">
          <div className="flex items-center gap-2 pb-3 border-b border-[#EFEAE0]">
            <QrCode className="h-4 w-4 text-[#8B3A2B]" />
            <h2 className="font-bold text-base text-[#29251F]">Pengaturan QR Menu</h2>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="baseUrl" className="block text-sm font-semibold text-[#29251F]">
                URL Web Warung TOC
              </label>
              {baseUrl !== defaultOrigin && (
                <button
                  type="button"
                  onClick={() => setBaseUrl(defaultOrigin)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8B3A2B] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset otomatis
                </button>
              )}
            </div>
            <input
              id="baseUrl"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://toc.domainanda.com"
              className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#8B3A2B]"
            />
            <p className="text-xs text-[#817B72] mt-1">
              Otomatis mengikuti alamat domain saat ini. Ubah jika ingin membuat QR untuk domain publik tertentu.
            </p>
          </div>

          <div>
            <label htmlFor="qrCategory" className="block text-sm font-semibold text-[#29251F] mb-1">
              Target Halaman Menu
            </label>
            <select
              id="qrCategory"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full rounded-md border border-[#D8D0C1] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
            >
              <option value="">Semua Menu (Halaman Utama)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  Kategori: {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tableLabel" className="block text-sm font-semibold text-[#29251F] mb-1">
              Label Meja / Lokasi (Opsional)
            </label>
            <input
              id="tableLabel"
              type="text"
              maxLength={40}
              value={tableLabel}
              onChange={(e) => setTableLabel(e.target.value)}
              placeholder="Contoh: Meja 01 / Konter Kasir"
              className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
            />
            <p className="text-xs text-[#817B72] mt-1">
              Ditampilkan pada kartu/poster cetak sebagai penanda posisi QR.
            </p>
          </div>

          <div className="rounded-md bg-[#FAF8F3] border border-[#E5DFD3] p-3.5 text-xs text-[#57514A] space-y-1.5">
            <div className="font-semibold text-[#29251F]">Tips Penggunaan di Warung</div>
            <ul className="list-disc pl-4 space-y-1">
              <li>Klik <strong>Cetak Poster QR</strong> untuk langsung mencetak kartu siap tempel di meja atau kasir.</li>
              <li>Klik <strong>Simpan PNG</strong> atau <strong>SVG</strong> jika ingin dimasukkan ke desain banner/menu cetak.</li>
              <li>Pelanggan cukup arahkan kamera HP untuk langsung membuka menu dan memesan tanpa login.</li>
            </ul>
          </div>
        </div>

        {/* Printable Poster Preview */}
        <div className="lg:col-span-3 flex justify-center">
          <div
            id="printable-qr-poster"
            className="w-full max-w-md bg-white border-2 border-[#8B3A2B] rounded-lg overflow-hidden"
          >
            {/* Top Brand Header */}
            <div className="bg-[#8B3A2B] text-[#F7F4ED] px-6 py-5 text-center">
              <div className="flex justify-center mb-2.5">
                <TocLogo size="md" />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">
                {store?.storeName || 'Warung TOC'}
              </h2>
              <p className="text-xs text-[#F7F4ED]/85 mt-1">
                {store?.tagline || 'Masakan Rumahan Hangat & Minuman Segar'}
              </p>
              {tableLabel.trim() && (
                <div className="mt-3 inline-block rounded px-3 py-1 text-xs font-bold uppercase tracking-wider bg-[#E7B85B] text-[#29251F]">
                  {tableLabel.trim()}
                </div>
              )}
            </div>

            {/* QR Section */}
            <div className="p-6 text-center space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#8B3A2B]">
                  {selectedCategory ? `Menu ${selectedCategory.name}` : 'Scan Untuk Pesan'}
                </div>
                <p className="text-sm text-[#57514A] mt-1">
                  Arahkan kamera HP ke QR Code di bawah untuk melihat daftar menu &amp; memesan langsung tanpa login.
                </p>
              </div>

              {loading ? (
                <div className="h-[240px] flex items-center justify-center text-sm text-[#817B72]">
                  Menyiapkan QR Code...
                </div>
              ) : (
                <QrCodeBox
                  value={menuUrl}
                  size={220}
                  filename={filename}
                  showUrl
                  showActions
                  className="bg-[#FAF8F3]"
                />
              )}

              {/* Store Operational Info Footer */}
              <div className="pt-3 border-t border-[#EFEAE0] text-xs text-[#6E675E] space-y-1">
                {store?.openingHours && (
                  <div className="flex items-center justify-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#8B3A2B]" />
                    <span>{store.openingHours}</span>
                  </div>
                )}
                {store?.address && (
                  <div className="flex items-center justify-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#8B3A2B]" />
                    <span>{store.address}</span>
                  </div>
                )}
                <div className="pt-1.5 text-[11px] font-semibold text-[#8B3A2B]">
                  Warung TOC &middot; by bintang ganteng
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

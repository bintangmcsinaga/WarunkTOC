import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Search, X } from 'lucide-react';
import { publicApi } from '../../api/client';
import type { Category, Product, StoreSettings } from '../../types';
import { useCart } from '../../context/CartContext';
import { CustomerLayout } from '../../components/customer/CustomerLayout';
import { ProductCard } from '../../components/customer/ProductCard';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => searchParams.get('category') || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { syncWithProducts } = useCart();

  useEffect(() => {
    const paramCat = searchParams.get('category') || '';
    setSelectedCategory(paramCat);
  }, [searchParams]);

  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    if (catId) {
      setSearchParams({ category: catId }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      publicApi.getCategories(),
      publicApi.getProducts(),
      publicApi.getSettings(),
    ])
      .then(([cats, prods, store]) => {
        if (!active) return;
        setCategories(cats);
        setProducts(prods);
        setSettings(store);
        syncWithProducts(prods);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat menu Warung TOC.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredProducts = products.filter((p) => {
    if (selectedCategory && p.categoryId !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const storeClosed = settings ? !settings.isAcceptingOrders : false;

  return (
    <CustomerLayout>
      {/* Compact Editorial Hero */}
      <section className="bg-[#FFFFFF] border-b border-[#E5DFD3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8B3A2B] mb-2">
                <span className="h-2 w-2 rounded-full bg-[#E7B85B]" />
                {settings?.storeName || 'Warung TOC'} — Pesan Langsung
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#29251F] leading-tight">
                {settings?.tagline || 'Masakan Rumahan Hangat & Minuman Segar'}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#6E675E] leading-relaxed">
                {settings?.description ||
                  'Pilih menu favorit Anda, tulis nama pemesan tanpa perlu login, dan pesanan segera kami siapkan.'}
              </p>
            </div>

            <div className="flex flex-col gap-1.5 text-xs sm:text-sm text-[#57514A] bg-[#FAF8F3] border border-[#E5DFD3] rounded-md px-4 py-3 shrink-0">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#8B3A2B] shrink-0" />
                <span>{settings?.openingHours || 'Setiap Hari, 08:00 – 21:00 WIB'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#8B3A2B] shrink-0" />
                <span>{settings?.address || 'Jl. Melati No. 18, Kecamatan Kota'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {/* Category Filter & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectCategory('')}
              className={`shrink-0 rounded-md px-3.5 py-2 text-sm font-semibold border transition-colors ${
                selectedCategory === ''
                  ? 'bg-[#8B3A2B] text-white border-[#8B3A2B]'
                  : 'bg-white text-[#57514A] border-[#E5DFD3] hover:border-[#CFC4B2] hover:text-[#29251F]'
              }`}
            >
              Semua Menu
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`shrink-0 rounded-md px-3.5 py-2 text-sm font-semibold border transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#8B3A2B] text-white border-[#8B3A2B]'
                    : 'bg-white text-[#57514A] border-[#E5DFD3] hover:border-[#CFC4B2] hover:text-[#29251F]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="h-4 w-4 text-[#817B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              className="w-full rounded-md bg-white border border-[#D8D0C1] pl-9 pr-8 py-2 text-sm text-[#29251F] placeholder:text-[#9A9389] focus:outline-none focus:border-[#8B3A2B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#817B72] hover:text-[#29251F]"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* States */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EFEAE0]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 bg-[#EFEAE0] rounded" />
                  <div className="h-5 w-3/4 bg-[#EFEAE0] rounded" />
                  <div className="h-4 w-1/3 bg-[#EFEAE0] rounded" />
                  <div className="h-9 w-full bg-[#EFEAE0] rounded mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-[#EBC7C4] rounded-lg p-6 text-center">
            <p className="font-semibold text-[#B64036]">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 rounded-md bg-[#8B3A2B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#702D21]"
            >
              Muat Ulang
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-10 text-center">
            <p className="font-semibold text-[#29251F]">Menu tidak ditemukan</p>
            <p className="text-sm text-[#817B72] mt-1">
              Coba pilih kategori lain atau ubah kata kunci pencarian Anda.
            </p>
            {(selectedCategory || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  handleSelectCategory('');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-md border border-[#D8D0C1] bg-[#FAF8F3] px-4 py-2 text-sm font-medium text-[#29251F] hover:bg-[#EFEAE0]"
              >
                Tampilkan Semua Menu
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} storeClosed={storeClosed} />
            ))}
          </div>
        )}
      </section>
    </CustomerLayout>
  );
}

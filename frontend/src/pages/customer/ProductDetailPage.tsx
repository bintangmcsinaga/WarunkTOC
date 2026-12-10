import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { publicApi } from '../../api/client';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, resolveImageUrl } from '../../utils/format';
import { CustomerLayout } from '../../components/customer/CustomerLayout';
import { StockBadge } from '../../components/common/StockBadge';
import { ProductPlaceholder } from '../../components/common/ProductPlaceholder';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem, getItemQuantity, openDrawer } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    publicApi
      .getProductDetail(id)
      .then((data) => {
        setProduct(data);
        setQty(1);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Produk tidak ditemukan.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const inCartQty = product ? getItemQuantity(product.id) : 0;
  const maxAddable = product ? Math.max(0, product.stock - inCartQty) : 0;

  const handleAddToCart = () => {
    if (!product) return;
    const res = addItem(product, qty);
    if (!res.ok && res.message) {
      showToast(res.message, 'error');
      return;
    }
    showToast(`${product.name} (${qty}x) ditambahkan ke keranjang.`);
    setQty(1);
  };

  return (
    <CustomerLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57514A] hover:text-[#8B3A2B] mb-5"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Menu
        </Link>

        {loading ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-6 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="aspect-[4/3] bg-[#EFEAE0] rounded-md" />
              <div className="space-y-3">
                <div className="h-4 w-24 bg-[#EFEAE0] rounded" />
                <div className="h-7 w-3/4 bg-[#EFEAE0] rounded" />
                <div className="h-6 w-32 bg-[#EFEAE0] rounded" />
                <div className="h-20 w-full bg-[#EFEAE0] rounded" />
              </div>
            </div>
          </div>
        ) : error || !product ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8 text-center">
            <p className="font-semibold text-[#B64036]">{error || 'Produk tidak ditemukan.'}</p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-md bg-[#8B3A2B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#702D21]"
            >
              Lihat Daftar Menu
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="aspect-[4/3] md:aspect-auto bg-[#EFEAE0] border-b md:border-b-0 md:border-r border-[#E5DFD3]">
                {product.image ? (
                  <img
                    src={resolveImageUrl(product.image)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ProductPlaceholder name={product.name} className="w-full h-full min-h-[260px]" />
                )}
              </div>

              <div className="p-6 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#817B72]">
                    {product.categoryName}
                  </span>
                  <StockBadge status={product.stockStatus} stock={product.stock} showCount />
                </div>

                <h1 className="mt-2 text-2xl font-extrabold text-[#29251F]">{product.name}</h1>

                <div className="mt-2 text-2xl font-extrabold text-[#8B3A2B] tabular-nums">
                  {formatRupiah(product.price)}
                </div>

                <p className="mt-4 text-sm text-[#57514A] leading-relaxed flex-1">
                  {product.description || 'Menu rumahan pilihan Warung TOC.'}
                </p>

                {inCartQty > 0 && (
                  <div className="mt-4 text-xs text-[#39734A] bg-[#EAF3ED] border border-[#C6DEC9] rounded px-3 py-2 flex items-center justify-between">
                    <span>Sudah ada {inCartQty} porsi di keranjang Anda.</span>
                    <button
                      type="button"
                      onClick={openDrawer}
                      className="font-semibold underline hover:text-[#295536]"
                    >
                      Lihat Keranjang
                    </button>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-[#EFEAE0] space-y-3">
                  {product.stock <= 0 ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-md py-3 text-sm font-semibold bg-[#EFEAE0] text-[#817B72] cursor-not-allowed"
                    >
                      Stok Habis — Tidak Dapat Dipesan
                    </button>
                  ) : maxAddable <= 0 ? (
                    <button
                      type="button"
                      onClick={openDrawer}
                      className="w-full rounded-md py-3 text-sm font-semibold bg-[#E7B85B] text-[#29251F] hover:bg-[#DAA94A]"
                    >
                      Stok Maksimal Sudah di Keranjang — Buka Keranjang
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#57514A]">Jumlah Pesanan</span>
                        <div className="inline-flex items-center rounded-md border border-[#D8D0C1] bg-[#FAF8F3]">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="p-2 text-[#29251F] hover:bg-[#EFEAE0]"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[40px] text-center text-sm font-bold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.min(maxAddable, q + 1))}
                            disabled={qty >= maxAddable}
                            className="p-2 text-[#29251F] hover:bg-[#EFEAE0] disabled:opacity-40"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-md py-3 px-4 text-sm font-semibold bg-[#8B3A2B] hover:bg-[#702D21] text-white transition-colors"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        Tambah ke Keranjang — {formatRupiah(product.price * qty)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { publicApi } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, resolveImageUrl } from '../../utils/format';
import { CustomerLayout } from '../../components/customer/CustomerLayout';
import { ProductPlaceholder } from '../../components/common/ProductPlaceholder';

export function CartPage() {
  const { items, totalItems, totalPrice, updateQuantity, removeItem, clearCart, syncWithProducts } =
    useCart();
  const { showToast } = useToast();

  // Always sync latest backend prices & stock when opening Cart page
  useEffect(() => {
    publicApi
      .getProducts()
      .then((prods) => syncWithProducts(prods))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CustomerLayout hideMobileCartBar>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57514A] hover:text-[#8B3A2B] mb-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Menu
            </Link>
            <h1 className="text-2xl font-extrabold text-[#29251F]">Keranjang Pesanan</h1>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-[#B64036] hover:underline"
            >
              Kosongkan Keranjang
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-12 text-center">
            <ShoppingBag className="h-10 w-10 text-[#C9C0B1] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#29251F]">Keranjang Anda masih kosong</h2>
            <p className="text-sm text-[#817B72] mt-1">
              Silakan pilih makanan atau minuman yang tersedia di katalog Warung TOC.
            </p>
            <Link
              to="/"
              className="mt-5 inline-block rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              Lihat Daftar Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Items List */}
            <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
              <ul className="divide-y divide-[#EFEAE0]">
                {items.map((item) => {
                  const img = resolveImageUrl(item.image);
                  return (
                    <li key={item.productId} className="p-4 sm:p-5 flex gap-4">
                      <Link
                        to={`/product/${item.productId}`}
                        className="h-20 w-20 rounded-md overflow-hidden border border-[#E5DFD3] shrink-0"
                      >
                        {img ? (
                          <img src={img} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <ProductPlaceholder name={item.name} className="h-full w-full" />
                        )}
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/product/${item.productId}`}
                              className="font-bold text-base text-[#29251F] hover:text-[#8B3A2B]"
                            >
                              {item.name}
                            </Link>
                            <div className="text-sm text-[#817B72] tabular-nums">
                              {formatRupiah(item.price)} &middot; Stok tersedia: {item.stock}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="p-1.5 rounded text-[#817B72] hover:text-[#B64036] hover:bg-[#FBECEB]"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-4">
                          <div className="inline-flex items-center rounded-md border border-[#D8D0C1] bg-[#FAF8F3]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="p-1.5 text-[#29251F] hover:bg-[#EFEAE0]"
                              aria-label="Kurangi"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="min-w-[34px] text-center text-sm font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateQuantity(item.productId, item.quantity + 1);
                                if (!res.ok && res.message) showToast(res.message, 'error');
                              }}
                              disabled={item.quantity >= item.stock}
                              className="p-1.5 text-[#29251F] hover:bg-[#EFEAE0] disabled:opacity-40"
                              aria-label="Tambah"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="text-base font-extrabold text-[#29251F] tabular-nums">
                            {formatRupiah(item.price * item.quantity)}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Summary Panel */}
            <div className="bg-white border border-[#E5DFD3] rounded-lg p-5 space-y-4">
              <h2 className="font-bold text-base text-[#29251F] pb-3 border-b border-[#EFEAE0]">
                Ringkasan Pesanan
              </h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#57514A]">
                  <span>Total Item</span>
                  <span className="font-semibold text-[#29251F] tabular-nums">{totalItems} item</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-[#EFEAE0]">
                  <span className="font-semibold text-[#29251F]">Total Harga</span>
                  <span className="text-xl font-extrabold text-[#8B3A2B] tabular-nums">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#817B72] leading-relaxed">
                Harga dan ketersediaan stok akan diverifikasi ulang secara otomatis saat pesanan dikirim.
              </p>

              <Link
                to="/checkout"
                className="block w-full text-center rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white py-3 px-4 text-sm font-semibold transition-colors"
              >
                Lanjut ke Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

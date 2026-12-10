import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, resolveImageUrl } from '../../utils/format';
import { ProductPlaceholder } from '../common/ProductPlaceholder';

export function CartDrawer() {
  const { items, totalItems, totalPrice, isDrawerOpen, closeDrawer, updateQuantity, removeItem } =
    useCart();
  const { showToast } = useToast();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-[#FFFFFF] h-full flex flex-col border-l border-[#E5DFD3]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DFD3]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#8B3A2B]" />
            <h2 className="font-bold text-base text-[#29251F]">
              Keranjang ({totalItems})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="p-1.5 rounded text-[#817B72] hover:text-[#29251F] hover:bg-[#F7F4ED]"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-[#C9C0B1] mx-auto mb-3" />
              <p className="font-semibold text-[#29251F]">Keranjang masih kosong</p>
              <p className="text-sm text-[#817B72] mt-1">
                Pilih makanan atau minuman dari daftar menu untuk mulai memesan.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAE0]">
              {items.map((item) => {
                const img = resolveImageUrl(item.image);
                return (
                  <li key={item.productId} className="py-3.5 flex gap-3">
                    <div className="h-16 w-16 rounded-md overflow-hidden border border-[#E5DFD3] shrink-0">
                      {img ? (
                        <img src={img} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <ProductPlaceholder name={item.name} className="h-full w-full" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#29251F] truncate">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="text-[#817B72] hover:text-[#B64036] p-0.5"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-xs text-[#817B72] mt-0.5 tabular-nums">
                        {formatRupiah(item.price)} / item
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded border border-[#D8D0C1] bg-[#FAF8F3]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="p-1 text-[#29251F] hover:bg-[#EFEAE0]"
                            aria-label="Kurangi"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[28px] text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = updateQuantity(item.productId, item.quantity + 1);
                              if (!res.ok && res.message) showToast(res.message, 'error');
                            }}
                            disabled={item.quantity >= item.stock}
                            className="p-1 text-[#29251F] hover:bg-[#EFEAE0] disabled:opacity-40"
                            aria-label="Tambah"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-sm font-bold text-[#29251F] tabular-nums">
                          {formatRupiah(item.price * item.quantity)}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E5DFD3] bg-[#FAF8F3] px-5 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#57514A]">Total ({totalItems} item)</span>
              <span className="text-lg font-extrabold text-[#8B3A2B] tabular-nums">
                {formatRupiah(totalPrice)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="text-center rounded-md py-2.5 px-3 text-sm font-semibold border border-[#D8D0C1] bg-white text-[#29251F] hover:bg-[#F7F4ED] transition-colors"
              >
                Lihat Keranjang
              </Link>
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="text-center rounded-md py-2.5 px-3 text-sm font-semibold bg-[#8B3A2B] hover:bg-[#702D21] text-white transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ApiError, publicApi } from '../../api/client';
import { useCart } from '../../context/CartContext';
import { formatRupiah } from '../../utils/format';
import { CustomerLayout } from '../../components/customer/CustomerLayout';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `toc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutPage() {
  const { items, totalItems, totalPrice, clearCart, syncWithProducts } = useCart();
  const navigate = useNavigate();
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  // Keep prices & stock synced before submitting
  useEffect(() => {
    publicApi
      .getProducts()
      .then((prods) => syncWithProducts(prods))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset idempotency key if cart items change
  useEffect(() => {
    idempotencyKeyRef.current = createIdempotencyKey();
  }, [items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = customerName.trim();
    if (!trimmedName) {
      setError('Mohon masukkan nama pemesan terlebih dahulu.');
      return;
    }

    if (items.length === 0) {
      setError('Keranjang Anda masih kosong.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await publicApi.createOrder({
        customerName: trimmedName,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        idempotencyKey: idempotencyKeyRef.current,
      });

      clearCart();
      navigate(`/order-confirmation/${encodeURIComponent(order.orderNumber)}`, {
        state: { order },
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code === 'INSUFFICIENT_STOCK' || err.code === 'PRODUCT_UNAVAILABLE') {
          // Refresh catalog so cart reflects latest stock
          publicApi
            .getProducts()
            .then((prods) => syncWithProducts(prods))
            .catch(() => undefined);
          idempotencyKeyRef.current = createIdempotencyKey();
        }
      } else {
        setError('Gagal mengirim pesanan. Silakan periksa koneksi Anda dan coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <CustomerLayout hideMobileCartBar>
        <div className="max-w-xl mx-auto px-4 py-14 text-center">
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8">
            <h1 className="text-xl font-bold text-[#29251F]">Tidak ada item untuk dipesan</h1>
            <p className="text-sm text-[#817B72] mt-2">
              Tambahkan produk ke keranjang terlebih dahulu sebelum melakukan checkout.
            </p>
            <Link
              to="/"
              className="mt-5 inline-block rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2.5 text-sm font-semibold"
            >
              Kembali ke Menu
            </Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout hideMobileCartBar>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57514A] hover:text-[#8B3A2B] mb-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Keranjang
        </Link>
        <h1 className="text-2xl font-extrabold text-[#29251F] mb-6">Konfirmasi Pesanan</h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-3 bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="font-bold text-base text-[#29251F]">Identitas Pemesan</h2>
              <p className="text-xs text-[#817B72] mt-1">
                Tidak perlu akun, email, atau nomor telepon. Cukup masukkan nama Anda agar pesanan mudah dipanggil.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-md bg-[#FBECEB] border border-[#EBC7C4] p-3.5 text-sm text-[#B64036]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="customerName"
                className="block text-sm font-semibold text-[#29251F] mb-1.5"
              >
                Nama Pemesan <span className="text-[#B64036]">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                required
                maxLength={100}
                autoFocus
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Bintang"
                className="w-full rounded-md border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#29251F] placeholder:text-[#9A9389] focus:outline-none focus:border-[#8B3A2B]"
              />
            </div>

            <div className="rounded-md bg-[#FAF8F3] border border-[#E5DFD3] p-3.5 text-xs text-[#57514A] space-y-1">
              <div className="font-semibold text-[#29251F] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#39734A]" />
                Pesanan langsung diteruskan ke Warung TOC
              </div>
              <p>
                Setelah menekan tombol di bawah, Anda akan menerima nomor pesanan resmi sebagai referensi pengambilan.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#8B3A2B] hover:bg-[#702D21] disabled:opacity-60 text-white py-3 px-4 text-sm font-bold transition-colors"
            >
              {submitting
                ? 'Memproses Pesanan...'
                : `Buat Pesanan — ${formatRupiah(totalPrice)}`}
            </button>
          </form>

          {/* Order Summary */}
          <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-lg p-5">
            <h2 className="font-bold text-base text-[#29251F] pb-3 border-b border-[#EFEAE0]">
              Daftar Pesanan ({totalItems} item)
            </h2>

            <ul className="divide-y divide-[#EFEAE0] my-2">
              {items.map((item) => (
                <li key={item.productId} className="py-2.5 flex justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-[#29251F] truncate">{item.name}</div>
                    <div className="text-xs text-[#817B72] tabular-nums">
                      {item.quantity} x {formatRupiah(item.price)}
                    </div>
                  </div>
                  <div className="font-semibold text-[#29251F] tabular-nums shrink-0">
                    {formatRupiah(item.price * item.quantity)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-[#E5DFD3] flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#29251F]">Total Pembayaran</span>
              <span className="text-lg font-extrabold text-[#8B3A2B] tabular-nums">
                {formatRupiah(totalPrice)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}

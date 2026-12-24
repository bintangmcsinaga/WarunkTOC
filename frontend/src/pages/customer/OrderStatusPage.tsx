import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RefreshCw, Search, QrCode } from 'lucide-react';
import { publicApi } from '../../api/client';
import type { OrderStatus, PublicOrder } from '../../types';
import { formatDateTimeWIB, formatRupiah } from '../../utils/format';
import { CustomerLayout } from '../../components/customer/CustomerLayout';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { QrCodeBox } from '../../components/common/QrCodeBox';

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'Menunggu' },
  { key: 'confirmed', label: 'Dikonfirmasi' },
  { key: 'processing', label: 'Diproses' },
  { key: 'completed', label: 'Selesai' },
];

export function OrderStatusPage() {
  const { orderNumber: paramOrderNumber } = useParams<{ orderNumber?: string }>();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(paramOrderNumber || '');
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showQr, setShowQr] = useState(false);

  const fetchOrder = async (code: string) => {
    const cleaned = code.trim().replace(/^#/, '').toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    try {
      const data = await publicApi.getOrderStatus(cleaned);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Pesanan tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramOrderNumber) {
      setInputCode(paramOrderNumber);
      void fetchOrder(paramOrderNumber);
    }
  }, [paramOrderNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().replace(/^#/, '').toUpperCase();
    if (!cleaned) return;
    navigate(`/order-status/${encodeURIComponent(cleaned)}`);
  };

  const currentStepIndex = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;

  const orderStatusUrl = order
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/order-status/${encodeURIComponent(order.orderNumber)}`
    : '';

  return (
    <CustomerLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 pb-24">
        <h1 className="text-2xl font-extrabold text-[#29251F]">Cek Status Pesanan</h1>
        <p className="text-sm text-[#817B72] mt-1">
          Masukkan nomor pesanan Anda (contoh: <span className="font-mono text-[#29251F]">TOC-20261210-001</span>) untuk melihat perkembangan pesanan.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#817B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Masukkan nomor pesanan..."
              className="w-full rounded-md bg-white border border-[#D8D0C1] pl-9 pr-3 py-2.5 text-sm text-[#29251F] focus:outline-none focus:border-[#8B3A2B]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? 'Mencari...' : 'Cek'}
          </button>
        </form>

        {error && (
          <div className="mt-5 rounded-lg bg-[#FBECEB] border border-[#EBC7C4] p-4 text-sm text-[#B64036]">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-6 bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="px-5 py-4 bg-[#FAF8F3] border-b border-[#E5DFD3] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#817B72]">Nomor Pesanan</div>
                <div className="text-lg font-extrabold text-[#8B3A2B] tabular-nums">
                  #{order.orderNumber}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={order.status} />
                <button
                  type="button"
                  onClick={() => fetchOrder(order.orderNumber)}
                  disabled={loading}
                  className="p-2 rounded border border-[#D8D0C1] bg-white text-[#57514A] hover:text-[#29251F]"
                  title="Segarkan status"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Progress Bar (hidden if cancelled) */}
            {order.status !== 'cancelled' ? (
              <div className="px-5 py-5 border-b border-[#EFEAE0]">
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const reached = idx <= currentStepIndex;
                    return (
                      <div key={step.key} className="text-center">
                        <div
                          className={`h-2 rounded-full mb-2 ${
                            reached ? 'bg-[#39734A]' : 'bg-[#E5DFD3]'
                          }`}
                        />
                        <div
                          className={`text-xs font-semibold ${
                            reached ? 'text-[#29251F]' : 'text-[#9A9389]'
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="px-5 py-3.5 bg-[#FBECEB] border-b border-[#EBC7C4] text-sm text-[#B64036]">
                Pesanan ini telah dibatalkan. Silakan hubungi kasir Warung TOC jika ada pertanyaan.
              </div>
            )}

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-[#817B72]">Pemesan</div>
                  <div className="font-bold text-[#29251F]">{order.customerName}</div>
                </div>
                <div>
                  <div className="text-xs text-[#817B72]">Waktu Pesan</div>
                  <div className="font-medium text-[#29251F]">
                    {formatDateTimeWIB(order.createdAt)}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#EFEAE0] pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#817B72] mb-2">
                  Daftar Pesanan
                </div>
                <ul className="divide-y divide-[#EFEAE0]">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="py-2 flex justify-between text-sm">
                      <span>
                        <span className="font-medium text-[#29251F]">{item.productName}</span>
                        <span className="text-[#817B72] ml-2">x{item.quantity}</span>
                      </span>
                      <span className="font-semibold text-[#29251F] tabular-nums">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 pt-3 border-t border-[#E5DFD3] flex justify-between items-baseline">
                  <span className="font-bold text-[#29251F]">Total</span>
                  <span className="text-lg font-extrabold text-[#8B3A2B] tabular-nums">
                    {formatRupiah(order.totalPrice)}
                  </span>
                </div>
              </div>

              {/* Order QR Toggle / Box */}
              <div className="pt-3 border-t border-[#EFEAE0]">
                <button
                  type="button"
                  onClick={() => setShowQr((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B3A2B] hover:underline"
                >
                  <QrCode className="h-4 w-4" />
                  {showQr ? 'Sembunyikan QR Code Pesanan' : 'Tampilkan QR Code Pesanan'}
                </button>

                {showQr && (
                  <div className="mt-3">
                    <QrCodeBox
                      value={orderStatusUrl}
                      size={168}
                      filename={`qr-pesanan-${order.orderNumber}.png`}
                      title={`QR Pesanan #${order.orderNumber}`}
                      subtitle="Scan QR ini untuk langsung membuka status pesanan."
                      compact
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link to="/" className="text-sm font-semibold text-[#8B3A2B] hover:underline">
            &larr; Kembali ke Daftar Menu
          </Link>
        </div>
      </div>
    </CustomerLayout>
  );
}

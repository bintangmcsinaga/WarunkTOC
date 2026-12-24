import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Clipboard, Check, ArrowRight } from 'lucide-react';
import { publicApi } from '../../api/client';
import type { PublicOrder } from '../../types';
import { formatDateTimeWIB, formatRupiah } from '../../utils/format';
import { CustomerLayout } from '../../components/customer/CustomerLayout';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { QrCodeBox } from '../../components/common/QrCodeBox';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const stateOrder = (location.state as { order?: PublicOrder } | null)?.order || null;

  const [order, setOrder] = useState<PublicOrder | null>(stateOrder);
  const [loading, setLoading] = useState(!stateOrder);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!orderNumber) return;
    if (stateOrder && stateOrder.orderNumber === orderNumber) {
      setOrder(stateOrder);
      setLoading(false);
      return;
    }

    setLoading(true);
    publicApi
      .getOrderStatus(orderNumber)
      .then(setOrder)
      .catch((err) => setError(err instanceof Error ? err.message : 'Pesanan tidak ditemukan.'))
      .finally(() => setLoading(false));
  }, [orderNumber, stateOrder]);

  const handleCopy = () => {
    if (!order) return;
    navigator.clipboard?.writeText(`#${order.orderNumber}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const orderStatusUrl = order
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/order-status/${encodeURIComponent(order.orderNumber)}`
    : '';

  return (
    <CustomerLayout hideMobileCartBar>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {loading ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8 text-center text-sm text-[#817B72]">
            Memuat detail pesanan...
          </div>
        ) : error || !order ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8 text-center">
            <p className="font-semibold text-[#B64036]">{error || 'Pesanan tidak ditemukan.'}</p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-md bg-[#8B3A2B] text-white px-5 py-2.5 text-sm font-semibold"
            >
              Kembali ke Menu
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            {/* Top Confirmation Header */}
            <div className="bg-[#EAF3ED] border-b border-[#C6DEC9] px-6 py-6 text-center">
              <CheckCircle2 className="h-10 w-10 text-[#39734A] mx-auto mb-2.5" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#29251F]">
                Pesanan Berhasil Dibuat!
              </h1>
              <p className="text-sm text-[#4D5D51] mt-1">
                Simpan nomor pesanan Anda sebagai referensi saat mengambil pesanan di Warung TOC.
              </p>
            </div>

            {/* Order Details */}
            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md bg-[#FAF8F3] border border-[#E5DFD3] px-4 py-3.5">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#817B72] font-semibold">
                    Nomor Pesanan
                  </div>
                  <div className="text-xl font-extrabold text-[#8B3A2B] tabular-nums">
                    #{order.orderNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D8D0C1] bg-white px-3 py-2 text-xs font-semibold text-[#29251F] hover:bg-[#F7F4ED]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#39734A]" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Clipboard className="h-3.5 w-3.5" />
                      Salin Nomor
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm border-b border-[#EFEAE0] pb-4">
                <div>
                  <div className="text-xs text-[#817B72]">Nama Pemesan</div>
                  <div className="font-bold text-[#29251F] mt-0.5">{order.customerName}</div>
                </div>
                <div>
                  <div className="text-xs text-[#817B72]">Waktu Pemesanan</div>
                  <div className="font-medium text-[#29251F] mt-0.5">
                    {formatDateTimeWIB(order.createdAt)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#817B72] mb-1">Status</div>
                  <OrderStatusBadge status={order.status} />
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#29251F] mb-2.5">Rincian Menu</h2>
                <ul className="divide-y divide-[#EFEAE0]">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="py-2.5 flex justify-between gap-3 text-sm">
                      <div>
                        <span className="font-medium text-[#29251F]">{item.productName}</span>
                        <span className="text-[#817B72] ml-2 tabular-nums">
                          x{item.quantity} ({formatRupiah(item.price)})
                        </span>
                      </div>
                      <span className="font-semibold text-[#29251F] tabular-nums">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 pt-3 border-t border-[#E5DFD3] flex justify-between items-baseline">
                  <span className="font-bold text-[#29251F]">Total Harga</span>
                  <span className="text-xl font-extrabold text-[#8B3A2B] tabular-nums">
                    {formatRupiah(order.totalPrice)}
                  </span>
                </div>
              </div>

              {/* Order Access QR Code */}
              <QrCodeBox
                value={orderStatusUrl}
                size={180}
                filename={`qr-pesanan-${order.orderNumber}.png`}
                title="QR Code Akses Pesanan Anda"
                subtitle="Scan atau simpan QR ini untuk memantau perkembangan pesanan Anda kapan saja tanpa perlu mengetik nomor pesanan."
              />

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <Link
                  to={`/order-status/${encodeURIComponent(order.orderNumber)}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white py-2.5 px-4 text-sm font-semibold transition-colors"
                >
                  Pantau Status Pesanan
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/"
                  className="flex-1 text-center rounded-md border border-[#D8D0C1] bg-white hover:bg-[#F7F4ED] text-[#29251F] py-2.5 px-4 text-sm font-semibold transition-colors"
                >
                  Pesan Lagi
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ClipboardList, Clock, MapPin } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { publicApi } from '../../api/client';
import type { StoreSettings } from '../../types';
import { formatRupiah } from '../../utils/format';
import { CartDrawer } from './CartDrawer';
import { TocLogo } from '../common/TocLogo';

interface CustomerLayoutProps {
  children: React.ReactNode;
  hideMobileCartBar?: boolean;
}

export function CustomerLayout({ children, hideMobileCartBar = false }: CustomerLayoutProps) {
  const { totalItems, totalPrice, openDrawer } = useCart();
  const location = useLocation();
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  useEffect(() => {
    publicApi
      .getSettings()
      .then(setSettings)
      .catch(() => undefined);
  }, []);

  const isCartOrCheckout =
    location.pathname.startsWith('/cart') || location.pathname.startsWith('/checkout');

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#29251F]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E5DFD3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <TocLogo size="sm" className="transition-transform duration-200 group-hover:scale-105" />
            <div>
              <div className="font-bold text-base leading-tight text-[#29251F] group-hover:text-[#8B3A2B] transition-colors">
                {settings?.storeName || 'Warung TOC'}
              </div>
              <div className="text-xs text-[#817B72] hidden sm:block">
                Pesan Cepat Tanpa Login
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/order-status"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                location.pathname.startsWith('/order-status')
                  ? 'bg-[#F7F4ED] text-[#8B3A2B]'
                  : 'text-[#57514A] hover:text-[#29251F] hover:bg-[#F7F4ED]'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Cek Pesanan</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-3.5 py-2 text-sm font-semibold transition-colors"
              aria-label="Buka keranjang pesanan"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded bg-[#E7B85B] text-[#29251F] text-xs font-bold tabular-nums">
                {totalItems}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Store Closed or Announcement Banner */}
      {settings && !settings.isAcceptingOrders && (
        <div className="bg-[#B64036] text-white text-sm py-2.5 px-4 text-center font-medium">
          Warung TOC sedang tutup sementara dan belum menerima pesanan baru.
        </div>
      )}
      {settings?.announcement && settings.isAcceptingOrders && (
        <div className="bg-[#FDF5E3] border-b border-[#EED69C] text-[#7A4E0B] text-sm py-2 px-4 text-center">
          {settings.announcement}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer with Operational Info */}
      <footer className="mt-12 bg-[#FFFFFF] border-t border-[#E5DFD3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <TocLogo size="sm" />
                <div>
                  <div className="font-bold text-base text-[#29251F] leading-tight">
                    {settings?.storeName || 'Warung TOC'}
                  </div>
                  <div className="text-[11px] font-medium text-[#8B3A2B]">by bintang ganteng</div>
                </div>
              </div>
              <p className="text-[#817B72] leading-relaxed">
                {settings?.description ||
                  'Masakan rumahan hangat dan minuman segar. Pesan langsung dari web tanpa perlu akun.'}
              </p>
            </div>

            <div className="space-y-2 text-[#57514A]">
              <div className="font-semibold text-[#29251F]">Informasi Operasional</div>
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-[#8B3A2B] shrink-0 mt-0.5" />
                <span>{settings?.openingHours || 'Setiap Hari, 08:00 – 21:00 WIB'}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#8B3A2B] shrink-0 mt-0.5" />
                <span>{settings?.address || 'Jl. Melati No. 18, Kecamatan Kota'}</span>
              </div>
            </div>

            <div className="space-y-2 text-[#57514A]">
              <div className="font-semibold text-[#29251F]">Navigasi</div>
              <div className="flex flex-col gap-1.5">
                <Link to="/" className="hover:text-[#8B3A2B] transition-colors">
                  Daftar Menu
                </Link>
                <Link to="/cart" className="hover:text-[#8B3A2B] transition-colors">
                  Keranjang Pesanan
                </Link>
                <Link to="/order-status" className="hover:text-[#8B3A2B] transition-colors">
                  Cek Status Pesanan
                </Link>
                <Link to="/admin/login" className="text-[#817B72] hover:text-[#29251F] transition-colors">
                  CMS Admin
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EFEAE0] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#817B72]">
            <span>
              &copy; {new Date().getFullYear()} {settings?.storeName || 'Warung TOC'} &middot;{' '}
              <span className="font-semibold text-[#57514A]">by bintang ganteng</span>
            </span>
            <span>{settings?.contactInfo || 'Pembayaran & pengambilan langsung di konter warung'}</span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Cart Bar */}
      {!hideMobileCartBar && !isCartOrCheckout && totalItems > 0 && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] border-t border-[#E5DFD3] px-4 py-3 shadow-[0_-4px_12px_rgba(41,37,31,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#817B72]">{totalItems} item di keranjang</div>
              <div className="text-base font-bold text-[#29251F] tabular-nums">
                {formatRupiah(totalPrice)}
              </div>
            </div>
            <Link
              to="/checkout"
              className="rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              Lanjut Checkout
            </Link>
          </div>
        </div>
      )}

      <CartDrawer />
    </div>
  );
}

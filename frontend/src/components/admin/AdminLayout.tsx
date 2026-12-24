import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Tags,
  Boxes,
  History,
  ReceiptText,
  QrCode,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TocLogo } from '../common/TocLogo';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Pesanan', icon: ReceiptText },
  { to: '/admin/products', label: 'Produk', icon: UtensilsCrossed },
  { to: '/admin/categories', label: 'Kategori', icon: Tags },
  { to: '/admin/stock', label: 'Kelola Stok', icon: Boxes },
  { to: '/admin/stock-history', label: 'Riwayat Stok', icon: History },
  { to: '/admin/qr-menu', label: 'QR Menu', icon: QrCode },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
];

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5DFD3]">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <TocLogo size="sm" />
          <div>
            <div className="font-bold text-sm text-[#29251F] leading-tight">Warung TOC</div>
            <div className="text-[11px] text-[#817B72]">Admin CMS &middot; by Dev TOC</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-[#817B72] hover:text-[#29251F]"
          aria-label="Tutup navigasi"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
                ? 'bg-[#8B3A2B] text-white'
                : 'text-[#57514A] hover:bg-[#F7F4ED] hover:text-[#29251F]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E5DFD3] space-y-1.5">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#57514A] hover:bg-[#F7F4ED] hover:text-[#29251F]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat Web Pelanggan
        </Link>

        <div className="px-3 py-2 flex items-center justify-between gap-2 bg-[#FAF8F3] rounded-md border border-[#EFEAE0]">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#29251F] truncate">
              {admin?.username || 'admin'}
            </div>
            <div className="text-[11px] text-[#817B72]">Administrator</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 rounded text-[#817B72] hover:text-[#B64036] hover:bg-[#FBECEB]"
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F4ED] text-[#29251F] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-[#E5DFD3] sticky top-0 h-screen print:hidden">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full border-r border-[#E5DFD3]">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5DFD3] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#E5DFD3] text-[#57514A] hover:text-[#29251F]"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-bold text-lg text-[#29251F] truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-[#817B72] hidden sm:block truncate">{subtitle}</p>
              )}
            </div>
          </div>

          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TocLogo } from '../../components/common/TocLogo';

export function AdminLoginPage() {
  const { admin, loading, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal login. Periksa kredensial Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4ED] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
        <div className="px-6 py-5 bg-[#FAF8F3] border-b border-[#E5DFD3] flex items-center gap-3">
          <TocLogo size="md" />
          <div>
            <h1 className="font-bold text-lg text-[#29251F] leading-tight">Admin Warung TOC</h1>
            <p className="text-xs text-[#817B72]">Masuk untuk mengelola menu, stok &amp; pesanan</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-md bg-[#FBECEB] border border-[#EBC7C4] p-3 text-sm text-[#B64036]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="username" className="block text-sm font-semibold text-[#29251F] mb-1">
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-md border border-[#D8D0C1] px-3 py-2.5 text-sm text-[#29251F] focus:outline-none focus:border-[#8B3A2B]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-[#29251F] mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-[#D8D0C1] px-3 py-2.5 text-sm text-[#29251F] focus:outline-none focus:border-[#8B3A2B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] disabled:opacity-60 text-white py-2.5 px-4 text-sm font-semibold transition-colors"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Memverifikasi...' : 'Masuk ke CMS'}
          </button>
        </form>
      </div>

      <div className="mt-5 flex flex-col items-center gap-1.5">
        <Link to="/" className="text-xs font-medium text-[#817B72] hover:text-[#29251F]">
          &larr; Kembali ke Halaman Pelanggan
        </Link>
        <span className="text-[11px] text-[#9A9389]">Warung TOC &middot; by bintang ganteng</span>
      </div>
    </div>
  );
}

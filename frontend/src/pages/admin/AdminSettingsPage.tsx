import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Send, Save } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { AdminSettingsResponse, StoreSettings } from '../../types';
import { formatDateTimeWIB } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/admin/AdminLayout';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminSettingsResponse | null>(null);
  const [form, setForm] = useState<StoreSettings>({
    storeName: 'Warung TOC',
    tagline: '',
    description: '',
    address: '',
    openingHours: '',
    contactInfo: '',
    isAcceptingOrders: true,
    announcement: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSettings();
      setData(res);
      setForm(res.store);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat pengaturan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      showToast('Pengaturan Warung TOC berhasil disimpan.');
      await loadSettings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRetryLog = async (logId: string) => {
    setRetryingId(logId);
    try {
      const res = await adminApi.retryNotificationLog(logId);
      if (res.sent) {
        showToast('Notifikasi berhasil dikirim ulang.');
      } else {
        showToast(res.error || 'Masih gagal mengirim notifikasi.', 'error');
      }
      await loadSettings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencoba ulang.', 'error');
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <AdminLayout
      title="Pengaturan & Integrasi"
      subtitle="Kelola informasi operasional warung dan pantau pengiriman notifikasi Telegram"
    >
      {loading && !data ? (
        <div className="text-sm text-[#817B72] py-8">Memuat pengaturan...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Store Info Form */}
            <form
              onSubmit={handleSave}
              className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-bold text-base text-[#29251F] pb-3 border-b border-[#EFEAE0]">
                Informasi Operasional Warung
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">Nama Warung</label>
                  <input
                    type="text"
                    required
                    value={form.storeName}
                    onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Jam Operasional</label>
                  <input
                    type="text"
                    value={form.openingHours}
                    onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">Alamat Warung</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Info Kontak / Pengambilan</label>
                  <input
                    type="text"
                    value={form.contactInfo}
                    onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
                    className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Pengumuman Banner (Opsional)
                </label>
                <input
                  type="text"
                  value={form.announcement}
                  onChange={(e) => setForm({ ...form, announcement: e.target.value })}
                  placeholder="Contoh: Menu baru Es Kopi Susu tersedia hari ini!"
                  className="w-full rounded-md border border-[#D8D0C1] px-3 py-2 text-sm focus:outline-none focus:border-[#8B3A2B]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAcceptingOrders}
                  onChange={(e) => setForm({ ...form, isAcceptingOrders: e.target.checked })}
                  className="h-4 w-4 accent-[#8B3A2B]"
                />
                <span className="text-sm font-semibold text-[#29251F]">
                  Buka Pemesanan Online (nonaktifkan jika warung sedang tutup)
                </span>
              </label>

              <div className="pt-3 border-t border-[#EFEAE0]">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-md bg-[#8B3A2B] hover:bg-[#702D21] text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>

            {/* Integration Status */}
            <div className="bg-white border border-[#E5DFD3] rounded-lg p-5 space-y-4">
              <h2 className="font-bold text-base text-[#29251F] pb-3 border-b border-[#EFEAE0]">
                Status Integrasi Backend
              </h2>

              <div className="space-y-3 text-sm">
                <div className="rounded-md bg-[#FAF8F3] border border-[#E5DFD3] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Telegram Bot API</span>
                    {data?.integrations.telegramConfigured ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#39734A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A630E]">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Belum dikonfigurasi
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#817B72] mt-1.5 leading-relaxed">
                    Dikonfigurasi melalui environment variables backend (
                    <code className="text-[#29251F]">TELEGRAM_BOT_TOKEN</code> &amp;{' '}
                    <code className="text-[#29251F]">TELEGRAM_CHAT_ID</code>).
                  </p>
                </div>

                <div className="rounded-md bg-[#FAF8F3] border border-[#E5DFD3] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Penyimpanan Foto</span>
                    <span className="text-xs font-bold uppercase text-[#8B3A2B]">
                      {data?.integrations.imageStorage === 'cloudinary'
                        ? 'Cloudinary'
                        : 'Local Storage'}
                    </span>
                  </div>
                  <p className="text-xs text-[#817B72] mt-1.5 leading-relaxed">
                    Default menggunakan folder <code>uploads/</code> backend; otomatis memakai Cloudinary jika kredensial diisi di <code>.env</code>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Notification Logs */}
          <section className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5DFD3]">
              <h2 className="font-bold text-sm text-[#29251F]">
                Log Notifikasi Telegram Terbaru
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF8F3] border-b border-[#E5DFD3] text-xs uppercase tracking-wider text-[#817B72]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Waktu</th>
                    <th className="px-4 py-2.5 font-semibold">Event</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Percobaan</th>
                    <th className="px-4 py-2.5 font-semibold">Keterangan Error</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {!data?.recentNotifications.length ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-[#817B72]">
                        Belum ada log notifikasi Telegram.
                      </td>
                    </tr>
                  ) : (
                    data.recentNotifications.map((log) => (
                      <tr key={log.id} className="hover:bg-[#FAF8F3]">
                        <td className="px-4 py-3 text-xs text-[#57514A] whitespace-nowrap">
                          {formatDateTimeWIB(log.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{log.eventType}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold border ${
                              log.status === 'sent'
                                ? 'bg-[#EAF3ED] text-[#39734A] border-[#C6DEC9]'
                                : 'bg-[#FBECEB] text-[#B64036] border-[#EBC7C4]'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{log.attempts}</td>
                        <td className="px-4 py-3 text-xs text-[#B64036] max-w-xs truncate">
                          {log.lastError || '-'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {log.status !== 'sent' && (
                            <button
                              type="button"
                              disabled={retryingId === log.id}
                              onClick={() => void handleRetryLog(log.id)}
                              className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold border border-[#D8D0C1] bg-white hover:bg-[#EFEAE0] disabled:opacity-50"
                            >
                              <Send className="h-3 w-3" />
                              {retryingId === log.id ? 'Mengirim...' : 'Kirim Ulang'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

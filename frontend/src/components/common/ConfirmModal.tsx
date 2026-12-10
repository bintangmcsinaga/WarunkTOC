import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        className="w-full max-w-md rounded-lg bg-white border border-[#E5DFD3] shadow-lg overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DFD3]">
          <h3 className="text-base font-bold text-[#29251F]">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-[#817B72] hover:text-[#29251F] p-1 rounded"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-sm text-[#57514A] leading-relaxed">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#FAF8F3] border-t border-[#E5DFD3]">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md px-3.5 py-2 text-sm font-medium text-[#29251F] bg-white border border-[#D8D0C1] hover:bg-[#F7F4ED] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-md px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-colors ${
              variant === 'danger'
                ? 'bg-[#B64036] hover:bg-[#96332A]'
                : 'bg-[#8B3A2B] hover:bg-[#702D21]'
            }`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

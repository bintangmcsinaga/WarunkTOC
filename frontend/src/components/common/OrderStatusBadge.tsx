import type { OrderStatus } from '../../types';

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string; dot: string }
> = {
  pending: {
    label: 'Menunggu Konfirmasi',
    className: 'bg-[#FDF5E3] text-[#9A630E] border-[#EED69C]',
    dot: 'bg-[#C98A1A]',
  },
  confirmed: {
    label: 'Dikonfirmasi',
    className: 'bg-[#EEF2F6] text-[#2D4F6C] border-[#CBD8E4]',
    dot: 'bg-[#2D4F6C]',
  },
  processing: {
    label: 'Sedang Diproses',
    className: 'bg-[#F8EFEA] text-[#8B3A2B] border-[#E4C7BC]',
    dot: 'bg-[#8B3A2B]',
  },
  completed: {
    label: 'Selesai',
    className: 'bg-[#EAF3ED] text-[#39734A] border-[#C6DEC9]',
    dot: 'bg-[#39734A]',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-[#FBECEB] text-[#B64036] border-[#EBC7C4]',
    dot: 'bg-[#B64036]',
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-xs font-semibold border ${cfg.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

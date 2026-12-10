import type { StockStatus } from '../../types';

interface StockBadgeProps {
  status: StockStatus;
  stock?: number;
  showCount?: boolean;
}

export function StockBadge({ status, stock, showCount = false }: StockBadgeProps) {
  if (status === 'out_of_stock') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-[#FBECEB] text-[#B64036] border border-[#EBC7C4]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B64036]" />
        Habis
      </span>
    );
  }

  if (status === 'low_stock') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-[#FDF5E3] text-[#9A630E] border border-[#EED69C]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#C98A1A]" />
        {showCount && typeof stock === 'number' ? `Stok Terbatas (${stock})` : 'Stok Terbatas'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-[#EAF3ED] text-[#39734A] border border-[#C6DEC9]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#39734A]" />
      {showCount && typeof stock === 'number' ? `Tersedia (${stock})` : 'Tersedia'}
    </span>
  );
}

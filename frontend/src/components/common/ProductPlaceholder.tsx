import { UtensilsCrossed } from 'lucide-react';

interface ProductPlaceholderProps {
  name: string;
  className?: string;
}

export function ProductPlaceholder({ name, className = '' }: ProductPlaceholderProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`flex flex-col items-center justify-center bg-[#EFEAE0] text-[#817B72] select-none ${className}`}
      aria-label={`Placeholder foto ${name}`}
    >
      <UtensilsCrossed className="h-6 w-6 text-[#8B3A2B]/60 mb-1.5" strokeWidth={1.6} />
      <span className="text-xs font-semibold tracking-wider uppercase text-[#817B72]">
        {initials || 'TOC'}
      </span>
    </div>
  );
}

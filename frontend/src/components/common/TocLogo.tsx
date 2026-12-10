interface TocLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

export function TocLogo({ size = 'md', className = '' }: TocLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_MAP[size]} shrink-0 select-none ${className}`}
      aria-label="Logo Warung TOC"
    >
      {/* Warm terracotta heritage stamp base */}
      <rect width="64" height="64" rx="14" fill="#8B3A2B" />
      <rect
        x="3.75"
        y="3.75"
        width="56.5"
        height="56.5"
        rx="10.5"
        stroke="#E7B85B"
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
      {/* Subtle corner accents */}
      <circle cx="9.5" cy="9.5" r="1.25" fill="#E7B85B" fillOpacity="0.85" />
      <circle cx="54.5" cy="9.5" r="1.25" fill="#E7B85B" fillOpacity="0.85" />
      <circle cx="9.5" cy="54.5" r="1.25" fill="#E7B85B" fillOpacity="0.85" />
      <circle cx="54.5" cy="54.5" r="1.25" fill="#E7B85B" fillOpacity="0.85" />

      {/* Warm rising culinary steam */}
      <path
        d="M23.5 19.5C23.5 17 25.5 16 25.5 14"
        stroke="#E7B85B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M32 18.5C32 15.5 34.2 14.5 34.2 12"
        stroke="#E7B85B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M40.5 19.5C40.5 17 42.5 16 42.5 14"
        stroke="#E7B85B"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Crisp Editorial TOC Monogram */}
      <text
        x="32"
        y="40.5"
        textAnchor="middle"
        fill="#F7F4ED"
        fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="20.5"
        letterSpacing="0.8"
      >
        TOC
      </text>

      {/* Stylized warm bowl curve */}
      <path
        d="M16.5 46C21.5 51.5 42.5 51.5 47.5 46"
        stroke="#E7B85B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24 52.5H40"
        stroke="#F7F4ED"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
    </svg>
  );
}

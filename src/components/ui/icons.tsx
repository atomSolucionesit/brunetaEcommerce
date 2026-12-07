import type { SVGProps } from 'react';

/** Íconos de línea del prototipo (trazo 1.6, sin relleno). */
type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  'aria-hidden': true,
} as const;

export const SearchIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

export const UserIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5" />
  </svg>
);

export const BagIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M4 8h16l-1.4 12H5.4z" />
    <path d="M8.5 8a3.5 3.5 0 0 1 7 0" />
  </svg>
);

export const HeartIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  </svg>
);

const perk = { ...base, strokeWidth: 1.5, strokeLinejoin: 'round' } as const;

export const TruckIcon = (props: IconProps) => (
  <svg {...perk} {...props}>
    <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
    <circle cx="7" cy="17.5" r="1.8" />
    <circle cx="17" cy="17.5" r="1.8" />
  </svg>
);

export const BankIcon = (props: IconProps) => (
  <svg {...perk} {...props}>
    <path d="M3 9l9-5 9 5M5 10v7M10 10v7M14 10v7M19 10v7M3 20h18" />
  </svg>
);

export const StoreIcon = (props: IconProps) => (
  <svg {...perk} {...props}>
    <path d="M4 9l2-5h12l2 5M4 9h16v11H4zM9 20v-6h6v6" />
  </svg>
);

export const StarIcon = (props: IconProps) => (
  <svg {...perk} {...props}>
    <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" />
  </svg>
);

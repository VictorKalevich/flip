// Значки — inline SVG с обводкой currentColor (docs/design/design.md, «Компоненты»).

interface IconProps {
  className?: string;
}

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function ChevronLeft({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function ChevronRight({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function Restart({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

/** Значок режима «Карточки»: две карточки. */
export function CardsIcon({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2}>
      <rect x="3.5" y="5" width="10" height="14" rx="2.2" transform="rotate(-10 8.5 12)" />
      <rect x="10.5" y="5" width="10" height="14" rx="2.2" fill="currentColor" fillOpacity="0.2" transform="rotate(8 15.5 12)" />
    </svg>
  );
}

/** Значок режима «Цвета»: полоска из трёх цветов. */
export function ColorsIcon({ className = 'icon' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="6" y="3" width="12" height="5.2" rx="1.6" fill="currentColor" />
      <rect x="6" y="9.4" width="12" height="5.2" rx="1.6" fill="currentColor" fillOpacity="0.6" />
      <rect x="6" y="15.8" width="12" height="5.2" rx="1.6" fill="currentColor" fillOpacity="0.3" />
    </svg>
  );
}

/** Значок режима «Уравнения»: корень из x. */
export function EquationsIcon({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2}>
      <path d="M2.5 13.5l2.5-1.5 3 7L12 5h9.5" />
      <path d="M13.5 11l5.5 7M19 11l-5.5 7" />
    </svg>
  );
}

export function Check({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2.6}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function Cross({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2.6}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

export function Trophy({ className = 'icon' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M7 6H4.5v1.5a3 3 0 0 0 3 3M17 6h2.5v1.5a3 3 0 0 1-3 3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 3.5h11V9a5.5 5.5 0 0 1-11 0z" fill="currentColor" />
      <path d="M10.8 14h2.4v3.5h-2.4z" fill="currentColor" />
      <rect x="7.5" y="17.5" width="9" height="3" rx="1.2" fill="currentColor" />
    </svg>
  );
}

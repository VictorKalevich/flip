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

export function ChevronDown({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}

export function Gear({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2}>
      <path d="M10.2 5.3L10.5 2.5H13.5L13.8 5.3L15.4 6L17.6 4.2L19.8 6.4L18 8.5L18.7 10.2L21.5 10.5V13.5L18.7 13.8L18 15.4L19.8 17.6L17.6 19.8L15.4 18L13.8 18.7L13.5 21.5H10.5L10.2 18.7L8.5 18L6.4 19.8L4.2 17.6L6 15.5L5.3 13.8L2.5 13.5V10.5L5.3 10.2L6 8.5L4.2 6.4L6.4 4.2L8.5 6z" />
      <circle cx="12" cy="12" r="3" />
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

/** Значок «Задания дня»: лист календаря. */
export function DailyIcon({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2}>
      <path d="M3.5 9.5V7.5a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2z" fill="currentColor" fillOpacity="0.25" stroke="none" />
      <rect x="3.5" y="4.5" width="17" height="16" rx="3" />
      <path d="M3.5 9.5h17M8 2.5v4M16 2.5v4M8.5 15l2.5 2.3 4.5-4.6" />
    </svg>
  );
}

/** Значок режима «Судоку»: сетка 3×3 с заполненными клетками. */
export function SudokuIcon({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2}>
      <path
        d="M9.2 3.5h5.6v5.7H9.2zM3.5 9.2h5.7v5.6H3.5zM14.8 9.2h5.7v5.6h-5.7zM9.2 14.8h5.6v5.7H9.2z"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="none"
      />
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
    </svg>
  );
}

export function Undo({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8.5 5L4 9.5 8.5 14" />
      <path d="M4 9.5h10a5.5 5.5 0 0 1 0 11H9" />
    </svg>
  );
}

export function Redo({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M15.5 5L20 9.5 15.5 14" />
      <path d="M20 9.5H10a5.5 5.5 0 0 0 0 11h5" />
    </svg>
  );
}

/** Цветная метка: клетка с рамкой внутри. */
export function Marks({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="currentColor" />
    </svg>
  );
}

export function Fork({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 20.5V14L6 8V4M12 14l6-6V4" />
      <path d="M3.5 6.5L6 4l2.5 2.5M15.5 6.5L18 4l2.5 2.5" />
    </svg>
  );
}

/** К развилке: назад по одной из дорог. */
export function ForkBack({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 3.5V8l6 6 6-6V3.5M12 14v6.5" />
      <path d="M9 17.5l3 3 3-3" />
    </svg>
  );
}

export function Pause({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2.6}>
      <path d="M8.5 5.5v13M15.5 5.5v13" />
    </svg>
  );
}

export function Pencil({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z" />
      <path d="M14 6.5l3.5 3.5" />
    </svg>
  );
}

const NOTE_PLACES = [5.5, 12, 18.5].flatMap((y) => [5.5, 12, 18.5].map((x) => ({ x, y })));

/** Все пометки сразу: точки на местах цифр. */
export function NotesGrid({ className = 'icon' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {NOTE_PLACES.map(({ x, y }) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="currentColor" />
      ))}
    </svg>
  );
}

/** Убрать все пометки: те же точки, перечёркнутые; на диагонали точек нет, чтобы черта читалась. */
export function NotesGridOff({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      {NOTE_PLACES.filter(({ x, y }) => x !== y).map(({ x, y }) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="currentColor" stroke="none" />
      ))}
      <path d="M4 4l16 16" />
    </svg>
  );
}

export function Bulb({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9 17c0-2-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5.5-3 7.5z" />
      <path d="M10 20.5h4" />
    </svg>
  );
}

export function Eye({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function Backspace({ className = 'icon' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8.5 5.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8.5L2.5 12z" />
      <path d="M11.5 9.5l5 5M16.5 9.5l-5 5" />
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

import { type CSSProperties, useState } from 'react';

const COUNT = 14;
const COLORS = 6;

interface Balloon {
  x: number;
  delay: number;
  dur: number;
  sway: number;
  swayDur: number;
  color: number;
}

function makeBalloons(random: () => number): Balloon[] {
  return Array.from({ length: COUNT }, (_, i) => ({
    x: 2 + (i / COUNT) * 86 + random() * 6,
    delay: random() * 1.2,
    dur: 5 + random() * 3,
    sway: 6 + random() * 10,
    swayDur: 1.8 + random() * 1.2,
    color: ((i * 5) % COLORS) + 1,
  }));
}

/** Воздушные шарики поздравления: поднимаются снизу и улетают за верх экрана (design.md «Поздравление»). */
export function Balloons() {
  const [balloons] = useState(() => makeBalloons(Math.random));
  return (
    <div className="balloons" aria-hidden>
      {balloons.map((b, i) => (
        <div
          key={i}
          className="balloon"
          style={
            {
              '--x': `${b.x}%`,
              '--delay': `${b.delay}s`,
              '--dur': `${b.dur}s`,
              '--sway': `${b.sway}px`,
              '--sway-dur': `${b.swayDur}s`,
              '--balloon-color': `var(--balloon-${b.color})`,
            } as CSSProperties
          }
        >
          <svg className="balloon__body" viewBox="0 0 56 112">
            <path className="balloon__string" d="M28 60c-6 12 6 22 0 34s4 12 0 16" />
            <path className="balloon__shape" d="M24 61h8l-4-6z" />
            <ellipse className="balloon__shape" cx="28" cy="30" rx="24" ry="28" />
            <ellipse className="balloon__shine" cx="19" cy="19" rx="5" ry="9" transform="rotate(-24 19 19)" />
          </svg>
        </div>
      ))}
    </div>
  );
}

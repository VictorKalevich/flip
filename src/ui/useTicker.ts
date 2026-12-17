import { useEffect, useRef } from 'react';

const TICK_MS = 250;
/** Больший промежуток между тиками — телефон спал или открыт системный диалог: это не время игры. */
const MAX_TICK_MS = 1000;

/** Время на экране игры: пока active и экран виден, отдаёт прошедшие миллисекунды. */
export function useTicker(active: boolean, onTick: (ms: number) => void): void {
  const handler = useRef(onTick);
  useEffect(() => {
    handler.current = onTick;
  });
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) handler.current(Math.min(now - last, MAX_TICK_MS));
      last = now;
    }, TICK_MS);
    return () => clearInterval(id);
  }, [active]);
}

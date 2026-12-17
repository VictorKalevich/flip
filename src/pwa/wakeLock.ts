import { useEffect } from 'react';

// Screen Wake Lock: Safari с iOS 16.4, в приложении с экрана «Домой» — с iOS 18.4 (specs/011-common-settings/plan.md).

export const canKeepAwake = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !canKeepAwake) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (over) void granted.release();
        else lock = granted;
      } catch {
        // система отказала (энергосбережение) — экран гаснет как обычно
      }
    };
    void request();
    // При сворачивании система снимает блокировку сама.
    document.addEventListener('visibilitychange', request);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [active]);
}

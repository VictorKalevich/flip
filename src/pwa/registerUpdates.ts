import { registerSW } from 'virtual:pwa-register';

// Обновление PWA (research R2): новый service worker активируется сразу (skipWaiting + clientsClaim),
// страница перезагружается один раз — сразу, если игрок на главном экране, иначе при возврате на него.
// iOS не проверяет обновления при возврате из фона, поэтому проверяем сами — при возвращении и раз в час.

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

let reloadAllowed = true;
let reloadPending = false;
let reloaded = false;

function reloadOnce(): void {
  if (reloaded) return;
  reloaded = true;
  window.location.reload();
}

/** Можно ли сейчас перезагрузить страницу без потери партии; вызывается при смене экрана. */
export function setReloadAllowed(allowed: boolean): void {
  reloadAllowed = allowed;
  if (allowed && reloadPending) reloadOnce();
}

export function registerUpdates(): void {
  registerSW({
    immediate: true,
    onNeedReload: () => {
      if (reloadAllowed) reloadOnce();
      else reloadPending = true;
    },
    onRegisteredSW: (_url, registration) => {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) void registration.update().catch(() => undefined);
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      setInterval(check, CHECK_INTERVAL_MS);
    },
  });
}

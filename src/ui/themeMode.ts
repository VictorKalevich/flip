import { useLayoutEffect } from 'react';
import { type Theme, resolveTheme } from '../domain/settings';

/** Ставит тему на страницу и следит за темой системы (фича 011); до запуска приложения её ставит скрипт index.html. */
export function useTheme(theme: Theme): void {
  useLayoutEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const root = document.documentElement;
      root.dataset.theme = resolveTheme(theme, systemDark.matches);
      const statusBar = document.querySelector('meta[name="theme-color"]');
      statusBar?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
    };
    apply();
    systemDark.addEventListener('change', apply);
    return () => systemDark.removeEventListener('change', apply);
  }, [theme]);
}

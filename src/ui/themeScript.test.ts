import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSettings, resolveTheme } from '../domain/settings';

// Скрипт в index.html ставит тему до первой отрисовки, чтобы она не мелькала (011 FR-003). Он повторяет ключ хранения и
// правило resolveTheme — здесь проверяется, что они не разошлись.
const html = readFileSync(join(__dirname, '../../index.html'), 'utf8');
const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1]!;

function themeSetBy(saved: string | null, systemDark: boolean): string | undefined {
  const root = { dataset: {} as Record<string, string> };
  const storage = { getItem: (key: string) => (key === 'flip:v1:settings' ? saved : null) };
  const matchMedia = (query: string) => ({ matches: query === '(prefers-color-scheme: dark)' && systemDark });
  new Function('document', 'localStorage', 'matchMedia', script)({ documentElement: root }, storage, matchMedia);
  return root.dataset.theme;
}

describe('тема до первой отрисовки', () => {
  const saved = [null, 'garbage', 'null', '{}', '{"theme":"system"}', '{"theme":"light"}', '{"theme":"dark"}', '{"theme":"sepia"}'];

  it.each(saved.flatMap((raw) => [false, true].map((dark) => [raw, dark] as const)))('%j, тёмная система: %s', (raw, dark) => {
    expect(themeSetBy(raw, dark)).toBe(resolveTheme(parseSettings(raw, 'ru').theme, dark));
  });

  it('хранилище недоступно — тема системы', () => {
    const root = { dataset: {} as Record<string, string> };
    const denied = {
      getItem: () => {
        throw new Error('denied');
      },
    };
    new Function('document', 'localStorage', 'matchMedia', script)({ documentElement: root }, denied, () => ({ matches: true }));
    expect(root.dataset.theme).toBe('dark');
  });
});

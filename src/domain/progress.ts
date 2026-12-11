/** Прогресс «Карточек»: номер следующего непройденного уровня (contracts/storage.md). */
export interface Progress {
  level: number;
}

export function parseProgress(raw: string | null): Progress {
  try {
    const data: unknown = JSON.parse(raw ?? '');
    const level = typeof data === 'object' && data !== null ? (data as { level?: unknown }).level : undefined;
    if (typeof level === 'number' && Number.isInteger(level) && level >= 1) return { level };
  } catch {
    // неразбираемые данные — уровень 1
  }
  return { level: 1 };
}

export function completeLevel(progress: Progress, completedLevel: number): Progress {
  return { level: Math.max(progress.level, completedLevel + 1) };
}

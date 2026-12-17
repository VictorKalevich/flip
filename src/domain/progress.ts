import { MATCH_KINDS, type MatchKind } from './levels';

export interface LevelProgress {
  /** Следующий непройденный — последний открытый. */
  level: number;
  /** Выбранный, от 1 до level. */
  current: number;
}

/** Прогресс «Карточек»: у пар и троек свой (contracts/storage.md). */
export type Progress = Record<MatchKind, LevelProgress>;

const START: LevelProgress = { level: 1, current: 1 };

const isLevel = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

function parseLevels(data: unknown): LevelProgress {
  if (typeof data !== 'object' || data === null) return START;
  const { level, current } = data as Record<string, unknown>;
  if (!isLevel(level)) return START;
  return { level, current: isLevel(current) && current <= level ? current : level };
}

/** Пары — на верхнем уровне: так читается и прогресс до фичи 012. */
export function parseProgress(raw: string | null): Progress {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    data = null;
  }
  const { triples } = (data ?? {}) as Record<string, unknown>;
  return { pairs: parseLevels(data), triples: parseLevels(triples) };
}

export const serializeProgress = ({ pairs, triples }: Progress) => ({ ...pairs, triples });

const update = (progress: Progress, kind: MatchKind, change: (levels: LevelProgress) => LevelProgress): Progress =>
  Object.fromEntries(MATCH_KINDS.map((k) => [k, k === kind ? change(progress[k]) : progress[k]])) as Progress;

export function completeLevel(progress: Progress, kind: MatchKind, completed: number): Progress {
  return update(progress, kind, ({ level }) => ({ level: Math.max(level, completed + 1), current: completed + 1 }));
}

export function selectLevel(progress: Progress, kind: MatchKind, current: number): Progress {
  return update(progress, kind, ({ level }) => ({ level, current: Math.min(Math.max(1, current), level) }));
}

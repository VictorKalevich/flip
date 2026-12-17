import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';

// Какую незаконченную игру открывает «Продолжить» на главном экране (specs/011-common-settings/plan.md).

export type GameKey = `sudoku-${SudokuLevel}` | 'cards';
/** Без повторов, последняя открытая — первая. */
export type RecentGames = readonly GameKey[];

const GAME_KEYS: readonly GameKey[] = [...SUDOKU_LEVELS.map((level) => `sudoku-${level}` as const), 'cards'];

export function rememberGame(recent: RecentGames, key: GameKey): RecentGames {
  return recent[0] === key ? recent : [key, ...recent.filter((k) => k !== key)];
}

/** Незаконченные, которых нет в списке (сохранены прежней версией), — после него. */
export function gameToResume(recent: RecentGames, unfinished: readonly GameKey[]): GameKey | null {
  return recent.find((key) => unfinished.includes(key)) ?? unfinished[0] ?? null;
}

export function parseRecentGames(raw: string | null): RecentGames {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const known = data.flatMap((value) => GAME_KEYS.find((key) => key === value) ?? []);
  return [...new Set(known)];
}

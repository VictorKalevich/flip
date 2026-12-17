import { type Entries, STORAGE_PREFIX } from '../domain/backup';
import { type CardsField, parseField, serializeField } from '../domain/cardsField';
import { type DailyState, parseDaily, serializeDaily } from '../domain/daily';
import { type EquationStats, parseEquationStats } from '../domain/equationStats';
import { type Progress, parseProgress, serializeProgress } from '../domain/progress';
import { type RecentGames, parseRecentGames } from '../domain/recentGames';
import { type ResultsBook, parseBook } from '../domain/results';
import { type Settings, parseSettings } from '../domain/settings';
import { type SudokuGames, parseGames, serializeGames } from '../domain/sudokuSaves';
import { type SudokuStats, parseStats } from '../domain/sudokuStats';

// Формат — specs/001-memory-cards/contracts/storage.md. Недоступное хранилище (приватный режим, запрет)
// не мешает игре: чтение даёт умолчания, запись молча пропускается (FR-021).

const SETTINGS_KEY = 'flip:v1:settings';
const PROGRESS_KEY = 'flip:v1:progress';
const CARDS_FIELD_KEY = 'flip:v1:cards-game';
const CARDS_RESULTS_KEY = 'flip:v1:cards-results';
const COLORS_RESULTS_KEY = 'flip:v1:colors-results';
const EQUATION_STATS_KEY = 'flip:v1:equations-stats';
const SUDOKU_GAMES_KEY = 'flip:v1:sudoku-games';
const SUDOKU_STATS_KEY = 'flip:v1:sudoku-stats';
const DAILY_KEY = 'flip:v1:daily';
const RECENT_GAMES_KEY = 'flip:v1:recent-games';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // хранилище недоступно — настройки действуют до закрытия приложения
  }
}

const ownKeys = (): string[] => Object.keys(localStorage).filter((key) => key.startsWith(STORAGE_PREFIX));

/** Всё, что хранит приложение, — для резервной копии. */
export function readAll(): Entries {
  try {
    return Object.fromEntries(ownKeys().map((key) => [key, localStorage.getItem(key) ?? 'null']));
  } catch {
    return {};
  }
}

function rewrite(entries: Entries): void {
  for (const key of ownKeys()) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
}

/** Заменяет всё; не вышло (нет места) — возвращает прежнее и false. */
export function replaceAll(entries: Entries): boolean {
  const previous = readAll();
  try {
    rewrite(entries);
    return true;
  } catch {
    try {
      rewrite(previous);
    } catch {
      // хранилище недоступно и для прежних данных
    }
    return false;
  }
}

const systemLang = () => (typeof navigator === 'undefined' ? undefined : navigator.language);

export const loadSettings = (): Settings => parseSettings(read(SETTINGS_KEY), systemLang());
export const saveSettings = (settings: Settings): void => write(SETTINGS_KEY, settings);
export const loadProgress = (): Progress => parseProgress(read(PROGRESS_KEY));
export const saveProgress = (progress: Progress): void => write(PROGRESS_KEY, serializeProgress(progress));
export const loadCardsField = (): CardsField | null => parseField(read(CARDS_FIELD_KEY));
export const saveCardsField = (field: CardsField | null): void => write(CARDS_FIELD_KEY, field && serializeField(field));
export const loadCardsResults = (): ResultsBook => parseBook(read(CARDS_RESULTS_KEY));
export const saveCardsResults = (results: ResultsBook): void => write(CARDS_RESULTS_KEY, results);
export const loadColorsResults = (): ResultsBook => parseBook(read(COLORS_RESULTS_KEY));
export const saveColorsResults = (results: ResultsBook): void => write(COLORS_RESULTS_KEY, results);
export const loadEquationStats = (): EquationStats => parseEquationStats(read(EQUATION_STATS_KEY));
export const saveEquationStats = (stats: EquationStats): void => write(EQUATION_STATS_KEY, stats);
export const loadSudokuGames = (): SudokuGames => parseGames(read(SUDOKU_GAMES_KEY));
export const saveSudokuGames = (games: SudokuGames): void => write(SUDOKU_GAMES_KEY, serializeGames(games));
export const loadSudokuStats = (): SudokuStats => parseStats(read(SUDOKU_STATS_KEY));
export const saveSudokuStats = (stats: SudokuStats): void => write(SUDOKU_STATS_KEY, stats);
export const loadDaily = (): DailyState => parseDaily(read(DAILY_KEY));
export const saveDaily = (state: DailyState): void => write(DAILY_KEY, serializeDaily(state));
export const loadRecentGames = (): RecentGames => parseRecentGames(read(RECENT_GAMES_KEY));
export const saveRecentGames = (recent: RecentGames): void => write(RECENT_GAMES_KEY, recent);

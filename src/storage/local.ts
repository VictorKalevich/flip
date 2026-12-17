import { type Progress, parseProgress } from '../domain/progress';
import { type RecentGames, parseRecentGames } from '../domain/recentGames';
import { type Settings, parseSettings } from '../domain/settings';
import { type SudokuGames, parseGames, serializeGames } from '../domain/sudokuSaves';
import { type SudokuStats, parseStats } from '../domain/sudokuStats';

// Формат — specs/001-memory-cards/contracts/storage.md. Недоступное хранилище (приватный режим, запрет)
// не мешает игре: чтение даёт умолчания, запись молча пропускается (FR-021).

const SETTINGS_KEY = 'flip:v1:settings';
const PROGRESS_KEY = 'flip:v1:progress';
const SUDOKU_GAMES_KEY = 'flip:v1:sudoku-games';
const SUDOKU_STATS_KEY = 'flip:v1:sudoku-stats';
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

const systemLang = () => (typeof navigator === 'undefined' ? undefined : navigator.language);

export const loadSettings = (): Settings => parseSettings(read(SETTINGS_KEY), systemLang());
export const saveSettings = (settings: Settings): void => write(SETTINGS_KEY, settings);
export const loadProgress = (): Progress => parseProgress(read(PROGRESS_KEY));
export const saveProgress = (progress: Progress): void => write(PROGRESS_KEY, progress);
export const loadSudokuGames = (): SudokuGames => parseGames(read(SUDOKU_GAMES_KEY));
export const saveSudokuGames = (games: SudokuGames): void => write(SUDOKU_GAMES_KEY, serializeGames(games));
export const loadSudokuStats = (): SudokuStats => parseStats(read(SUDOKU_STATS_KEY));
export const saveSudokuStats = (stats: SudokuStats): void => write(SUDOKU_STATS_KEY, stats);
export const loadRecentGames = (): RecentGames => parseRecentGames(read(RECENT_GAMES_KEY));
export const saveRecentGames = (recent: RecentGames): void => write(RECENT_GAMES_KEY, recent);

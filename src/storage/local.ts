import { type Progress, parseProgress } from '../domain/progress';
import { type Settings, parseSettings } from '../domain/settings';

// Формат — specs/001-memory-cards/contracts/storage.md. Недоступное хранилище (приватный режим, запрет)
// не мешает игре: чтение даёт умолчания, запись молча пропускается (FR-021).

const SETTINGS_KEY = 'flip:v1:settings';
const PROGRESS_KEY = 'flip:v1:progress';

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

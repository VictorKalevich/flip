// Резервная копия — все данные приложения одним файлом (specs/017-backup/plan.md). Формат —
// specs/001-memory-cards/contracts/storage.md.

/** Приставка ключей хранилища: копируется всё с ней. */
export const STORAGE_PREFIX = 'flip:v1:';

const APP = 'flip';
const FORMAT = 1;

/** Ключи и значения хранилища — JSON-строки. */
export type Entries = Readonly<Record<string, string>>;

export interface Backup {
  created: string;
  entries: Entries;
}

const twoDigits = (n: number) => String(n).padStart(2, '0');

/** Дата — по часам телефона. */
export const backupName = (date: Date): string =>
  `flip-${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}.json`;

/** created — дата и время по ISO. Значение, которое не разбирается, в копию не попадает. */
export function createBackup(entries: Entries, created: string): string {
  const data = Object.entries(entries).flatMap(([key, value]) => {
    try {
      return [[key, JSON.parse(value) as unknown] as const];
    } catch {
      return [];
    }
  });
  return JSON.stringify({ app: APP, format: FORMAT, created, data: Object.fromEntries(data) }, null, 1);
}

const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null && !Array.isArray(data);

/** null — это не копия. Сами значения проверяются при чтении, как всегда. */
export function parseBackup(text: string): Backup | null {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(file) || file.app !== APP || file.format !== FORMAT || !isRecord(file.data)) return null;
  const { created } = file;
  if (typeof created !== 'string' || Number.isNaN(Date.parse(created))) return null;
  const entries = Object.entries(file.data).filter(([key]) => key.startsWith(STORAGE_PREFIX));
  if (entries.length === 0) return null;
  return { created, entries: Object.fromEntries(entries.map(([key, value]) => [key, JSON.stringify(value)])) };
}

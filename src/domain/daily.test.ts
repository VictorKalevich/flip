import { describe, expect, it } from 'vitest';
import { newField } from './cardsField';
import {
  type DailyState,
  NO_DAYS,
  completeDay,
  dailyRng,
  dailyTask,
  localDate,
  parseDaily,
  previousDay,
  serializeDaily,
  streakOn,
} from './daily';
import { flip } from './memoryGame';
import { enterDigit, newSudokuGame } from './sudokuGame';
import { generateSudoku } from './sudokuGenerator';

/** 2026-12-14 — понедельник. */
const WEEK = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

describe('день', () => {
  it('дата телефона, а не UTC', () => {
    expect(localDate(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('предыдущий день — через месяц, год и високосный февраль', () => {
    expect(['2026-12-18', '2026-03-01', '2028-03-01', '2027-01-01'].map(previousDay)).toEqual([
      '2026-12-17',
      '2026-02-28',
      '2028-02-29',
      '2026-12-31',
    ]);
  });
});

describe('задание (016 FR-001)', () => {
  it('игра — по дню недели', () => {
    const tasks = WEEK.map(dailyTask);
    expect(tasks.map((t) => t.game)).toEqual(['cards', 'sudoku', 'colors', 'sudoku', 'equations', 'sudoku', 'cards']);
    expect(tasks.flatMap((t) => (t.game === 'sudoku' ? [t.level] : []))).toEqual(['easy', 'medium', 'hard']);
    expect(tasks[0]).toMatchObject({ kind: 'pairs', level: 5 });
    expect(tasks[6]).toMatchObject({ kind: 'triples' });
  });

  it('в один день — одно и то же, через неделю — другое (SC-002)', () => {
    expect(dailyTask(WEEK[0]!)).toEqual(dailyTask(WEEK[0]!));
    const first = (day: string) => Array.from({ length: 5 }, dailyRng(day));
    expect(first(WEEK[0]!)).toEqual(first(WEEK[0]!));
    expect(first(WEEK[0]!)).not.toEqual(first('2026-12-21'));
    const sets = Array.from({ length: 20 }, (_, i) => dailyTask(localDate(new Date(2026, 0, 5 + 7 * i))));
    expect(new Set(sets.map((t) => (t.game === 'cards' ? t.cardSet : ''))).size).toBeGreaterThan(5);
  });
});

describe('дни подряд (016 US2)', () => {
  const done = (...days: string[]) => days.reduce(completeDay, NO_DAYS);

  it('растут день за днём, после пропуска — сначала; лучший счёт остаётся', () => {
    expect(done('2026-12-14')).toEqual({ last: '2026-12-14', streak: 1, best: 1 });
    expect(done('2026-12-14', '2026-12-15', '2026-12-16')).toEqual({ last: '2026-12-16', streak: 3, best: 3 });
    expect(done('2026-12-14', '2026-12-15', '2026-12-18')).toEqual({ last: '2026-12-18', streak: 1, best: 2 });
  });

  it('второй раз за день и день до последнего ничего не меняют', () => {
    const log = done('2026-12-14', '2026-12-15');
    expect(completeDay(log, '2026-12-15')).toBe(log);
    expect(completeDay(log, '2026-12-10')).toBe(log);
  });

  it('счёт держится сегодня и завтра, потом обнуляется', () => {
    const log = done('2026-12-14', '2026-12-15');
    expect(['2026-12-15', '2026-12-16', '2026-12-17'].map((day) => streakOn(log, day))).toEqual([2, 2, 0]);
    expect(streakOn(NO_DAYS, '2026-12-15')).toBe(0);
  });
});

describe('сохранение', () => {
  const log = { last: '2026-12-17', streak: 2, best: 4 };
  const restore = (state: DailyState) => parseDaily(JSON.stringify(serializeDaily(state)));

  it('судоку, поле «Карточек» и задачи «Уравнений»', () => {
    const sudoku = enterDigit(newSudokuGame(generateSudoku('easy', dailyRng('2026-12-15'))), 0, 1);
    const field = newField({ kind: 'pairs', level: 5, cardSet: 'food', moveLimit: false }, dailyRng('2026-12-14'));
    const cards = { ...field, game: flip(field.game, 3) };
    for (const start of [{ day: '2026-12-15', sudoku }, { day: '2026-12-14', cards }, { day: '2026-12-18', solved: 4 }])
      expect(restore({ log, start })).toEqual({ log, start });
    expect(restore({ log: NO_DAYS, start: null })).toEqual({ log: NO_DAYS, start: null });
  });

  it.each([null, '', 'garbage', 'null', '7', '[]', '{}'])('%j — ничего не было', (raw) => {
    expect(parseDaily(raw)).toEqual({ log: NO_DAYS, start: null });
  });

  it.each([
    { last: '2026-12-32', streak: 1, best: 1 },
    { last: '18.12.2026', streak: 1, best: 1 },
    { last: '2026-12-17', streak: 0, best: 1 },
    { last: '2026-12-17', streak: 5, best: 4 },
    { last: '2026-12-17', streak: '2', best: 4 },
  ])('повреждённый счёт %j — с нуля', (damaged) => {
    expect(parseDaily(JSON.stringify({ log: damaged, start: null })).log).toEqual(NO_DAYS);
  });

  it.each([
    { day: 'вчера', solved: 3 },
    { day: '2026-12-18' },
    { day: '2026-12-18', solved: -1 },
    { day: '2026-12-18', sudoku: { level: 'easy' } },
    { day: '2026-12-18', sudoku: 7 },
    { day: '2026-12-18', cards: { kind: 'pairs' } },
  ])('повреждённое начатое %j — не начато, счёт на месте', (start) => {
    expect(parseDaily(JSON.stringify({ log, start }))).toEqual({ log, start: null });
  });
});

import { describe, expect, it } from 'vitest';
import { backupName, createBackup, parseBackup } from './backup';

const CREATED = '2026-12-18T09:30:00.000Z';
const ENTRIES = {
  'flip:v1:settings': '{"lang":"ru","sound":false}',
  'flip:v1:recent-games': '["sudoku-hard","cards"]',
  'flip:v1:cards-game': 'null',
};

describe('резервная копия (017)', () => {
  it('сохранённое восстанавливается без потерь (SC-001)', () => {
    expect(parseBackup(createBackup(ENTRIES, CREATED))).toEqual({ created: CREATED, entries: ENTRIES });
  });

  it('файл можно прочитать глазами: данные — не строками', () => {
    const file = JSON.parse(createBackup(ENTRIES, CREATED));
    expect(file).toMatchObject({ app: 'flip', format: 1, created: CREATED });
    expect(file.data['flip:v1:settings']).toEqual({ lang: 'ru', sound: false });
  });

  it('повреждённое значение в копию не попадает', () => {
    const { entries } = parseBackup(createBackup({ ...ENTRIES, 'flip:v1:progress': '{"level":' }, CREATED))!;
    expect(entries).toEqual(ENTRIES);
  });

  it('чужие ключи при восстановлении пропускаются', () => {
    const file = { app: 'flip', format: 1, created: CREATED, data: { 'flip:v1:progress': { level: 3 }, other: 1, 'flip:v2:x': 2 } };
    expect(parseBackup(JSON.stringify(file))!.entries).toEqual({ 'flip:v1:progress': '{"level":3}' });
  });

  it.each([
    ['не JSON', 'привет'],
    ['пусто', ''],
    ['не объект', '[1,2]'],
    ['null', 'null'],
    ['другое приложение', JSON.stringify({ app: 'other', format: 1, created: CREATED, data: { 'flip:v1:progress': {} } })],
    ['другой формат', JSON.stringify({ app: 'flip', format: 2, created: CREATED, data: { 'flip:v1:progress': {} } })],
    ['нет даты', JSON.stringify({ app: 'flip', format: 1, data: { 'flip:v1:progress': {} } })],
    ['неверная дата', JSON.stringify({ app: 'flip', format: 1, created: 'вчера', data: { 'flip:v1:progress': {} } })],
    ['нет данных', JSON.stringify({ app: 'flip', format: 1, created: CREATED })],
    ['ни одного своего ключа', JSON.stringify({ app: 'flip', format: 1, created: CREATED, data: { other: 1 } })],
  ])('%s — это не копия (SC-002)', (_name, text) => {
    expect(parseBackup(text)).toBeNull();
  });

  it('имя файла — с датой телефона, а не UTC', () => {
    expect(backupName(new Date(2026, 0, 5, 0, 1))).toBe('flip-2026-01-05.json');
    expect(backupName(new Date(2026, 11, 31, 23, 59))).toBe('flip-2026-12-31.json');
  });
});

import { describe, expect, it } from 'vitest';
import { type CardsField, type FieldOptions, canResume, newField, parseField, serializeField } from './cardsField';
import { type MemoryGame, flip, hideMismatch, isMismatchPending } from './memoryGame';
import { mulberry32 } from './rng';

const OPTIONS: FieldOptions = { kind: 'pairs', level: 1, cardSet: 'food', moveLimit: true };
const deal = (patch: Partial<FieldOptions> = {}) => newField({ ...OPTIONS, ...patch }, mulberry32(7));

const restore = (field: CardsField) => parseField(JSON.stringify(serializeField(field)));
const play = (field: CardsField, change: (game: MemoryGame) => MemoryGame): CardsField => ({ ...field, game: change(field.game) });

/** Номера карточек с такой же картинкой, как у первой. */
const sameAsFirst = ({ game }: CardsField) => game.cards.flatMap((c, i) => (c.face === game.cards[0]!.face ? [i] : []));
const otherThanFirst = ({ game }: CardsField) => game.cards.findIndex((c) => c.face !== game.cards[0]!.face);

describe('newField', () => {
  it('поле уровня: пары или тройки, лимит — после самого большого поля (012 FR-005, FR-007)', () => {
    expect(deal().game).toMatchObject({ total: 8, groupSize: 2, moveLimit: null });
    expect(deal({ kind: 'triples', level: 4 }).game).toMatchObject({ total: 8, groupSize: 3, moveLimit: null });
    expect(deal({ level: 9 }).game).toMatchObject({ total: 24, moveLimit: 92 });
    expect(deal({ level: 9, moveLimit: false }).game.moveLimit).toBeNull();
  });
});

describe('сохранение поля (012 US1)', () => {
  it.each(['pairs', 'triples'] as const)('%s: карточки, найденные, ходы и открытая карточка — на месте', (kind) => {
    let field = deal({ kind, level: 9 });
    const group = sameAsFirst(field);
    field = play(field, (g) => group.reduce(flip, g));
    const next = field.game.cards.findIndex((c) => c.state === 'down');
    field = play(field, (g) => flip(g, next));
    expect(field.game).toMatchObject({ moves: 1, found: 1, open: [next] });
    expect(restore(field)).toEqual(field);
  });

  it('две одинаковые из тройки остаются открытыми', () => {
    const field = play(deal({ kind: 'triples' }), (g) => sameAsFirst(deal({ kind: 'triples' })).slice(0, 2).reduce(flip, g));
    expect(field.game.open).toHaveLength(2);
    expect(restore(field)).toEqual(field);
  });

  it('несовпавшие сохраняются закрытыми (сценарий 2)', () => {
    const field = play(deal(), (g) => flip(flip(g, 0), otherThanFirst(deal())));
    expect(isMismatchPending(field.game)).toBe(true);
    expect(restore(field)).toEqual(play(field, hideMismatch));
  });

  it('пройденное и проигранное поле не продолжается (сценарий 5)', () => {
    const field = deal();
    const faces = [...new Set(field.game.cards.map((c) => c.face))];
    const won = play(field, (g) => faces.flatMap((f) => g.cards.flatMap((c, i) => (c.face === f ? [i] : []))).reduce(flip, g));
    expect(won.game.found).toBe(8);
    expect(restore(won)).toBeNull();
    const lost = play(deal({ level: 8 }), (g) => ({ ...g, moves: 96 }));
    expect(restore(lost)).toBeNull();
  });

  describe('повреждённое — поля нет', () => {
    const saved = serializeField(play(deal(), (g) => sameAsFirst(deal()).reduce(flip, g)));
    const { faces, states } = saved;

    it('исходное читается', () => expect(parseField(JSON.stringify(saved))).not.toBeNull());

    it.each([null, '', 'garbage', 'null', '[]', '7'])('%j', (raw) => expect(parseField(raw)).toBeNull());

    it.each([
      ['вид', { kind: 'fours' }],
      ['уровень', { level: 0 }],
      ['поле не того уровня', { level: 2 }],
      ['набор', { cardSet: 'cats' }],
      ['картинок меньше', { faces: faces.slice(1) }],
      ['картинки нет в наборе', { faces: faces.map((f) => (f === faces[0] ? 999 : f)) }],
      ['картинка не у двух', { faces: faces.map((f, i) => (i === 0 ? faces[otherThanFirst(deal())]! : f)) }],
      ['неизвестное состояние', { states: `x${states.slice(1)}` }],
      ['найдена одна из пары', { states: `d${states.slice(1)}` }],
      ['открыты разные', { states: states.replace('d', 'u').replace('d', 'u').replace('d', 'u') }],
      ['ходов меньше, чем пар', { moves: 0 }],
      ['дробные ходы', { moves: 1.5 }],
      ['лимит исчерпан', { limit: 1 }],
      ['лимит — не число', { limit: '96' }],
    ])('%s', (_name, patch) => {
      expect(parseField(JSON.stringify({ ...saved, ...patch }))).toBeNull();
    });
  });
});

describe('canResume (012 FR-002)', () => {
  const started = play(deal({ level: 8 }), (g) => flip(g, 0));
  const same = { ...OPTIONS, level: 8 };

  it('начатое поле с теми же настройками', () => {
    expect(canResume(started, same)).toBe(true);
    expect(canResume(null, same)).toBe(false);
    expect(canResume(deal({ level: 8 }), same)).toBe(false);
  });

  it.each([{ kind: 'triples' }, { level: 7 }, { cardSet: 'animals' }, { moveLimit: false }] as const)('другое — %j', (patch) => {
    expect(canResume(started, { ...same, ...patch })).toBe(false);
  });

  it('переключатель лимита не важен, пока лимита нет', () => {
    const small = play(deal(), (g) => flip(g, 0));
    expect(canResume(small, { ...OPTIONS, moveLimit: false })).toBe(true);
  });
});

import { type CardSetId, cardSetById, isCardSetId } from './cardSets';
import { GROUP_SIZE, MATCH_KINDS, type MatchKind, groupsForLevel, moveLimitForLevel } from './levels';
import { type Card, type CardState, type MemoryGame, hideMismatch, isLost, isStarted, isWon, newGame } from './memoryGame';
import type { Rng } from './rng';

// Поле «Карточек» вместе с условиями, по которым его раздали, и его сохранение (specs/012-cards-more/plan.md).
// Формат — specs/001-memory-cards/contracts/storage.md.

export interface CardsField {
  kind: MatchKind;
  level: number;
  cardSet: CardSetId;
  game: MemoryGame;
}

export interface FieldOptions {
  kind: MatchKind;
  level: number;
  cardSet: CardSetId;
  /** Включён ли лимит ходов. */
  moveLimit: boolean;
}

interface SavedField {
  kind: MatchKind;
  level: number;
  cardSet: CardSetId;
  faces: number[];
  states: string;
  moves: number;
  limit: number | null;
}

const limitFor = ({ kind, level, moveLimit }: FieldOptions) => (moveLimit ? moveLimitForLevel(kind, level) : null);

export function newField(options: FieldOptions, rng: Rng): CardsField {
  const { kind, level, cardSet } = options;
  const game = newGame(
    {
      groups: groupsForLevel(kind, level),
      groupSize: GROUP_SIZE[kind],
      images: cardSetById(cardSet).images.length,
      moveLimit: limitFor(options),
    },
    rng,
  );
  return { kind, level, cardSet, game };
}

/** Начатое и не законченное: есть что продолжать и терять. */
export const isUnfinished = ({ game }: CardsField) => isStarted(game) && !isWon(game) && !isLost(game);

/** Поле раздали по тем же настройкам, что выбраны сейчас. */
export function canResume(field: CardsField | null, options: FieldOptions): field is CardsField {
  return (
    field !== null &&
    isUnfinished(field) &&
    field.kind === options.kind &&
    field.level === options.level &&
    field.cardSet === options.cardSet &&
    field.game.moveLimit === limitFor(options)
  );
}

const LETTERS: Record<CardState, string> = { down: 'd', up: 'u', matched: 'm' };
const STATES = new Map(Object.entries(LETTERS).map(([state, letter]) => [letter, state as CardState]));

export function serializeField({ kind, level, cardSet, game }: CardsField): SavedField {
  const { cards, moves, moveLimit } = hideMismatch(game);
  return {
    kind,
    level,
    cardSet,
    faces: cards.map((c) => c.face),
    states: cards.map((c) => LETTERS[c.state]).join(''),
    moves,
    limit: moveLimit,
  };
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function cardsOf(faces: unknown, states: unknown, size: number): Card[] | null {
  if (!Array.isArray(faces) || typeof states !== 'string' || faces.length !== size || states.length !== size) return null;
  const cards = faces.map((face: unknown, id) => ({ id, face, state: STATES.get(states[id]!) }));
  return cards.every((c) => isCount(c.face) && c.state) ? (cards as Card[]) : null;
}

/** Каждая картинка — у целой группы, найденные — группой, открытые — одинаковые и их меньше группы. */
function isDealt(cards: readonly Card[], groupSize: number): boolean {
  const groupOf = (face: number) => cards.filter((c) => c.face === face).map((c) => c.state);
  const open = new Set(cards.filter((c) => c.state === 'up').map((c) => c.face));
  return (
    open.size <= 1 &&
    cards.every(({ face }) => {
      const states = groupOf(face);
      const whole = states.every((state) => state === 'matched') || !states.includes('matched');
      return states.length === groupSize && whole && !states.every((state) => state === 'up');
    })
  );
}

/** Повреждённое или законченное — поля нет. */
export function parseField(raw: string | null): CardsField | null {
  try {
    return parseFieldData(JSON.parse(raw ?? ''));
  } catch {
    return null;
  }
}

export function parseFieldData(data: unknown): CardsField | null {
  if (typeof data !== 'object' || data === null) return null;
  const { kind: savedKind, level, cardSet, faces, states, moves, limit } = data as Record<string, unknown>;
  const kind = MATCH_KINDS.find((k) => k === savedKind);
  if (!kind || !isCount(level) || level < 1 || !isCardSetId(cardSet)) return null;
  const groupSize = GROUP_SIZE[kind];
  const total = groupsForLevel(kind, level);
  const cards = cardsOf(faces, states, total * groupSize);
  if (!cards || !isDealt(cards, groupSize) || cards.some((c) => c.face >= cardSetById(cardSet).images.length)) return null;
  const found = cards.filter((c) => c.state === 'matched').length / groupSize;
  if (!isCount(moves) || moves < found || !(limit === null || isCount(limit))) return null;
  const open = cards.flatMap((c, i) => (c.state === 'up' ? [i] : []));
  const field = { kind, level, cardSet, game: { cards, open, moves, found, total, groupSize, moveLimit: limit } };
  return isUnfinished(field) ? field : null;
}

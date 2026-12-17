import { BOXES, CELLS, COLS, type Digits, PEERS, ROWS, UNITS, sees } from './sudokuGrid';
import { ALL_DIGITS, bitCount, digitBit, lowestDigit } from './sudokuSolver';

// Решение «как человек»: приёмы от простых к сложным (specs/009-sudoku/research.md, R2; предположения —
// specs/010-sudoku-beyond/research.md, R1). Уровень судоку — самая старшая ступень, без которой его не решить.

/** 1 — «Лёгкий», 2 — «Средний», 3 — «Сложный», 4 — «Экстрим», 5 — «Безумие», 6 — «Невозможное». */
export type Tier = 1 | 2 | 3 | 4 | 5 | 6;

export type UnitKind = 'box' | 'row' | 'col';
/** Варианты клетки: номер клетки и биты цифр. */
export type Candidates = readonly [cell: number, mask: number];
export type Place = readonly [cell: number, digit: number];

/** На чём держится применение приёма — для объяснения подсказки (specs/014-sudoku-tools/plan.md). */
export interface Reason {
  /** О каких цифрах речь. */
  digits: number;
  /** Концы цепочки или турбо-рыбы: хотя бы одна из двух цифр стоит точно. */
  ends?: readonly [first: Place, last: Place];
  /** Клетки приёма. */
  cells: readonly number[];
  /** Группы, внутри которых он найден. */
  area: readonly number[];
  unit: UnitKind | null;
  /** Группа, из которой уходят варианты, если она другая. */
  across: UnitKind | null;
  /** Каких вариантов не должно быть, чтобы рассуждение было верным; null — зависит от всего поля («от противного»). */
  premise: () => Candidates[] | null;
}

/** Рабочее состояние одного решения; меняется приёмами на месте. */
export interface LogicState {
  values: number[];
  /** Возможные цифры пустой клетки — биты; у заполненной 0. */
  options: number[];
  left: number;
  /** Последняя заполненная клетка. */
  placed: number | null;
  /** Основание последнего сработавшего приёма. */
  reason?: Reason;
}

export type TechniqueId =
  | 'hiddenSingle'
  | 'nakedSingle'
  | 'locked'
  | 'nakedPair'
  | 'hiddenPair'
  | 'nakedTriple'
  | 'xWing'
  | 'turbot'
  | 'hiddenTriple'
  | 'wing'
  | 'swordfish'
  | 'nakedQuad'
  | 'chain'
  | 'refutation'
  | 'nested';

export interface Technique {
  id: TechniqueId;
  tier: Tier;
  /** Первое найденное применение; 0 — не сработал, у цепочки — её длина в кандидатах, у остальных 1. */
  apply: (state: LogicState) => number;
}

const kindOf = (unit: readonly number[]): UnitKind => (BOXES.includes(unit) ? 'box' : ROWS.includes(unit) ? 'row' : 'col');

const each = (cells: readonly number[], mask: number): Candidates[] => cells.map((cell) => [cell, mask]);

export function createState(digits: Digits): LogicState {
  const options = CELLS.map((cell) =>
    digits[cell] ? 0 : PEERS[cell]!.reduce((left, p) => (digits[p] ? left & ~digitBit(digits[p]!) : left), ALL_DIGITS),
  );
  return { values: [...digits], options, left: digits.filter((d) => d === 0).length, placed: null };
}

function place(state: LogicState, cell: number, bit: number): void {
  state.values[cell] = lowestDigit(bit);
  state.options[cell] = 0;
  state.left--;
  state.placed = cell;
  for (const p of PEERS[cell]!) state.options[p]! &= ~bit;
}

/** Исключает варианты во всех клетках; 1 — если хоть что-то изменилось. */
function exclude(state: LogicState, cells: readonly number[], mask: number): number {
  let changed = 0;
  for (const cell of cells) {
    if (state.options[cell]! & mask) {
      state.options[cell]! &= ~mask;
      changed = 1;
    }
  }
  return changed;
}

const unionOf = (state: LogicState, cells: readonly number[]): number =>
  cells.reduce((mask, cell) => mask | state.options[cell]!, 0);

/** Цифры (биты), у которых в группе ровно одно место. */
function singlePlaces(state: LogicState, unit: readonly number[]): number {
  let once = 0;
  let more = 0;
  for (const cell of unit) {
    more |= once & state.options[cell]!;
    once |= state.options[cell]!;
  }
  return once & ~more;
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  return items.flatMap((item, i) => combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]));
}

function hiddenSingle(state: LogicState): number {
  for (const unit of UNITS) {
    const single = singlePlaces(state, unit);
    if (!single) continue;
    const bit = single & -single;
    placeOnly(state, unit, unit.find((cell) => state.options[cell]! & bit)!, bit);
    return 1;
  }
  return 0;
}

function placeOnly(state: LogicState, unit: readonly number[], cell: number, bit: number): void {
  place(state, cell, bit);
  state.reason = {
    digits: bit,
    cells: [cell],
    area: unit,
    unit: kindOf(unit),
    across: null,
    premise: () => each(unit.filter((other) => other !== cell), bit),
  };
}

function nakedSingle(state: LogicState): number {
  const cell = state.options.findIndex((mask) => bitCount(mask) === 1);
  if (cell < 0) return 0;
  placeLast(state, cell);
  return 1;
}

function placeLast(state: LogicState, cell: number): void {
  const bit = state.options[cell]!;
  place(state, cell, bit);
  state.reason = { digits: bit, cells: [cell], area: [], unit: null, across: null, premise: () => [[cell, ALL_DIGITS & ~bit]] };
}

/** Ставит цифру именно в эту клетку, если она там единственная или у цифры нет другого места. */
export function singleAt(state: LogicState, cell: number): boolean {
  for (const unit of UNITS) {
    const bit = unit.includes(cell) ? state.options[cell]! & singlePlaces(state, unit) : 0;
    if (!bit) continue;
    placeOnly(state, unit, cell, bit & -bit);
    return true;
  }
  if (bitCount(state.options[cell]!) !== 1) return false;
  placeLast(state, cell);
  return true;
}

/** Пересечения квадрата со строкой или столбцом: общие клетки и остаток каждой группы. */
const CROSSINGS = BOXES.flatMap((box) =>
  [...ROWS, ...COLS]
    .filter((line) => line.some((cell) => box.includes(cell)))
    .map((line) => ({
      common: box.filter((cell) => line.includes(cell)),
      box: box.filter((cell) => !line.includes(cell)),
      line: line.filter((cell) => !box.includes(cell)),
      kind: kindOf(line),
    })),
);

function locked(state: LogicState): number {
  for (const { common, box, line, kind } of CROSSINGS) {
    const here = unionOf(state, common);
    const inBox = unionOf(state, box);
    const inLine = unionOf(state, line);
    // Цифры, которым в квадрате место только на линии, и наоборот.
    for (const [rest, mask, from, unit, across] of [
      [box, here & ~inBox, line, 'box', kind],
      [line, here & ~inLine, box, kind, 'box'],
    ] as const) {
      if (!exclude(state, from, mask)) continue;
      const cells = common.filter((cell) => state.options[cell]! & mask);
      state.reason = { digits: mask, cells, area: [...common, ...rest], unit, across, premise: () => each(rest, mask) };
      return 1;
    }
  }
  return 0;
}

/** size клеток группы, в которых вместе возможны только size цифр. */
const nakedSet = (size: number) => (state: LogicState): number => {
  for (const unit of UNITS) {
    const open = unit.filter((cell) => state.options[cell]);
    if (open.length <= size) continue;
    const narrow = open.filter((cell) => bitCount(state.options[cell]!) <= size);
    for (const cells of combinations(narrow, size)) {
      const mask = unionOf(state, cells);
      if (bitCount(mask) !== size) continue;
      if (!exclude(state, open.filter((cell) => !cells.includes(cell)), mask)) continue;
      const premise = () => each(cells, ALL_DIGITS & ~mask);
      state.reason = { digits: mask, cells, area: unit, unit: kindOf(unit), across: null, premise };
      return 1;
    }
  }
  return 0;
};

const DIGIT_BITS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(digitBit);
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** Места цифры в группе — биты по номеру клетки в ней. */
const placesOf = (state: LogicState, unit: readonly number[], bit: number): number =>
  unit.reduce((places, cell, i) => (state.options[cell]! & bit ? places | (1 << i) : places), 0);

/** size цифр, у которых в группе вместе только size мест. */
const hiddenSet = (size: number) => (state: LogicState): number => {
  for (const unit of UNITS) {
    if (unit.filter((cell) => state.options[cell]).length <= size) continue;
    const digits = DIGIT_BITS.map((bit) => ({ bit, places: placesOf(state, unit, bit) })).filter(
      ({ places }) => places && bitCount(places) <= size,
    );
    for (const set of combinations(digits, size)) {
      const places = set.reduce((mask, d) => mask | d.places, 0);
      if (bitCount(places) !== size) continue;
      const keep = set.reduce((mask, d) => mask | d.bit, 0);
      const cells = unit.filter((_, i) => places & (1 << i));
      if (!exclude(state, cells, ALL_DIGITS & ~keep)) continue;
      const premise = () => each(unit.filter((cell) => !cells.includes(cell)), keep);
      state.reason = { digits: keep, cells, area: unit, unit: kindOf(unit), across: null, premise };
      return 1;
    }
  }
  return 0;
};

/** «Рыба»: в size строках цифра возможна только в size столбцах — из остальных клеток этих столбцов она уходит; и наоборот. */
const fish = (size: number) => (state: LogicState): number => {
  for (const bit of DIGIT_BITS) {
    for (const [base, cover] of [
      [ROWS, COLS],
      [COLS, ROWS],
    ] as const) {
      const places = base.map((line) => placesOf(state, line, bit));
      const narrow = NINE.filter((i) => places[i] && bitCount(places[i]!) <= size);
      for (const lines of combinations(narrow, size)) {
        const across = lines.reduce((mask, i) => mask | places[i]!, 0);
        if (bitCount(across) !== size) continue;
        const targets = NINE.filter((j) => across & (1 << j)).flatMap((j) => cover[j]!.filter((_, i) => !lines.includes(i)));
        if (!exclude(state, targets, bit)) continue;
        const area = lines.flatMap((i) => base[i]!);
        const isPlace = (cell: number) => NINE.some((j) => across & (1 << j) && cover[j]!.includes(cell));
        state.reason = {
          digits: bit,
          cells: area.filter((cell) => state.options[cell]! & bit),
          area,
          unit: kindOf(base[0]!),
          across: kindOf(cover[0]!),
          premise: () => each(area.filter((cell) => !isPlace(cell)), bit),
        };
        return 1;
      }
    }
  }
  return 0;
};

/** XY-Wing и XYZ-Wing: при любом значении средней клетки одна из двух боковых — общая цифра. */
function wing(state: LogicState): number {
  const { options } = state;
  for (const pivot of CELLS) {
    const size = bitCount(options[pivot]!);
    if (size !== 2 && size !== 3) continue;
    const pairs = PEERS[pivot]!.filter((cell) => bitCount(options[cell]!) === 2);
    for (const [a, b] of combinations(pairs, 2) as Array<[number, number]>) {
      const shared = options[a]! & options[b]!;
      if (bitCount(shared) !== 1 || bitCount(options[a]! | options[b]! | options[pivot]!) !== 3) continue;
      const inPivot = (options[pivot]! & shared) !== 0;
      if (inPivot !== (size === 3)) continue;
      const targets = PEERS[a]!.filter((cell) => cell !== pivot && sees(cell, b) && (!inPivot || sees(cell, pivot)));
      if (!exclude(state, targets, shared)) continue;
      // Клетки приёма своих вариантов не теряют: сами себя они не видят.
      const cells = [pivot, a, b];
      const others = cells.map((cell): Candidates => [cell, ALL_DIGITS & ~options[cell]!]);
      state.reason = { digits: shared, cells, area: [], unit: null, across: null, premise: () => others };
      return 1;
    }
  }
  return 0;
}

/** Пары клеток, одна из которых обязательно содержит цифру: других мест в группе нет. */
const strongLinks = (state: LogicState, bit: number): Array<[number, number]> =>
  UNITS.map((unit) => unit.filter((cell) => state.options[cell]! & bit)).filter(
    (cells): cells is [number, number] => cells.length === 2,
  );

/** Где у цифры нет других мест, кроме a и b: на этом держится сильная связь. */
function linkPremise(options: readonly number[], a: number, b: number, bit: number): Candidates[] {
  const unit = UNITS.find(
    (cells) => cells.includes(a) && cells.includes(b) && cells.every((c) => c === a || c === b || !(options[c]! & bit)),
  )!;
  return each(unit.filter((cell) => cell !== a && cell !== b), bit);
}

/** Турбо-рыба (Skyscraper, 2-String Kite): две сильные связи цифры, соединённые видимыми друг другу концами. */
function turbot(state: LogicState): number {
  for (const bit of DIGIT_BITS) {
    const links = strongLinks(state, bit);
    for (const [first, second] of combinations(links, 2) as Array<[[number, number], [number, number]]>) {
      for (const [a, x] of [first, [first[1], first[0]]] as Array<[number, number]>) {
        for (const [z, y] of [second, [second[1], second[0]]] as Array<[number, number]>) {
          if (a === z || a === y || x === z || !sees(x, y)) continue;
          const targets = PEERS[a]!.filter((cell) => cell !== x && cell !== y && sees(cell, z) && state.options[cell]! & bit);
          if (targets.length === 0) continue;
          const links = [...linkPremise(state.options, a, x, bit), ...linkPremise(state.options, y, z, bit)];
          const digit = lowestDigit(bit);
          state.reason = {
            digits: bit,
            ends: [
              [a, digit],
              [z, digit],
            ],
            cells: [a, x, y, z],
            area: [],
            unit: null,
            across: null,
            premise: () => links,
          };
          return exclude(state, targets, bit);
        }
      }
    }
  }
  return 0;
}

// Кандидат — «клетка * 9 + цифра − 1».
const NODES = 81 * 9;
const cellOf = (node: number) => Math.floor(node / 9);
const bitOf = (node: number) => 1 << (node % 9);
const nodesOf = (cell: number, mask: number): number[] => {
  const nodes: number[] = [];
  for (let m = mask; m; m &= m - 1) nodes.push(cell * 9 + lowestDigit(m) - 1);
  return nodes;
};

/** Что исключить, если верен хотя бы один из кандидатов a и z. */
function eitherTrue(state: LogicState, a: number, z: number): Array<[number, number]> {
  const [cellA, bitA, cellZ, bitZ] = [cellOf(a), bitOf(a), cellOf(z), bitOf(z)];
  let targets: Array<[number, number]>;
  if (cellA === cellZ) targets = [[cellA, ALL_DIGITS & ~bitA & ~bitZ]];
  else if (bitA === bitZ) targets = PEERS[cellA]!.filter((cell) => sees(cell, cellZ)).map((cell) => [cell, bitA]);
  else if (sees(cellA, cellZ)) targets = [[cellA, bitZ], [cellZ, bitA]];
  else return [];
  return targets.filter(([cell, mask]) => state.options[cell]! & mask);
}

/**
 * Самая короткая чередующаяся цепочка (AIC): «если неверен A, то верен B, значит, неверен C, значит, верен D…».
 * Если из неверности A следует верность Z, один из них верен точно — лишнее видно без угадывания.
 */
function chain(state: LogicState): number {
  const strong: number[][] = Array.from({ length: NODES }, () => []);
  const link = (a: number, b: number) => {
    strong[a]!.push(b);
    strong[b]!.push(a);
  };
  for (const cell of CELLS) {
    if (bitCount(state.options[cell]!) === 2) link(...(nodesOf(cell, state.options[cell]!) as [number, number]));
  }
  DIGIT_BITS.forEach((bit, d) => strongLinks(state, bit).forEach(([a, b]) => link(a * 9 + d, b * 9 + d)));

  // Что неверно, если верен кандидат: другие цифры клетки и та же цифра в связанных клетках.
  const weak: number[][] = [];
  const weakOf = (node: number): number[] => {
    const cell = cellOf(node);
    const bit = bitOf(node);
    return (weak[node] ??= [
      ...nodesOf(cell, state.options[cell]! & ~bit),
      ...PEERS[cell]!.filter((p) => state.options[p]! & bit).map((p) => p * 9 + (node % 9)),
    ]);
  };

  let shortest = Infinity;
  let found: Array<[number, number]> = [];
  /** Кандидаты найденной цепочки от конца к началу. */
  let path: number[] = [];
  // Отметки — номер начала цепочки: массивы не нужно очищать.
  const isTrue = new Int16Array(NODES).fill(-1);
  const isFalse = new Int16Array(NODES).fill(-1);
  // От какого кандидата пришли.
  const trueFrom = new Int16Array(NODES);
  const falseFrom = new Int16Array(NODES);
  for (let start = 0; start < NODES; start++) {
    if (strong[start]!.length === 0) continue;
    isFalse[start] = start;
    let wrong = [start];
    for (let length = 2; wrong.length > 0 && length < shortest; length += 2) {
      const right: number[] = [];
      for (const node of wrong) {
        for (const next of strong[node]!) {
          if (isTrue[next] === start) continue;
          isTrue[next] = start;
          trueFrom[next] = node;
          right.push(next);
        }
      }
      for (const end of right) {
        const targets = eitherTrue(state, start, end);
        if (targets.length === 0) continue;
        shortest = length;
        found = targets;
        path = [end];
        for (let wrongNode = trueFrom[end]!; ; wrongNode = trueFrom[path[path.length - 1]!]!) {
          path.push(wrongNode);
          if (wrongNode === start) break;
          path.push(falseFrom[wrongNode]!);
        }
        break;
      }
      wrong = [];
      for (const node of right) {
        for (const next of weakOf(node)) {
          if (isFalse[next] === start) continue;
          isFalse[next] = start;
          falseFrom[next] = node;
          wrong.push(next);
        }
      }
    }
  }
  if (found.length === 0) return 0;
  state.reason = chainReason(state.options, path.reverse());
  for (const [cell, mask] of found) exclude(state, [cell], mask);
  return shortest;
}

/** path — кандидаты от начала: неверный, верный, неверный, верный…; сильные связи — от неверного к верному. */
function chainReason(options: readonly number[], path: readonly number[]): Reason {
  const premise: Candidates[] = [];
  for (let i = 0; i + 1 < path.length; i += 2) {
    const [a, b] = [path[i]!, path[i + 1]!];
    if (cellOf(a) === cellOf(b)) premise.push([cellOf(a), ALL_DIGITS & ~bitOf(a) & ~bitOf(b)]);
    else premise.push(...linkPremise(options, cellOf(a), cellOf(b), bitOf(a)));
  }
  const [first, last] = [path[0]!, path[path.length - 1]!];
  return {
    digits: bitOf(first) | bitOf(last),
    ends: [
      [cellOf(first), lowestDigit(bitOf(first))],
      [cellOf(last), lowestDigit(bitOf(last))],
    ],
    cells: [...new Set(path.map(cellOf))],
    area: [],
    unit: null,
    across: null,
    premise: () => premise,
  };
}

/** Противоречие: клетке не осталось цифры или цифре — места в группе. */
const isBroken = (state: LogicState): boolean =>
  CELLS.some((cell) => state.values[cell] === 0 && state.options[cell] === 0) ||
  UNITS.some(
    (unit) =>
      unit.reduce((mask, cell) => mask | (state.values[cell] ? digitBit(state.values[cell]!) : state.options[cell]!), 0) !==
      ALL_DIGITS,
  );

/** Ставит все цифры, которые следуют из уже поставленных одиночными приёмами. */
function followSingles(state: LogicState): void {
  let found = 1;
  while (found) found = hiddenSingle(state) || nakedSingle(state);
}

/** Ведёт ли цифра (бит) в клетке к противоречию. */
function contradicts(state: LogicState, cell: number, bit: number, nested?: Technique['apply']): boolean {
  const guess: LogicState = { ...state, values: [...state.values], options: [...state.options] };
  place(guess, cell, bit);
  followSingles(guess);
  while (nested && guess.left > 0 && !isBroken(guess) && nested(guess)) followSingles(guess);
  return guess.left > 0 && isBroken(guess);
}

/**
 * От противного: «допустим, здесь эта цифра» — и если простые следствия ведут к противоречию, её здесь нет. С nested
 * внутри предположения можно делать другое. Клетки с меньшим числом вариантов — первыми: их проще проверить.
 */
const refutation = (nested?: Technique['apply']) => (state: LogicState): number => {
  const open = CELLS.filter((cell) => state.options[cell]).sort(
    (a, b) => bitCount(state.options[a]!) - bitCount(state.options[b]!),
  );
  for (const cell of open) {
    for (let options = state.options[cell]!; options; options &= options - 1) {
      const bit = options & -options;
      if (!contradicts(state, cell, bit, nested)) continue;
      state.reason = { digits: bit, cells: [cell], area: [], unit: null, across: null, premise: () => null };
      return exclude(state, [cell], bit);
    }
  }
  return 0;
};

const simpleRefutation = refutation();

/** Держится ли рассуждение «от противного» и с вариантами options — для объяснения подсказки. */
export const stillRefuted = (state: LogicState, options: number[], cell: number, bit: number, nested: boolean): boolean =>
  contradicts({ ...state, options }, cell, bit, nested ? simpleRefutation : undefined);

export const TECHNIQUES: readonly Technique[] = [
  { id: 'hiddenSingle', tier: 1, apply: hiddenSingle },
  { id: 'nakedSingle', tier: 2, apply: nakedSingle },
  { id: 'locked', tier: 2, apply: locked },
  { id: 'nakedPair', tier: 2, apply: nakedSet(2) },
  { id: 'hiddenPair', tier: 2, apply: hiddenSet(2) },
  { id: 'nakedTriple', tier: 2, apply: nakedSet(3) },
  { id: 'xWing', tier: 3, apply: fish(2) },
  { id: 'turbot', tier: 3, apply: turbot },
  { id: 'hiddenTriple', tier: 3, apply: hiddenSet(3) },
  { id: 'wing', tier: 3, apply: wing },
  { id: 'swordfish', tier: 3, apply: fish(3) },
  { id: 'nakedQuad', tier: 3, apply: nakedSet(4) },
  { id: 'chain', tier: 4, apply: chain },
  { id: 'refutation', tier: 5, apply: simpleRefutation },
  { id: 'nested', tier: 6, apply: refutation(simpleRefutation) },
];

export interface LogicResult {
  solved: boolean;
  digits: Digits;
  /** Сколько раз понадобились приёмы самой ступени tier, не считая одиночных цифр. */
  patterns: number;
  /** Длина самой длинной цепочки в кандидатах; 0 — цепочек не было. */
  longestChain: number;
}

/** Решает приёмами не старше tier, каждый раз самым простым из сработавших. */
export function solveByLogic(digits: Digits, tier: Tier): LogicResult {
  const state = createState(digits);
  const known = TECHNIQUES.filter((technique) => technique.tier <= tier);
  let patterns = 0;
  let longestChain = 0;
  while (state.left > 0) {
    let size = 0;
    const used = known.find((technique) => (size = technique.apply(state)) > 0);
    if (!used) break;
    if (used.tier === tier && used.id !== 'hiddenSingle' && used.id !== 'nakedSingle') patterns++;
    if (used.id === 'chain') longestChain = Math.max(longestChain, size);
  }
  return { solved: state.left === 0, digits: state.values, patterns, longestChain };
}

/** Сколько клеток можно заполнить прямо сейчас самым простым приёмом. */
export function openings(digits: Digits): number {
  const state = createState(digits);
  const cells = UNITS.flatMap((unit) => {
    const singles = singlePlaces(state, unit);
    return unit.filter((cell) => state.options[cell]! & singles);
  });
  return new Set(cells).size;
}

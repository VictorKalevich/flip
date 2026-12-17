import { describe, expect, it } from 'vitest';
import {
  COLOR_COUNT_OPTIONS,
  COLOR_IDS,
  type ColorId,
  type ColorRound,
  DEFAULT_COLOR_COUNT,
  DEFAULT_MEMORIZE_SECONDS,
  EXTRA_COLORS,
  MEMORIZE_MS,
  MEMORIZE_OPTIONS,
  RECALL_MS,
  UNIQUE_COLOR_IDS,
  check,
  isColorCount,
  isMemorizeSeconds,
  newRound,
  placeColor,
  scoreRound,
  tapSlot,
  tick,
  timeLeft,
  verdict,
} from './colorMemory';
import { mulberry32 } from './rng';

const T0 = 1_000_000;
const ADDED: ColorId[] = ['lime', 'maroon', 'olive', 'peach'];
const SAMPLE: ColorId[] = ['red', 'orange', 'yellow', 'green', 'lightblue', 'blue', 'purple', 'pink', 'brown', 'black'];

/** Раунд в фазе расстановки с известным примером. */
function recall(answer: (ColorId | null)[] = Array(10).fill(null), active: number | null = 0): ColorRound {
  return {
    sample: SAMPLE,
    palette: COLOR_IDS.slice(0, 12),
    uniqueColors: false,
    answer,
    active,
    phase: 'recall',
    phaseStartedAt: T0,
    memorizeMs: MEMORIZE_MS,
  };
}

describe('палитра', () => {
  it('12 основных цветов в порядке показа и 4 дополнительных (006 FR-004)', () => {
    expect(COLOR_IDS).toEqual(['red', 'orange', 'yellow', 'green', 'lightblue', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray', ...ADDED]);
    expect(MEMORIZE_MS).toBe(15_000);
    expect(RECALL_MS).toBe(60_000);
  });

  it('уникальные цвета: из голубых оттенков — только бирюзовый (005 FR-004)', () => {
    expect(UNIQUE_COLOR_IDS).toEqual(['red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray', ...ADDED]);
  });
});

describe('набор и палитра раунда (фича 005)', () => {
  const seeds = Array.from({ length: 100 }, (_, i) => i + 1);

  it('по умолчанию — уникальные цвета и лишние цвета в палитре', () => {
    for (const seed of seeds) {
      const r = newRound(mulberry32(seed), T0);
      expect(r.uniqueColors).toBe(true);
      expect(r.palette).toEqual(UNIQUE_COLOR_IDS.slice(0, 12));
      for (const c of r.sample) expect(UNIQUE_COLOR_IDS).toContain(c);
    }
  });

  it('уникальные цвета выключены — прежний набор', () => {
    for (const seed of seeds) {
      const r = newRound(mulberry32(seed), T0, { uniqueColors: false });
      expect(r.uniqueColors).toBe(false);
      expect(r.palette).toEqual(COLOR_IDS.slice(0, 12));
      for (const c of r.sample) expect(COLOR_IDS).toContain(c);
    }
  });

  it.each([true, false])('без лишних цветов палитра — ровно цвета примера в порядке набора (уникальные: %s)', (uniqueColors) => {
    const set: readonly ColorId[] = uniqueColors ? UNIQUE_COLOR_IDS : COLOR_IDS;
    for (const seed of seeds) {
      const r = newRound(mulberry32(seed), T0, { uniqueColors, extraColors: false });
      expect(r.palette).toEqual(set.filter((c) => r.sample.includes(c)));
      expect(r.palette).toHaveLength(DEFAULT_COLOR_COUNT);
    }
  });
});

describe('количество цветов (фича 006)', () => {
  const seeds = Array.from({ length: 100 }, (_, i) => i + 1);

  it('варианты 6–14, по умолчанию 10', () => {
    expect(COLOR_COUNT_OPTIONS).toEqual([6, 8, 10, 12, 14]);
    expect(DEFAULT_COLOR_COUNT).toBe(10);
    expect(EXTRA_COLORS).toBe(2);
    expect(COLOR_COUNT_OPTIONS.every(isColorCount)).toBe(true);
    expect([0, 7, 16, 10.5, '10', null].some(isColorCount)).toBe(false);
  });

  describe.each(COLOR_COUNT_OPTIONS)('%i', (colorCount) => {
    it.each([true, false])('пример из разных цветов, палитра — он и 2 лишних в порядке набора (уникальные: %s)', (uniqueColors) => {
      const set: readonly ColorId[] = uniqueColors ? UNIQUE_COLOR_IDS : COLOR_IDS;
      for (const seed of seeds) {
        const r = newRound(mulberry32(seed), T0, { colorCount, uniqueColors });
        expect(new Set(r.sample).size).toBe(colorCount);
        expect(r.sample).toHaveLength(colorCount);
        expect(r.answer).toEqual(Array(colorCount).fill(null));
        expect(r.palette).toEqual(set.filter((c) => r.palette.includes(c)));
        expect(r.palette).toHaveLength(colorCount + EXTRA_COLORS);
        for (const c of r.sample) expect(r.palette).toContain(c);
      }
    });

    it('без лишних палитра — ровно цвета примера', () => {
      for (const seed of seeds) {
        const r = newRound(mulberry32(seed), T0, { colorCount, extraColors: false });
        expect([...r.palette].sort()).toEqual([...r.sample].sort());
      }
    });

    it('полоска заполняется целиком, все верны — «идеально»', () => {
      let r = tick(newRound(mulberry32(7), T0, { colorCount }), T0 + MEMORIZE_MS);
      for (const c of r.sample) r = placeColor(r, c);
      expect(r.active).toBeNull();
      expect(scoreRound(r).correct).toBe(colorCount);
      expect(verdict(colorCount, colorCount)).toBe('perfect');
      expect(tapSlot(r, colorCount)).toBe(r);
    });
  });

  it('дополнительные цвета — только когда основных не хватает', () => {
    const used = (colorCount: 6 | 8 | 10 | 12 | 14) =>
      ADDED.filter((c) => seeds.some((seed) => newRound(mulberry32(seed), T0, { colorCount }).palette.includes(c)));
    expect(used(6)).toEqual([]);
    expect(used(10)).toEqual([]);
    expect(used(12)).toEqual(['lime', 'maroon']);
    expect(used(14)).toEqual(ADDED);
  });

  it('при 6 цветах лишние — случайные', () => {
    const extras = new Set(
      seeds.flatMap((seed) => {
        const r = newRound(mulberry32(seed), T0, { colorCount: 6 });
        return r.palette.filter((c) => !r.sample.includes(c));
      }),
    );
    expect(extras.size).toBe(12);
  });

  it('неверное количество — 10', () => {
    expect(newRound(mulberry32(1), T0, { colorCount: 16 as never }).sample).toHaveLength(10);
  });
});

describe('время запоминания (фича 004)', () => {
  it('варианты 5–30 с, по умолчанию 15', () => {
    expect(MEMORIZE_OPTIONS).toEqual([5, 10, 15, 20, 30]);
    expect(DEFAULT_MEMORIZE_SECONDS).toBe(15);
    expect(isMemorizeSeconds(30)).toBe(true);
    expect([0, 3, 31, 60, 12.5, '10', null].some(isMemorizeSeconds)).toBe(false);
  });

  it('раунд показывает пример выбранное время', () => {
    const r = newRound(mulberry32(1), T0, { memorizeSeconds: 30 });
    expect(r.memorizeMs).toBe(30_000);
    expect(timeLeft(r, T0)).toBe(30_000);
    expect(tick(r, T0 + 29_999)).toBe(r);
    const next = tick(r, T0 + 30_000);
    expect(next.phase).toBe('recall');
    expect(next.phaseStartedAt).toBe(T0 + 30_000);
    expect(tick(r, T0 + 30_000 + RECALL_MS).phase).toBe('result');
  });

  it('5 секунд', () => {
    const r = newRound(mulberry32(1), T0, { memorizeSeconds: 5 });
    expect(tick(r, T0 + 4999)).toBe(r);
    expect(tick(r, T0 + 5000).phase).toBe('recall');
  });

  it('неверное время — 15 с', () => {
    expect(newRound(mulberry32(1), T0, { memorizeSeconds: 45 as never }).memorizeMs).toBe(15_000);
  });
});

describe('newRound', () => {
  it('показ: 10 разных цветов из палитры, ответ пуст, выбрана первая ячейка (FR-002)', () => {
    const r = newRound(mulberry32(1), T0);
    expect(r.phase).toBe('memorize');
    expect(r.phaseStartedAt).toBe(T0);
    expect(r.sample).toHaveLength(10);
    expect(new Set(r.sample).size).toBe(10);
    for (const c of r.sample) expect(r.palette).toContain(c);
    expect(r.answer).toEqual(Array(10).fill(null));
    expect(r.active).toBe(0);
  });

  it('пример случайный', () => {
    expect(newRound(mulberry32(1), T0).sample).not.toEqual(newRound(mulberry32(2), T0).sample);
  });
});

describe('tick и timeLeft (FR-003, FR-008, FR-011)', () => {
  const r = newRound(mulberry32(3), T0);

  it('до 15 с — показ, тот же объект', () => {
    expect(tick(r, T0 + MEMORIZE_MS - 1)).toBe(r);
    expect(timeLeft(r, T0 + 2500)).toBe(12_500);
  });

  it('через 15 с — расстановка, отсчёт от конца показа', () => {
    const next = tick(r, T0 + MEMORIZE_MS + 400);
    expect(next.phase).toBe('recall');
    expect(next.phaseStartedAt).toBe(T0 + MEMORIZE_MS);
    expect(timeLeft(next, T0 + MEMORIZE_MS + 400)).toBe(RECALL_MS - 400);
  });

  it('через 75 с — результат, даже если тиков между ними не было', () => {
    const next = tick(r, T0 + MEMORIZE_MS + RECALL_MS + 5);
    expect(next.phase).toBe('result');
    expect(timeLeft(next, T0 + 10 ** 9)).toBe(0);
  });

  it('конец минуты сохраняет текущую расстановку', () => {
    const filled = placeColor(recall(), 'red');
    expect(tick(filled, T0 + RECALL_MS).answer[0]).toBe('red');
    expect(tick(filled, T0 + RECALL_MS).phase).toBe('result');
  });

  it('время не уходит в минус, результат не меняется', () => {
    expect(timeLeft(r, T0 + 10 ** 9)).toBe(0);
    const done = check(recall());
    expect(tick(done, T0 + 10 ** 9)).toBe(done);
  });
});

describe('placeColor (FR-004, FR-006)', () => {
  it('ставит цвет в выбранную ячейку и выбирает следующую пустую', () => {
    const r = placeColor(recall(), 'blue');
    expect(r.answer[0]).toBe('blue');
    expect(r.active).toBe(1);
  });

  it('следующая пустая ищется по кругу', () => {
    const answer: (ColorId | null)[] = [null, 'red', ...Array(7).fill(null), 'gray'];
    answer[2] = 'pink';
    const r = placeColor(recall(answer, 9), 'blue');
    expect(r.answer[9]).toBe('blue');
    expect(r.active).toBe(0);
  });

  it('пустых не осталось — ни одна ячейка не выбрана; палитра тогда ничего не делает', () => {
    const answer = [...SAMPLE.slice(0, 9), null];
    const full = placeColor(recall(answer, 9), 'white');
    expect(full.active).toBeNull();
    expect(placeColor(full, 'gray')).toBe(full);
  });

  it('цвета, который уже в полоске, в палитре нет — без изменений (005 FR-005)', () => {
    const r = tapSlot(placeColor(recall(), 'green'), 4);
    expect(placeColor(r, 'green')).toBe(r);
  });

  it('цвета не из палитры раунда — без изменений', () => {
    const r = { ...recall(), palette: SAMPLE };
    expect(placeColor(r, 'gray')).toBe(r);
  });

  it('вне расстановки ничего не меняет', () => {
    const m = newRound(mulberry32(1), T0);
    expect(placeColor(m, 'red')).toBe(m);
    const done = check(recall());
    expect(placeColor(done, 'red')).toBe(done);
  });
});

describe('tapSlot (005 FR-006)', () => {
  it('выбирает пустую ячейку', () => {
    expect(tapSlot(recall(), 6).active).toBe(6);
  });

  it('нажатие на заполненную ячейку возвращает цвет в палитру и выбирает её', () => {
    const r = placeColor(placeColor(recall(), 'red'), 'blue');
    expect(r.active).toBe(2);
    const back = tapSlot(r, 0);
    expect(back.answer.slice(0, 3)).toEqual([null, 'blue', null]);
    expect(back.active).toBe(0);
    expect(placeColor(back, 'red').answer[0]).toBe('red');
  });

  it('при полной полоске возвращённый цвет освобождает ячейку для другого', () => {
    const full = recall([...SAMPLE], null);
    const back = tapSlot(full, 7);
    expect(back.answer[7]).toBeNull();
    expect(back.active).toBe(7);
    const again = placeColor(back, 'white');
    expect(again.answer[7]).toBe('white');
    expect(again.active).toBeNull();
  });

  it('нажатие на выбранную пустую ячейку ничего не меняет', () => {
    const r = recall();
    expect(tapSlot(r, 0)).toBe(r);
  });

  it('неверный индекс и чужая фаза — без изменений', () => {
    const r = recall();
    expect(tapSlot(r, -1)).toBe(r);
    expect(tapSlot(r, 10)).toBe(r);
    expect(tapSlot(r, 2.5)).toBe(r);
    const m = newRound(mulberry32(1), T0);
    expect(tapSlot(m, 3)).toBe(m);
  });
});

describe('check, scoreRound, verdict (FR-007, FR-009)', () => {
  it('«Проверить» завершает расстановку', () => {
    expect(check(recall()).phase).toBe('result');
    const m = newRound(mulberry32(1), T0);
    expect(check(m)).toBe(m);
  });

  it('считает совпадения по позициям, пустые — ошибки', () => {
    const answer: (ColorId | null)[] = [...SAMPLE];
    answer[1] = 'yellow';
    answer[2] = 'orange';
    answer[9] = null;
    const { marks, correct } = scoreRound(recall(answer));
    expect(marks).toEqual([true, false, false, true, true, true, true, true, true, false]);
    expect(correct).toBe(7);
    expect(scoreRound(recall([...SAMPLE])).correct).toBe(10);
    expect(scoreRound(recall()).correct).toBe(0);
  });

  it('оценка', () => {
    expect([10, 9, 7, 6, 4, 3, 0].map((n) => verdict(n, 10))).toEqual(['perfect', 'great', 'great', 'good', 'good', 'try', 'try']);
    expect([6, 5, 4, 3, 2].map((n) => verdict(n, 6))).toEqual(['perfect', 'great', 'good', 'good', 'try']);
    expect([14, 13, 10, 9, 6, 5].map((n) => verdict(n, 14))).toEqual(['perfect', 'great', 'great', 'good', 'good', 'try']);
  });
});

describe('случайные действия', () => {
  it('цвет не повторяется, выбранная ячейка в пределах полоски', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const rng = mulberry32(seed);
      let r = tick(newRound(rng, T0), T0 + MEMORIZE_MS);
      for (let step = 0; step < 200; step++) {
        r = rng() < 0.6 ? placeColor(r, r.palette[Math.floor(rng() * r.palette.length)]!) : tapSlot(r, Math.floor(rng() * 10));
        const used = r.answer.filter((c) => c !== null);
        expect(new Set(used).size).toBe(used.length);
        expect(r.answer).toHaveLength(10);
        if (r.active !== null) expect(r.active >= 0 && r.active < 10).toBe(true);
      }
    }
  });
});

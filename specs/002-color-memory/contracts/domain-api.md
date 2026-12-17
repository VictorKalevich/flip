# Contract: `src/domain/colorMemory.ts`

```ts
COLOR_IDS: readonly ColorId[]            // 12 основных и 4 дополнительных (фича 006), порядок палитры
UNIQUE_COLOR_IDS: readonly ColorId[]     // так же, сильно различающиеся (фича 005)
type ColorId = (typeof COLOR_IDS | typeof UNIQUE_COLOR_IDS)[number]
COLOR_COUNT_OPTIONS = [6, 8, 10, 12, 14]; DEFAULT_COLOR_COUNT = 10; EXTRA_COLORS = 2; MEMORIZE_MS = 15_000; RECALL_MS = 60_000
type ColorPhase = 'memorize' | 'recall' | 'result'
interface ColorRound {
  sample: readonly ColorId[]; answer: readonly (ColorId | null)[];
  active: number | null; phase: ColorPhase; phaseStartedAt: number; memorizeMs: number
  uniqueColors: boolean; palette: readonly ColorId[]     // фича 005
}
interface RoundOptions { memorizeSeconds: MemorizeSeconds; colorCount: ColorCount; extraColors: boolean; uniqueColors: boolean }
newRound(rng: Rng, now: number, options?: Partial<RoundOptions>): ColorRound
tick(round: ColorRound, now: number): ColorRound        // без изменений — тот же объект
timeLeft(round: ColorRound, now: number): number         // мс, ≥ 0
placeColor(round: ColorRound, color: ColorId): ColorRound
tapSlot(round: ColorRound, index: number): ColorRound
check(round: ColorRound): ColorRound
scoreRound(round: ColorRound): { marks: boolean[]; correct: number }
type Verdict = 'perfect' | 'great' | 'good' | 'try'
verdict(correct: number, total: number): Verdict
```

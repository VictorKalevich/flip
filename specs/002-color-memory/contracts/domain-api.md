# Contract: `src/domain/colorMemory.ts`

```ts
COLOR_IDS: readonly ColorId[]            // 12, порядок палитры
type ColorId = (typeof COLOR_IDS)[number]
STRIP_LENGTH = 10; MEMORIZE_MS = 10_000; RECALL_MS = 60_000
type ColorPhase = 'memorize' | 'recall' | 'result'
interface ColorRound {
  sample: readonly ColorId[]; answer: readonly (ColorId | null)[];
  active: number | null; phase: ColorPhase; phaseStartedAt: number
}
newRound(rng: Rng, now: number): ColorRound
tick(round: ColorRound, now: number): ColorRound        // без изменений — тот же объект
timeLeft(round: ColorRound, now: number): number         // мс, ≥ 0
placeColor(round: ColorRound, color: ColorId): ColorRound
tapSlot(round: ColorRound, index: number): ColorRound
check(round: ColorRound): ColorRound
scoreRound(round: ColorRound): { marks: boolean[]; correct: number }
type Verdict = 'perfect' | 'great' | 'good' | 'try'
verdict(correct: number): Verdict
```

# Contract: функции домена для интерфейса

`src/domain` — чистые функции; интерфейс пользуется только ими. Подробные правила — `data-model.md`.

```ts
// rng.ts
type Rng = () => number;                                   // [0, 1), как Math.random
mulberry32(seed: number): Rng
shuffle<T>(items: readonly T[], rng: Rng): T[]             // новая перемешанная копия (Фишер–Йетс)
sample<T>(items: readonly T[], count: number, rng: Rng): T[] // count разных элементов; count > length — ошибка

// timing.ts
MISMATCH_HOLD_MS = 900
WIN_DELAY_MS = 600

// levels.ts
interface Grid { short: number; long: number }
LEVEL_GRIDS: readonly Grid[]                                // 7 размеров
gridForLevel(level: number): Grid
pairsForGrid(grid: Grid): number

// boardLayout.ts
interface BoardLayout { cols: number; rows: number; cardW: number; cardH: number; gap: number }
boardLayout(grid: Grid, width: number, height: number): BoardLayout

// memoryGame.ts
type CardState = 'down' | 'up' | 'matched'
interface Card { id: number; face: number; state: CardState }
interface MemoryGame { cards: readonly Card[]; open: readonly number[]; moves: number; pairsFound: number; totalPairs: number }
newGame(pairs: number, imageCount: number, rng: Rng): MemoryGame
flip(game: MemoryGame, index: number): MemoryGame          // нет изменений → тот же объект
hideMismatch(game: MemoryGame): MemoryGame                 // нет изменений → тот же объект
isWon(game: MemoryGame): boolean
isMismatchPending(game: MemoryGame): boolean
type FlipOutcome = 'none' | 'flip' | 'match' | 'miss' | 'win'
flipOutcome(prev: MemoryGame, next: MemoryGame): FlipOutcome

// cardSets.ts
type CardSetId = 'animals' | 'food' | 'transport' | 'nature' | 'play'
interface CardSet { id: CardSetId; images: readonly string[]; preview: readonly string[] }
CARD_SETS: readonly CardSet[]
cardSetById(id: CardSetId): CardSet

// settings.ts
type Lang = 'ru' | 'en'
interface Settings { lang: Lang; sound: boolean; cardSet: CardSetId }
detectLang(systemLang: string | undefined): Lang
defaultSettings(systemLang: string | undefined): Settings
parseSettings(raw: string | null, systemLang: string | undefined): Settings

// progress.ts
interface Progress { level: number }
parseProgress(raw: string | null): Progress
completeLevel(progress: Progress, completedLevel: number): Progress
```

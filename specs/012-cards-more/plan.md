# Implementation Plan: «Карточки» — сохранение, результаты, уровни, тройки

**Branch**: `012-cards-more` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Правила «Карточек» обобщаются с пар на группы по 2 или 3; поле сериализуется в `localStorage`; общий модуль результатов
(`results.ts`) и панель статистики — для «Карточек», а дальше для «Цветов» и «Уравнений».

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:progress` дополнен, новые ключи
`flip:v1:cards-game`, `flip:v1:cards-results`, поля настроек `matchKind`, `moveLimit` · **Testing**: Vitest — домен тестами вперёд,
отрисовка экранов; сохранение и окна — в WebKit

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн, iOS 16.4+ | эмодзи Unicode ≤ 14; `<select>` — системный | ✅ |
| II. Приватность | только `localStorage`; повреждённое поле — поля нет | ✅ |
| III. Домен, TDD | правила, лимиты, разбор сохранений, результаты — чистые функции, тест первым | ✅ |
| IV. Дизайн-система | выбор из списка, последние результаты, текст на карточке, окно без кубка — сначала в `design.md` | ✅ |
| V. Локализация | новые строки — ru/en; алфавит набора «Буквы» — по языку | ✅ |
| VI. Простота | один набор правил на пары и тройки; одно сохранённое поле | ✅ |

## Decisions

- **Правило хода** одно на пары и тройки: открытые карточки одинаковы и их столько, сколько нужно, — найдены; одинаковы, но меньше —
  ждём следующую; последняя отличается — несовпадение, ход засчитан.
- **Лимит** записан в самом поле: смена настройки не меняет начатую игру. Числа — из симуляции игрока, который помнит K последних
  карточек: пары 6×8 — медиана 38 ходов при полной памяти, 51 при K = 10, 80 при K = 5; тройки — 33, 81, 259. Начало лимита (96 и 144)
  проходит K = 10 почти всегда, предел (48 и 60) — нужна память на 13 и больше карточек.
- **Уровень — системный `<select>`**, а не «− N +»: на высоких уровнях шагов слишком много, а список iOS открывается одним нажатием.
- **Прогресс** дополнен совместимо: `level` читается и прежней версией.
- **Результаты** — общий модуль: число, лучший, сумма, 5 последних; что лучше — больше или меньше — параметр. «Судоку» остаётся на
  своей статистике: у неё есть сыгранные без зачёта.
- **«Буквы»** — по 26 в каждом алфавите: номер картинки годится для обоих языков. Русские — без Ё, Й, Щ, Ъ, Ы, Ь, Э (похожи на соседей).

## Data Model

```text
MatchKind = 'pairs' | 'triples'
Settings + matchKind: MatchKind ('pairs') + moveLimit: boolean (true)

MemoryGame { cards, open, moves, found, total, groupSize: 2 | 3, moveLimit: number | null }
isWon · isLost (лимит исчерпан, не всё найдено) · isStarted (есть ход или открытая карточка)

gridForLevel(kind, level) · moveLimitForLevel(kind, level) → number | null

LevelProgress { level (открыт), current (выбран) }; Progress = Record<MatchKind, LevelProgress>
completeLevel(progress, kind, n) → level = max(level, n + 1), current = n + 1
selectLevel(progress, kind, n)

CardsField { kind, level, cardSet, game }  →  flip:v1:cards-game
  { "kind", "level", "cardSet", "faces": [..], "states": "d-u-m…", "moves", "limit" }

Results { count, best, total, last[≤5] (последний — первый) }
addResult(results, value, better) · average · resultKind(best, value, better) · parseResults
ResultsBook = Record<ключ условий, Results>; ключ «Карточек» — `<kind>-<level>`  →  flip:v1:cards-results
```

## Project Structure

```text
src/domain/memoryGame.ts · levels.ts · progress.ts · cardSets.ts · cardsField.ts · results.ts · settings.ts (+ тесты)
src/storage/local.ts · src/i18n/strings.ts
src/ui/components/Controls.tsx (Picker) · StatsPanel.tsx · Celebration.tsx · CardsResult.tsx · Board.tsx · MemoryCard.tsx
src/ui/screens/CardsModeScreen.tsx · CardsScreen.tsx · HomeScreen.tsx · SudokuModeScreen.tsx · src/ui/App.tsx · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

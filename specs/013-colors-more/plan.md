# Implementation Plan: «Цвета» — «Готово», результаты, время ответа, автоматическая сложность

**Branch**: `013-colors-more` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Раунд «Цветов» получает время ответа, обратный порядок, повторы и признак «повтор той же полоски»; результаты — общий модуль
`results.ts` (фича 012) с ключом из настроек раунда.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: поля настроек `recallSeconds`, `autoColorCount`,
`reverseColors`, `repeatColors`; новый ключ `flip:v1:colors-results` · **Testing**: Vitest — домен тестами вперёд, отрисовка; переходы
фаз — в WebKit

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | только `localStorage` | ✅ |
| III. Домен, TDD | новые правила — в `colorMemory.ts`, время и `Rng` параметрами, тест первым | ✅ |
| IV. Дизайн-система | существующие компоненты; строка под оценкой и кнопка повтора — сначала в `design.md` | ✅ |
| V. Локализация | новые строки — ru/en | ✅ |
| VI. Простота | умолчания новых полей — прежнее поведение | ✅ |

## Decisions

- **Время «Любое»** — `recallSeconds: 0`; в раунде `recallMs: null`, `tick` его не заканчивает.
- **Обратный порядок** меняет только проверку: верный ответ — `target(round)`.
- **Повторы**: разных цветов — две трети полоски (6 → 4, 10 → 7, 14 → 10), остальные места — их вторые экземпляры, соседние не
  совпадают. Цвет встречается не больше двух раз.
- **Повтор той же полоски** — тот же раунд с начала, `practice: true`: не идёт в результаты и в автоматическую сложность.
- **Ключ результатов** — все настройки раунда: число цветов, показ, ответ и включённые переключатели.

## Data Model

```text
RoundOptions + recallSeconds: 30 | 60 | 120 | 0 (60) + reverseColors (false) + repeatColors (false)
Settings + autoColorCount (false)

ColorRound + recallMs: number | null + reverse + repeats + practice
finishMemorize(round, now) · repeatRound(round, now) · target(round)
timeLeft(round, now) → number | null
nextColorCount(count, correct) → ColorCount
roundKey(options) → «10-15-60-extra-unique»  →  flip:v1:colors-results: ResultsBook (больше — лучше)
```

## Project Structure

```text
src/domain/colorMemory.ts · settings.ts (+ тесты) · src/storage/local.ts · src/i18n/strings.ts
src/ui/useColors.ts · src/ui/components/ColorsResultHead.tsx
src/ui/screens/ColorsScreen.tsx · ColorsModeScreen.tsx · HomeScreen.tsx · src/ui/App.tsx · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

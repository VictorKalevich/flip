# Implementation Plan: Задание дня

**Branch**: `016-daily-task` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Дата → зерно случайности → задание. Играют на тех же экранах игр, но со своим сохранением и своим окном в конце.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: новый ключ `flip:v1:daily` · **Testing**: Vitest —
домен тестами вперёд, отрисовка плитки; смена дня и дни подряд — в WebKit с подменой даты

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | задание создаётся на телефоне, хранится там же | ✅ |
| III. Домен, TDD | `daily.ts` — чистые функции, дата — параметром, тест первым | ✅ |
| IV. Дизайн-система | плитка режима и окно поздравления — существующие компоненты | ✅ |
| V. Локализация | новые строки — ru/en | ✅ |
| VI. Простота | экраны игр переиспользуются; своих рекордов у задания нет | ✅ |

## Decisions

- **Зерно** — FNV-1a от строки даты, генератор — `mulberry32`, как везде.
- **День недели** выбирает игру: без таблицы на год и без повторов подряд.
- **Одно начатое задание**: судоку и поле «Карточек» хранятся в своём формате, у «Уравнений» — сколько задач разобрано: они
  восстанавливаются повтором с того же зерна. У «Цветов» хранить нечего.
- **Экраны игр** получают свой итог снаружи (`result`) и без `onNewGame` / `onAgain` не показывают «ещё раз».

## Data Model

```text
DailyTask = { game: 'sudoku', level } | { game: 'cards', kind, level, cardSet } | { game: 'colors' } | { game: 'equations' }
localDate(date) → «2026-12-18» · previousDay(day) · dailyTask(day) · dailyRng(day)

DailyLog { last: день | null, streak, best }
completeDay(log, day) · streakOn(log, day)

DailyStart { day, sudoku?: SudokuGame, cards?: CardsField, solved?: number }
DailyState { log, start: DailyStart | null }  →  flip:v1:daily
```

## Project Structure

```text
src/domain/daily.ts · cardsField.ts (+ тесты) · src/storage/local.ts · src/i18n/strings.ts
src/ui/useDaily.ts · src/ui/screens/DailyScreen.tsx · HomeScreen.tsx · SudokuScreen.tsx · CardsScreen.tsx · ColorsScreen.tsx ·
EquationsScreen.tsx · src/ui/components/{Celebration,SeriesSummary,Icons}.tsx · src/ui/App.tsx
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

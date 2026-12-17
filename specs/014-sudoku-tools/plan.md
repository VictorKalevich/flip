# Implementation Plan: «Судоку» — развилки, подсказка с объяснением, проверка, метки, клавиатура

**Branch**: `014-sudoku-tools` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Позиция игры дополняется метками, слоями развилок и их глубиной; история получает «вперёд» и сохраняется разностями. Приёмы логики
сообщают, на чём держится каждое применение, — из этого складывается объяснение подсказки.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:sudoku-games` дополнен совместимо, поля
настроек `sudokuHints`, `sudokuCheck` · **Testing**: Vitest — домен тестами вперёд, отрисовка, разбор клавиш; остальное — в WebKit ·
**Performance**: подсказка < 1 с, генератор не медленнее прежнего

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | только `localStorage`; повреждённая история отбрасывается, игра остаётся | ✅ |
| III. Домен, TDD | правила, подсказка, сохранение — чистые функции, тест первым | ✅ |
| IV. Дизайн-система | два ряда действий, клавиши цветов, панель подсказки, токены развилок и меток — сначала в `design.md`, контраст — в `theme.test.ts` | ✅ |
| V. Локализация | тексты приёмов — ru/en, домен отдаёт только коды и цифры | ✅ |
| VI. Простота | без новых зависимостей; «Вернуться» — обычный ход | ✅ |

## Decisions

- **Развилка** — ход, увеличивающий `depth`. «Вернуться» находит в истории последнюю позицию с меньшей глубиной и ставит её как новый
  ход — поэтому и возврат можно отменить. Отдельного списка развилок нет.
- **Цвет цифр после развилки** — слой клетки: глубина, на которой цифра поставлена.
- **История** хранится разностями соседних позиций от последней к первой: ход меняет 1–20 клеток, а позиция — это 324 числа.
- **Основание приёма** (`Reason.premise`) — каких вариантов не должно быть, чтобы он был верен. От цифры назад оставляются только шаги,
  чьи исключения входят в основания следующих. Для «от противного» основание ищется пробой: какие из прежних исключений можно вернуть,
  чтобы противоречие осталось.
- **Выбранная клетка**: приёмы без постановки других цифр, до «Экстрима» включительно и не длиннее 6 шагов (без предела бывало до
  80); не вышло — «коротко не объяснить».
- **Метка** — рамка внутри клетки, а не фон: контраст цифр и пометок не меняется.
- **Помощь** — `help`: просмотр подсказки (`hint`) или проверка (`check`); в шапке видно какая.

Альтернативы: хранить полные позиции — до 300 КБ на игру; объяснять все шаги подряд — на «Безумии» до двух десятков лишних.

## Data Model

```text
Position { values, notes, colors: 0–4, layers: глубина цифры, depth }
SudokuGame + future: Position[] (ближняя — первая) + help: 'check' | 'hint' | null

fork · canReturn · returnToFork · undo · redo · setColor · clearColors · hasColors
canFillNotes · fillNotes (только клетки без пометок) · wrongCells · withHelp

LogicState + reason: Reason | null
Reason { digits, cells, area, premise: () => [клетка, биты][] | null }

HintStep { technique, digits, cells, area, unit, across, options, removed: [клетка, биты][], place: boolean }
Hint { kind: 'steps' | 'mistake' | 'plain', cell, digit, steps }
findHint(game, selected) → Hint

SavedGame + colors, layers: 81 цифра / числа · depth · help · history, future: number[][]
Settings + sudokuHints (true) + sudokuCheck (false)
```

## Project Structure

```text
src/domain/sudokuGame.ts · sudokuLogic.ts · sudokuHints.ts · sudokuSaves.ts · settings.ts (+ тесты)
src/i18n/strings.ts · src/ui/theme.css · app.css · sudokuKeys.ts (+ тест)
src/ui/components/SudokuBoard.tsx · SudokuTools.tsx · SudokuKeypad.tsx · SudokuHint.tsx · Controls.tsx · Icons.tsx
src/ui/screens/SudokuScreen.tsx · SudokuModeScreen.tsx · src/ui/App.tsx
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

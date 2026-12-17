# Implementation Plan: Предыдущая задача в «Уравнениях»

**Branch**: `008-previous-equation` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Ход игры «Уравнения» помнит до трёх задач назад и задачи впереди — как история в браузере. На карточке слева вверху —
плашка «Предыдущая задача».

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: не меняется · **Testing**: Vitest — домен
тестами вперёд, отрисовка; раскладка — в браузере · **Platform**: iOS Safari 16.4+

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| III. Домен, TDD | `previousEquation`, история в `nextEquation` — тест первым | ✅ |
| IV. Дизайн-система | готовый компонент `badge--action`, второе место на карточке — сначала в `design.md` | ✅ |
| V. Локализация | `previousEquation` — ru/en | ✅ |
| VI. Простота | история только в памяти экрана, без хранения и отдельного экрана | ✅ |

## Data Model

```text
EquationView = { equation, number, revealed }            // задача в том виде, в каком её оставили
EquationGame = EquationView + recent + past: EquationView[≤ 3] + future: EquationView[≤ 3]

previousEquation(game):
  past пуст → тот же объект
  иначе     → текущая = последняя из past; прежняя текущая — в начало future
nextEquation(game, options, rng):
  прежняя текущая — в конец past (остаются последние 3)
  future не пуст → текущая = первая из future (без создания новой)
  иначе          → новая (007)
```

`past + future ≤ 3`: от последней задачи можно уйти назад не больше чем на 3.

## Project Structure

```text
src/domain/equationGame.ts (+ тест) · src/i18n/strings.ts
src/ui/screens/EquationsScreen.tsx · screens.test.tsx · src/ui/app.css · design-system.test.ts
docs/design/design.md · specs/007-mental-equations/data-model.md · README.md
```

## Complexity Tracking

Нарушений нет.

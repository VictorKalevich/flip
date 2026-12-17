# Implementation Plan: «Уравнения» — разбор решения, новые типы, серии, время, результаты

**Branch**: `015-equations-more` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Шаблон уравнения сразу строит и разбор — он знает все числа. Действие разбора — пояснение (код и числа) и уравнения после него;
верность проверяется подстановкой корней.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: поля настроек `equationSeries`, `equationTimer`, новый
ключ `flip:v1:equations-stats` · **Testing**: Vitest — 300 случайных задач каждого типа и сложности, подстановка корней в каждое действие

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | задачи создаются на телефоне, счёт — в `localStorage` | ✅ |
| III. Домен, TDD | шаблоны, ход игры, счёт — чистые функции, тест первым; домен отдаёт коды пояснений, не тексты | ✅ |
| IV. Дизайн-система | система с фигурной скобкой, разбор, итог, строки статистики — сначала в `design.md` | ✅ |
| V. Локализация | пояснения — ru/en; модуль и y озвучиваются | ✅ |
| VI. Простота | шаблоны прежних типов дополнены, а не переписаны | ✅ |

## Decisions

- **Разбор в шаблоне**, а не общим решателем: шаблон идёт от корня и знает каждый промежуточный результат; решатель был бы больше всей
  игры.
- **Действие** — одно или два уравнения: два — когда решение ветвится (квадрат, модуль, произведение). Одинаковые подряд действия
  («x = 5» и «делим на 1») выпадают.
- **Система** — второе уравнение и `y` у обычной задачи; корень `x` один.
- **Новые типы не отмечены у тех, кто уже играл**: сохранённый список типов — выбор игрока, отличить его от умолчания нельзя.
- **Серия** — те же ход и возврат; история в ней — вся серия, поэтому итог строится из неё.

## Data Model

```text
Expr + y + abs(arg) · Token + { abs: Token[] }
EQUATION_TYPES + 'modulus' | 'rational' | 'system'
Equation + second?: [left, right] + y?: number + steps: Step[]
Step { note: NoteId, numbers: number[], equations: [left, right][] }
equationLines(equation) → Token[][]

EquationOptions + equationSeries: boolean
EquationView + elapsedMs + counted · EquationGame + total: number | null
addThinking(game, ms) · isLast(game) · seriesViews(game)

EquationStats { counts: Record<«тип-сложность», number>, times: ResultsBook }  →  flip:v1:equations-stats
addSolved(stats, type, level, seconds | null) · levelSummary(stats, level)
```

## Project Structure

```text
src/domain/mathExpr.ts · equations.ts · equationGame.ts · equationStats.ts · settings.ts (+ тесты)
src/i18n/strings.ts · spokenMath.ts
src/ui/useTicker.ts · useEquations.ts · components/{MathView,EquationText,EquationSteps,StatsPanel}.tsx
src/ui/screens/{EquationsScreen,EquationsModeScreen}.tsx · src/ui/App.tsx · app.css · src/storage/local.ts
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

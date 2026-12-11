# Implementation Plan: Режим «Цвета»

**Branch**: `002-color-memory` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-color-memory/spec.md`

## Summary

Второй режим: показ вертикальной полоски из 10 разных цветов (из палитры 12) на 10 секунд, затем 60 секунд на
расстановку цветов из палитры по ячейкам и результат по позициям. Правила раунда, фазы по времени и подсчёт —
чистые функции `src/domain/colorMemory.ts` (TDD, время передаётся параметром); экран — `src/ui/screens/ColorsScreen.tsx`
из компонентов дизайн-системы; цвета палитры — токены `--swatch-*`.

## Technical Context

**Language/Version**: TypeScript 5.9 (strict)

**Primary Dependencies**: React 19 — без новых зависимостей

**Storage**: нет (раунд живёт только на экране)

**Testing**: Vitest — домен тестами вперёд; словари; токены и контраст; отрисовка экрана в строку

**Target Platform**: iOS Safari 16.4+ (PWA), как фича 001

**Project Type**: одностраничное веб-приложение (PWA)

**Performance Goals**: отсчёт обновляется 4 раза в секунду; полоса времени анимируется `transform`

**Constraints**: офлайн; зоны нажатия ≥ 44 pt на 375×667 без прокрутки; время — по часам (фоновый режим iOS)

**Scale/Scope**: 1 экран, 3 фазы, 12 цветов

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн-PWA | только код и CSS, предкэшируются как в 001 | ✅ |
| II. Приватность | нет хранения и сети | ✅ |
| III. Чистые функции, TDD | `colorMemory.ts`: `newRound`, `tick(round, now)`, `placeColor`, `tapSlot`, `check`, `scoreRound`, `verdict` — `now` и `rng` параметрами; тест первым | ✅ |
| IV. Дизайн-система | новые токены `--swatch-*`, `--swatch-edge` и компоненты `timer`, `strip`, `slot`, `palette`, `swatch-btn`, `result-head` — сначала в `design.md` | ✅ |
| V. Локализация | новые ключи в `ru`/`en`, названия цветов для VoiceOver | ✅ |
| VI. Простота | без зависимостей; повторно используются `TopBar`, `ModeTile`, `Balloons`, `playSound` | ✅ |

Post-design re-check: нарушений нет.

## Project Structure

### Documentation (this feature)

```text
specs/002-color-memory/
├── plan.md · research.md · data-model.md · quickstart.md · tasks.md
└── contracts/domain-api.md
```

### Source Code

```text
src/domain/colorMemory.ts (+ .test.ts)   # палитра, раунд, фазы, подсчёт
src/i18n/strings.ts                       # новые ключи ru/en
src/ui/theme.css · app.css                # --swatch-*, компоненты режима
src/ui/components/Icons.tsx               # ColorsIcon, Check, Cross
src/ui/screens/ColorsScreen.tsx           # экран режима
src/ui/screens/HomeScreen.tsx · App.tsx   # плитка «Цвета», экран 'colors'
```

**Structure Decision**: тот же слой `domain` → `ui`, что в 001.

## Complexity Tracking

Нарушений конституции нет.

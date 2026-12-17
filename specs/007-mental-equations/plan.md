# Implementation Plan: Игра «Уравнения»

**Branch**: `007-mental-equations` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Третья игра: случайное уравнение, «Показать ответ», «Следующее». Экран режима — сложность и список типов с галочками.
Уравнения строятся шаблонами «от ответа» в домене; запись, озвучивание и поиск повторов — из одного дерева выражения.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` + поля
`equationLevel`, `equationTypes` · **Testing**: Vitest — домен тестами вперёд (подстановка корней на 300 уравнениях каждой
пары «тип × сложность»), отрисовка; размеры — в браузере · **Platform**: iOS Safari 16.4+ (`cqi` — с 16.0)

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн | уравнения создаются на устройстве, новых файлов нет | ✅ |
| II. Приватность | сети нет; сохраняются только настройки | ✅ |
| III. Домен, TDD | `mathExpr`, `equations`, `equationGame`, `settings`, `rng` — тест первым; `Rng` — параметром | ✅ |
| IV. Дизайн-система | строка с галочкой, запись уравнения, карточка и действия — сначала в `design.md` | ✅ |
| V. Локализация | подписи, названия типов и слова для озвучивания формул — ru/en | ✅ |
| VI. Простота | без KaTeX/MathJax и без решателя | ✅ |
| Хранение | поля добавлены обратно совместимо, ключ `v1` не меняется | ✅ |

Повторная проверка после Phase 1 — без изменений.

## Decisions

- **Типы, сложность, шаблоны, запись формул** — [research.md](./research.md), R2–R6. Сущности и функции —
  [data-model.md](./data-model.md).
- **Чередование**: тип — случайный из отмеченных, кроме предыдущего. Повтор среди последних 10 — новая попытка, не больше
  50: при любом `Rng` выбор заканчивается.
- **Пустой выбор типов** допустим на экране, чтобы снять всё и отметить один. «Начать» при этом недоступна. При чтении
  из хранилища пустой список — умолчание.
- **«Начать» всегда видна**: на экране режима `mode-actions` прилипает к низу окна. Список из 6 типов выше, чем
  настройки других игр; их экраны не меняются, потому что помещаются целиком.
- **Одна кнопка внизу, ничего не двигается**: «Показать ответ» после нажатия становится «Следующее» на том же месте —
  удобно одной рукой. Под ответ заранее оставлено место, «Скрыть ответ» — плашка поверх карточки (уточнение владельца
  от 2026-12-17).

## Project Structure

```text
src/domain/rng.ts (randomInt, pick) · mathExpr.ts · equations.ts · equationGame.ts · settings.ts (+ тесты)
src/i18n/strings.ts · spokenMath.ts (формула словами)
src/ui/components/MathView.tsx · Controls.tsx (CheckRow) · Icons.tsx (EquationsIcon) · ModeScreen.tsx (blocked)
src/ui/screens/EquationsModeScreen.tsx · EquationsScreen.tsx · HomeScreen.tsx · screens.test.tsx
src/ui/App.tsx · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md · CLAUDE.md · vite.config.ts (описание)
```

## Complexity Tracking

Нарушений нет.

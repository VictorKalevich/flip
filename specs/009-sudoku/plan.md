# Implementation Plan: Игра «Судоку»

**Branch**: `009-sudoku` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Четвёртая игра, первая в списке. Судоку создаётся на устройстве: случайное решение, симметричное условие, проверка
«решателем-человеком», который знает приёмы четырёх ступеней. Экран режима — сложность и статистика уровня; игра — поле,
время, пометки, отмена, подсказка и ответ. Незаконченные игры и статистика — в `localStorage`.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` + `sudokuLevel`;
новые ключи `flip:v1:sudoku-games`, `flip:v1:sudoku-stats` · **Testing**: Vitest — домен тестами вперёд, отрисовка;
размеры, прокрутка и ход игры — в браузере · **Platform**: iOS Safari 16.4+ · **Performance**: создание < 1 с (замер —
research.md, R4)

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн | судоку создаётся на устройстве, новых файлов нет | ✅ |
| II. Приватность | сети нет; игры и статистика — только на устройстве, повреждённые данные → умолчания | ✅ |
| III. Домен, TDD | поле, решатель, приёмы, создание, игра, статистика — `src/domain`, тест первым; `Rng` и время — параметрами | ✅ |
| IV. Дизайн-система | новые компоненты и токен `cellMark` — сначала в `design.md`; контраст — в `theme.test.ts` | ✅ |
| IV. Зоны нажатия ≥ 44 | кнопки — да; клетки поля — нет | ⚠️ Complexity Tracking |
| V. Локализация | все тексты и подписи VoiceOver — ru/en | ✅ |
| VI. Простота | без зависимостей, Web Worker и своего диалога | ✅ |
| Хранение | новые ключи `v1` и необязательное поле настроек — обратно совместимо | ✅ |

Повторная проверка после Phase 1 — без изменений.

## Decisions

- **Уровни, приёмы, создание, диалог** — [research.md](./research.md), R2–R5. Сущности и функции —
  [data-model.md](./data-model.md).
- **Время** — сумма промежутков между тиками (4 раза в секунду), промежуток — не больше 1 с: сон телефона и открытый
  системный диалог не считаются. Скрытая страница тиков не считает.
- **Сохранение** — после каждого хода, при сворачивании и при выходе с экрана. Каждый тик не пишется: при внезапном закрытии
  теряются только секунды после последнего хода.
- **Игру хранит `App`** (по одной на уровень), текущую — экран; история отмены живёт, пока открыто приложение.
- **Окно поздравления** — `Celebration` становится общим: заголовок, текст, главная кнопка и шарики задаёт игра.
- **Часы** — `clock()` выносится из `ColorsScreen` в `src/ui/clock.ts`, добавляются часы «1:02:03».
- **Прокрутка** — главный экран уже растёт с содержимым, страница прокручивается сама; проверяется в браузере с 10
  плитками, правило закрепляет тест стилей.

## Project Structure

```text
src/domain/sudokuGrid.ts · sudokuSolver.ts · sudokuLogic.ts · sudokuGenerator.ts · sudokuGame.ts · sudokuSaves.ts ·
  sudokuStats.ts · settings.ts (+ тесты)
src/storage/local.ts
src/i18n/strings.ts
src/ui/clock.ts (+ тест)
src/ui/components/SudokuBoard.tsx · Celebration.tsx · Controls.tsx (OptionList) · ModeScreen.tsx · Icons.tsx
src/ui/screens/SudokuModeScreen.tsx · SudokuScreen.tsx · HomeScreen.tsx · CardsScreen.tsx · ColorsScreen.tsx
src/ui/App.tsx · theme.css · app.css · theme.test.ts · design-system.test.ts · screens/screens.test.tsx
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md · CLAUDE.md · vite.config.ts
```

## Complexity Tracking

| Отступление | Почему нужно | Почему не проще |
|---|---|---|
| Клетка поля меньше 44×44 pt: 41 на iPhone 390, 39 на 375 | 9 клеток по 44 — это 396 pt, шире экрана. Поле выходит за поля экрана на `--space-xs`, чтобы клетки были как можно больше | Прокрутка или увеличение поля прячут часть строк, а судоку решают, глядя на всё поле. Промах безопасен: нажатие только выбирает клетку, соседнюю видно сразу; цифры и действия — кнопки ≥ 44 |

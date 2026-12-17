# Implementation Plan: Количество цветов и крупные картинки карточек

**Branch**: `006-color-count` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Количество цветов становится параметром раунда и настройкой режима «Цвета»; наборы дополняются до 16 цветов; 12 и 14
ячеек стоят в два столбца. Картинка карточки крупнее — меняется токен `--text-card`.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` + поле
`colorCount` (нет поля или неверное — `10`) · **Testing**: Vitest — домен тестами вперёд, токены, отрисовка; размеры —
в браузере · **Platform**: iOS Safari 16.4+

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| III. Домен, TDD | `colorMemory`: `COLOR_COUNT_OPTIONS`, `options.colorCount`, `verdict(correct, total)`; `settings`: `colorCount` — тест первым | ✅ |
| IV. Дизайн-система | цвета, два столбца, `--text-card` — сначала в `design.md`; зоны нажатия ≥ 44 pt | ✅ |
| V. Локализация | подписи с числом и 4 названия цветов — ru/en | ✅ |
| VI. Простота | картинка — только CSS, без измерений в коде | ✅ |
| Хранение | поле добавлено обратно совместимо, ключ `v1` не меняется | ✅ |

## Decisions

- **Порядок набора.** 12 основных цветов, затем `lime`, `maroon`, `olive`, `peach`. Раунд берёт первые
  `max(12, N + 2)`: чем меньше цветов, тем сильнее они различаются, а раунд до 10 цветов не меняется.
- **Новые цвета** одни и те же в обоих наборах; подобраны по CIEDE2000 без новых оттенков голубого (005 FR-004).
- **Два столбца при N > 10.** На iPhone SE 12 ячеек в столбец — 38 pt. Полоска и палитра тогда делят ширину 3 : 2.
- **Размер картинки.** Эмодзи Apple — шириной 1 em, Segoe и Noto — до 1,25 em
  ([измерения](https://wh0.github.io/2024/12/31/emoji-metrics.html)). Поэтому `--text-card` — 0,86 ширины карточки на
  iOS (`@supports (-webkit-touch-callout: none)`) и 0,74 на остальных.

## Data Model

```text
RoundOptions + colorCount: 6 | 8 | 10 | 12 | 14 = 10
newRound: picked = N + 2 случайных из первых max(12, N + 2) цветов набора; sample = первые N из picked
          palette = picked (лишние включены) или sample — в порядке набора
verdict(correct, total): все → perfect; ≥ 70 % → great; ≥ 40 % → good; иначе try
```

## Project Structure

```text
src/domain/colorMemory.ts · settings.ts (+ тесты)
src/i18n/strings.ts
src/ui/theme.css · app.css · theme.test.ts · design-system.test.ts
src/ui/screens/ColorsModeScreen.tsx · ColorsScreen.tsx · HomeScreen.tsx · screens.test.tsx
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · specs/002-color-memory/ · specs/005-color-options/
```

## Complexity Tracking

Нарушений нет.

# Implementation Plan: «Цвета» — лишние и уникальные цвета, палитра-поднос

**Branch**: `005-color-options` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Раунд режима «Цвета» получает свою палитру: набор (уникальные или прежние 12 цветов) и, при выключенных «Лишних
цветах», только цвета примера. Поставленный цвет уходит из палитры, на его месте — узорчатый фон `tray`; нажатие на
заполненную ячейку возвращает цвет. Две настройки — переключатели на экране режима.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` + поля
`extraColors`, `uniqueColors` (нет поля или неверное — `true`) · **Testing**: Vitest — домен тестами вперёд, разница
цветов по токенам, отрисовка экранов · **Platform**: iOS Safari 16.4+

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I, II. Офлайн, приватность | без файлов и сети; настройки — в `localStorage` | ✅ |
| III. Домен, TDD | `colorMemory`: `UNIQUE_COLOR_IDS`, `newRound(rng, now, options)`, `round.palette`, новые правила `placeColor`/`tapSlot`; `settings`: два поля — тест первым | ✅ |
| IV. Дизайн-система | фон `tray`, узор и цвета `--swatch-unique-*` — сначала в `design.md`; узор — графика ≥ 3:1; цвета ≥ 44 pt | ✅ |
| V. Локализация | новые ключи ru/en: две настройки и «бирюзовый» | ✅ |
| VI. Простота | узор — CSS-градиент, без картинок; `ColorId` общий для обоих наборов | ✅ |
| Хранение | поля добавлены обратно совместимо, ключ `v1` не меняется | ✅ |

## Decisions

- **Список уникальных цветов.** 12 разных названий, а оттенки подобраны перебором по CIEDE2000 (минимальная разница
  28,7; в прежней палитре — 19,7 у синего и фиолетового). Меньше 12 нельзя: 10 цветов в полоске и 2 лишних.
- **Два набора, одни названия.** 11 названий совпадают, а оттенки разные, поэтому `ColorId` общий, а токен зависит от
  набора: `--swatch-<id>` или `--swatch-unique-<id>`. Вместо «голубого» в уникальных — «бирюзовый».
- **Фон палитры.** Нейтральные тона заняты белым, серым и чёрным, поэтому фон лавандовый: светлая тема `#C3BBE6`
  (до ближайшего цвета 19,1), тёмная `#7B70AD` (17,0). Узор — тёмные дуги «рябь».
- **Пустое место — та же кнопка.** Прозрачная и с `aria-disabled`: сетка не сдвигается, фокус VoiceOver не теряется.
- **Порядок палитры** — порядок набора, а не примера: 10 цветов без лишних не подсказывают ответ.

## Data Model

```text
RoundOptions { memorizeSeconds = 10, extraColors = true, uniqueColors = true }
ColorRound   + uniqueColors: boolean
             + palette: ColorId[]        # порядок набора; 12 или только 10 цветов примера
placeColor(r, c)  c не из палитры или уже в полоске → тот же объект; иначе answer[active] = c, active = следующая пустая
tapSlot(r, i)     answer[i] ≠ null → answer[i] = null, active = i; пустая → active = i; уже выбранная пустая → тот же объект
```

## Project Structure

```text
src/domain/colorMemory.ts · settings.ts (+ тесты)
src/i18n/strings.ts
src/ui/theme.css · app.css · theme.test.ts            # токены, фон с узором, тест разницы цветов
src/ui/screens/ColorsModeScreen.tsx · ColorsScreen.tsx · screens.test.tsx · App.tsx
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · specs/002-color-memory/{spec,data-model,contracts}
```

## Complexity Tracking

Нарушений нет.

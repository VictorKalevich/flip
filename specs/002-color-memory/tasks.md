---

description: "Task list for 002-color-memory"
---

# Tasks: Режим «Цвета»

**Input**: Design documents from `/specs/002-color-memory/`

**Tests**: домен — тестами вперёд (Конституция III); словари, токены и контраст — существующие тесты.

## Phase 1: Foundational

- [X] T001 Дизайн: токены `--swatch-*`, `--swatch-edge` и компоненты `timer`, `strip`, `slot`, `palette`,
  `swatch-btn`, `result-head`, экран «Цвета» в `docs/design/design.md`
- [X] T002 Тест `src/domain/colorMemory.test.ts` (палитра, `newRound`, `tick` через одну и две фазы, `timeLeft`,
  `placeColor` с переносом и следующей пустой по кругу, `tapSlot`, `check`, `scoreRound`, `verdict`, вызовы вне
  фазы) — должен упасть → `src/domain/colorMemory.ts` (data-model `ColorRound.*`)
- [X] T003 [P] Словари: ключи режима и `colorNames` в `src/i18n/strings.ts`; тест полноты — существующий

## Phase 2: User Story 1+2 — раунд и результат (P1) 🎯

**Independent Test**: «Цвета» → показ 10 с → расстановка → «Проверить»/конец минуты → результат.

- [X] T004 [US1] Токены и стили в `src/ui/theme.css`, `src/ui/app.css`; значки `ColorsIcon`, `Check`, `Cross` в
  `src/ui/components/Icons.tsx`
- [X] T005 [US1] `src/ui/screens/ColorsScreen.tsx`: фазы по `tick` (интервал 250 мс + `visibilitychange`), полоска,
  палитра, «Проверить», объявления, звуки
- [X] T006 [US2] Результат: счёт, оценка, строки «твой — отметка — пример», шарики при 10 из 10, «Ещё раз», «В меню»
- [X] T007 [US1] Плитка «Цвета» в `HomeScreen`, экран `colors` в `App` (раунд не сохраняется при выходе)
- [X] T008 [US1] Тест отрисовки `src/ui/screens/screens.test.tsx`: плитка «Цвета», экран в фазах показа и результата

## Phase 3: Polish

- [X] T009 Скриншоты 390×844 и 375×667 в обеих темах; README
- [ ] T010 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T004; T002 → T005–T006; T003 → T005; T005 → T006 → T007 → T008 → T009 → T010.

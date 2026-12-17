---

description: "Task list for 005-color-options"
---

# Tasks: «Цвета» — лишние и уникальные цвета, палитра-поднос

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: таблица уникальных цветов, токены `tray`/`trayLine`, «Палитра» и «Полоска» на фоне с
  узором, настройки на экране «Цвета»; `specs/001-memory-cards/contracts/storage.md` — поля `extraColors`,
  `uniqueColors`; `specs/002-color-memory/` (`spec.md`, `data-model.md`, `contracts/domain-api.md`) — пометки о замене
- [X] T002 Тест `src/domain/settings.test.ts` (новые поля: умолчание `true`, неверное → `true`, старые данные) — должен
  упасть → `src/domain/settings.ts`
- [X] T003 [P] Словари `src/i18n/strings.ts`: `extraColors`, `uniqueColors`, `colorNames.turquoise`

## Phase 2: User Story 1 — цвет уходит из палитры и возвращается (P1) 🎯

- [X] T004 [US1] Тесты `src/domain/colorMemory.test.ts`: `placeColor` с уже поставленным цветом — без изменений,
  `tapSlot` возвращает цвет с первого нажатия и выбирает ячейку, в том числе при полной полоске — должны упасть →
  `src/domain/colorMemory.ts`
- [X] T005 [US1] Тест `src/ui/theme.test.ts`: `tray` отличается от каждого цвета игры ≥ 15 (CIEDE2000), `trayLine` на
  `tray` ≥ 3:1 в обеих темах → токены `src/ui/theme.css`
- [X] T006 [US1] `src/ui/app.css`, `src/ui/screens/ColorsScreen.tsx`: палитра на фоне с узором, поставленный цвет
  исчезает, пустые ячейки с тем же узором; тест в `src/ui/screens/screens.test.tsx`

## Phase 3: User Story 2 — уникальные цвета (P1)

- [X] T007 [US2] Тесты: `src/domain/colorMemory.test.ts` (список из 12, раунд только из него, выключено — прежняя
  палитра), `src/ui/theme.test.ts` (попарно ≥ 28, токен есть у каждого цвета) → `src/domain/colorMemory.ts`,
  `src/ui/theme.css`
- [X] T008 [US2] Переключатель «Использовать уникальные цвета»: `src/ui/screens/ColorsModeScreen.tsx`, `src/ui/App.tsx`;
  цвета набора в `src/ui/screens/ColorsScreen.tsx`

## Phase 4: User Story 3 — лишние цвета (P1)

- [X] T009 [US3] Тесты `src/domain/colorMemory.test.ts`: `round.palette` — 12 или ровно цвета примера, порядок набора →
  `src/domain/colorMemory.ts`
- [X] T010 [US3] Переключатель «Лишние цвета» и палитра из `round.palette` (10 цветов — 5 рядов):
  `src/ui/screens/ColorsModeScreen.tsx`, `src/ui/screens/ColorsScreen.tsx`

## Phase 5: Polish

- [X] T011 Проверка в браузере: обе темы, 390×844 и 375×667, зоны нажатия; `README.md`, версия 0.4.0
- [ ] T012 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → остальные; T002–T003 → T008, T010; T004, T007, T009 меняют один файл — по порядку. MVP — User Story 1.

---

description: "Task list for 006-color-count"
---

# Tasks: Количество цветов и крупные картинки карточек

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: 4 новых цвета, два столбца полоски, «Количество цветов», `--text-card`;
  `specs/001-memory-cards/contracts/storage.md` — `colorCount`; пометки о замене в `specs/002-color-memory/` и
  `specs/005-color-options/spec.md`

## Phase 2: User Story 1 — количество цветов (P1) 🎯

- [X] T002 [US1] Тесты `src/domain/colorMemory.test.ts` (варианты, раунд и палитра для каждого количества, состав
  набора, оценка по доле) и `src/domain/settings.test.ts` (`colorCount`) — должны упасть → `src/domain/colorMemory.ts`,
  `src/domain/settings.ts`
- [X] T003 [US1] Тест `src/ui/theme.test.ts` (основные ≥ 28, все ≥ 25, фон ≥ 15) → токены `src/ui/theme.css`
- [X] T004 [US1] Словари `src/i18n/strings.ts`: `colorCount`, подписи с числом, названия 4 цветов
- [X] T005 [US1] Тесты `src/ui/screens/screens.test.tsx` → `ColorsModeScreen.tsx`, `HomeScreen.tsx`,
  `ColorsScreen.tsx` в `src/ui/screens/`, два столбца в `src/ui/app.css`

## Phase 3: User Story 2 — крупные картинки (P1)

- [X] T006 [US2] Тест `src/ui/design-system.test.ts` (`--text-card` 0.74 и 0.86 на iOS) → `src/ui/app.css`

## Phase 4: Polish

- [X] T007 Проверка в браузере: 6–14 цветов и карточки, обе темы, 390×844 и 375×667; `README.md`, версия 0.5.0
- [X] T008 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → остальные; T002 → T003–T005; T006 независима. MVP — User Story 1.

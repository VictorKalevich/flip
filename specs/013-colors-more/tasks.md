---

description: "Task list for 013-colors-more"
---

# Tasks: «Цвета» — «Готово», результаты, время ответа, автоматическая сложность

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Foundational

- [x] T001 `docs/design/design.md` (экран режима и «Режим „Цвета“»), контракт `specs/001-memory-cards/contracts/storage.md`
- [x] T002 Тесты `src/domain/colorMemory.test.ts` («Готово», время ответа, обратный порядок, повторы, повтор полоски, следующее
  количество, ключ) → `src/domain/colorMemory.ts`
- [x] T003 Тест `src/domain/settings.test.ts` → `src/domain/settings.ts`

## Phase 2: Экраны

- [x] T004 [US2][US3][US4][US5] Тесты `src/ui/screens/screens.test.tsx` (экран режима) → `ColorsModeScreen.tsx`, `strings.ts`,
  `HomeScreen.tsx`
- [x] T005 [US1][US2][US6] Тесты `screens.test.tsx` (показ с «Готово», расстановка без времени, результат) → `ColorsScreen.tsx`,
  `ColorsResultHead.tsx`, `app.css`
- [x] T006 [US2][US4] `src/ui/useColors.ts`, `src/storage/local.ts`, `src/ui/App.tsx`

## Phase 3: Polish

- [x] T007 Проверка в WebKit: полный раунд, рекорд, автоматическая сложность, повтор; 390, 320, альбомная
- [x] T008 `README.md`, версия 0.12.0
- [x] T009 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007–T009.

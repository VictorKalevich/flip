---

description: "Task list for 003-calm-mismatch"
---

# Tasks: Спокойное несовпадение

## Phase 1: User Story 1 (P1) 🎯

- [X] T001 [US1] Тест в `src/ui/design-system.test.ts`: у `.mcard--miss` нет `animation`, в CSS нет
  `@keyframes mcard-shake` — должен упасть
- [X] T002 [US1] `docs/design/design.md`: состояние `miss` — только рамка `danger`, без движения; раздел «Движение»
- [X] T003 [US1] `src/ui/app.css`: убрать анимацию и `@keyframes mcard-shake`, правило reduced motion для `.mcard--miss`

## Phase 2: Polish

- [X] T004 Скриншот несовпадения; версия 0.2.1
- [ ] T005 Слияние в `main`, push, проверка деплоя, удаление ветки

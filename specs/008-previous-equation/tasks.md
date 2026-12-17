---

description: "Task list for 008-previous-equation"
---

# Tasks: Предыдущая задача в «Уравнениях»

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: вторая плашка на карточке уравнения; ссылка на 008 в
  `specs/007-mental-equations/data-model.md`

## Phase 2: User Story 1 — вернуться к предыдущей задаче (P1) 🎯

- [X] T002 [US1] Тест `src/domain/equationGame.test.ts` (первая задача, назад и вперёд в прежнем виде, предел 3, новая
  после последней, чередование и повторы) — должен упасть → `src/domain/equationGame.ts`
- [X] T003 [US1] Тесты `src/ui/screens/screens.test.tsx` (кнопки нет на первой, есть при скрытом и показанном ответе) и
  `src/ui/design-system.test.ts` (обе плашки поверх карточки) → `src/i18n/strings.ts`,
  `src/ui/screens/EquationsScreen.tsx`, `src/ui/app.css`

## Phase 3: Polish

- [X] T004 Проверка в браузере: 320, 375, 390 и альбомная ориентация, ru/en, без сдвигов и перекрытий; `README.md`,
  версия 0.7.0
- [ ] T005 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003 → T004 → T005.

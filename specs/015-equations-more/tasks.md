---

description: "Task list for 015-equations-more"
---

# Tasks: «Уравнения» — разбор решения, новые типы, серии, время, результаты

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Foundational

- [x] T001 `docs/design/design.md` (экран режима, игра, итог, разбор), контракт `specs/001-memory-cards/contracts/storage.md`
- [x] T002 [US1][US2] Тесты `src/domain/mathExpr.test.ts` (y, модуль), `src/domain/equations.test.ts` (новые типы, верность каждого
  действия) → `mathExpr.ts`, `equations.ts`
- [x] T003 [US3][US4] Тест `src/domain/equationGame.test.ts` (серия, время, счёт один раз) → `equationGame.ts`
- [x] T004 [US5] Тесты `src/domain/equationStats.test.ts`, `src/domain/settings.test.ts` → `equationStats.ts`, `settings.ts`

## Phase 2: Экраны

- [x] T005 [US1][US2] Тесты `src/i18n/i18n.test.ts` (озвучивание, пояснения) → `strings.ts`, `spokenMath.ts`
- [x] T006 [US1][US3][US4] Тесты `src/ui/screens/screens.test.tsx` (система, разбор, шапка, итог) → `EquationsScreen.tsx`,
  `EquationText.tsx`, `EquationSteps.tsx`, `MathView.tsx`, `useTicker.ts`, `app.css`
- [x] T007 [US5] Тесты `screens.test.tsx` (экран режима) → `EquationsModeScreen.tsx`, `StatsPanel.tsx`, `useEquations.ts`, `App.tsx`,
  `src/storage/local.ts`

## Phase 3: Polish

- [x] T008 Проверка в WebKit: разбор каждого типа, система, серия до итога, время; 390, SE, 320, альбомная, тёмная
- [x] T009 `README.md`, версия 0.14.0
- [x] T010 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008–T010.

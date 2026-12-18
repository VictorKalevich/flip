---

description: "Task list for 020-descriptive-geometry"
---

# Tasks: «Геометрия» — раздел «Начертательная»

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Setup

- [x] T001 `docs/design/design.md` (раздел, место ответа, эпюр), контракт `specs/001-memory-cards/contracts/storage.md`

## Phase 2: Foundational

- [x] T002 Тест `src/domain/geometry/views/voxels.test.ts` (виды, пунктир, однозначность, изометрия) → `views/voxels.ts`
- [x] T003 Ответ-слово и ответ-чертёж: `draft.ts`, `figure.ts`, `layout.ts` (+ `layout.test.ts`), `problem.ts`, `checkProblem.ts`

## Phase 3: User Story 1 — виды (P1)

- [x] T004 [US1] Шаблоны `src/domain/geometry/views/cubes.ts`; тест `problem.test.ts` — темы раздела

## Phase 4: User Story 2 — эпюр (P1)

- [x] T005 [US2] Шаблоны `src/domain/geometry/views/epure.ts`

## Phase 5: User Story 3 — раздел и темы (P1)

- [x] T006 [US3] `settings.ts`, `geometryGame.ts`, `src/i18n/geometry.ts`, `GeometryModeScreen.tsx`, `GeometryFigure.tsx`, `ProblemText.tsx`,
  `app.css` (+ тесты)

## Phase 6: Polish и выпуск всех трёх разделов

- [x] T007 Проверка в WebKit: виды, эпюр, 390, SE, 320, тёмная, английский
- [x] T008 `README.md`, версия 0.18.0; слияние 018 → 019 → 020 в `main`, push, проверка деплоя, удаление веток

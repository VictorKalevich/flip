---

description: "Task list for 019-solid-geometry"
---

# Tasks: «Геометрия» — раздел «3D»

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

Логика — тестами вперёд.

## Phase 1: Setup

- [x] T001 `docs/design/design.md` (выбор раздела, пунктир, поворот), контракт `specs/001-memory-cards/contracts/storage.md`

## Phase 2: Foundational

- [x] T002 Тесты `src/domain/geometry/solid.test.ts` (проекция, видимость против перебора лучей, измерения в пространстве) →
  `vec3.ts`, `solid.ts`
- [x] T003 Тест `layout.test.ts` (пунктир, кривые, постоянный масштаб, мягкий режим) → `figure.ts`, `layout.ts`

## Phase 3: User Story 1 — задачи по объёмному чертежу (P1)

- [x] T004 [US1] Тест `problem.test.ts` для тем `SOLID_TOPICS` (как у школьных: 300 задач, проверка измерением, подписи, виды) →
  `problem.ts`, `checkProblem.ts`
- [x] T005 [US1] Шаблоны `src/domain/geometry/solid/polyhedra.ts`, `revolution.ts`
- [x] T006 [US1] Шаблоны `src/domain/geometry/solid/spatial.ts`, `sections.ts`
- [x] T007 [US1] Фразы — `src/i18n/geometry.ts` (+ `geometry.test.ts`)

## Phase 4: User Story 2 — поворот (P1)

- [x] T008 [US2] Тест `geometry.test.tsx` → `GeometryFigure.tsx` (жест, подписи), `app.css`

## Phase 5: User Story 3 — разделы и темы (P1)

- [x] T009 [US3] Тесты `geometryGame.test.ts`, `settings.test.ts` → `geometryGame.ts`, `settings.ts`
- [x] T010 [US3] Тест `geometry.test.tsx` (выбор раздела) → `GeometryModeScreen.tsx`, `useGeometry.ts`, `HomeScreen.tsx`

## Phase 6: Polish

- [x] T011 Проверка в WebKit: чертежи всех тем, поворот, 390, SE, 320, тёмная, английский
- [x] T012 `README.md`

Слияние, версия и деплой — после фичи 020.

## Dependencies

T001 → T002 → T003 → T004 → T005–T006 → T007 → T008–T010 → T011–T012.

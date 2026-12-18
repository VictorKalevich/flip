---

description: "Task list for 018-school-geometry"
---

# Tasks: Игра «Геометрия» — школьные задачи

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md)

Логика — тестами вперёд: тест пишется первым и падает.

## Phase 1: Setup

- [x] T001 `docs/design/design.md`: плитка, экран режима, игра «Геометрия», чертёж; контракт `specs/001-memory-cards/contracts/storage.md`
  (поля настроек, `flip:v1:geometry-stats`)

## Phase 2: Foundational

- [x] T002 Общий ход игры: `src/domain/equationGame.test.ts` (поле `task`) → `src/domain/taskGame.ts`, `src/domain/equationGame.ts`;
  счёт — `src/domain/solvedStats.ts` из `equationStats.ts` с его тестом
- [x] T003 Общий экран задачи и строки настроек: `src/ui/components/TaskScreen.tsx`, `TaskSettings.tsx`, `SeriesSummary.tsx` →
  `EquationsScreen.tsx`, `EquationsModeScreen.tsx`; `src/ui/screens/screens.test.tsx` — разметка «Уравнений» прежняя
- [x] T004 Тесты `src/domain/geometry/{value,notation,figure}.test.ts` → `value.ts`, `vec.ts`, `notation.ts`, `figure.ts`,
  `checkProblem.ts`
- [x] T005 Тест `src/domain/geometry/layout.test.ts` (подписи не пересекаются, выносные линии, стадии) → `layout.ts`

## Phase 3: User Story 1 — решить задачу по чертежу (P1)

**Independent Test**: «Геометрия» → «Начать» → условие с чертежом → «Показать ответ» → «Следующая».

- [x] T006 [US1] Тест `src/domain/geometry/problem.test.ts` (300 задач на тему и сложность: данные, ответ, единственность вида, подписи,
  ≥ 3 видов и ≥ 30 разных, быстрее 16 мс) → `problem.ts`, `plane/numbers.ts`
- [x] T007 [US1] Шаблоны: `src/domain/geometry/plane/angles.ts`, `triangles.ts`
- [x] T008 [US1] Шаблоны: `src/domain/geometry/plane/similarity.ts`, `circle.ts`
- [x] T009 [US1] Шаблоны: `src/domain/geometry/plane/area.ts`, `trigonometry.ts`
- [x] T010 [US1] Тест `src/i18n/geometry.test.ts` (все фразы на двух языках, озвучивание) → `src/i18n/geometry.ts`, `spokenMath.ts`
- [x] T011 [US1] Тесты `src/ui/screens/geometry.test.tsx` → `GeometryFigure.tsx`, `ProblemText.tsx`, `GeometryScreen.tsx`, `Icons.tsx`,
  `app.css`; плитка — `HomeScreen.tsx`, `App.tsx`

## Phase 4: User Story 2 — понять решение (P1)

**Independent Test**: ответ → «Разбор» → действия со свойствами; построение — на чертеже.

- [x] T012 [US2] Тест `problem.test.ts` (каждое равенство разбора верно, последнее даёт ответ; действий: простые 1–2, средние до 3, сложные до 6) → разбор во всех шаблонах
- [x] T013 [US2] Тест `geometry.test.tsx` → `ProblemSteps.tsx`, построения в `GeometryFigure.tsx`

## Phase 5: User Story 3 — темы и сложность (P1)

**Independent Test**: оставить «Окружность» → все задачи по ней.

- [x] T014 [US3] Тесты `src/domain/geometry/geometryGame.test.ts` (чередование тем и видов, без повторов), `src/domain/settings.test.ts` →
  `geometryGame.ts`, `settings.ts`
- [x] T015 [US3] Тест `geometry.test.tsx` (экран режима) → `GeometryModeScreen.tsx`

## Phase 6: User Story 4 — серия, время, счёт (P2)

**Independent Test**: «10 задач» → «3 из 10» → «Итог».

- [x] T016 [US4] Тесты `geometry.test.tsx` (итог, статистика) → `GeometryScreen.tsx`, `GeometryModeScreen.tsx`, `useGeometry.ts`,
  `src/storage/local.ts`

## Phase 7: Polish

- [x] T017 Проверка в WebKit по [quickstart.md](./quickstart.md): чертежи всех видов, 390, SE, 320, альбомная, тёмная, английский
- [x] T018 `README.md`, `CLAUDE.md`

Слияние в `main`, версия и деплой — после фич 019 и 020 (решение владельца).

## Dependencies

T001 → T002 → T003; T004 → T005 → T006 → T007–T009 (независимы друг от друга) → T010 → T011 → T012–T016 → T017–T018.

## Implementation Strategy

Разбор пишется сразу вместе с шаблоном (T007–T009 и T012 идут одновременно): те же числа. Сначала одна тема до конца — от шаблона до
экрана, — затем остальные.

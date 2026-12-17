---

description: "Task list for 007-mental-equations"
---

# Tasks: Игра «Уравнения»

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md),
[quickstart.md](./quickstart.md)

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: строка с галочкой, запись формулы, карточка и действия, `--text-equation`, экраны;
  `specs/001-memory-cards/contracts/storage.md` — `equationLevel`, `equationTypes`
- [X] T002 Тест `src/domain/rng.test.ts` (`randomInt` — границы, `pick`) → `src/domain/rng.ts`
- [X] T003 Тест `src/domain/mathExpr.test.ts` (скобки, знаки, степень, логарифм, корень, длина) → `src/domain/mathExpr.ts`
  по data-model.md, `Expr`
- [X] T004 Тест `src/domain/equations.test.ts`: для каждой пары «тип × сложность» 300 уравнений — корни подходят и других
  нет (SC-001), целые или со знаменателем ≤ 5 (FR-005), не меньше 20 разных (SC-002), числа ≤ 10 000; примеры типов;
  запись ответа → `src/domain/equations.ts` по data-model.md, `Equation.roots`, и research.md, R2
- [X] T005 Словари `src/i18n/strings.ts`: режим, типы, сложность, кнопки, подсказка, слова для озвучивания

## Phase 2: User Story 1 — решать уравнения (P1) 🎯

**Independent Test**: «Уравнения» → «Начать» → «Показать ответ» → «Следующее».

- [X] T006 [US1] Тест `src/domain/equationGame.test.ts` (первое уравнение, показ и скрытие ответа, следующее, номер, нет
  повторов среди 10, остановка при постоянном `Rng`) → `src/domain/equationGame.ts` по data-model.md,
  `EquationGame.number`, `EquationGame.recent`
- [X] T007 [US1] Тест записи и озвучивания в `src/ui/screens/screens.test.tsx` → `src/ui/components/MathView.tsx`, стили
  `math` в `src/ui/app.css`
- [X] T008 [US1] Тесты `src/ui/screens/screens.test.tsx` (ответ скрыт и показан, порядок кнопок, нет времени, плитка на
  главном) → `src/ui/screens/EquationsScreen.tsx`, `HomeScreen.tsx`, `src/ui/components/Icons.tsx`, `src/ui/App.tsx`,
  стили в `src/ui/app.css`

## Phase 3: User Story 2 — типы (P1)

**Independent Test**: оставить «Логарифмические» → все уравнения логарифмические.

- [X] T009 [US2] Тесты `src/domain/settings.test.ts` (data-model.md, `Settings.equationTypes`) и
  `src/domain/equationGame.test.ts` (только отмеченные, без двух подряд) → `src/domain/settings.ts`,
  `src/domain/equationGame.ts`
- [X] T010 [US2] Тесты `src/ui/screens/screens.test.tsx` (6 строк с примерами, отметки, ни одного типа — «Начать»
  недоступна и подсказка) → `CheckRow` в `src/ui/components/Controls.tsx`, `src/ui/components/ModeScreen.tsx`,
  `src/ui/screens/EquationsModeScreen.tsx`, стили `check-row` и прилипание `mode-actions` в `src/ui/app.css`

## Phase 4: User Story 3 — сложность (P1)

**Independent Test**: для каждой сложности уравнения соответствуют research.md, R2.

- [X] T011 [US3] Тесты `src/domain/settings.test.ts` (data-model.md, `Settings.equationLevel`) и
  `src/ui/screens/screens.test.tsx` (сегменты, плашка и подзаголовок со сложностью) → `src/domain/settings.ts`,
  `src/ui/screens/EquationsModeScreen.tsx`

## Phase 5: Polish

- [X] T012 Проверка в браузере по quickstart.md: обе темы, 390×844, 375×667, альбомная ориентация, самое длинное
  уравнение; другие экраны режимов не изменились
- [X] T013 `README.md`, `CLAUDE.md`, описание в `vite.config.ts` и `package.json`, версия 0.6.0
- [ ] T014 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → остальные; T002 → T003 → T004 → T006; T005 → T007–T011; T009 и T011 (домен) — до T010. Истории 2 и 3 меняют один
экран и `settings.ts`, поэтому идут последовательно. MVP — User Story 1.

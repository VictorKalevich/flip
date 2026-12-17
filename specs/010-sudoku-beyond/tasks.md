---

description: "Task list for 010-sudoku-beyond"
---

# Tasks: «Безумие» и «Невозможное» в «Судоку»

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md)

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: шесть уровней, «Ожидание», экран подбора, числа в списке;
  `specs/001-memory-cards/contracts/storage.md` — новые значения `sudokuLevel`
- [X] T002 Тест `src/domain/sudokuLogic.test.ts` (вариант ведёт к противоречию; Инкала: одного предположения мало,
  вложенных достаточно) → ступени 5 и 6 в `src/domain/sudokuLogic.ts`

## Phase 2: User Story 1 — «Безумие» (P1) 🎯

- [X] T003 [US1] Тест `src/domain/sudokuBeyond.test.ts` (20 судоку: одно решение, цепочек не хватает, рассуждений от
  противного ≥ 3; подбор по частям; предел попыток) → `src/domain/sudokuGenerator.ts`
- [X] T004 [US1] Тест `src/ui/screens/screens.test.tsx` (экран подбора) → `src/ui/screens/SudokuSearchScreen.tsx`,
  `src/ui/App.tsx`, `src/ui/app.css`, `src/i18n/strings.ts`

## Phase 3: User Story 2 — «Невозможное» (P1)

- [X] T005 [US2] Тест `src/domain/sudokuShuffle.test.ts` (верное поле, одно решение, 1000 без повторов) →
  `src/domain/sudokuShuffle.ts`
- [X] T006 [US2] Направленный поиск набора (research.md, R3); тест `src/domain/sudokuBeyond.test.ts` (весь набор и
  перемешанные отвечают FR-003) → `src/domain/sudokuImpossible.ts`

## Phase 4: User Story 3 — рекорды (P2)

- [X] T007 [US3] Тесты `src/domain/sudokuStats.test.ts` (прежняя статистика цела, у новых уровней нули),
  `src/domain/settings.test.ts`, `src/domain/sudokuGame.test.ts` («Заполнить», ошибки) → `src/domain/sudokuGame.ts`

## Phase 5: User Story 4 — счётчик (P2)

- [X] T008 [US4] Тесты `src/domain/sudokuStats.test.ts` (сыграно: сам, с подсказками, с ответом; старые данные;
  повреждённые), `src/ui/screens/screens.test.tsx` (число у каждого уровня и всего, VoiceOver, тексты вопросов) →
  `src/domain/sudokuStats.ts` по data-model.md, `LevelStats.played`; `src/ui/components/Controls.tsx`,
  `src/ui/screens/SudokuModeScreen.tsx`, `src/ui/App.tsx`, `src/ui/app.css`, `src/i18n/strings.ts`; контракт хранения

## Phase 6: Polish

- [X] T009 Проверка в браузере (Chrome и WebKit): подбор и «Назад», время подбора, рекорд «Безумия», 10 разных
  «Невозможных», подсказка, прежняя статистика, счётчики; 390, 375, 320, альбомная; сценарий 009 целиком
- [X] T010 `README.md`, `CLAUDE.md`, уточнение 009 research.md, версия 0.9.0
- [ ] T011 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003 → T004; T005 → T006; T007 и T008 — после T003.

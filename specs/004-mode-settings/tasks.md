---

description: "Task list for 004-mode-settings"
---

# Tasks: Глобальные настройки и настройки режимов

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: главный экран (настройки → игры), компонент и экраны «Экран режима»;
  `specs/001-memory-cards/contracts/storage.md` — поле `memorizeSeconds`
- [X] T002 Тесты `src/domain/colorMemory.test.ts` (время запоминания — параметр раунда, варианты 5–30 с) и
  `src/domain/settings.test.ts` (`memorizeSeconds`: умолчание 10, неверное → 10, старые данные) — должны упасть →
  `src/domain/colorMemory.ts`, `src/domain/settings.ts`
- [X] T003 [P] Словари: ключи экранов режимов, `seconds`, `modeColorsBadge(n)`

## Phase 2: User Stories 1–3 (P1) 🎯

- [X] T004 [US1] `HomeScreen`: секция «Настройки» (язык, звук) сверху, «Игры» ниже; без набора картинок и сброса
- [X] T005 [US2] `src/ui/components/ModeScreen.tsx` + стили; `src/ui/screens/CardsModeScreen.tsx` (набор, уровень,
  сброс, «Играть»/«Продолжить»)
- [X] T006 [US3] `src/ui/screens/ColorsModeScreen.tsx` (время 5–30 с, «Начать»); `ColorsScreen` — время из настроек
- [X] T007 Навигация в `App`: `home` ↔ `cards-mode` ↔ `cards`, `home` ↔ `colors-mode` ↔ `colors`; обновление
  приложения — не во время игры
- [X] T008 Тест отрисовки `src/ui/screens/screens.test.tsx`: главный, экраны режимов

## Phase 3: Polish

- [X] T009 Скриншоты (обе темы, SE), README, версия 0.3.0
- [ ] T010 Слияние в `main`, push, проверка деплоя, удаление ветки

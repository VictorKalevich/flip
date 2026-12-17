---

description: "Task list for 011-common-settings"
---

# Tasks: Общие настройки и «Продолжить» на главном

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Foundational

- [x] T001 Поправка `.specify/memory/constitution.md` (IV, 1.1.0); `docs/design/design.md`: экран «Настройки», главный, кнопка с
  подписью, тема; контракт `specs/001-memory-cards/contracts/storage.md`

## Phase 2: User Story 1 и 2 — экран настроек и тема (P1) 🎯

- [x] T002 [US2] Тесты `src/domain/settings.test.ts` (`Settings.theme`, `Settings.keepAwake` по plan.md, `resolveTheme`) →
  `src/domain/settings.ts`
- [x] T003 [US2] Тест `src/ui/themeScript.test.ts` (скрипт из `index.html` = `resolveTheme` на всех сочетаниях), правка
  `src/ui/theme.test.ts` → `index.html`, `src/ui/theme.css`, `src/ui/themeMode.ts`
- [x] T004 [US1] Тесты `src/ui/screens/screens.test.tsx` (экран настроек; на главном настроек и подзаголовка нет) →
  `src/ui/screens/SettingsScreen.tsx`, `src/ui/screens/HomeScreen.tsx`, `src/ui/App.tsx`, `src/i18n/strings.ts`, `src/ui/app.css`

## Phase 3: User Story 3 — экран не гаснет (P2)

- [x] T005 [US3] `src/pwa/wakeLock.ts`, подключение в `src/ui/App.tsx`, недоступный переключатель в `SettingsScreen.tsx`

## Phase 4: User Story 4 — «Продолжить» (P2)

- [x] T006 [US4] Тест `src/domain/recentGames.test.ts` → `src/domain/recentGames.ts`, `src/storage/local.ts`
- [x] T007 [US4] Тест `src/ui/screens/screens.test.tsx` (кнопка есть и называет игру, без игр её нет) → `HomeScreen.tsx`, `App.tsx`

## Phase 5: Polish

- [x] T008 Проверка в браузере (WebKit): настройки, темы при обеих темах системы и после перезагрузки, «Продолжить»; 390, 320,
  альбомная
- [x] T009 `README.md`, `CLAUDE.md`, `docs/todo.md` (новые игры — на потом), версия 0.10.0
- [x] T010 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003 → T004 → T005; T006 → T007; T008–T010 — последними.

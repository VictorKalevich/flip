---

description: "Task list for 017-backup"
---

# Tasks: Резервная копия

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

- [x] T001 `docs/design/design.md` (экран «Настройки»), контракт `specs/001-memory-cards/contracts/storage.md`
- [x] T002 [US1][US2] Тест `src/domain/backup.test.ts` → `src/domain/backup.ts`, `src/storage/local.ts`
- [x] T003 [US1][US2] Тест `src/ui/screens/screens.test.tsx` (секция копии) → `Backup.tsx`, `SettingsScreen.tsx`, `shareFile.ts`,
  `strings.ts`, `app.css`
- [x] T004 Проверка в WebKit: сохранить, изменить, восстановить; отказ; чужой файл; 390, 320
- [x] T005 `README.md`, версия 0.16.0
- [x] T006 Слияние в `main`, push, проверка деплоя, удаление ветки

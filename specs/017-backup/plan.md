# Implementation Plan: Резервная копия

**Branch**: `017-backup` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Все ключи `flip:v1:*` — в один JSON; обратно — с проверкой, подтверждением, полной заменой и перезагрузкой страницы.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: новых ключей нет · **Testing**: Vitest — разбор и
сборка файла тестами вперёд; отдача и выбор файла — в WebKit

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн, iOS 16.4+ | `navigator.share` с файлами есть с iOS 15; иначе — скачивание | ✅ |
| II. Приватность | файл создаёт и отдаёт сам игрок; сети нет | ✅ |
| III. Домен, TDD | `backup.ts` — чистые функции, тест первым | ✅ |
| IV. Дизайн-система | секция и кнопки — существующие компоненты | ✅ |
| V. Локализация | новые строки — ru/en | ✅ |
| VI. Простота | содержимое не перепроверяется: повреждённое поле и так читается как умолчание | ✅ |

## Decisions

- **Копируются все ключи с приставкой `flip:v1:`**, а не список: новая фича не забудет попасть в копию.
- **Замена целиком**: ключей, которых в копии нет, не остаётся — иначе смешались бы два игрока.
- **Запись с откатом**: не хватило места — возвращается прежнее.
- **После замены — перезагрузка**: состояние в памяти не нужно сверять с хранилищем.

## Data Model

```text
{ "app": "flip", "format": 1, "created": "2026-12-18T09:30:00.000Z", "data": { "flip:v1:settings": { … }, … } }

createBackup(entries, created) → текст файла
parseBackup(text) → { created, entries } | null
backupName(day) → «flip-2026-12-18.json»
```

## Project Structure

```text
src/domain/backup.ts (+ тест) · src/storage/local.ts · src/i18n/strings.ts
src/ui/shareFile.ts · src/ui/components/Backup.tsx · src/ui/screens/SettingsScreen.tsx · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

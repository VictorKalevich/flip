# Implementation Plan: Глобальные настройки и настройки режимов

**Branch**: `004-mode-settings` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

## Summary

Главный экран — глобальные настройки (язык, звук) и список игр. У каждого режима — экран подготовки (`ModeScreen`):
«Карточки» — набор картинок, уровень, сброс, «Играть»/«Продолжить»; «Цвета» — время запоминания 5–30 с, «Начать».
Время запоминания становится параметром раунда в домене и полем настроек.

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` + поле
`memorizeSeconds` (старые данные читаются, новое поле по умолчанию 10) · **Testing**: Vitest — домен тестами вперёд,
отрисовка экранов · **Platform**: iOS Safari 16.4+

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| III. Домен, TDD | `colorMemory`: `MEMORIZE_OPTIONS`, `newRound(rng, now, memorizeMs)`, `tick`/`timeLeft` по `round.memorizeMs`; `settings`: `memorizeSeconds` — тест первым | ✅ |
| IV. Дизайн-система | новый компонент «Экран режима» (`screen--mode`, `mode-hero`, `mode-actions`) — сначала в `design.md` | ✅ |
| V. Локализация | новые ключи ru/en | ✅ |
| VI. Простота | без роутера: экраны `home`, `cards-mode`, `cards`, `colors-mode`, `colors` в `App` | ✅ |
| Хранение | поле добавлено обратно совместимо, ключ `v1` не меняется | ✅ |

## Project Structure

```text
src/domain/colorMemory.ts · settings.ts (+ тесты)
src/i18n/strings.ts
src/ui/components/ModeScreen.tsx              # общий экран подготовки режима
src/ui/screens/HomeScreen.tsx · CardsModeScreen.tsx · ColorsModeScreen.tsx · ColorsScreen.tsx · App.tsx
src/ui/app.css · docs/design/design.md · specs/001-memory-cards/contracts/storage.md
```

## Complexity Tracking

Нарушений нет.

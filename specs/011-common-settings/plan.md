# Implementation Plan: Общие настройки и «Продолжить» на главном

**Branch**: `011-common-settings` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Экран «Настройки» (`SettingsScreen`) с языком, звуком, темой и «Не гасить экран»; на главном — значок настроек и «Продолжить».

## Technical Context

**Language/Version**: TypeScript 5.9 · **Dependencies**: без новых · **Storage**: `flip:v1:settings` — поля `theme`, `keepAwake`;
новый ключ `flip:v1:recent-games` · **Testing**: Vitest — домен тестами вперёд, отрисовка, скрипт темы; остальное — в браузере ·
**Platform**: iOS Safari 16.4+

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн, iOS 16.4+ | Screen Wake Lock есть в Safari с 16.4, в установленном приложении — с 18.4; без него переключатель недоступен | ✅ |
| II. Приватность | только `localStorage`; повреждённые поля — умолчания | ✅ |
| III. Домен, TDD | `resolveTheme`, `rememberGame`, `gameToResume` — чистые, тест первым | ✅ |
| IV. Дизайн-система | тема по выбору игрока — поправка конституции 1.1.0; кнопка с подписью — сначала в `design.md` | ✅ |
| V. Локализация | новые строки — ru/en | ✅ |
| VI. Простота | один блок тёмных токенов, без дублирования | ✅ |

## Decisions

- **Тема — атрибут `data-theme` на `<html>`**, всегда `light` или `dark`; тёмные токены — один блок `:root[data-theme='dark']`.
  Альтернативы: `light-dark()` — только с iOS 17.5; блок под `prefers-color-scheme` и такой же под атрибутом — две копии.
- **Чтобы тема не мелькала**, атрибут до первой отрисовки ставит короткий скрипт в `index.html`. Он повторяет ключ хранения и
  правило `resolveTheme` — совпадение проверяет тест: скрипт выполняется на всех сочетаниях выбора и темы системы.
- **Цвет строки состояния** (`theme-color`) берётся из токена `--bg` при каждой смене темы.
- **Экран не гаснет**: хук `useWakeLock(active)`; блокировка снимается системой при сворачивании, поэтому запрашивается снова по
  `visibilitychange`. Отказ — молча.
- **Последняя игра**: список кодов игр, последняя — первой (`sudoku-hard`, `cards`). Время ходов в сохранениях не хранится — порядка
  достаточно. Незаконченные игры, которых в списке нет (прежняя версия), идут после него.
- Поле «Карточек» пока живёт до закрытия приложения; сохранение — фича 012, «Продолжить» подхватит его без изменений.

## Data Model

```text
Settings + theme: 'system' | 'light' | 'dark' (умолчание 'system')
         + keepAwake: boolean (умолчание false)

resolveTheme(theme, systemDark) → 'light' | 'dark'

GameKey = `sudoku-${SudokuLevel}` | 'cards'
RecentGames = GameKey[]                       // без повторов, последняя открытая — первая
rememberGame(recent, key) → RecentGames
gameToResume(recent, unfinished: GameKey[]) → GameKey | null
parseRecentGames(raw) → RecentGames           // неизвестные коды отбрасываются
```

## Project Structure

```text
src/domain/settings.ts · recentGames.ts (+ тесты)
src/storage/local.ts · src/pwa/wakeLock.ts
src/ui/theme.css · themeMode.ts · index.html · themeScript.test.ts
src/ui/screens/SettingsScreen.tsx · HomeScreen.tsx · screens.test.tsx · src/ui/App.tsx · app.css · components/Icons.tsx
src/i18n/strings.ts
docs/design/design.md · .specify/memory/constitution.md · specs/001-memory-cards/contracts/storage.md · README.md · CLAUDE.md
```

## Complexity Tracking

Нарушений нет.

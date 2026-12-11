# Implementation Plan: Спокойное несовпадение

**Branch**: `003-calm-mismatch` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

## Summary

Удалить анимацию `mcard-shake` у `.mcard--miss` (оставить рамку `danger`), обновить `docs/design/design.md`
(состояние `miss`, раздел «Движение») и добавить тест дизайн-системы, запрещающий анимацию у несовпадения.

## Technical Context

**Language/Version**: CSS, TypeScript 5.9 · **Primary Dependencies**: нет новых · **Storage**: нет ·
**Testing**: Vitest (`src/ui/design-system.test.ts`) · **Target Platform**: iOS Safari 16.4+ ·
**Constraints**: правила и тайминги не меняются

## Constitution Check

| Принцип | Статус |
|---|---|
| IV. Дизайн-система — сначала `design.md`, затем CSS; тест | ✅ |
| III. Домен не меняется | ✅ |
| VI. Простота — только удаление кода | ✅ |

## Project Structure

```text
docs/design/design.md · src/ui/app.css · src/ui/design-system.test.ts
```

## Complexity Tracking

Нарушений нет.

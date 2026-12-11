---

description: "Task list for 001-memory-cards"
---

# Tasks: Игра «Карточки» (MVP)

**Input**: Design documents from `/specs/001-memory-cards/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: обязательны для `src/domain` (Конституция III — тест первым и должен упасть), для токенов и контраста
дизайн-системы (Конституция IV) и полноты словарей (Конституция V).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: можно параллельно (разные файлы, нет зависимостей)
- **[Story]**: US1 … US4 из spec.md

## Phase 1: Setup

- [X] T001 Каркас проекта: `package.json` (скрипты `dev`, `build`, `preview`, `test`, `typecheck`, `icons`),
  `tsconfig.json`, `vite.config.ts` (`base: '/flip/'`, React, PWA), `vitest.config.ts`, `index.html`,
  `src/vite-env.d.ts`; `npm install`
- [X] T002 [P] Workflow `.github/workflows/deploy.yml`: push в `main` → `npm ci` → `npm test` → `npm run build` →
  GitHub Pages (research R14)
- [X] T003 [P] `scripts/generate-icons.mjs` и иконки в `public/` (research R13)

## Phase 2: Foundational

- [X] T004 [P] Тест контраста `src/ui/theme.test.ts` — пары из `docs/design/design.md` «Цвета» (должен упасть)
- [X] T005 [P] Тест токенов `src/ui/design-system.test.ts` — только `--space-*`, `--radius-*`, `--text-*` и цвета
  темы в CSS; значения шкал из `design.md`
- [X] T006 Токены `src/ui/theme.css` по `design.md` (светлая и тёмная темы, шкалы, движение, безопасные зоны)
- [X] T007 [P] Тест `src/domain/rng.test.ts` (повторяемость `mulberry32`, `shuffle` — перестановка без потерь,
  `sample` — разные элементы, ошибка при `count > length`) → `src/domain/rng.ts`
- [X] T008 [P] Тест `src/i18n/i18n.test.ts` (одинаковые ключи ru/en, непустые строки, `detectLang`) →
  `src/i18n/strings.ts`, `src/i18n/i18n.ts`, `src/domain/settings.ts` (тип `Lang`, `detectLang`)
- [X] T009 Базовые компоненты `src/ui/app.css` (`screen`, `btn`, `icon-btn`, `panel`, `section-title`, `badge`,
  `sr-only`), `src/main.tsx`, `src/ui/App.tsx` — пустой главный экран; `npm test` и `npm run build` зелёные

**Checkpoint**: сборка и тесты зелёные, токены и словари на месте.

## Phase 3: User Story 1 — Найти все пары на поле 4×4 (P1) 🎯 MVP

**Goal**: играбельное поле 4×4 с правилами хода, анимацией переворота и завершением уровня.

**Independent Test**: «Карточки» → найти 8 пар; счётчики верны; повторные нажатия не тратят ход.

- [X] T010 [P] [US1] Тест `src/domain/cardSets.test.ts` (5 наборов, ≥ 24 разных картинок, превью из набора,
  `cardSetById`) → `src/domain/cardSets.ts` (data-model `CardSet.images`, `CardSet.preview`)
- [X] T011 [P] [US1] Тест `src/domain/levels.test.ts` (таблица 7 полей, растёт одна сторона, чётность,
  уровни > 7 и < 1) → `src/domain/levels.ts` (data-model `Grid.short`, `Grid.long`)
- [X] T012 [P] [US1] Тест `src/domain/boardLayout.test.ts` (ориентация, промежутки 12/10/8, пропорция 4:5,
  максимум 120, без выхода за область, ≥ 44 на 343×567 и 398×759 для всех уровней — SC-003) →
  `src/domain/boardLayout.ts` (data-model `BoardLayout.*`)
- [X] T013 [US1] Тест `src/domain/memoryGame.test.ts` (раздача, все переходы `flip`/`hideMismatch`, нажатие во
  время несовпадения, повтор, найденная, выигрыш, `flipOutcome`, случайные последовательности нажатий —
  инварианты SC-006) → `src/domain/memoryGame.ts`, `src/domain/timing.ts` (data-model `MemoryGame.*`, `Card.*`)
- [X] T014 [P] [US1] `src/ui/useElementSize.ts`, `src/ui/components/Icons.tsx`, `src/ui/components/TopBar.tsx`
- [X] T015 [US1] `src/ui/components/MemoryCard.tsx`, `src/ui/components/Board.tsx` + стили `mcard`, `board`
  в `src/ui/app.css` (переворот, найденная, несовпадение, reduced motion — design.md «Карточка»)
- [X] T016 [US1] `src/ui/screens/CardsScreen.tsx`: партия, таймер `MISMATCH_HOLD_MS`, объявления `sr-only`,
  шапка со счётчиками
- [X] T017 [US1] `src/ui/components/ModeTile.tsx`, `src/ui/screens/HomeScreen.tsx` (плитка «Карточки»),
  `src/ui/App.tsx` (экраны home/cards, партия хранится при переходе в меню — FR-013)
- [X] T018 [US1] Тест отрисовки `src/ui/screens/screens.test.tsx` (главный и игра рендерятся в строку, подписи
  карточек для VoiceOver)

**Checkpoint**: MVP-игра работает локально (`npm run dev`).

## Phase 4: User Story 2 — Уровни и поздравление (P2)

**Goal**: прогресс по уровням с растущим полем, поздравление с шариками.

**Independent Test**: пройти уровень 1 → шарики и окно; «Следующий уровень» → 4×5; перезапуск сохраняет уровень.

- [X] T019 [P] [US2] Тест `src/domain/progress.test.ts` (`parseProgress` с мусором, `completeLevel` не
  откатывает) → `src/domain/progress.ts` (data-model `Progress.level`)
- [X] T020 [US2] `src/storage/local.ts`: чтение/запись прогресса и настроек через `parse*`, `try/catch`
  (contracts/storage.md)
- [X] T021 [P] [US2] `src/ui/components/Balloons.tsx`, `src/ui/components/Celebration.tsx` + стили
  `celebration`, `balloon` (design.md «Поздравление», reduced motion)
- [X] T022 [US2] `CardsScreen`: выигрыш → сохранение уровня → через `WIN_DELAY_MS` поздравление;
  «Следующий уровень», «В меню», «Начать уровень заново» (FR-009, FR-012, FR-014)
- [X] T023 [US2] Главный экран: плашка «Уровень N · K карточек», «Начать с 1-го уровня» с подтверждением (FR-015)

## Phase 5: User Story 3 — Настройки на главном экране (P2)

**Goal**: язык, звук и набор картинок на главном экране, с сохранением.

**Independent Test**: English + звук выкл. + «Транспорт» → применяется сразу и после перезапуска.

- [X] T024 [P] [US3] Тест `src/domain/settings.test.ts` (умолчания по языку системы, разбор по полям) →
  `parseSettings`, `defaultSettings` в `src/domain/settings.ts` (data-model `Settings.*`)
- [X] T025 [P] [US3] `src/audio/sound.ts`: ленивый `AudioContext`, звуки flip/match/miss/win (research R4)
- [X] T026 [P] [US3] `src/ui/components/Controls.tsx` (`Segmented`, `Switch`, `SetPicker`) + стили `segmented`,
  `switch`, `set-grid`, `set-tile`, `row`
- [X] T027 [US3] Секция «Настройки» в `HomeScreen`; `App`: язык сразу (и `<html lang>`), звук в партии, новый
  набор → новое поле (FR-016 … FR-018)

## Phase 6: User Story 4 — Офлайн и экран «Домой» (P2)

**Goal**: установка на iPhone и работа без сети, мягкое обновление.

**Independent Test**: сборка → `preview` → Service Worker предкэширует все файлы; авиарежим на телефоне.

- [X] T028 [US4] Манифест и `generateSW` в `vite.config.ts`, мета-теги iOS в `index.html` (FR-019)
- [X] T029 [US4] `src/pwa/registerUpdates.ts`: регистрация, проверка при возвращении и раз в час, перезагрузка
  только на главном экране (research R2)
- [X] T030 [US4] Строка версии на главном экране (`__APP_VERSION__`, `__APP_BUILD__`)

## Phase 7: Polish & Cross-Cutting

- [X] T031 README: возможности, установка, разработка
- [X] T032 Прогон quickstart: `npm test`, `npm run build`, `preview` — в `dist/sw.js` есть все файлы сборки
- [ ] T033 Слияние в `main`, push, проверка деплоя на GitHub Pages, удаление ветки (CLAUDE.md)

## Dependencies & Execution Order

- Setup (T001–T003) → Foundational (T004–T009) → US1 (T010–T018) → US2 (T019–T023) → US3 (T024–T027) →
  US4 (T028–T030) → Polish (T031–T033).
- US2 и US3 зависят от US1 (экран игры и главный); между собой независимы, кроме общего `src/storage/local.ts`
  (T020) — его делает тот, кто идёт первым.
- Внутри домена: тест → реализация; `memoryGame` зависит от `rng`.

## Parallel Example: User Story 1

```text
T010 cardSets, T011 levels, T012 boardLayout — разные файлы, можно параллельно; затем T013 memoryGame.
```

## Implementation Strategy

MVP = US1 + US2 + US3 + US4 (всё, что просил владелец для первой версии), одна ветка, деплой после слияния.
Каждая фаза заканчивается зелёными `npm test` и `npm run build` и коммитом.

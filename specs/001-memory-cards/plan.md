# Implementation Plan: Игра «Карточки» (MVP)

**Branch**: `001-memory-cards` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-memory-cards/spec.md`

## Summary

Офлайн-PWA для iPhone с главным экраном (плитка «Карточки» + настройки языка, звука и набора картинок) и игрой
«найди пары»: поле 4×4 растёт по одной стороне с каждым уровнем до 6×8, переворот — 3D-анимация CSS,
поздравление — шарики. Правила, уровни и раскладка — чистые функции `src/domain` (TDD), интерфейс — React по
дизайн-системе `docs/design/design.md`, офлайн — Service Worker с предкэшем (vite-plugin-pwa), деплой —
GitHub Actions → GitHub Pages.

## Technical Context

**Language/Version**: TypeScript 5.9 (strict), ES2022

**Primary Dependencies**: React 19 (runtime); Vite 8, vite-plugin-pwa 2 (generateSW), Vitest 5 (dev)

**Storage**: `localStorage` — ключи `flip:v1:settings`, `flip:v1:progress` ([contracts/storage.md](./contracts/storage.md))

**Testing**: Vitest (node): домен — тестами вперёд; токены и контраст дизайн-системы; полнота словарей; разбор
сохранённых данных; отрисовка экранов в строку (`react-dom/server`)

**Target Platform**: iOS Safari 16.4+ (PWA с экрана «Домой» и вкладка), остальные современные браузеры

**Project Type**: одностраничное веб-приложение (PWA), без сервера

**Performance Goals**: переворот 60 fps (анимируется только `transform`/`opacity`); первый запуск < 2 с
на iPhone; бандл JS < 100 КБ gzip

**Constraints**: полностью офлайн после первой загрузки; без сетевых запросов во время работы; зоны нажатия
≥ 44 pt; поле без прокрутки на 375×667

**Scale/Scope**: 2 экрана (главный, игра) + окно поздравления; 5 наборов × ≥ 24 картинки; 7 размеров поля

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн-PWA, без платной инфраструктуры | vite-plugin-pwa предкэширует все файлы сборки; картинки — эмодзи, звуки — синтез; хостинг GitHub Pages | ✅ |
| II. Приватность, нет сети | нет аналитики и сторонних скриптов; данные — `localStorage`; сеть — только файлы приложения и проверка обновления SW | ✅ |
| III. Правила — чистые функции, TDD | `src/domain`: `rng`, `levels`, `boardLayout`, `memoryGame`, `cardSets`, `settings`, `progress`; случайность передаётся параметром; тест первым | ✅ |
| IV. Дизайн-система и iOS | токены `theme.css` и компоненты `app.css` по `design.md`; тесты токенов и контраста; 44 pt; safe areas; reduced motion | ✅ |
| V. Локализация | словари `src/i18n` ru/en с одним типом ключей + тест полноты | ✅ |
| VI. Простота | одна runtime-зависимость (React) — как в соседнем проекте владельца; без роутера, стейт-менеджера, аудиофайлов | ✅ |
| Процесс и поставка | ветка `001-memory-cards`, слияние в `main` после зелёных `npm test` и `npm run build`, workflow деплоя | ✅ |

Post-design re-check (после Phase 1): нарушений нет, Complexity Tracking пуст.

## Project Structure

### Documentation (this feature)

```text
specs/001-memory-cards/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── domain-api.md     # функции домена, которыми пользуется интерфейс
│   └── storage.md        # формат данных в localStorage
└── tasks.md
```

### Source Code (repository root)

```text
index.html
vite.config.ts · vitest.config.ts · tsconfig.json · package.json
scripts/generate-icons.mjs          # PNG-иконки без зависимостей
public/                             # icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
.github/workflows/deploy.yml        # тесты → сборка → GitHub Pages
src/
├── main.tsx                        # вход: стили, регистрация SW, <App/>
├── domain/                         # чистые функции (тесты рядом: *.test.ts)
│   ├── rng.ts                      # Rng, mulberry32, shuffle, sample
│   ├── timing.ts                   # MISMATCH_HOLD_MS, WIN_DELAY_MS
│   ├── levels.ts                   # gridForLevel, cardsForLevel, MAX_GRID
│   ├── boardLayout.ts              # boardLayout(grid, w, h)
│   ├── memoryGame.ts               # newGame, flip, hideMismatch
│   ├── cardSets.ts                 # CARD_SETS, CardSetId
│   ├── settings.ts                 # Settings, defaultSettings, parseSettings
│   └── progress.ts                 # Progress, parseProgress
├── i18n/
│   ├── strings.ts                  # словари ru, en
│   └── i18n.ts                     # Lang, detectLang, t()
├── storage/local.ts                # load/save настроек и прогресса (try/catch вокруг localStorage)
├── audio/sound.ts                  # Web Audio: flip, match, miss, win
├── pwa/registerUpdates.ts          # регистрация SW и отложенная перезагрузка
└── ui/
    ├── theme.css · app.css         # токены и компоненты дизайн-системы
    ├── App.tsx                     # экран: home | cards; состояние настроек, прогресса и партии
    ├── useElementSize.ts           # ResizeObserver
    ├── screens/HomeScreen.tsx · CardsScreen.tsx
    └── components/                 # TopBar, Icons, Controls (Segmented, Switch, SetPicker), ModeTile, Board, MemoryCard,
                                    # Celebration, Balloons
```

**Structure Decision**: одно веб-приложение без бэкенда; слой `domain` отделён от `ui`, `storage`, `audio`,
`i18n` (правило в `CLAUDE.md`). Тесты лежат рядом с модулями (`*.test.ts`), как в соседнем проекте владельца.

## Complexity Tracking

Нарушений конституции нет.

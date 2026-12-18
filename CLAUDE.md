# Flip

Офлайн-PWA для iPhone: «Судоку» (6 уровней по приёмам решения, подсказка объясняет приём, рекорды), «Карточки» (найди пары или
тройки, поле растёт с каждым уровнем), «Цвета» (запомни полоску из 6–14 цветов), «Уравнения» (реши в уме, сверься с ответом и
разбором) и «Геометрия» (задачи с чертежом и разбором; домен — `src/domain/geometry`). Язык документации — русский, интерфейса — русский и английский.

## Ключевые документы

- Конституция (обязательные принципы): `.specify/memory/constitution.md`
- Дизайн-система и экраны (источник правды для UI): `docs/design/design.md`
- Спецификации фич — `specs/NNN-…/` (история решений).
- Отложенные идеи — `docs/todo.md`.

## Стек

- Vite + React 19 + TypeScript (strict), vite-plugin-pwa (`generateSW`), Vitest.
- Хранилище — `localStorage` (`flip:v1:*`), звук — Web Audio (синтез), картинки — системные эмодзи и SVG.
- Деплой: GitHub Pages через GitHub Actions (`base: '/flip/'`), адрес — https://victorkalevich.github.io/flip/

## Правила

- Отвечать пользователю на русском.
- `src/domain` — только чистые функции: не импортирует `ui`, `storage`, `audio`, `i18n`; случайность (`Rng`)
  и время передаются параметрами. Сначала тест, потом код (TDD, Конституция III).
- Тексты интерфейса — только из `src/i18n` (русский и английский, одинаковые ключи).
- Интерфейс — только из дизайн-системы (`docs/design/design.md`; токены — `src/ui/theme.css`, компоненты —
  `src/ui/app.css`): отступы `--space-*`, радиусы `--radius-*`, текст `--text-*`, цвета — токены темы.
  Новый элемент — сначала компонент/токен в `design.md`. Проверяют `src/ui/design-system.test.ts` и
  `src/ui/theme.test.ts` (контраст).
- Зоны нажатия ≥ 44 pt, безопасные зоны, светлая/тёмная тема, `prefers-reduced-motion`.
- Новая runtime-зависимость — только с обоснованием в плане.
- Маленькие коммиты, каждый проходит `npm test` и `npm run build`.

## Рабочий процесс (постоянное правило)

- Новые функции — только через Spec Kit: `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` →
  `/speckit-analyze` → `/speckit-implement`, в отдельной ветке фичи `NNN-…` (номер = папка в `specs/`).
  Логика — тестами вперёд: тест пишется первым и должен упасть.
- Ветку фичи пушить на origin по ходу работы. После `/speckit-implement`: если `npm test` и `npm run build`
  зелёные — слить ветку в `main` (`git merge --no-ff`) и выполнить `git push origin main` без отдельного
  вопроса. Push в `main` запускает тесты, сборку и деплой на GitHub Pages — так каждая фича заканчивается
  деплоем.
- После push проверить запуск «Test and deploy to GitHub Pages» для этого коммита:
  `https://api.github.com/repos/VictorKalevich/flip/actions/runs?branch=main` (`gh` не установлен). Если
  успешно — удалить ветку фичи локально (`git branch -d`) и на origin (`git push origin --delete <ветка>`).
  Если сборка упала — ветку не удалять и сообщить пользователю.
- Если тесты или сборка падают локально — ничего не сливать и не отправлять, сообщить пользователю.
- Файлы проекта править только инструментами редактирования (Edit/Write), не через PowerShell
  (`Set-Content`, `Out-File`, `-replace`): Windows PowerShell 5.1 портит кириллицу и добавляет BOM.
  Все файлы — UTF-8 без BOM. Перед коммитом проверять `git diff` на испорченную кириллицу («РќР°…», «Ð…»).

## Команды

- `npm test` · `npm run dev` (http://localhost:5173/flip/) · `npm run build && npm run preview`
- `npm run icons` — пересоздать PNG-иконки (`scripts/generate-icons.mjs`).
- Vitest запускать из PowerShell в папке проекта (из Git Bash с `cd /c/…` он может не найти раннер).

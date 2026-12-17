# Implementation Plan: Игра «Геометрия» — школьные задачи

**Branch**: `018-school-geometry` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/018-school-geometry/spec.md`

## Summary

Шаблон выбирает удобные числа, считает координаты и отдаёт задачу: утверждения, данные, вопрос, чертёж, ответ и разбор. Домен размещает
подписи на чертеже, экран только рисует. Ход игры, экран и счёт — общие с «Уравнениями». Основа (чертёж, запись, задача) рассчитана и на
следующие разделы. Решения — [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.9 (strict), React 19 · **Primary Dependencies**: без новых · **Storage**: поля настроек
`geometryLevel`, `geometryTopics`, `geometrySeries`, `geometryTimer`; новый ключ `flip:v1:geometry-stats` · **Testing**: Vitest — 300
случайных задач каждой темы и сложности: данные, ответ и каждое равенство разбора сверяются с измерением чертежа; подписи не
пересекаются; экраны — отрисовкой в строку; вид — в WebKit · **Target Platform**: iOS Safari 16.4+ · **Project Type**: PWA ·
**Performance Goals**: задача создаётся быстрее 16 мс · **Constraints**: офлайн; экран 375×667 без прокрутки · **Scale/Scope**: 6 тем ×
3 сложности, около 90 видов задач, 2 экрана

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | задачи создаются на телефоне, счёт — в `localStorage` | ✅ |
| III. Домен, TDD | шаблоны, измерения, размещение подписей, ход игры — чистые функции, тест первым; случайность — параметром | ✅ |
| IV. Дизайн-система | чертёж, карточка задачи, экран режима — сначала в `design.md`; цвета — токены | ✅ |
| V. Локализация | домен отдаёт коды и запись, слова — в `src/i18n/geometry.ts` на ru и en с одинаковыми ключами | ✅ |
| VI. Простота | без новых зависимостей; SVG рисует сам экран; общий код вместо копии «Уравнений» | ✅ |

После проектирования — без изменений.

## Decisions

- **Имя — и есть измерение.** `AB` — длина, `∠ABC` и `∠B` — угол, `S(ABC)` — площадь многоугольника, `S(O)` — круга. Данные, вопрос, подпись
  на чертеже и проверка опираются на одно имя.
- **Обозначения** (`S`, `R`, `h`, `x`) задача связывает с измерением в `names`.
- **Точное значение** — `Value { n, d, root, pi }`: `3/2`, `6√3`, `12π`.
- **Стадии чертежа**: данное видно всегда, построения разбора (`extra`) — вместе с разбором. Место под них учтено сразу, поэтому чертёж не
  сдвигается.
- **Создание с проверкой**: задача, подписи которой не удалось разместить, отбрасывается и создаётся заново.
- **Папка `src/domain/geometry`**: модулей много, и к ним добавятся ещё два раздела.
- **Общий ход игры** — `taskGame.ts`; `equationGame.ts` остаётся с выбором уравнения. Поведение «Уравнений» не меняется, их тесты — тоже,
  кроме имени поля.

## Data Model

```text
Value { n, d, root, pi }                       toNumber · valueText → «6√{3}», «12π», «3/2»

Figure {
  points: Record<имя, [x, y]>                  имя с заглавной — подписывается, со строчной — нет
  lines: string[]                              «ABCA» — ломаная через точки
  circles: { center, r }[]
  right: string[]                              «ACB» — прямой угол C
  equal, equalAngles, parallel: string[][]     группы: [['AB', 'BC']]
  fill?: string                                искомая площадь
  angles?: Record<'A', 'BAC'>                  какой угол — ∠A, если из чертежа это неясно
  extra?: { points, lines, right, equal, … }   построения разбора
}
measure(problem, имя) → число

Fact = строка-запись | [FactId, ...имена]
Step { note: [NoteId, ...], lines: string[] }
Problem { topic, level, kind, facts, given: Record<имя, Value>, find, findNote?, names, figure, answer: Value, steps }

layoutFigure(problem, size) → Layout | null    линии, дуги, знаки и подписи в точках экрана
generateProblem(topic, level, rng, skip?) → Problem

TaskView<T> { task, number, revealed, elapsedMs, counted }
TaskGame<T> extends TaskView<T> { recent, past, future, total }
newTaskGame · nextTask · previousTask · toggleAnswer · addThinking · isLast · seriesViews

SolvedStats { counts, times }                  общий для «Уравнений» и «Геометрии»
```

## Project Structure

### Documentation (this feature)

```text
specs/018-school-geometry/
├── spec.md · research.md · plan.md · quickstart.md · tasks.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/domain/taskGame.ts · solvedStats.ts                 общий ход игры и счёт (из equationGame.ts и equationStats.ts)
src/domain/geometry/value.ts · vec.ts · notation.ts · figure.ts · layout.ts · problem.ts · geometryGame.ts
src/domain/geometry/plane/{angles,triangles,similarity,circle,area,trigonometry}.ts · numbers.ts
src/domain/geometry/checkProblem.ts                     проверка задачи измерением — для тестов
src/domain/settings.ts · src/storage/local.ts
src/i18n/geometry.ts · strings.ts · spokenMath.ts
src/ui/components/{GeometryFigure,ProblemText,ProblemSteps,TaskScreen,TaskSettings,SeriesSummary,Icons}.tsx
src/ui/screens/{GeometryScreen,GeometryModeScreen,EquationsScreen,EquationsModeScreen,HomeScreen}.tsx
src/ui/useGeometry.ts · App.tsx · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md · CLAUDE.md
```

**Structure Decision**: один проект, как раньше; разделы «Геометрии» — подпапки `src/domain/geometry`.

## Выпуск

Решение владельца (2026-12-18): в `main` и на сайт — только когда готовы все три раздела. Ветки следующих фич (019 «3D», 020
«Начертательная») растут из этой; версия и слияние — в последней.

## Complexity Tracking

Нарушений нет.

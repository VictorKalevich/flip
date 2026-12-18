# Implementation Plan: «Геометрия» — раздел «3D»

**Branch**: `019-solid-geometry` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Шаблон задаёт фигуру в пространстве: точки, грани, тела вращения. Вид (поворот и наклон) проецирует её в плоский чертёж школьного
раздела: видимые линии — сплошные, невидимые — пунктиром; подписи размещает тот же `layout.ts`. При повороте пальцем проекция и подписи
пересчитываются. Задача, ход игры, экран и разбор — из фичи 018.

## Technical Context

**Language/Version**: TypeScript 5.9, React 19 · **Dependencies**: без новых (WebGL и библиотеки 3D не нужны: фигуры — десятки рёбер) ·
**Storage**: поля настроек `geometrySection`, `solidTopics`; счёт — тот же `flip:v1:geometry-stats` · **Testing**: Vitest — 300 задач
каждой темы и сложности сверяются с измерением в пространстве; видимость рёбер — в 8 видах против перебора по лучам; вид и поворот — в
WebKit · **Performance Goals**: проекция и подписи при повороте — меньше 8 мс

## Constitution Check

| Принцип | Как выполняется | Статус |
|---|---|---|
| I. Офлайн · II. Приватность | всё считается на телефоне | ✅ |
| III. Домен, TDD | пространство, видимость, проекция, шаблоны — чистые функции, тест первым; вид — параметр | ✅ |
| IV. Дизайн-система | пунктир, выбор раздела, подсказка о повороте — сначала в `design.md` | ✅ |
| V. Локализация | новые фразы — в `src/i18n/geometry.ts` | ✅ |
| VI. Простота | своя параллельная проекция вместо 3D-движка; общий размещатель подписей | ✅ |

## Decisions

- **Параллельная проекция** с поворотом вокруг вертикали (`yaw`) и наклоном (`pitch` от 5° до 75°): как в учебниках, равные и
  параллельные отрезки на чертеже остаются такими же.
- **Видимость**: многогранник выпуклый — грань видна, если её внешняя нормаль смотрит на зрителя; ребро видно, если видна хоть одна его
  грань; отрезок на грани — как грань; отрезок внутри тела — невидим. Тела вращения: средняя точка отрезка лежит на видимой части
  поверхности, на невидимой или внутри. Контур цилиндра, конуса и шара — по касательным к эллипсу. Проверка — перебор лучей в тесте.
- **Масштаб при повороте не меняется**: поле подбирается по описанной сфере фигуры, а не по проекции.
- **Исходный вид** — первый из списка видов, в котором подписи помещаются; при повороте подписи ставятся «лучше всего, что есть».
- **Измерения** — в пространстве: длины, углы; объёмы и площади — общими формулами по граням (не формулой шаблона), поэтому проверка
  разбора не повторяет сам разбор.

## Data Model

```text
P3 = [x, y, z] (z — вверх)
Solid { points: Record<имя, P3>, faces?: string[], edges?: string[], lines?: string[], bodies?: Body[],
        fill?: string, right/equal/parallel, names, angles, extra?: SolidPart }
Body = { kind: 'cylinder' | 'cone', base: имя, top: имя, r } | { kind: 'sphere', center: имя, r }
View { yaw, pitch }
project(solid, view) → Figure                   с dashed и curves для эллипсов
Draft + solid?: Solid                            figure — проекция исходного вида
FigurePart + dashed?: string[] + curves?: { points: P[], dashed? }[]
layoutFigure(figure, labels, { frame?, pads?, lenient? })
SOLID_TOPICS = polyhedra | revolution | spatial | sections
Settings + geometrySection: 'plane' | 'solid' + solidTopics
```

## Project Structure

```text
src/domain/geometry/vec3.ts · solid.ts (проекция, видимость, измерения) · solid/{polyhedra,revolution,spatial,sections}.ts
src/domain/geometry/figure.ts · layout.ts · problem.ts · checkProblem.ts · geometryGame.ts · phrases.ts
src/domain/settings.ts · src/i18n/geometry.ts
src/ui/components/GeometryFigure.tsx (поворот) · src/ui/screens/{GeometryScreen,GeometryModeScreen}.tsx · src/ui/useGeometry.ts · app.css
docs/design/design.md · specs/001-memory-cards/contracts/storage.md · README.md
```

## Complexity Tracking

Нарушений нет.

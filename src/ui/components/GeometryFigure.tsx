import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { FIELD, type Layout, layoutFigure } from '../../domain/geometry/layout';
import { type Problem, labelsOf } from '../../domain/geometry/problem';
import { PITCH, type View, project } from '../../domain/geometry/solid';
import type { Strings } from '../../i18n/i18n';

interface GeometryFigureProps {
  layout: Layout;
  revealed: boolean;
  explained: boolean;
  label: string;
  /** Поворот объёмной фигуры пальцем. */
  turn?: {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => void;
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => void;
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => void;
  };
}

/** Чертёж (design.md «Чертёж»): что где стоит, решил домен (layout.ts); здесь — только рисунок. */
export function GeometryFigure({ layout, revealed, explained, label, turn }: GeometryFigureProps) {
  const classes = ['figure', revealed && 'figure--revealed', explained && 'figure--explained', turn && 'figure--turn']
    .filter(Boolean)
    .join(' ');
  return (
    <svg
      className={classes}
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={label}
      {...turn}
      onPointerCancel={turn?.onPointerUp}
    >
      {layout.fill && <path className="figure__fill" d={layout.fill} fillRule="evenodd" />}
      {layout.strokes.map(({ kind, d }, i) => (
        <path key={i} className={`figure__${kind}`} d={d} />
      ))}
      {layout.labels.map(({ kind, text, value, at }, i) => {
        const answered = kind === 'ask' && revealed;
        return (
          <text key={i} x={at[0]} y={at[1]} className={`figure__label figure__label--${answered ? 'answer' : kind}`}>
            {answered ? value : text}
          </text>
        );
      })}
    </svg>
  );
}

/** Градусов поворота на точку движения пальца. */
const DEGREES_PER_POINT = 0.6;
/** Сдвиг меньше этого — нажатие, а не поворот. */
const SLOP = 4;

interface ProblemFigureProps {
  problem: Problem;
  revealed: boolean;
  explained: boolean;
  s: Strings;
}

/** Чертёж задачи; объёмный поворачивается пальцем (фича 019), подписи следуют за ним. */
export function ProblemFigure({ problem, revealed, explained, s }: ProblemFigureProps) {
  const { solid } = problem;
  const [view, setView] = useState<View | undefined>(problem.view);
  const drag = useRef<{ x: number; y: number; from: View; moved: boolean } | null>(null);

  useEffect(() => setView(problem.view), [problem]);

  const layout = useMemo(() => {
    if (!solid || !view || view === problem.view) return problem.layout;
    // Центр поля — свой у каждого вида, радиус один: фигура не уезжает и не меняет размер.
    const { figure, frame } = project(solid, view);
    const options = { frame, pads: [problem.layout.pad], lenient: true };
    return layoutFigure(figure, labelsOf({ ...problem, figure }), options) ?? problem.layout;
  }, [solid, view, problem]);

  if (!solid || !view) {
    return <GeometryFigure layout={layout} revealed={revealed} explained={explained} label={s.geometry.figure} />;
  }

  const turn = {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, y: e.clientY, from: view, moved: false };
      try {
        // Палец ушёл за край чертежа — поворот продолжается (spec 019, Edge Cases).
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // указатель уже отпущен
      }
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const d = drag.current;
      if (!d) return;
      const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
      if (!d.moved && Math.hypot(dx, dy) < SLOP) return;
      d.moved = true;
      const pitch = Math.min(PITCH.max, Math.max(PITCH.min, d.from.pitch + dy * DEGREES_PER_POINT));
      setView({ yaw: d.from.yaw - dx * DEGREES_PER_POINT, pitch });
    },
    onPointerUp: () => {
      drag.current = null;
    },
  };

  return (
    <>
      <GeometryFigure layout={layout} revealed={revealed} explained={explained} label={s.geometry.figure3} turn={turn} />
      {view === problem.view && <p className="figure__hint">{s.geometry.turnHint}</p>}
    </>
  );
}

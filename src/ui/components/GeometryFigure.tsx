import { FIELD, type Layout } from '../../domain/geometry/layout';
import type { Strings } from '../../i18n/i18n';

interface GeometryFigureProps {
  layout: Layout;
  revealed: boolean;
  explained: boolean;
  s: Strings;
}

/** Чертёж (design.md «Чертёж»): что где стоит, решил домен (layout.ts); здесь — только рисунок. */
export function GeometryFigure({ layout, revealed, explained, s }: GeometryFigureProps) {
  return (
    <svg
      className={explained ? 'figure figure--explained' : 'figure'}
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={s.geometry.figure}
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

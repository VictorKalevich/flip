interface StatsPanelProps {
  title: string;
  /** Три значения с подписями. */
  figures: ReadonlyArray<{ label: string; value: string }>;
  last?: string;
}

/** Секция «Статистика» экрана режима (design.md «Статистика»). */
export function StatsPanel({ title, figures, last }: StatsPanelProps) {
  return (
    <section className="section" aria-labelledby="stats-title">
      <h2 className="section-title" id="stats-title">
        {title}
      </h2>
      <div className="panel stats">
        {figures.map(({ label, value }) => (
          <p key={label}>
            <span className="stats__value">{value}</span>
            <span className="stats__label">{label}</span>
          </p>
        ))}
        {last && <p className="stats__last">{last}</p>}
      </div>
    </section>
  );
}

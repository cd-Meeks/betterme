
export function BalanceWidget({ data }) {
  const { stats, insights } = data;
  const total = stats.books + stats.movies + stats.games;
  const segments = [
    { key: "books", label: "Books", value: stats.books },
    { key: "movies", label: "Movies", value: stats.movies },
    { key: "games", label: "Games", value: stats.games },
  ];

  return (
    <>
      <p className="widget-prompt">Media mix this month</p>
      {total === 0 ? (
        <p className="muted">No media this month yet.</p>
      ) : (
        <>
          <div className="mix-bar">
            {segments.filter((s) => s.value > 0).map((s) => (
              <span key={s.key} className={`mix-${s.key}`} style={{ flexGrow: s.value }} title={`${s.label}: ${s.value}`} />
            ))}
          </div>
          <div className="mix-legend">
            {segments.map((s) => (
              <span key={s.key}><i className={`dot mix-${s.key}`} />{s.label} {s.value}</span>
            ))}
          </div>
        </>
      )}
      <ul className="insights">
        {insights.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </>
  );
}

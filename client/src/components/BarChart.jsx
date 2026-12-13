export function BarChart({ bars, unit = "", height = 140, goal, width = 600 }) {
  const pad = { top: 18, bottom: 26, left: 8, right: 8 };
  const max = Math.max(...bars.map((b) => b.value), goal || 0, 1);
  const slot = (width - pad.left - pad.right) / bars.length;
  const barWidth = Math.min(slot * 0.6, 48);
  const y = (v) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart">
      {goal && <line className="chart-goal" x1={pad.left} x2={width - pad.right} y1={y(goal)} y2={y(goal)} />}
      {bars.map((bar, i) => {
        const cx = pad.left + slot * i + slot / 2;
        return (
          <g key={bar.label + i}>
            <rect
              className="chart-bar"
              x={cx - barWidth / 2}
              y={y(bar.value)}
              width={barWidth}
              height={Math.max(height - pad.bottom - y(bar.value), 0)}
              rx="4"
            >
              <title>{`${bar.label}: ${bar.value}${unit}`}</title>
            </rect>
            {bar.value > 0 && (
              <text className="chart-value" x={cx} y={y(bar.value) - 4} textAnchor="middle">{bar.value}</text>
            )}
            <text className="chart-label" x={cx} y={height - 8} textAnchor="middle">{bar.short || bar.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

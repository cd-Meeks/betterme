import { formatDate } from "../utils/dates";

export function LineChart({ points, unit = "", height = 160, width = 600, min: fixedMin, max: fixedMax }) {
  if (points.length < 2) {
    return <p className="muted">Log at least two entries to see a graph.</p>;
  }

  const pad = { top: 16, right: 16, bottom: 28, left: 44 };
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || 1;
  const low = fixedMin ?? min - spread * 0.15;
  const high = fixedMax ?? max + spread * 0.15;

  const x = (i) => pad.left + (i / (points.length - 1)) * (width - pad.left - pad.right);
  const y = (v) => pad.top + (1 - (v - low) / (high - low)) * (height - pad.top - pad.bottom);

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1)},${height - pad.bottom} L${x(0)},${height - pad.bottom} Z`;
  const ticks = [low + (high - low) * 0.2, (low + high) / 2, high - (high - low) * 0.2];

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Line chart">
      {ticks.map((t) => (
        <g key={t}>
          <line className="chart-grid" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
          <text className="chart-label" x={pad.left - 6} y={y(t) + 4} textAnchor="end">
            {Math.round(t * 10) / 10}
          </text>
        </g>
      ))}
      <path className="chart-area" d={area} />
      <path className="chart-line" d={path} />
      {points.map((p, i) => (
        <circle key={i} className="chart-dot" cx={x(i)} cy={y(p.value)} r="3.5">
          <title>{`${formatDate(p.label)}: ${p.value}${unit}`}</title>
        </circle>
      ))}
      <text className="chart-label" x={x(0)} y={height - 8}>{formatDate(points[0].label)}</text>
      <text className="chart-label" x={x(points.length - 1)} y={height - 8} textAnchor="end">
        {formatDate(points[points.length - 1].label)}
      </text>
    </svg>
  );
}

import { fmtNum } from '../core/format';

/** Courbe de progression légère (SVG), sans bibliothèque. */
export function LineChart({ points, unit }: { points: { label: string; v: number }[]; unit: string }) {
  if (points.length < 2) {
    return (
      <div class="chart-empty">
        {points.length === 0
          ? 'Pas encore de séance sur cet exercice.'
          : 'Encore une séance et ta courbe de progression apparaît ici.'}
      </div>
    );
  }
  const W = 340;
  const H = 170;
  const padL = 40;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const vs = points.map((p) => p.v);
  let min = Math.min(...vs);
  let max = Math.max(...vs);
  if (max - min < 1e-6) {
    min -= 1;
    max += 1;
  }
  const lo = min;
  const hi = max;
  const margin = (max - min) * 0.15;
  min -= margin;
  max += margin;
  const x = (i: number) => padL + (i * (W - padL - padR)) / (points.length - 1);
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = `${d} L${x(points.length - 1).toFixed(1)},${H - padB} L${x(0).toFixed(1)},${H - padB} Z`;
  const bestI = vs.lastIndexOf(hi);
  const ticks = [lo, (lo + hi) / 2, hi];
  const decimals = hi - lo < 10 ? 1 : 0;
  return (
    <svg class="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Progression en ${unit}`}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} class="chart-grid" />
          <text x={padL - 6} y={y(t) + 4} class="chart-axis end">
            {fmtNum(t, decimals)}
          </text>
        </g>
      ))}
      <path d={area} class="chart-area" />
      <path d={d} class="chart-line" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.v)} r={i === bestI ? 5 : 3} class={i === bestI ? 'chart-dot best' : 'chart-dot'} />
      ))}
      <text x={x(0)} y={H - 6} class="chart-axis">
        {points[0].label}
      </text>
      <text x={x(points.length - 1)} y={H - 6} class="chart-axis end">
        {points[points.length - 1].label}
      </text>
    </svg>
  );
}

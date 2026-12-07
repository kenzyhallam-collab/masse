/** Mini-courbe (tendance), sans axes. */
export function Sparkline({ values, width = 84, height = 26, good = true }: { values: number[]; width?: number; height?: number; good?: boolean }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (values.length - 1);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - 2 * pad);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;
  return (
    <svg class={`spark ${good ? 'good' : 'bad'}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline points={pts} />
      <circle cx={x(last)} cy={y(values[last])} r="2.6" />
    </svg>
  );
}

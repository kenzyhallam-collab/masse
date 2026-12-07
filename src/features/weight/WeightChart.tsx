import type { Profile, WeightEntry } from '../../db/types';
import { addDays, diffDays, fmtDM } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { corridor, phaseWeeks, weekStats } from './logic';

/**
 * Courbe du poids : pesées (petits points), moyenne de chaque semaine (ligne),
 * et couloir visé (+0,25 à +0,35 kg/semaine depuis la moyenne de départ).
 */
export function WeightChart({ entries, p, today }: { entries: WeightEntry[]; p: Profile; today: string }) {
  const sorted = [...entries].sort((a, b) => a.day.localeCompare(b.day));
  if (sorted.length < 2) {
    return <div class="chart-empty">Encore {2 - sorted.length} pesée{sorted.length === 0 ? 's' : ''} et ta courbe apparaît ici.</div>;
  }
  const { baseline, weeks } = phaseWeeks(p);
  const startDay = sorted[0].day < baseline ? sorted[0].day : baseline;
  const endDay = [p.end, today, sorted[sorted.length - 1].day].sort().pop()!;
  const span = Math.max(7, diffDays(startDay, endDay));

  const base = weekStats(sorted, baseline);
  const band = base.avg !== null && base.count >= 2 ? { from: p.start, avg: base.avg } : null;
  const avgs = [baseline, ...weeks]
    .map((w) => ({ w, s: weekStats(sorted, w) }))
    .filter((x) => x.s.avg !== null)
    .map((x) => ({ day: addDays(x.w, 3), v: x.s.avg! }));

  const values = [...sorted.map((e) => e.kg), ...avgs.map((a) => a.v)];
  if (band) {
    const c = corridor(band.avg, band.from, p.end);
    values.push(band.avg, c.hi);
  }
  let min = Math.min(...values) - 0.3;
  let max = Math.max(...values) + 0.3;
  if (max - min < 1.5) {
    const mid = (max + min) / 2;
    min = mid - 0.75;
    max = mid + 0.75;
  }

  const W = 340;
  const H = 190;
  const padL = 40;
  const padR = 10;
  const padT = 12;
  const padB = 24;
  const x = (day: string) => padL + (diffDays(startDay, day) / span) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);

  let bandPath = '';
  if (band) {
    const a = corridor(band.avg, band.from, band.from);
    const b = corridor(band.avg, band.from, p.end);
    bandPath = `M${x(band.from)},${y(a.lo)} L${x(p.end)},${y(b.lo)} L${x(p.end)},${y(b.hi)} L${x(band.from)},${y(a.hi)} Z`;
  }
  const avgPath = avgs.map((a, i) => `${i ? 'L' : 'M'}${x(a.day).toFixed(1)},${y(a.v).toFixed(1)}`).join(' ');
  const ticks = [min + 0.3, (min + max) / 2, max - 0.3];

  return (
    <svg class="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Courbe de ton poids">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} class="chart-grid" />
          <text x={padL - 6} y={y(t) + 4} class="chart-axis end">
            {fmtNum(t, 1)}
          </text>
        </g>
      ))}
      {bandPath && <path d={bandPath} class="chart-band" />}
      {today >= startDay && today <= endDay && (
        <line x1={x(today)} x2={x(today)} y1={padT} y2={H - padB} class="chart-today" />
      )}
      {sorted.map((e) => (
        <circle key={e.day} cx={x(e.day)} cy={y(e.kg)} r="2.2" class="chart-dot small" />
      ))}
      {avgs.length > 1 && <path d={avgPath} class="chart-line" />}
      {avgs.map((a) => (
        <circle key={a.day} cx={x(a.day)} cy={y(a.v)} r="4" class="chart-dot" />
      ))}
      <text x={padL} y={H - 6} class="chart-axis">
        {fmtDM(startDay)}
      </text>
      <text x={W - padR} y={H - 6} class="chart-axis end">
        {fmtDM(endDay)}
      </text>
    </svg>
  );
}

import { useState } from 'preact/hooks';
import type { Profile, WeightEntry } from '../../db/types';
import { addDays, fmtDay, toDay, weekStart } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { NumInput } from '../../ui/controls';
import { toast } from '../../ui/toast';
import { saveWeight } from './data';
import { weekStats } from './logic';

/** Saisie de la pesée du matin. */
export function WeighInCard({ p, entries, compact = false }: { p: Profile; entries: WeightEntry[]; compact?: boolean }) {
  const today = toDay();
  const sorted = [...entries].sort((a, b) => a.day.localeCompare(b.day));
  const last = sorted[sorted.length - 1];
  const [day, setDay] = useState(today);
  const existing = entries.find((e) => e.day === day);
  const [kg, setKg] = useState<number | null>(null);
  const value = kg ?? existing?.kg ?? null;

  const save = async () => {
    if (value === null || value < 35 || value > 200) {
      toast('Entre ton poids en kg, par exemple 65,8');
      return;
    }
    if (last && last.day !== day && Math.abs(value - last.kg) > 2) {
      if (!confirm(`${fmtNum(value, 1)} kg, c’est ${fmtNum(Math.abs(value - last.kg), 1)} kg d’écart avec ta dernière pesée. Tu confirmes ?`)) return;
    }
    await saveWeight(day, Math.round(value * 10) / 10);
    const all = [...entries.filter((e) => e.day !== day), { day, kg: value, createdAt: '' }];
    const s = weekStats(all, weekStart(day));
    toast(`Enregistré ✓ Moyenne de la semaine : ${fmtNum(s.avg!, 1)} kg (${s.count} pesée${s.count > 1 ? 's' : ''})`, 3500);
    setKg(null);
  };

  return (
    <section class={`card stack-sm ${compact ? 'weigh-card' : ''}`}>
      <div class="row between">
        <h2>⚖️ {day === today ? 'Pesée du matin' : `Pesée du ${fmtDay(day)}`}</h2>
        {existing && <span class="pill">notée : {fmtNum(existing.kg, 1)} kg</span>}
      </div>
      {compact && <p class="hint">À jeun, après les toilettes, avant de boire : c’est ce qui rend la moyenne fiable.</p>}
      <div class="row">
        <NumInput value={value} placeholder={last ? fmtNum(last.kg, 1) : '65,5'} onCommit={setKg} label="Poids en kg" class="weigh-input" />
        <span class="muted">kg</span>
        <button type="button" class="btn btn-primary grow" onClick={save}>
          {existing ? 'Corriger' : 'Enregistrer'}
        </button>
      </div>
      {!compact && (
        <div class="row wrap">
          <span class="muted small">Jour :</span>
          {[0, -1, -2].map((o) => {
            const d = addDays(today, o);
            return (
              <button key={d} type="button" class={`chip ${d === day ? 'on' : ''}`} onClick={() => (setDay(d), setKg(null))}>
                {o === 0 ? 'Aujourd’hui' : o === -1 ? 'Hier' : fmtDay(d)}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

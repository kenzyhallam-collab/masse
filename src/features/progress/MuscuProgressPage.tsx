import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { addDays, fmtDay, fmtDM, toDay } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { Segmented } from '../../ui/controls';
import { Loading, Screen, Stat } from '../../ui/Screen';
import { Sparkline } from '../../ui/Sparkline';
import { MUSCLES } from '../workouts/muscles';
import { Thumb } from '../workouts/Thumb';
import { compareLastSession, exerciseProgress, SETS_TARGET, setsPerMuscle, strengthSummary, weeklyVolume } from './analysis';
import { ProgressTabs } from './ProgressTabs';

type Period = '4s' | 'pdm' | 'tout';

export function fmtPct(x: number): string {
  if (Math.abs(x) < 0.05) return '=';
  return `${x > 0 ? '+' : '−'}${fmtNum(Math.abs(x), 1)} %`;
}

const tone = (x: number) => (x >= 1 ? 'up' : x <= -1 ? 'down' : 'flat');

export function MuscuProgressPage() {
  const p = useProfile();
  const exercises = useLive(() => db.exercises.toArray(), []);
  const workouts = useLive(() => db.workouts.where('status').equals('done').toArray(), []);
  const today = toDay();
  const [period, setPeriod] = useState<Period | null>(null);

  if (!p || !exercises || !workouts) {
    return (
      <Screen title="Progrès">
        <ProgressTabs active="/progres" />
        <Loading />
      </Screen>
    );
  }
  const per: Period = period ?? (today > p.start ? 'pdm' : '4s');
  const from = per === '4s' ? addDays(today, -27) : per === 'pdm' ? p.start : undefined;
  const exMap = new Map(exercises.map((e) => [e.id!, e]));
  const inPeriod = workouts.filter((w) => !from || w.day >= from);
  const list = exerciseProgress(exercises, workouts, p.weightKg, from);
  const summary = strengthSummary(list);
  const comp = compareLastSession(workouts, exMap, p.weightKg);
  const weekly = weeklyVolume(workouts, exMap, p.weightKg, today, 8);
  const maxTon = Math.max(1, ...weekly.map((w) => w.tonnage));
  const musclesFrom = addDays(today, -27) > (from ?? '') ? addDays(today, -27) : from!;
  const muscles = setsPerMuscle(workouts, exMap, musclesFrom, today);
  const tonnage = weeklyVolume(inPeriod, exMap, p.weightKg, today, 60).reduce((s, w) => s + w.tonnage, 0);
  const records = list.reduce((s, x) => s + x.records, 0);
  const low = MUSCLES.filter((m) => m.id !== 'jambes' && m.id !== 'abdos' && muscles[m.id] > 0 && muscles[m.id] < SETS_TARGET.min);

  return (
    <Screen title="Progrès" sub="Ta progression séance après séance">
      <ProgressTabs active="/progres" />
      <Segmented
        options={[
          { value: '4s', label: '4 semaines' },
          { value: 'pdm', label: 'Prise de masse' },
          { value: 'tout', label: 'Tout' },
        ]}
        value={per}
        onChange={setPeriod}
      />

      <section class="card stack-sm">
        <span class="label">Force (1RM estimé), en moyenne</span>
        {list.length ? (
          <>
            <div class={`big-number pct ${tone(summary.avgPct)}`}>{fmtPct(summary.avgPct)}</div>
            <div class="muted small">
              sur {list.length} exercice{list.length > 1 ? 's' : ''} : {summary.up} en progrès, {summary.flat} stable{summary.flat > 1 ? 's' : ''},{' '}
              {summary.down} en baisse
            </div>
          </>
        ) : (
          <p class="hint">Fais au moins 2 séances avec les mêmes exercices sur cette période : ta progression s’affichera ici.</p>
        )}
        <div class="grid3">
          <Stat value={inPeriod.length} label="séances" />
          <Stat value={tonnage >= 1000 ? `${fmtNum(tonnage / 1000, 1)} t` : `${fmtNum(tonnage, 0)} kg`} label="soulevés" />
          <Stat value={`🏆 ${records}`} label="records" />
        </div>
      </section>

      {comp && (
        <section class="card stack-sm">
          <span class="label">Dernière séance vs la précédente</span>
          <b>
            {comp.workout.title} · {fmtDay(comp.workout.day)}
          </b>
          <span class="muted small">
            comparé au {fmtDay(comp.previous.day)} · volume total{' '}
            <b class={`pct ${tone(comp.volumePct)}`}>{fmtPct(comp.volumePct)}</b>
          </span>
          <div class="list">
            {comp.items.map((it) => {
              const main = Math.abs(it.pct) >= 0.05 ? it.pct : it.volPct;
              return (
                <button key={it.ex.id} type="button" class="list-item" onClick={() => navigate(`/exercice/${it.ex.id}`)}>
                  <div class="grow">
                    <div class="li-title">{it.ex.name}</div>
                    <div class="muted small">
                      {Math.abs(it.pct) >= 0.05
                        ? `${it.unit === 'kg' ? '1RM est.' : 'Reps'} : ${fmtNum(it.before, 1)} → ${fmtNum(it.after, 1)}${it.unit === 'kg' ? ' kg' : ''}`
                        : `Même meilleure série · volume ${fmtPct(it.volPct)}`}
                    </div>
                  </div>
                  <span class={`pct-badge ${tone(main)}`}>{fmtPct(main)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <h2 class="section-title">Exercice par exercice</h2>
      {list.length === 0 && <div class="card muted">Aucun exercice fait au moins 2 fois sur cette période.</div>}
      {list.length > 0 && (
        <div class="card list">
          {list.map((x) => (
            <button key={x.ex.id} type="button" class="list-item" onClick={() => navigate(`/exercice/${x.ex.id}`)}>
              <Thumb ex={x.ex} size={40} />
              <div class="grow">
                <div class="li-title">{x.ex.name}</div>
                <div class="muted small">
                  {x.unit === 'kg' ? `${fmtNum(x.first, 1)} → ${fmtNum(x.last, 1)} kg` : `${x.first} → ${x.last} reps`} · {x.sessions.length} séances
                  {x.lastPct !== null && Math.abs(x.lastPct) >= 0.05 ? ` · dernière ${fmtPct(x.lastPct)}` : ''}
                </div>
                <div class="tags">
                  {x.records > 0 && <span class="tag gold">🏆 {x.records} record{x.records > 1 ? 's' : ''}</span>}
                  {x.stagnating && <span class="tag warn">⚠️ stagnation</span>}
                  <span class="tag">depuis le {fmtDM(x.sessions[0].day)}</span>
                </div>
              </div>
              <div class="prog-right">
                <span class={`pct-badge ${tone(x.pct)}`}>{fmtPct(x.pct)}</span>
                <Sparkline values={x.values} good={x.pct >= 0} />
              </div>
            </button>
          ))}
        </div>
      )}
      <p class="hint">
        1RM estimé = la charge que tu pourrais soulever 1 fois, calculée avec la formule d’Epley à partir de tes séries. Pour le
        poids du corps (pompes…), on compte le total de répétitions.
      </p>

      <h2 class="section-title">Séries par muscle et par semaine</h2>
      <section class="card stack-sm">
        {MUSCLES.map((m) => {
          const v = muscles[m.id];
          return (
            <div key={m.id} class="muscle-bar">
              <span class="muscle-name" style={{ color: m.color }}>
                {m.label}
              </span>
              <div class="muscle-track">
                <div class="muscle-zone" style={{ left: `${(SETS_TARGET.min / 25) * 100}%`, width: `${((SETS_TARGET.max - SETS_TARGET.min) / 25) * 100}%` }} />
                <div class="muscle-fill" style={{ width: `${Math.min(100, (v / 25) * 100)}%`, background: m.color }} />
              </div>
              <span class="muscle-v">{fmtNum(v, 1)}</span>
            </div>
          );
        })}
        <p class="hint">
          Zone claire = 10 à 20 séries par semaine, le repère pour faire grossir un muscle (moyenne sur les 4 dernières semaines).
          {low.length > 0 && ` Un peu bas : ${low.map((m) => m.label.toLowerCase()).join(', ')}. Ajoute 1 ou 2 séries par séance pour eux.`}
        </p>
      </section>

      <h2 class="section-title">Volume soulevé par semaine</h2>
      <section class="card stack-sm">
        <div class="vol-bars">
          {weekly.map((w) => (
            <div key={w.week} class="vol-bar">
              <span class="tiny muted">{w.tonnage >= 1000 ? `${fmtNum(w.tonnage / 1000, 1)}t` : w.tonnage ? `${w.tonnage}` : ''}</span>
              <div class="vol-track">
                <div class="vol-fill" style={{ height: `${Math.round((w.tonnage / maxTon) * 100)}%` }} />
              </div>
              <span class="tiny muted">{fmtDM(w.week)}</span>
            </div>
          ))}
        </div>
        <p class="hint">Somme de charge × répétitions de toutes tes séries (lundi → dimanche). En prise de masse, ça doit monter doucement.</p>
      </section>
    </Screen>
  );
}

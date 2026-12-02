import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import type { Exercise, Workout } from '../../db/types';
import { useLive } from '../../core/useLive';
import { fmtDay, fmtDM, fmtDuration, relDay, toDay, weekStart } from '../../core/dates';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { startWorkout } from './data';
import { doneSets, historyFor, recordFlags } from './stats';

export function countRecords(w: Workout, done: Workout[], exMap: Map<number, Exercise>, fallbackBw: number): number {
  let n = 0;
  const bw = w.bodyweight ?? fallbackBw;
  for (const e of w.entries) {
    const ex = exMap.get(e.exerciseId);
    if (!ex) continue;
    const hist = historyFor(ex, done.filter((d) => d.id !== w.id), fallbackBw, w.startedAt);
    n += recordFlags(ex, e.sets, hist, bw).filter(Boolean).length > 0 ? 1 : 0;
  }
  return n;
}

export function WorkoutsHome() {
  const templates = useLive(() => db.templates.orderBy('order').toArray(), []);
  const workouts = useLive(() => db.workouts.orderBy('startedAt').reverse().toArray(), []);
  const exercises = useLive(() => db.exercises.toArray(), []);
  const p = useProfile();

  if (!templates || !workouts || !exercises || !p) {
    return (
      <Screen title="Séances">
        <Loading />
      </Screen>
    );
  }

  const exMap = new Map(exercises.map((e) => [e.id!, e]));
  const active = workouts.find((w) => w.status === 'active');
  const done = workouts.filter((w) => w.status === 'done');
  const today = toDay();
  const weekCount = done.filter((w) => w.day >= weekStart(today)).length;

  const start = async (templateId?: number) => {
    if (active) {
      toast('Une séance est déjà en cours');
      navigate(`/seance/${active.id}`);
      return;
    }
    const id = await startWorkout(templateId);
    navigate(`/seance/${id}`);
  };

  // regroupe l'historique par semaine
  const weeks: { start: string; items: Workout[] }[] = [];
  for (const w of done) {
    const ws = weekStart(w.day);
    const g = weeks[weeks.length - 1];
    if (g && g.start === ws) g.items.push(w);
    else weeks.push({ start: ws, items: [w] });
  }

  return (
    <Screen
      title="Séances"
      sub={`Cette semaine : ${weekCount} / ${p.sessionsPerWeek}`}
      actions={
        <button type="button" class="btn btn-sm" onClick={() => navigate('/exercices')}>
          Exercices
        </button>
      }
    >
      {active && (
        <button type="button" class="card resume-card" onClick={() => navigate(`/seance/${active.id}`)}>
          <span class="label">Séance en cours</span>
          <b>{active.title}</b>
          <span class="muted small">Commencée à {new Date(active.startedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · Touche pour reprendre</span>
        </button>
      )}

      {!active && (
        <section class="card stack">
          <h2>Démarrer une séance</h2>
          <div class="tpl-grid">
            {templates.map((t) => {
              const last = done.find((w) => w.templateId === t.id);
              return (
                <button key={t.id} type="button" class="tpl" onClick={() => start(t.id)}>
                  <b>{t.name}</b>
                  <span class="muted small">{last ? `Dernière : ${relDay(last.day)}` : 'Jamais faite'}</span>
                </button>
              );
            })}
          </div>
          <button type="button" class="btn btn-block" onClick={() => start()}>
            Séance libre
          </button>
          <p class="hint">
            La séance reprend les exercices de ta dernière séance du même type, avec les charges conseillées.
          </p>
        </section>
      )}

      <h2 class="section-title">Historique</h2>
      {done.length === 0 && <div class="card muted">Aucune séance enregistrée pour l'instant.</div>}
      {weeks.map((g) => (
        <section key={g.start} class="stack-sm">
          <div class="week-title">Semaine du {fmtDM(g.start)}</div>
          <div class="card list">
            {g.items.map((w) => {
              const sets = w.entries.reduce((n, e) => n + doneSets(e.sets).length, 0);
              const recs = countRecords(w, done, exMap, p.weightKg);
              return (
                <button key={w.id} type="button" class="list-item" onClick={() => navigate(`/seance/${w.id}`)}>
                  <div class="grow">
                    <div class="li-title">{w.title}</div>
                    <div class="muted small">
                      {fmtDay(w.day)} · {w.entries.length} exo{w.entries.length > 1 ? 's' : ''} · {sets} séries
                      {w.endedAt ? ` · ${fmtDuration(Date.parse(w.endedAt) - Date.parse(w.startedAt))}` : ''}
                    </div>
                  </div>
                  {recs > 0 && <span class="pill record">🏆 {recs}</span>}
                  <span class="chev">›</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Screen>
  );
}

import { db, getMeta } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { capitalize, diffDays, fmtDayLong, toDay, weekStart, addDays } from '../../core/dates';
import { computeTargets, gainerServing } from '../../core/targets';
import { fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { getActiveWorkout } from '../workouts/data';
import { InstallHelp } from './InstallHelp';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 18) return 'Salut 👋';
  return 'Bonsoir 👋';
}

const creatineKey = (day: string) => `creatine-${day}`;

async function creatineState(today: string) {
  const keys = (await db.meta.where('key').startsWith('creatine-').primaryKeys()) as string[];
  const days = new Set(keys.map((k) => k.slice('creatine-'.length)));
  let streak = 0;
  let d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) {
    streak++;
    d = addDays(d, -1);
  }
  return { todayDone: days.has(today), streak };
}

export function HomePage() {
  const today = toDay();
  const p = useProfile();
  const active = useLive(() => getActiveWorkout().then((w) => w ?? null), []);
  const weekCount = useLive(
    () =>
      db.workouts
        .where('day')
        .aboveOrEqual(weekStart(today))
        .filter((w) => w.status === 'done')
        .count(),
    [today],
  );
  const lastBackup = useLive(() => getMeta<string>('lastBackup').then((v) => v ?? null), []);
  const workoutCount = useLive(() => db.workouts.count(), []);
  const creatine = useLive(() => creatineState(today), [today]);

  if (!p || active === undefined || weekCount === undefined || lastBackup === undefined || workoutCount === undefined || !creatine) {
    return (
      <Screen title="Masse">
        <Loading />
      </Screen>
    );
  }

  const t = computeTargets(p);
  const g = gainerServing(p);
  const total = diffDays(p.start, p.end) + 1;
  const dayN = diffDays(p.start, today) + 1;
  const backupDays = lastBackup ? diffDays(toDay(new Date(lastBackup)), today) : null;
  const needBackup = workoutCount > 0 && (backupDays === null || backupDays >= 7);

  const toggleCreatine = async () => {
    if (creatine.todayDone) await db.meta.delete(creatineKey(today));
    else await db.meta.put({ key: creatineKey(today), value: true });
  };

  return (
    <Screen title={greeting()} sub={capitalize(fmtDayLong(today))}>
      <section class="card phase">
        {dayN < 1 ? (
          <>
            <span class="label">Prise de masse</span>
            <div class="phase-title">
              Début {fmtDayLong(p.start)} · dans <b>{1 - dayN}</b> jour{1 - dayN > 1 ? 's' : ''}
            </div>
            <p class="hint">
              En attendant : note tes séances pour avoir tes charges de départ. Le planning du premier batch arrive à
              l'étape 2.
            </p>
          </>
        ) : dayN > total ? (
          <>
            <span class="label">Prise de masse</span>
            <div class="phase-title">Terminée — bravo 🎉</div>
          </>
        ) : (
          <>
            <div class="row between">
              <span class="label">Prise de masse</span>
              <span class="muted small">
                Jour <b>{dayN}</b> / {total}
              </span>
            </div>
            <div class="progress">
              <div style={{ width: `${Math.round((dayN / total) * 100)}%` }} />
            </div>
          </>
        )}
      </section>

      <section class="card">
        <span class="label">Objectif du jour</span>
        <div class="targets-main">
          <div>
            <span class="big-number">{fmtNum(t.kcal, 0)}</span> <span class="muted">kcal</span>
          </div>
          <div>
            <b>
              {t.protMin}–{t.protMax} g
            </b>{' '}
            <span class="muted">protéines</span>
          </div>
        </div>
        <div class="hint">
          Dont gainer : {g.kcal} kcal · {g.prot} g de protéines ({p.gainerMoment === 'gouter' ? 'au goûter' : 'le soir'}).
        </div>
        <div class="soon">🍽️ Suivi des repas et batch cooking : prochaine étape.</div>
      </section>

      <button type="button" class={`card check-card ${creatine.todayDone ? 'on' : ''}`} onClick={toggleCreatine}>
        <span class="check-box" aria-hidden="true">
          {creatine.todayDone ? '✓' : ''}
        </span>
        <span class="grow">
          <b>Créatine {fmtNum(p.creatineG, 1)} g</b>
          <span class="muted small block">
            {creatine.todayDone ? 'Prise aujourd’hui' : 'À prendre aujourd’hui (n’importe quand)'}
            {creatine.streak > 1 ? ` · ${creatine.streak} jours d’affilée 🔥` : ''}
          </span>
        </span>
      </button>

      <section class="card stack">
        <div class="row between">
          <span class="label">Muscu</span>
          <span class="muted small">
            Cette semaine : <b>{weekCount}</b> / {p.sessionsPerWeek} séance{p.sessionsPerWeek > 1 ? 's' : ''}
          </span>
        </div>
        {active ? (
          <button type="button" class="btn btn-primary btn-block" onClick={() => navigate(`/seance/${active.id}`)}>
            Reprendre la séance en cours · {active.title}
          </button>
        ) : (
          <button type="button" class="btn btn-primary btn-block" onClick={() => navigate('/seances')}>
            Démarrer une séance
          </button>
        )}
      </section>

      {needBackup && (
        <section class="card stack warn-card">
          <b>💾 Pense à sauvegarder</b>
          <span class="hint">
            {backupDays === null ? 'Aucune sauvegarde pour l’instant.' : `Dernière sauvegarde il y a ${backupDays} jours.`}{' '}
            Tes données ne sont que sur ce téléphone.
          </span>
          <button type="button" class="btn btn-sm" onClick={() => navigate('/reglages?section=sauvegarde')}>
            Aller à la sauvegarde
          </button>
        </section>
      )}

      <InstallHelp compact />
    </Screen>
  );
}

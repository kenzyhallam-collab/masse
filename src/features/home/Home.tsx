import { db, getMeta, setMeta } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { addDays, capitalize, diffDays, fmtDay, fmtDayLong, fmtDM, parseDay, toDay, weekStart } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { planCovering, togglePlanned } from '../nutrition/data';
import { thawReminders } from '../nutrition/planner';
import { RECIPES_BY_ID } from '../nutrition/recipes';
import { plannedRows, ProgressBars } from '../nutrition/TodayPage';
import { defaultBatchDay } from '../nutrition/BatchPage';
import { undoAdjustment } from '../weight/data';
import { VERDICT_LABEL, weighInState, weekStats } from '../weight/logic';
import { WeighInCard } from '../weight/WeighInCard';
import { AlertsCard, buildAlerts } from './Alerts';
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
  const yesterday = addDays(today, -1);
  const p = useProfile();
  const workouts = useLive(() => db.workouts.toArray(), []);
  const weights = useLive(() => db.weights.toArray(), []);
  const lastBackup = useLive(() => getMeta<string>('lastBackup').then((v) => v ?? null), []);
  const creatine = useLive(() => creatineState(today), [today]);
  const plans = useLive(() => db.plans.toArray(), []);
  const entries = useLive(() => db.foodLog.where('day').equals(today).toArray(), [today]);
  const yesterdayFood = useLive(() => db.foodLog.where('day').equals(yesterday).toArray(), [yesterday]);
  const lastDecision = useLive(async () => (await db.adjustments.orderBy('week').last()) ?? null, []);
  const seenDecision = useLive(() => getMeta<number>('seenDecision').then((v) => v ?? 0), []);

  if (
    !p ||
    !workouts ||
    !weights ||
    lastBackup === undefined ||
    !creatine ||
    !plans ||
    !entries ||
    !yesterdayFood ||
    lastDecision === undefined ||
    seenDecision === undefined
  ) {
    return (
      <Screen title="Masse">
        <Loading />
      </Screen>
    );
  }

  const hour = new Date().getHours();
  const total = diffDays(p.start, p.end) + 1;
  const dayN = diffDays(p.start, today) + 1;
  const active = workouts.find((w) => w.status === 'active');
  const weekCount = workouts.filter((w) => w.status === 'done' && w.day >= weekStart(today)).length;

  const plan = planCovering(plans, today);
  const rows = plannedRows(plan, today, p);
  const done = new Set(entries.map((e) => e.planKey).filter(Boolean));
  const eatenKcal = entries.reduce((s, e) => s + e.kcal, 0);
  const eatenProt = entries.reduce((s, e) => s + e.prot, 0);
  const thaw = plan ? thawReminders(plan, today) : [];
  const nextBatch = defaultBatchDay(p, today);
  const daysToBatch = diffDays(today, nextBatch);
  const batchReady = plans.some((x) => x.batchDay === nextBatch);
  const showBatchCta = !batchReady && (daysToBatch <= 4 || parseDay(today).getDay() === 0 || today < p.start);

  const weighState = weighInState(p, today, hour, weights);
  const thisWeek = weekStats(weights, weekStart(today));
  const showDecision = lastDecision && lastDecision.id !== seenDecision && diffDays(lastDecision.at.slice(0, 10), today) <= 4;
  const alerts = buildAlerts({
    p,
    today,
    hour,
    weights,
    workouts,
    plans,
    yesterdayFood,
    planYesterday: planCovering(plans, yesterday),
    nextBatch,
    lastBackup,
  }).filter((a) => !(weighState === 'demander' && a.id.startsWith('pesee')) && !(showBatchCta && a.id === 'planning'));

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
              Cette semaine est ta semaine de départ : pèse-toi 3-4 matins pour avoir ta moyenne de référence, et prépare le planning
              de ton premier batch.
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
                {thisWeek.avg !== null ? ` · ${fmtNum(thisWeek.avg, 1)} kg cette semaine` : ''}
              </span>
            </div>
            <div class="progress">
              <div style={{ width: `${Math.round((dayN / total) * 100)}%` }} />
            </div>
          </>
        )}
      </section>

      {weighState === 'demander' && <WeighInCard p={p} entries={weights} compact />}

      {showDecision && lastDecision && (
        <section class={`card stack-sm ${lastDecision.delta ? 'warn-card' : ''}`}>
          <span class="label">Bilan de la semaine du {fmtDM(lastDecision.week)}</span>
          <b>
            {VERDICT_LABEL[lastDecision.verdict].icon} {VERDICT_LABEL[lastDecision.verdict].label}
          </b>
          <p class="small">{lastDecision.text}</p>
          <div class="row wrap">
            <button type="button" class="btn btn-sm btn-primary" onClick={() => setMeta('seenDecision', lastDecision.id)}>
              Compris
            </button>
            {lastDecision.delta !== 0 && !lastDecision.undone && (
              <button
                type="button"
                class="btn btn-sm"
                onClick={async () => {
                  if (!confirm('Annuler cet ajustement et revenir à l’objectif d’avant ?')) return;
                  await undoAdjustment(lastDecision.id!);
                  await setMeta('seenDecision', lastDecision.id);
                  toast('Ajustement annulé');
                }}
              >
                Annuler l’ajustement
              </button>
            )}
            <button type="button" class="btn btn-sm btn-ghost" onClick={() => navigate('/progres/poids')}>
              Voir la courbe
            </button>
          </div>
        </section>
      )}

      {thaw.length > 0 && (
        <section class={`card stack-sm ${hour >= 17 ? 'warn-card' : ''}`}>
          <b>🧊 Ce soir, sors du congélateur :</b>
          {thaw.map((m) => (
            <span key={m.slot} class="small">
              {RECIPES_BY_ID[m.recipeId].name} ({m.slot === 'dejeuner' ? 'déjeuner' : 'dîner'} de demain), et mets-le au frigo.
            </span>
          ))}
        </section>
      )}

      <section class="card stack-sm">
        <div class="row between">
          <span class="label">Aujourd’hui</span>
          <button type="button" class="link small" onClick={() => navigate('/nutrition')}>
            Détail →
          </button>
        </div>
        <ProgressBars kcal={eatenKcal} prot={eatenProt} p={p} />
        {rows.map((r) => {
          const on = done.has(r.key);
          return (
            <button
              key={r.key}
              type="button"
              class={`meal-row compact ${on ? 'on' : ''}`}
              onClick={async () => {
                const added = await togglePlanned({ day: today, planKey: r.key, label: r.title, kcal: r.kcal, prot: r.prot, kind: r.kind, recipeId: r.recipeId });
                if (added) toast(`✓ ${r.slot} : ${fmtNum(r.kcal, 0)} kcal`);
              }}
            >
              <span class="check-box" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              <span class="grow">
                <span class="muted tiny upper">{r.slot}</span>
                <span class="block">{r.title}</span>
              </span>
              <span class="meal-kcal">
                <b>{fmtNum(r.kcal, 0)}</b>
              </span>
            </button>
          );
        })}
        {!plan && <p class="hint">Pas de planning batch cette semaine : le gainer et tes ajouts comptent quand même.</p>}
      </section>

      {showBatchCta && (
        <button type="button" class="card resume-card" onClick={() => navigate(`/nutrition/batch?jour=${nextBatch}`)}>
          <span class="label">Batch du {fmtDay(nextBatch)}</span>
          <b>Prépare ton planning et ta liste de courses</b>
          <span class="muted small">Généré automatiquement en 1 clic, dans ton budget.</span>
        </button>
      )}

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
        <button type="button" class="link small" onClick={() => navigate('/progres')}>
          📈 Voir ta progression →
        </button>
      </section>

      <AlertsCard alerts={alerts} />

      <InstallHelp compact />
    </Screen>
  );
}

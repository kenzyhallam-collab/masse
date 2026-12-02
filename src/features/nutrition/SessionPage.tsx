import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { fmtDayLong, fmtDuration } from '../../core/dates';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { toggleSessionStep } from './data';
import { buildSession } from './session';

export function SessionPage({ day }: { day?: string }) {
  const p = useProfile();
  const plan = useLive(async () => (day ? ((await db.plans.where('batchDay').equals(day).first()) ?? null) : null), [day]);
  if (!p || plan === undefined) {
    return (
      <Screen title="Le dimanche" back="/nutrition/batch">
        <Loading />
      </Screen>
    );
  }
  if (!plan) {
    return (
      <Screen title="Le dimanche" back="/nutrition/batch">
        <div class="card">Pas de planning pour ce jour. Génère-le d’abord dans l’onglet Batch.</div>
      </Screen>
    );
  }
  const { steps, minutes } = buildSession(plan, p);
  const doneCount = steps.filter((s) => plan.sessionDone.includes(s.id)).length;
  return (
    <Screen title="Le dimanche" sub={`${fmtDayLong(plan.batchDay)} · ≈ ${fmtDuration(minutes * 60_000)}`} back={`/nutrition/batch?jour=${plan.batchDay}`}>
      <section class="card stack-sm">
        <div class="row between">
          <b class="nowrap">
            {doneCount} / {steps.length} étapes
          </b>
          <span class="muted small right">touche une étape quand c’est fait</span>
        </div>
        <div class="progress">
          <div style={{ width: `${Math.round((doneCount / steps.length) * 100)}%` }} />
        </div>
      </section>
      {steps.map((s) => {
        const done = plan.sessionDone.includes(s.id);
        return (
          <section key={s.id} class={`card stack-sm session-step ${done ? 'done' : ''}`}>
            <button type="button" class="session-head" onClick={() => toggleSessionStep(plan.batchDay, s.id)}>
              <span class="check-box" aria-hidden="true">
                {done ? '✓' : ''}
              </span>
              <b class="grow">{s.title}</b>
            </button>
            {!done && s.lines && s.lines.length > 0 && (
              <ul class="ticks small">
                {s.lines.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            )}
            {!done && s.steps && (
              <ol class="steps small">
                {s.steps.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
            )}
            {!done && s.recipeId && (
              <button type="button" class="link small" onClick={() => navigate(`/recette/${s.recipeId}?jour=${plan.batchDay}`)}>
                Voir la fiche recette →
              </button>
            )}
          </section>
        );
      })}
    </Screen>
  );
}

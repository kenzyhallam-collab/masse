import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import type { Plan, Profile } from '../../db/types';
import { useLive } from '../../core/useLive';
import { addDays, capitalize, fmtDay, fmtDayLong, fmtDM, fmtDuration, toDay } from '../../core/dates';
import { fmtEuro, fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { computeTargets } from '../../core/targets';
import { Field, Stepper } from '../../ui/controls';
import { Loading, Screen, Stat } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { NutritionTabs } from './NutritionTabs';
import { createPlan, deletePlan, nextBatchDay, planCovering, swapPlanDish, getPantry } from './data';
import { ingredient } from './ingredients';
import { dayEstimate, dayPlan, planDays, planStats } from './planner';
import { RECIPES_BY_ID } from './recipes';
import { buildShopping } from './shopping';

/** Dimanche proposé par défaut : le 1er batch de la prise de masse, sinon le prochain dimanche. */
export function defaultBatchDay(p: Profile, today: string = toDay()): string {
  const next = nextBatchDay(today);
  if (today < p.start) return nextBatchDay(p.start) > next ? nextBatchDay(p.start) : next;
  return next;
}

/** Choix du dimanche : planning en cours, prochain dimanche, 1er batch de la prise de masse, et la semaine d'après. */
export function batchDayOptions(p: Profile, plans: Plan[], today: string = toDay()): string[] {
  const base = defaultBatchDay(p, today);
  const current = planCovering(plans, today)?.batchDay;
  return [...new Set([...(current ? [current] : []), nextBatchDay(today), base, addDays(base, 7)])].sort();
}

export function DayChips({ selected, options, onPick }: { selected: string; options: string[]; onPick: (d: string) => void }) {
  return (
    <div class="chips scroll-x">
      {options.map((d) => (
        <button key={d} type="button" class={`chip ${d === selected ? 'on' : ''}`} onClick={() => onPick(d)}>
          Batch du {fmtDay(d)}
        </button>
      ))}
    </div>
  );
}

function Generator({ batchDay, p }: { batchDay: string; p: Profile }) {
  const [days, setDays] = useState(7);
  const [dishes, setDishes] = useState(4);
  const [busy, setBusy] = useState(false);
  const t = computeTargets(p);
  const go = async () => {
    setBusy(true);
    try {
      await createPlan(batchDay, days, dishes);
      toast('Planning prêt ✨');
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section class="card stack">
      <h2>Planning du {fmtDayLong(batchDay)}</h2>
      <p class="hint">
        L’appli choisit les plats (halal, dans ton budget, sans ce que tu n’aimes pas), calcule les portions pour atteindre{' '}
        <b>{fmtNum(t.kcal, 0)} kcal</b> par jour avec ton gainer et un dessert, puis prépare l’ordre de cuisine et la liste de
        courses.
      </p>
      <Field label="Jours couverts" hint={`Du ${fmtDay(addDays(batchDay, 1))} au ${fmtDay(addDays(batchDay, days))} (déjeuners + dîners)`}>
        <Stepper value={days} min={3} max={7} onChange={setDays} format={(v) => `${v} jours`} />
      </Field>
      <Field label="Nombre de plats différents" hint="4 = 2 plats pour les déjeuners, 2 pour les dîners.">
        <Stepper value={dishes} min={3} max={5} onChange={setDishes} format={(v) => `${v} plats`} />
      </Field>
      <button type="button" class="btn btn-primary btn-lg" disabled={busy} onClick={go}>
        {busy ? 'Je prépare ton planning…' : '✨ Générer mon planning'}
      </button>
    </section>
  );
}

function PlanView({ plan, p, previous }: { plan: Plan; p: Profile; previous?: Plan }) {
  const [busy, setBusy] = useState<number | 'all' | null>(null);
  const pantry = useLive(() => getPantry(), []);
  const stats = planStats(plan, p);
  const t = computeTargets(p);
  const days = planDays(plan.batchDay, plan.days);
  const shopping = pantry ? buildShopping(plan, p, new Set(pantry), previous) : undefined;

  const swap = async (i: number) => {
    setBusy(i);
    try {
      await swapPlanDish(plan, i);
      toast('Plat changé');
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const regenerate = async () => {
    if (!confirm('Refaire tout le planning ? (la liste de courses cochée sera remise à zéro)')) return;
    setBusy('all');
    try {
      await createPlan(plan.batchDay, plan.days, plan.dishesCount);
      toast('Nouveau planning ✨');
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    if (!confirm('Supprimer ce planning ?')) return;
    await deletePlan(plan.id!);
  };

  const missingBoxes = stats.boxes - stats.tupperware;
  const kcalOk = Math.abs(stats.avgKcal - t.kcal) / t.kcal < 0.06;

  return (
    <>
      <section class="card stack">
        <div>
          <span class="label">Batch du {fmtDayLong(plan.batchDay)}</span>
          <div class="muted small">
            Du {fmtDay(days[0])} au {fmtDay(days[days.length - 1])} · {plan.dishes.length} plats · {stats.boxes} boîtes
          </div>
        </div>
        <div class="grid3">
          <Stat value={fmtNum(stats.avgKcal, 0)} label={`kcal / jour (obj. ${fmtNum(t.kcal, 0)})`} />
          <Stat value={`${stats.avgProt} g`} label={`protéines (min ${t.protMin})`} />
          <Stat value={shopping ? fmtEuro(shopping.total).replace(',00', '') : '…'} label={`courses (budget ${p.budgetWeek} €)`} />
        </div>
        {!kcalOk && <div class="advice advice-warn">La moyenne s’écarte un peu de ton objectif : régénère ou change un plat.</div>}
        {shopping && shopping.total > p.budgetWeek && (
          <div class="advice advice-warn">
            Un peu au-dessus de ton budget cette semaine : beaucoup de paquets entiers (riz, surgelés…) te serviront les semaines
            suivantes. Ce que tu vas réellement manger vaut ≈ {fmtEuro(shopping.usedValue)}.
          </div>
        )}
        {missingBoxes > 0 && (
          <div class="advice advice-keep">
            Il te faut {stats.boxes} boîtes et tu en as {stats.tupperware} : utilise {missingBoxes} sacs congélation (≈ 2 € la boîte de
            20) ou achète {missingBoxes} boîtes.
          </div>
        )}
        {stats.freezerBoxes > stats.freezerCapacity && (
          <div class="advice advice-warn">
            {stats.freezerBoxes} boîtes au congélateur, c’est peut-être trop pour ta place ({p.freezer}). Astuce : congèle à plat dans des
            sacs zip, ou réduis le nombre de jours.
          </div>
        )}
        <div class="grid2">
          <button type="button" class="btn btn-primary" onClick={() => navigate(`/nutrition/courses?jour=${plan.batchDay}`)}>
            🛒 Liste de courses
          </button>
          <button type="button" class="btn btn-ok" onClick={() => navigate(`/nutrition/session?jour=${plan.batchDay}`)}>
            ▶ Le dimanche
          </button>
        </div>
        <div class="muted small">Session de cuisine estimée : {fmtDuration(stats.minutes * 60_000)}.</div>
      </section>

      <h2 class="section-title">Les plats du batch</h2>
      {plan.dishes.map((d, i) => {
        const r = RECIPES_BY_ID[d.recipeId];
        return (
          <section key={`${d.recipeId}-${d.role}`} class="card stack-sm">
            <span class="label">{d.role === 'dejeuner' ? 'Déjeuners' : 'Dîners'}</span>
            <button type="button" class="entry-link" onClick={() => navigate(`/recette/${r.id}?jour=${plan.batchDay}&role=${d.role}`)}>
              <span class="grow">
                <span class="entry-name">{r.name}</span>
                <span class="muted small block">
                  {d.portions} boîtes · {d.kcal} kcal et {d.prot} g de protéines par boîte
                </span>
                {d.extra && (
                  <span class="muted small block">
                    Grosse portion : + {d.extra.grams} g de {ingredient(d.extra.id).name} cru par boîte
                  </span>
                )}
              </span>
              <span class="chev">›</span>
            </button>
            <button type="button" class="btn btn-sm" disabled={busy !== null} onClick={() => swap(i)}>
              {busy === i ? 'Je cherche…' : '↻ Changer ce plat'}
            </button>
          </section>
        );
      })}

      <h2 class="section-title">Menu de la semaine</h2>
      <section class="card list">
        {days.map((day) => {
          const dp = dayPlan(plan, day);
          const est = dayEstimate(plan, day, p);
          return (
            <div key={day} class="menu-day">
              <div class="row between">
                <b>{capitalize(fmtDay(day))}</b>
                <span class="muted small">≈ {fmtNum(est.kcal, 0)} kcal · {est.prot} g P</span>
              </div>
              {[dp.lunch, dp.dinner].map(
                (m) =>
                  m && (
                    <div key={m.slot} class="menu-line">
                      <span class="menu-slot">{m.slot === 'dejeuner' ? 'Midi' : 'Soir'}</span>
                      <span class="grow">{RECIPES_BY_ID[m.recipeId].name}</span>
                      <span class={`pill ${m.storage === 'congelateur' ? 'cold' : ''}`}>{m.storage === 'frigo' ? 'frigo' : '❄️ congel.'}</span>
                    </div>
                  ),
              )}
              {dp.dessert && (
                <div class="menu-line muted">
                  <span class="menu-slot">Dessert</span>
                  <span class="grow">{RECIPES_BY_ID[dp.dessert.recipeId].name}</span>
                </div>
              )}
              {dp.collation && (
                <div class="menu-line muted">
                  <span class="menu-slot">Collation</span>
                  <span class="grow">{RECIPES_BY_ID[dp.collation.recipeId].name}</span>
                </div>
              )}
            </div>
          );
        })}
      </section>
      <p class="hint">
        ❄️ = boîte au congélateur : l’appli te rappelle de la sortir la veille au soir (sur l’accueil et dans « Aujourd’hui »). Le
        gainer ({p.gainerMoment === 'gouter' ? 'au goûter' : 'le soir'}) est compté chaque jour.
      </p>

      <div class="row wrap">
        <button type="button" class="btn btn-sm" disabled={busy !== null} onClick={regenerate}>
          {busy === 'all' ? 'Je prépare…' : '↻ Tout régénérer'}
        </button>
        <button type="button" class="btn btn-sm btn-danger" onClick={remove}>
          Supprimer
        </button>
      </div>
    </>
  );
}

export function BatchPage({ day }: { day?: string }) {
  const p = useProfile();
  const plans = useLive(() => db.plans.toArray(), []);
  const today = toDay();
  if (!p || !plans) {
    return (
      <Screen title="Repas" sub="Batch du dimanche">
        <NutritionTabs active="/nutrition/batch" />
        <Loading />
      </Screen>
    );
  }
  const base = defaultBatchDay(p, today);
  const current = planCovering(plans, today);
  const selected = day ?? base;
  const plan = plans.find((x) => x.batchDay === selected);
  const previous = plans.find((x) => x.batchDay === addDays(selected, -7));
  return (
    <Screen title="Repas" sub="Batch du dimanche">
      <NutritionTabs active="/nutrition/batch" />
      <DayChips
        selected={selected}
        options={batchDayOptions(p, plans, today)}
        onPick={(d) => navigate(`/nutrition/batch?jour=${d}`, { replace: true })}
      />
      {plan ? <PlanView plan={plan} p={p} previous={previous} /> : <Generator batchDay={selected} p={p} />}
      {!plan && current && current.batchDay !== selected && (
        <p class="hint">Ton planning en cours est celui du {fmtDM(current.batchDay)} (touche-le en haut pour le revoir).</p>
      )}
    </Screen>
  );
}

import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import type { FoodEntry, Plan, Profile } from '../../db/types';
import { useLive } from '../../core/useLive';
import { addDays, fmtDay, toDay } from '../../core/dates';
import { computeTargets, gainerServing } from '../../core/targets';
import { fmtNum, normalizeSearch } from '../../core/format';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { Sheet } from '../../ui/Sheet';
import { NumInput, Segmented } from '../../ui/controls';
import { toast } from '../../ui/toast';
import { NutritionTabs } from './NutritionTabs';
import { addFood, nextBatchDay, planCovering, removeFood, togglePlanned } from './data';
import { dayPlan, extraMacros, thawReminders } from './planner';
import { CATEGORY_LABEL, RECIPES, RECIPES_BY_ID, type Category } from './recipes';
import { portionMacros } from './nutrition';

interface Row {
  key: string;
  slot: string;
  title: string;
  kcal: number;
  prot: number;
  sub?: string;
  kind: FoodEntry['kind'];
  recipeId?: string;
}

export function plannedRows(plan: Plan | undefined, day: string, p: Profile): Row[] {
  const g = gainerServing(p);
  const gainer: Row = {
    key: `${day}|gainer`,
    slot: p.gainerMoment === 'gouter' ? 'Goûter' : 'Dessert du soir',
    title: `Gainer (${p.gainerDoseG} g + ${p.gainerMilkMl} ml de lait)`,
    kcal: g.kcal,
    prot: g.prot,
    kind: 'gainer',
  };
  if (!plan) return [gainer];
  const d = dayPlan(plan, day);
  const rows: Row[] = [];
  const dessert: Row | undefined = d.dessert && {
    key: `${day}|dessert`,
    slot: p.gainerMoment === 'gouter' ? 'Dessert' : 'Goûter',
    title: RECIPES_BY_ID[d.dessert.recipeId].name,
    kcal: Math.round(extraMacros(d.dessert).kcal),
    prot: Math.round(extraMacros(d.dessert).prot),
    sub: 'À préparer le jour même',
    kind: 'dessert',
    recipeId: d.dessert.recipeId,
  };
  if (d.lunch?.dish) {
    rows.push({
      key: `${day}|dejeuner`,
      slot: 'Déjeuner',
      title: RECIPES_BY_ID[d.lunch.recipeId].name,
      kcal: d.lunch.dish.kcal,
      prot: d.lunch.dish.prot,
      sub: d.lunch.storage === 'frigo' ? 'Boîte du frigo' : 'Boîte du congélateur (sortie la veille)',
      kind: 'batch',
      recipeId: d.lunch.recipeId,
    });
  }
  rows.push(...(p.gainerMoment === 'gouter' ? [gainer] : dessert ? [dessert] : []));
  if (d.dinner?.dish) {
    rows.push({
      key: `${day}|diner`,
      slot: 'Dîner',
      title: RECIPES_BY_ID[d.dinner.recipeId].name,
      kcal: d.dinner.dish.kcal,
      prot: d.dinner.dish.prot,
      sub: d.dinner.storage === 'frigo' ? 'Boîte du frigo' : 'Boîte du congélateur (sortie la veille)',
      kind: 'batch',
      recipeId: d.dinner.recipeId,
    });
  }
  rows.push(...(p.gainerMoment === 'gouter' ? (dessert ? [dessert] : []) : [gainer]));
  if (d.collation) {
    const m = extraMacros(d.collation);
    rows.push({
      key: `${day}|collation`,
      slot: 'Collation',
      title: RECIPES_BY_ID[d.collation.recipeId].name,
      kcal: Math.round(m.kcal),
      prot: Math.round(m.prot),
      kind: 'collation',
      recipeId: d.collation.recipeId,
    });
  }
  return rows;
}

export function ProgressBars({ kcal, prot, p }: { kcal: number; prot: number; p: Profile }) {
  const t = computeTargets(p);
  const pk = Math.min(100, Math.round((kcal / t.kcal) * 100));
  const pp = Math.min(100, Math.round((prot / t.protMin) * 100));
  return (
    <div class="stack-sm">
      <div class="row between">
        <span>
          <b class="big-number mid">{fmtNum(kcal, 0)}</b> <span class="muted">/ {fmtNum(t.kcal, 0)} kcal</span>
        </span>
        <span class="muted small">reste {fmtNum(Math.max(0, t.kcal - kcal), 0)}</span>
      </div>
      <div class="progress">
        <div style={{ width: `${pk}%` }} />
      </div>
      <div class="row between">
        <span>
          <b>{fmtNum(prot, 0)} g</b> <span class="muted">/ {t.protMin}–{t.protMax} g de protéines</span>
        </span>
        <span class="muted small">{prot >= t.protMin ? 'objectif atteint ✓' : `reste ${t.protMin - prot} g`}</span>
      </div>
      <div class="progress prot">
        <div style={{ width: `${pp}%` }} />
      </div>
    </div>
  );
}

const PRESETS: { label: string; kcal: number; prot: number }[] = [
  { label: 'Banane', kcal: 108, prot: 1 },
  { label: 'Pomme', kcal: 80, prot: 0 },
  { label: 'Skyr nature (150 g)', kcal: 90, prot: 16 },
  { label: 'Verre de lait (250 ml)', kcal: 115, prot: 8 },
  { label: '2 tartines + beurre de cacahuète', kcal: 290, prot: 10 },
  { label: 'Poignée de cacahuètes (30 g)', kcal: 180, prot: 8 },
  { label: 'Sandwich poulet (dehors)', kcal: 520, prot: 30 },
  { label: 'Tacos (dehors)', kcal: 1000, prot: 40 },
  { label: 'Kebab-frites (dehors)', kcal: 1100, prot: 45 },
  { label: 'Burger-frites (dehors)', kcal: 950, prot: 35 },
  { label: 'Pizza entière (dehors)', kcal: 1000, prot: 40 },
];

function RecipePickerSheet({ day, onClose }: { day: string; onClose: () => void }) {
  const [cat, setCat] = useState<Category>('dessert');
  const [mult, setMult] = useState(1);
  const [q, setQ] = useState('');
  const nq = normalizeSearch(q.trim());
  const list = RECIPES.filter((r) => r.category === cat && (!nq || normalizeSearch(r.name).includes(nq)));
  const add = async (id: string) => {
    const r = RECIPES_BY_ID[id];
    const m = portionMacros(r, mult);
    await addFood({ day, label: `${r.name}${mult !== 1 ? ` (×${fmtNum(mult, 1)})` : ''}`, kcal: m.kcal, prot: m.prot, kind: 'recette', recipeId: id });
    toast(`Ajouté : ${r.name}`);
    onClose();
  };
  return (
    <Sheet title="Ajouter une recette" onClose={onClose}>
      <Segmented
        options={(['dessert', 'plat', 'collation'] as Category[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
        value={cat}
        onChange={setCat}
      />
      <div class="row">
        <span class="muted small">Portion</span>
        <Segmented
          options={[0.5, 1, 1.5, 2].map((v) => ({ value: v, label: `×${fmtNum(v, 1)}` }))}
          value={mult}
          onChange={setMult}
        />
      </div>
      <input class="input" type="search" placeholder="Rechercher…" value={q} onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} />
      <div class="list card">
        {list.map((r) => {
          const m = portionMacros(r, mult);
          return (
            <button key={r.id} type="button" class="list-item" onClick={() => add(r.id)}>
              <div class="grow">
                <div class="li-title">{r.name}</div>
                <div class="muted small">
                  {fmtNum(m.kcal, 0)} kcal · {fmtNum(m.prot, 0)} g de protéines
                </div>
              </div>
              <span class="chev">＋</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

function OtherSheet({ day, onClose }: { day: string; onClose: () => void }) {
  const [label, setLabel] = useState('');
  const [kcal, setKcal] = useState<number | null>(null);
  const [prot, setProt] = useState<number | null>(null);
  const add = async (l: string, k: number, pr: number) => {
    await addFood({ day, label: l, kcal: k, prot: pr, kind: 'autre' });
    toast(`Ajouté : ${l}`);
    onClose();
  };
  return (
    <Sheet title="Ajouter autre chose" onClose={onClose}>
      <div class="list card">
        {PRESETS.map((pr) => (
          <button key={pr.label} type="button" class="list-item" onClick={() => add(pr.label, pr.kcal, pr.prot)}>
            <div class="grow">
              <div class="li-title">{pr.label}</div>
              <div class="muted small">
                {pr.kcal} kcal · {pr.prot} g de protéines
              </div>
            </div>
            <span class="chev">＋</span>
          </button>
        ))}
      </div>
      <div class="card stack-sm">
        <b>Autre (à la main)</b>
        <input class="input" placeholder="Ex : repas chez ma mère" value={label} onInput={(e) => setLabel((e.currentTarget as HTMLInputElement).value)} />
        <div class="grid2">
          <NumInput value={kcal} decimals={false} placeholder="kcal" onCommit={setKcal} label="Calories" />
          <NumInput value={prot} decimals={false} placeholder="protéines (g)" onCommit={setProt} label="Protéines" />
        </div>
        <button
          type="button"
          class="btn btn-primary"
          disabled={!label.trim() || !kcal}
          onClick={() => add(label.trim(), kcal ?? 0, prot ?? 0)}
        >
          Ajouter
        </button>
      </div>
    </Sheet>
  );
}

export function TodayPage() {
  const today = toDay();
  const p = useProfile();
  const plans = useLive(() => db.plans.toArray(), []);
  const entries = useLive(() => db.foodLog.where('day').equals(today).toArray(), [today]);
  const week = useLive(() => db.foodLog.where('day').between(addDays(today, -6), today, true, true).toArray(), [today]);
  const [sheet, setSheet] = useState<'recette' | 'autre' | null>(null);

  if (!p || !plans || !entries || !week) {
    return (
      <Screen title="Repas">
        <NutritionTabs active="/nutrition" />
        <Loading />
      </Screen>
    );
  }
  const t = computeTargets(p);
  const plan = planCovering(plans, today);
  const rows = plannedRows(plan, today, p);
  const done = new Set(entries.map((e) => e.planKey).filter(Boolean));
  const kcal = entries.reduce((s, e) => s + e.kcal, 0);
  const prot = entries.reduce((s, e) => s + e.prot, 0);
  const thaw = plan ? thawReminders(plan, today) : [];
  const upcoming = plans.find((x) => x.batchDay === nextBatchDay(today));

  const toggle = async (r: Row) => {
    const added = await togglePlanned({ day: today, planKey: r.key, label: r.title, kcal: r.kcal, prot: r.prot, kind: r.kind, recipeId: r.recipeId });
    if (added) toast(`✓ ${r.slot} : ${fmtNum(r.kcal, 0)} kcal`);
  };

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const perDay = days.map((d) => ({ d, kcal: week.filter((e) => e.day === d).reduce((s, e) => s + e.kcal, 0) }));

  return (
    <Screen title="Repas" sub="Aujourd’hui">
      <NutritionTabs active="/nutrition" />

      <section class="card">
        <ProgressBars kcal={kcal} prot={prot} p={p} />
      </section>

      {thaw.length > 0 && (
        <section class="card warn-card stack-sm">
          <b>🧊 Ce soir : sors du congélateur</b>
          {thaw.map((m) => (
            <span key={m.slot} class="small">
              {RECIPES_BY_ID[m.recipeId].name} — {m.slot === 'dejeuner' ? 'déjeuner' : 'dîner'} de demain. Mets la boîte au frigo.
            </span>
          ))}
        </section>
      )}

      <section class="card stack-sm">
        <div class="row between">
          <h2>Ta journée</h2>
          <span class="muted small">touche pour cocher</span>
        </div>
        {!plan && (
          <p class="hint">
            Pas de planning batch pour aujourd’hui.{' '}
            <button type="button" class="link" onClick={() => navigate('/nutrition/batch')}>
              Prépare ton batch du dimanche →
            </button>
          </p>
        )}
        {rows.map((r) => {
          const on = done.has(r.key);
          return (
            <button key={r.key} type="button" class={`meal-row ${on ? 'on' : ''}`} onClick={() => toggle(r)}>
              <span class="check-box" aria-hidden="true">
                {on ? '✓' : ''}
              </span>
              <span class="grow">
                <span class="muted tiny upper">{r.slot}</span>
                <span class="block li-title">{r.title}</span>
                {r.sub && <span class="block muted small">{r.sub}</span>}
              </span>
              <span class="meal-kcal">
                <b>{fmtNum(r.kcal, 0)}</b>
                <span class="muted tiny">{r.prot} g P</span>
              </span>
            </button>
          );
        })}
        <div class="grid2">
          <button type="button" class="btn btn-sm" onClick={() => setSheet('recette')}>
            + Une recette
          </button>
          <button type="button" class="btn btn-sm" onClick={() => setSheet('autre')}>
            + Autre chose
          </button>
        </div>
      </section>

      {entries.length > 0 && (
        <section class="card stack-sm">
          <h2>Mangé aujourd’hui</h2>
          <div class="list">
            {entries
              .sort((a, b) => a.at.localeCompare(b.at))
              .map((e) => (
                <div key={e.id} class="list-item static">
                  <div class="grow">
                    <div>{e.label}</div>
                    <div class="muted small">
                      {new Date(e.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {e.prot} g de protéines
                    </div>
                  </div>
                  <b>{e.kcal}</b>
                  <button type="button" class="icon-btn del" aria-label={`Supprimer ${e.label}`} onClick={() => removeFood(e.id!)}>
                    ×
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}

      <section class="card stack-sm">
        <h2>7 derniers jours</h2>
        <div class="week-bars">
          {perDay.map(({ d, kcal: k }) => (
            <div key={d} class="week-bar">
              <div class="week-bar-track">
                <div
                  class={`week-bar-fill ${k >= t.kcal * 0.95 ? 'ok' : ''}`}
                  style={{ height: `${Math.min(100, Math.round((k / t.kcal) * 100))}%` }}
                />
              </div>
              <span class="tiny muted">{fmtDay(d).split(' ')[0].replace('.', '')}</span>
            </div>
          ))}
        </div>
        <p class="hint">La barre devient verte quand tu atteins ton objectif ({fmtNum(t.kcal, 0)} kcal).</p>
      </section>

      {!upcoming && (
        <button type="button" class="card resume-card" onClick={() => navigate('/nutrition/batch')}>
          <span class="label">Prochain batch</span>
          <b>Prépare le planning du {fmtDay(nextBatchDay(today))}</b>
          <span class="muted small">Menu, ordre de préparation et liste de courses générés automatiquement.</span>
        </button>
      )}

      {sheet === 'recette' && <RecipePickerSheet day={today} onClose={() => setSheet(null)} />}
      {sheet === 'autre' && <OtherSheet day={today} onClose={() => setSheet(null)} />}
    </Screen>
  );
}

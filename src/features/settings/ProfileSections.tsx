import type { Profile } from '../../db/types';
import { computeTargets, gainerServing, JOB_LABEL } from '../../core/targets';
import { fmtNum } from '../../core/format';
import { Field, NumInput, Segmented, Stepper, TagsInput, Toggle } from '../../ui/controls';

type SetP = (patch: Partial<Profile>) => void;

const inRange = (v: number | null, min: number, max: number): v is number => v !== null && v >= min && v <= max;

export function BodySection({ p, set }: { p: Profile; set: SetP }) {
  return (
    <section class="card stack">
      <h2>Ton profil</h2>
      <Field label="Sexe">
        <Segmented
          options={[
            { value: 'h', label: 'Homme' },
            { value: 'f', label: 'Femme' },
          ]}
          value={p.sex}
          onChange={(sex) => set({ sex })}
        />
      </Field>
      <div class="grid3">
        <Field label="Âge">
          <NumInput value={p.age} decimals={false} onCommit={(v) => inRange(v, 14, 90) && set({ age: v })} />
        </Field>
        <Field label="Taille (cm)">
          <NumInput value={p.heightCm} decimals={false} onCommit={(v) => inRange(v, 120, 230) && set({ heightCm: v })} />
        </Field>
        <Field label="Poids (kg)">
          <NumInput value={p.weightKg} onCommit={(v) => inRange(v, 35, 200) && set({ weightKg: v })} />
        </Field>
      </div>
      <div class="hint">Poids du matin, à jeun. Mis à jour automatiquement chaque lundi avec la moyenne de tes pesées.</div>
      <Field label="Séances de muscu par semaine">
        <Stepper value={p.sessionsPerWeek} min={0} max={7} onChange={(sessionsPerWeek) => set({ sessionsPerWeek })} />
      </Field>
      <Field label="Ton travail">
        <Segmented
          options={[
            { value: 'assis', label: 'Assis' },
            { value: 'debout', label: 'Debout' },
            { value: 'physique', label: 'Très physique' },
          ]}
          value={p.job}
          onChange={(job) => set({ job })}
        />
      </Field>
    </section>
  );
}

export function TargetsCard({ p }: { p: Profile }) {
  const t = computeTargets(p);
  const g = gainerServing(p);
  return (
    <section class="card targets">
      <span class="label">Ton objectif calculé</span>
      <div class="targets-main">
        <div>
          <span class="big-number">{fmtNum(t.kcal, 0)}</span> <span class="muted">kcal / jour</span>
        </div>
        <div>
          <b>
            {t.protMin}–{t.protMax} g
          </b>{' '}
          <span class="muted">de protéines</span>
        </div>
      </div>
      <details>
        <summary>Voir le calcul</summary>
        <ul class="calc">
          <li>
            Métabolisme de base (Mifflin-St Jeor) : <b>{fmtNum(t.bmr, 0)} kcal</b>
          </li>
          <li>
            × {fmtNum(t.factor, 2)} ({JOB_LABEL[p.job]} + {p.sessionsPerWeek} séance{p.sessionsPerWeek > 1 ? 's' : ''}) =
            maintenance <b>{fmtNum(t.maintenance, 0)} kcal</b>
          </li>
          <li>+ {p.surplusKcal} kcal pour la prise de masse</li>
          {p.kcalAdjust !== 0 && (
            <li>
              {p.kcalAdjust > 0 ? '+' : ''}
              {p.kcalAdjust} kcal d'ajustement (suivi du poids)
            </li>
          )}
          <li>Protéines : 1,7 à 2 g par kg de poids de corps.</li>
          <li>
            Ton gainer ({p.gainerDoseG} g + {p.gainerMilkMl} ml de lait) apporte déjà {g.kcal} kcal et {g.prot} g de
            protéines.
          </li>
        </ul>
      </details>
    </section>
  );
}

const DISLIKE_SUGGESTIONS = ['champignons', 'poisson', 'thon', 'brocolis', 'épinards', 'courgette', 'poivron', 'oignon', 'lentilles', 'pois chiches', 'fromage', 'coriandre'];
const ALLERGY_SUGGESTIONS = ['lactose', 'gluten', 'œufs', 'arachides', 'fruits à coque', 'poisson', 'crustacés', 'soja', 'sésame'];

export function FoodSection({ p, set }: { p: Profile; set: SetP }) {
  return (
    <section class="card stack">
      <h2>Alimentation</h2>
      <Toggle
        checked
        disabled
        onChange={() => {}}
        label="Halal — toujours appliqué"
        hint="Pas de porc ni dérivés (gélatine de porc…), pas d'alcool même en cuisson, viande halal."
      />
      <Field label="Ingrédients que tu n'aimes pas">
        <TagsInput
          values={p.dislikes}
          onChange={(dislikes) => set({ dislikes })}
          placeholder="ex : champignons"
          suggestions={DISLIKE_SUGGESTIONS}
        />
      </Field>
      <Field label="Allergies ou intolérances">
        <TagsInput
          values={p.allergies}
          onChange={(allergies) => set({ allergies })}
          placeholder="ex : lactose"
          suggestions={ALLERGY_SUGGESTIONS}
        />
      </Field>
      <Toggle checked={p.noBreakfast} onChange={(noBreakfast) => set({ noBreakfast })} label="Je ne prends pas de petit-déjeuner" />
      <Toggle
        checked={p.morningMilkIssue}
        onChange={(morningMilkIssue) => set({ morningMilkIssue })}
        label="Le lait le matin me dérange le ventre"
      />
      <Toggle
        checked={p.lightLunch}
        onChange={(lightLunch) => set({ lightLunch })}
        label="Midi léger"
        hint="Pas de gros plat au travail : les grosses portions vont au dîner."
      />
      <Field label="Quand prends-tu ton gainer ?">
        <Segmented
          options={[
            { value: 'gouter', label: 'Au goûter' },
            { value: 'soir', label: 'Le soir (dessert)' },
          ]}
          value={p.gainerMoment}
          onChange={(gainerMoment) => set({ gainerMoment })}
        />
      </Field>
      <div class="grid3">
        <Field label="Gainer (g)">
          <NumInput value={p.gainerDoseG} decimals={false} onCommit={(v) => inRange(v, 0, 300) && set({ gainerDoseG: v })} />
        </Field>
        <Field label="Lait (ml)">
          <NumInput value={p.gainerMilkMl} decimals={false} onCommit={(v) => inRange(v, 0, 1000) && set({ gainerMilkMl: v })} />
        </Field>
        <Field label="Créatine (g)">
          <NumInput value={p.creatineG} onCommit={(v) => inRange(v, 0, 20) && set({ creatineG: v })} />
        </Field>
      </div>
      <Field label="Budget courses par semaine" hint="Les recettes et la liste de courses viseront ce budget.">
        <Stepper value={p.budgetWeek} min={15} max={150} step={5} onChange={(budgetWeek) => set({ budgetWeek })} format={(v) => `${v} €`} />
      </Field>
    </section>
  );
}

export function KitchenSection({ p, set }: { p: Profile; set: SetP }) {
  const k = p.kitchen;
  const setK = (patch: Partial<Profile['kitchen']>) => set({ kitchen: { ...k, ...patch } });
  return (
    <section class="card stack">
      <h2>Ta cuisine</h2>
      <Toggle checked={k.four} onChange={(four) => setK({ four })} label="Four" />
      <Toggle checked={k.microondes} onChange={(microondes) => setK({ microondes })} label="Micro-ondes" />
      <Toggle checked={k.mixeur} onChange={(mixeur) => setK({ mixeur })} label="Mixeur / blender" />
      <Toggle checked={k.plaques} onChange={(plaques) => setK({ plaques })} label="Plaques de cuisson" />
      <Toggle checked={k.airfryer} onChange={(airfryer) => setK({ airfryer })} label="Airfryer" />
      <Field label="Nombre de Tupperware">
        <Stepper value={p.tupperware} min={0} max={40} onChange={(tupperware) => set({ tupperware })} />
      </Field>
      <Field label="Place au congélateur" hint="Petit : 1 tiroir · Moyen : 2-3 tiroirs · Grand : un congélateur entier">
        <Segmented
          options={[
            { value: 'petit', label: 'Petit' },
            { value: 'moyen', label: 'Moyen' },
            { value: 'grand', label: 'Grand' },
          ]}
          value={p.freezer}
          onChange={(freezer) => set({ freezer })}
        />
      </Field>
    </section>
  );
}

const WEEK = [
  { d: 1, label: 'Lun' },
  { d: 2, label: 'Mar' },
  { d: 3, label: 'Mer' },
  { d: 4, label: 'Jeu' },
  { d: 5, label: 'Ven' },
  { d: 6, label: 'Sam' },
  { d: 0, label: 'Dim' },
];

export function WeighDaysSection({ p, set }: { p: Profile; set: SetP }) {
  const toggle = (d: number) => {
    const next = p.weighDays.includes(d) ? p.weighDays.filter((x) => x !== d) : [...p.weighDays, d];
    if (next.length) set({ weighDays: next });
  };
  return (
    <section class="card stack-sm">
      <h2>Jours de pesée</h2>
      <div class="chips">
        {WEEK.map((w) => (
          <button key={w.d} type="button" class={`chip ${p.weighDays.includes(w.d) ? 'on' : ''}`} onClick={() => toggle(w.d)}>
            {w.label}
          </button>
        ))}
      </div>
      <p class="hint">
        Ces matins-là, l’accueil te demande ton poids. 3 à 4 jours par semaine suffisent (il en faut au moins 3 pour la moyenne).
        {p.weighDays.length < 3 ? ' ⚠️ Choisis au moins 3 jours.' : ''}
      </p>
    </section>
  );
}

export function PeriodSection({ p, set }: { p: Profile; set: SetP }) {
  return (
    <section class="card stack">
      <h2>Période de prise de masse</h2>
      <div class="grid2">
        <Field label="Début">
          <input
            class="input"
            type="date"
            value={p.start}
            onChange={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value;
              if (v) set({ start: v });
            }}
          />
        </Field>
        <Field label="Fin">
          <input
            class="input"
            type="date"
            value={p.end}
            onChange={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value;
              if (v) set({ end: v });
            }}
          />
        </Field>
      </div>
    </section>
  );
}

import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { fmtDuration, toDay } from '../../core/dates';
import { fmtNum, normalizeSearch } from '../../core/format';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { Segmented, Stepper } from '../../ui/controls';
import { toast } from '../../ui/toast';
import { NutritionTabs } from './NutritionTabs';
import { addFood, getPantry, getPrefs, toggleExcluded, toggleLiked } from './data';
import { checkRecipe, describeLine, keyIngredients, linesMacros, portionMacros, scaleRecipe } from './nutrition';
import { dishLines } from './planner';
import { CATEGORY_LABEL, CUISINE_LABEL, RECIPES, RECIPES_BY_ID, type Category, type Recipe } from './recipes';

type Filter = 'tout' | 'rapide' | 'congel' | 'froid' | 'favoris' | 'jai';

function badges(r: Recipe): string[] {
  const b: string[] = [];
  if (r.batch && r.category === 'plat') b.push('batch');
  if (r.freezerMonths > 0 && r.category === 'plat') b.push('se congèle');
  if (r.cold) b.push('froid ok');
  if ((r.equipment ?? []).includes('four')) b.push('four');
  if ((r.equipment ?? []).includes('mixeur')) b.push('mixeur');
  if ((r.equipment ?? []).includes('microondes')) b.push('micro-ondes');
  return b;
}

export function RecipesPage() {
  const p = useProfile();
  const prefs = useLive(() => getPrefs(), []);
  const pantry = useLive(() => getPantry(), []);
  const [cat, setCat] = useState<Category>('plat');
  const [filter, setFilter] = useState<Filter>('tout');
  const [q, setQ] = useState('');
  if (!p || !prefs || !pantry) {
    return (
      <Screen title="Repas" sub="Recettes">
        <NutritionTabs active="/nutrition/recettes" />
        <Loading />
      </Screen>
    );
  }
  const excluded = new Set(prefs.excluded);
  const have = new Set(pantry);
  const nq = normalizeSearch(q.trim());
  const list = RECIPES.filter((r) => r.category === cat)
    .filter((r) => !nq || normalizeSearch(`${r.name} ${CUISINE_LABEL[r.cuisine]}`).includes(nq))
    .filter((r) => {
      if (filter === 'rapide') return r.prepMin + r.cookMin <= 20;
      if (filter === 'congel') return r.freezerMonths > 0;
      if (filter === 'froid') return !!r.cold;
      if (filter === 'favoris') return !!r.favorite || prefs.liked.includes(r.id);
      if (filter === 'jai') return keyIngredients(r).every((id) => have.has(id));
      return true;
    })
    .map((r) => ({ r, check: checkRecipe(r, p, excluded), m: portionMacros(r) }))
    .sort((a, b) => Number(b.check.ok) - Number(a.check.ok) || Number(!!b.r.favorite) - Number(!!a.r.favorite) || a.r.name.localeCompare(b.r.name, 'fr'));

  return (
    <Screen title="Repas" sub={`${RECIPES.length} recettes halal`}>
      <NutritionTabs active="/nutrition/recettes" />
      <Segmented
        options={(['plat', 'dessert', 'collation'] as Category[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
        value={cat}
        onChange={setCat}
      />
      <input class="input" type="search" placeholder="Rechercher (ex : poulet, couscous…)" value={q} onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} />
      <div class="chips scroll-x">
        {(
          [
            ['tout', 'Tout'],
            ['favoris', '❤️ Favoris'],
            ['jai', '🧊 Avec ce que j’ai'],
            ['rapide', '⚡ ≤ 20 min'],
            ['congel', '❄️ Se congèle'],
            ['froid', '🥗 Se mange froid'],
          ] as [Filter, string][]
        ).map(([f, label]) => (
          <button key={f} type="button" class={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
            {label}
          </button>
        ))}
      </div>
      {list.length === 0 && <div class="card muted">Aucune recette avec ces filtres.</div>}
      <div class="card list">
        {list.map(({ r, check, m }) => (
          <button key={r.id} type="button" class={`list-item ${check.ok ? '' : 'dim'}`} onClick={() => navigate(`/recette/${r.id}`)}>
            <div class="grow">
              <div class="li-title">
                {r.favorite || prefs.liked.includes(r.id) ? '❤️ ' : ''}
                {r.name}
              </div>
              <div class="muted small">
                {fmtNum(m.kcal, 0)} kcal · {fmtNum(m.prot, 0)} g P · {fmtDuration((r.prepMin + r.cookMin) * 60_000)} · {CUISINE_LABEL[r.cuisine]}
              </div>
              {!check.ok && <div class="small warn-text">⚠️ {check.reasons[0]}</div>}
              {check.ok && badges(r).length > 0 && (
                <div class="tags">
                  {badges(r).map((b) => (
                    <span key={b} class="tag">
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <span class="chev">›</span>
          </button>
        ))}
      </div>
      <p class="hint">
        Valeurs par portion standard, calculées d’après la table Ciqual. Dans le planning, les portions sont agrandies pour atteindre
        ton objectif.
      </p>
    </Screen>
  );
}

export function RecipePage({ id, planDay, role }: { id: string; planDay?: string; role?: string }) {
  const r = RECIPES_BY_ID[id];
  const p = useProfile();
  const prefs = useLive(() => getPrefs(), []);
  const pantry = useLive(() => getPantry(), []);
  const plan = useLive(async () => (planDay ? ((await db.plans.where('batchDay').equals(planDay).first()) ?? null) : null), [planDay]);
  const [portions, setPortions] = useState<number | null>(null);
  const [size, setSize] = useState(1);

  if (!r) {
    return (
      <Screen title="Recette" back="/nutrition/recettes">
        <div class="card">Recette introuvable.</div>
      </Screen>
    );
  }
  if (!p || !prefs || !pantry || plan === undefined) {
    return (
      <Screen title={r.name} back="/nutrition/recettes">
        <Loading />
      </Screen>
    );
  }
  const dish = plan?.dishes.find((d) => d.recipeId === id && (!role || d.role === role));
  const n = portions ?? (dish ? dish.portions : r.servings);
  const lines = dish && portions === null ? dishLines(dish) : scaleRecipe(r, (n * size) / r.servings);
  const total = linesMacros(lines);
  const per = { kcal: total.kcal / n, prot: total.prot / n };
  const check = checkRecipe(r, p, new Set(prefs.excluded));
  const have = new Set(pantry);
  const liked = !!r.favorite || prefs.liked.includes(r.id);
  const excluded = prefs.excluded.includes(r.id);

  const eat = async () => {
    await addFood({ day: toDay(), label: r.name, kcal: per.kcal, prot: per.prot, kind: r.category === 'dessert' ? 'dessert' : r.category === 'collation' ? 'collation' : 'recette', recipeId: r.id });
    toast(`Ajouté à aujourd’hui : ${fmtNum(per.kcal, 0)} kcal`);
  };

  return (
    <Screen title={r.name} sub={`${CATEGORY_LABEL[r.category]} · ${CUISINE_LABEL[r.cuisine]}`} back="/nutrition/recettes">
      <section class="card stack-sm">
        {r.name.length > 26 && <h2>{r.name}</h2>}
        <div class="grid3">
          <div class="stat">
            <div class="stat-v">{fmtNum(per.kcal, 0)}</div>
            <div class="stat-k">kcal / portion</div>
          </div>
          <div class="stat">
            <div class="stat-v">{fmtNum(per.prot, 0)} g</div>
            <div class="stat-k">protéines</div>
          </div>
          <div class="stat">
            <div class="stat-v">{fmtDuration((r.prepMin + r.cookMin) * 60_000)}</div>
            <div class="stat-k">
              prépa {r.prepMin} + cuisson {r.cookMin}
            </div>
          </div>
        </div>
        {r.category === 'plat' || r.fridgeDays > 0 ? (
          <div class="small muted">
            Conservation : {r.fridgeDays > 0 ? `${r.fridgeDays} jour${r.fridgeDays > 1 ? 's' : ''} au frigo` : 'à manger tout de suite'}
            {r.freezerMonths > 0 ? ` · ${r.freezerMonths} mois au congélateur` : ' · ne se congèle pas'}
            {r.cold ? ' · se mange froid' : ''}
          </div>
        ) : null}
        {r.ingredients.some(([i]) => ['poulet-filet', 'poulet-cuisse', 'boeuf-hache', 'dinde'].includes(i)) && (
          <div class="small">🥩 Viande halal</div>
        )}
        {!check.ok && (
          <div class="advice advice-warn">
            {check.reasons.map((x) => (
              <div key={x}>⚠️ {x}</div>
            ))}
          </div>
        )}
        {check.removable.length > 0 && <div class="advice advice-info">Tu peux retirer : {check.removable.join(', ')}.</div>}
      </section>

      <section class="card stack-sm">
        <div class="row between wrap">
          <h2>Ingrédients</h2>
          {dish && portions === null ? (
            <span class="pill">planning : {dish.portions} boîtes</span>
          ) : null}
        </div>
        <div class="row wrap">
          <Stepper value={n} min={1} max={16} onChange={(v) => setPortions(v)} format={(v) => `${v} portion${v > 1 ? 's' : ''}`} />
          {r.category === 'plat' && (portions !== null || !dish) && (
            <Segmented
              options={[
                { value: 1, label: 'Normale' },
                { value: 1.5, label: 'Grande' },
              ]}
              value={size}
              onChange={setSize}
            />
          )}
        </div>
        <ul class="ingredients">
          {lines.map((l) => (
            <li key={l.id} class={have.has(l.id) ? 'have' : ''}>
              {describeLine(l)}
              {have.has(l.id) ? ' ✓' : ''}
            </li>
          ))}
        </ul>
        <span class="hint">✓ = coché dans « Mon frigo ». Sel et poivre non listés.</span>
      </section>

      <section class="card stack-sm">
        <h2>Étapes</h2>
        <ol class="steps">
          {r.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        {r.tip && <div class="advice advice-up">💡 {r.tip}</div>}
        {r.batch && r.category === 'plat' && (
          <div class="hint">
            Décongélation : la veille au soir, passe la boîte du congélateur au frigo. Réchauffe jusqu’à ce que ce soit bien chaud au
            cœur. Ne recongèle jamais un plat décongelé.
          </div>
        )}
      </section>

      <button type="button" class="btn btn-primary btn-block" onClick={eat}>
        J’en ai mangé une portion ({fmtNum(per.kcal, 0)} kcal)
      </button>
      <div class="grid2">
        <button type="button" class={`btn ${liked ? 'btn-ok' : ''}`} disabled={!!r.favorite} onClick={() => toggleLiked(r.id)}>
          {liked ? '❤️ J’aime' : '♡ J’aime'}
        </button>
        <button type="button" class={`btn ${excluded ? 'btn-danger' : ''}`} onClick={() => toggleExcluded(r.id)}>
          {excluded ? 'Remettre dans mes recettes' : 'Je n’aime pas'}
        </button>
      </div>
      <p class="hint">« Je n’aime pas » retire la recette des prochains plannings. ❤️ les fait revenir plus souvent.</p>
    </Screen>
  );
}

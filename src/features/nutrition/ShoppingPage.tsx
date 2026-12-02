import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { addDays, fmtDayLong, toDay } from '../../core/dates';
import { fmtEuro } from '../../core/format';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { NutritionTabs } from './NutritionTabs';
import { batchDayOptions, DayChips, defaultBatchDay } from './BatchPage';
import { addCustomItem, getPantry, removeCustomItem, toggleShopItem, togglePantry, uncheckAll } from './data';
import { AISLES } from './ingredients';
import { buildShopping, shoppingText } from './shopping';

export function ShoppingPage({ day }: { day?: string }) {
  const p = useProfile();
  const plans = useLive(() => db.plans.toArray(), []);
  const pantry = useLive(() => getPantry(), []);
  const [text, setText] = useState('');
  const [showHave, setShowHave] = useState(false);
  const today = toDay();

  if (!p || !plans || !pantry) {
    return (
      <Screen title="Repas" sub="Liste de courses">
        <NutritionTabs active="/nutrition/courses" />
        <Loading />
      </Screen>
    );
  }
  const options = batchDayOptions(p, plans, today);
  const withPlan = options.filter((d) => plans.some((x) => x.batchDay === d));
  const selected = day ?? withPlan.find((d) => d >= defaultBatchDay(p, today)) ?? withPlan[withPlan.length - 1] ?? defaultBatchDay(p, today);
  const plan = plans.find((x) => x.batchDay === selected);
  const header = (
    <>
      <NutritionTabs active="/nutrition/courses" />
      <DayChips selected={selected} options={options} onPick={(d) => navigate(`/nutrition/courses?jour=${d}`, { replace: true })} />
    </>
  );
  if (!plan) {
    return (
      <Screen title="Repas" sub="Liste de courses">
        {header}
        <section class="card stack-sm">
          <b>Pas encore de planning pour ce dimanche.</b>
          <p class="hint">La liste de courses se crée toute seule à partir du planning du batch.</p>
          <button type="button" class="btn btn-primary" onClick={() => navigate(`/nutrition/batch?jour=${selected}`)}>
            Créer le planning
          </button>
        </section>
      </Screen>
    );
  }

  const previous = plans.find((x) => x.batchDay === addDays(plan.batchDay, -7));
  const list = buildShopping(plan, p, new Set(pantry), previous);
  const toBuy = list.lines.filter((l) => !l.have);
  const have = list.lines.filter((l) => l.have);
  const checkedCount = toBuy.filter((l) => plan.checked.includes(l.key)).length + plan.custom.filter((c) => plan.checked.includes(c.id)).length;
  const totalCount = toBuy.length + plan.custom.length;

  const share = async () => {
    const body = shoppingText(list, plan, `Courses – batch du ${fmtDayLong(plan.batchDay)}`);
    try {
      if (navigator.share) await navigator.share({ title: 'Liste de courses', text: body });
      else {
        await navigator.clipboard.writeText(body);
        toast('Liste copiée');
      }
    } catch {
      /* partage annulé */
    }
  };
  const addItem = async () => {
    const t = text.trim();
    if (!t) return;
    await addCustomItem(plan.batchDay, t);
    setText('');
  };

  return (
    <Screen title="Repas" sub="Liste de courses">
      {header}
      <section class="card stack-sm">
        <div class="row between">
          <div>
            <span class="label">À payer (estimation)</span>
            <span class="big-number mid">{fmtEuro(list.total)}</span>
          </div>
          <div class="right">
            <span class="label">Budget</span>
            <b>{p.budgetWeek} €</b>
          </div>
        </div>
        <div class="progress">
          <div style={{ width: `${totalCount ? Math.round((checkedCount / totalCount) * 100) : 0}%` }} />
        </div>
        <span class="muted small">
          {checkedCount} / {totalCount} articles dans le panier
        </span>
        <p class="hint">
          Tu vas réellement manger ≈ {fmtEuro(list.usedValue)} cette semaine : le reste des paquets (riz, surgelés, conserves…) te
          servira ensuite et sera déduit de la prochaine liste. Placard (huile, épices…) : ≈ {fmtEuro(list.stockTotal)} à n’acheter qu’une
          fois, si tu n’as rien.
        </p>
        {list.gainerGrams > 0 && <p class="hint">💪 Gainer : il te faut ≈ {list.gainerGrams} g cette semaine. Vérifie ton pot.</p>}
        <div class="grid2">
          <button type="button" class="btn btn-sm" onClick={share}>
            Partager la liste
          </button>
          <button type="button" class="btn btn-sm" disabled={!checkedCount} onClick={() => uncheckAll(plan.batchDay)}>
            Tout décocher
          </button>
        </div>
      </section>

      {AISLES.map((aisle) => {
        const items = toBuy.filter((l) => l.aisle === aisle.id);
        if (!items.length) return null;
        return (
          <section key={aisle.id} class="stack-sm">
            <div class="week-title">
              {aisle.emoji} {aisle.label}
            </div>
            <div class="card list">
              {items.map((l) => {
                const on = plan.checked.includes(l.key);
                return (
                  <div key={l.key} class={`shop-line ${on ? 'on' : ''}`}>
                    <button type="button" class="shop-main" onClick={() => toggleShopItem(plan.batchDay, l.key)}>
                      <span class="check-box" aria-hidden="true">
                        {on ? '✓' : ''}
                      </span>
                      <span class="grow">
                        <span class="li-title">
                          {l.label}
                          {l.halal && <span class="pill halal">halal</span>}
                        </span>
                        <span class="block small">{l.buyText}</span>
                        <span class="block muted tiny">
                          il en faut {l.needText}
                          {l.leftover ? ` · ${l.leftover}` : ''}
                        </span>
                        {l.note && <span class="block muted tiny">ℹ️ {l.note}</span>}
                      </span>
                      <span class="shop-price">{fmtEuro(l.price)}</span>
                    </button>
                    <button type="button" class="btn btn-sm btn-ghost have-btn" onClick={() => togglePantry(l.key)} title="Je l’ai déjà">
                      J’ai
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <section class="stack-sm">
        <div class="week-title">📝 Autres articles</div>
        <div class="card stack-sm">
          {plan.custom.map((c) => {
            const on = plan.checked.includes(c.id);
            return (
              <div key={c.id} class={`shop-line ${on ? 'on' : ''}`}>
                <button type="button" class="shop-main" onClick={() => toggleShopItem(plan.batchDay, c.id)}>
                  <span class="check-box" aria-hidden="true">
                    {on ? '✓' : ''}
                  </span>
                  <span class="grow li-title">{c.label}</span>
                </button>
                <button type="button" class="icon-btn del" aria-label={`Retirer ${c.label}`} onClick={() => removeCustomItem(plan.batchDay, c.id)}>
                  ×
                </button>
              </div>
            );
          })}
          <div class="row">
            <input
              class="input"
              placeholder="Ajouter un article (ex : sacs congélation)"
              value={text}
              enterKeyHint="done"
              onInput={(e) => setText((e.currentTarget as HTMLInputElement).value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void addItem();
              }}
            />
            <button type="button" class="btn" disabled={!text.trim()} onClick={addItem}>
              Ajouter
            </button>
          </div>
        </div>
      </section>

      {have.length > 0 && (
        <section class="stack-sm">
          <button type="button" class="btn btn-sm btn-ghost" onClick={() => setShowHave(!showHave)}>
            {showHave ? 'Cacher' : 'Voir'} ce que tu as déjà ({have.length})
          </button>
          {showHave && (
            <div class="card list">
              {have.map((l) => (
                <div key={l.key} class="shop-line on">
                  <div class="shop-main static">
                    <span class="grow">
                      <span class="li-title">{l.label}</span>
                      <span class="block muted tiny">{l.leftover ?? 'coché dans « Mon frigo »'}</span>
                    </span>
                  </div>
                  {!l.leftover && (
                    <button type="button" class="btn btn-sm btn-ghost have-btn" onClick={() => togglePantry(l.key)}>
                      Je n’en ai plus
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      <p class="hint">Prix estimés (supermarché discount, fin 2026) : ils varient selon le magasin.</p>
    </Screen>
  );
}

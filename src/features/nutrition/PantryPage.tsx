import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { relDay, toDay } from '../../core/dates';
import { navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { PhotoButton } from '../../ui/PhotoButton';
import { toast } from '../../ui/toast';
import { NutritionTabs } from './NutritionTabs';
import { clearPantry, getPantry, getPrefs, togglePantry } from './data';
import { AISLES, ALL_INGREDIENTS } from './ingredients';
import { checkRecipe, keyIngredients } from './nutrition';
import { RECIPES } from './recipes';

async function saveFridgePhoto(dataUrl: string) {
  await db.transaction('rw', db.photos, async () => {
    await db.photos.add({ kind: 'frigo', dataUrl, createdAt: new Date().toISOString() });
    const all = await db.photos.where('kind').equals('frigo').sortBy('createdAt');
    for (const old of all.slice(0, Math.max(0, all.length - 3))) await db.photos.delete(old.id!);
  });
}

export function PantryPage() {
  const p = useProfile();
  const pantry = useLive(() => getPantry(), []);
  const prefs = useLive(() => getPrefs(), []);
  const photos = useLive(() => db.photos.where('kind').equals('frigo').sortBy('createdAt'), []);
  if (!p || !pantry || !prefs || !photos) {
    return (
      <Screen title="Repas" sub="Mon frigo">
        <NutritionTabs active="/nutrition/frigo" />
        <Loading />
      </Screen>
    );
  }
  const have = new Set(pantry);
  const excluded = new Set(prefs.excluded);
  const last = photos[photos.length - 1];
  const scored = RECIPES.filter((r) => checkRecipe(r, p, excluded).ok)
    .map((r) => {
      const keys = keyIngredients(r);
      const missing = keys.filter((k) => !have.has(k));
      return { r, missing };
    })
    .filter((x) => x.missing.length <= 2)
    .sort((a, b) => a.missing.length - b.missing.length || a.r.name.localeCompare(b.r.name, 'fr'));
  const ingName = (id: string) => ALL_INGREDIENTS.find((i) => i.id === id)?.name ?? id;

  return (
    <Screen title="Repas" sub="Ce que j’ai">
      <NutritionTabs active="/nutrition/frigo" />

      <section class="card stack-sm">
        <h2>📸 Photo du frigo</h2>
        {last ? (
          <>
            <img class="photo-full" src={last.dataUrl} alt="Ton frigo" />
            <span class="muted small">Prise {relDay(toDay(new Date(last.createdAt)))}</span>
          </>
        ) : (
          <p class="hint">Prends ton frigo en photo avant les courses : tu sauras quoi cocher ci-dessous.</p>
        )}
        <PhotoButton
          label={last ? 'Reprendre une photo' : 'Photographier le frigo'}
          onPhoto={async ({ full }) => {
            await saveFridgePhoto(full);
            toast('Photo du frigo enregistrée');
          }}
        />
      </section>

      <section class="card stack-sm">
        <h2>🍳 Tu peux cuisiner</h2>
        {pantry.length === 0 && <p class="hint">Coche ce que tu as ci-dessous : les recettes possibles apparaîtront ici.</p>}
        {pantry.length > 0 && scored.length === 0 && <p class="hint">Rien de complet pour l’instant : coche d’autres ingrédients.</p>}
        <div class="list">
          {(pantry.length ? scored.slice(0, 12) : []).map(({ r, missing }) => (
            <button key={r.id} type="button" class="list-item" onClick={() => navigate(`/recette/${r.id}`)}>
              <div class="grow">
                <div class="li-title">{r.name}</div>
                <div class={`small ${missing.length ? 'muted' : 'ok-text'}`}>
                  {missing.length ? `Il manque : ${missing.map(ingName).join(', ')}` : 'Tu as tout ✓'}
                </div>
              </div>
              <span class="chev">›</span>
            </button>
          ))}
        </div>
      </section>

      <section class="stack-sm">
        <div class="row between">
          <h2 class="section-title">Ce que j’ai ({pantry.length})</h2>
          {pantry.length > 0 && (
            <button type="button" class="btn btn-sm btn-ghost" onClick={() => confirm('Tout décocher ?') && clearPantry()}>
              Tout décocher
            </button>
          )}
        </div>
        <p class="hint">Coché = tu en as assez pour la semaine : la liste de courses ne te le demandera pas.</p>
        {AISLES.filter((a) => a.id !== 'complements').map((aisle) => (
          <div key={aisle.id} class="stack-sm">
            <div class="week-title">
              {aisle.emoji} {aisle.label}
            </div>
            <div class="chips">
              {ALL_INGREDIENTS.filter((i) => i.aisle === aisle.id).map((i) => (
                <button key={i.id} type="button" class={`chip ${have.has(i.id) ? 'on' : ''}`} onClick={() => togglePantry(i.id)}>
                  {have.has(i.id) ? '✓ ' : ''}
                  {i.shopName ?? i.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </Screen>
  );
}

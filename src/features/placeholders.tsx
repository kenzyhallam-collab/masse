import { useProfile } from '../db/profile';
import { computeTargets, gainerServing } from '../core/targets';
import { fmtNum } from '../core/format';
import { Loading, Screen } from '../ui/Screen';

export function NutritionSoon() {
  const p = useProfile();
  if (!p) {
    return (
      <Screen title="Repas">
        <Loading />
      </Screen>
    );
  }
  const t = computeTargets(p);
  const g = gainerServing(p);
  return (
    <Screen title="Repas">
      <section class="card stack">
        <h2>🍽️ En construction (étape 2)</h2>
        <p class="hint">Bientôt ici, avant ton premier batch du dimanche 13 décembre :</p>
        <ul class="ticks">
          <li>40+ recettes halal (batch cooking + desserts rapides) avec kcal et protéines</li>
          <li>Menu de la semaine généré automatiquement pour atteindre ton objectif</li>
          <li>Ordre de préparation du dimanche, frigo / congélateur</li>
          <li>Liste de courses par rayon, dans ton budget ({p.budgetWeek} € / semaine)</li>
          <li>Suivi rapide des calories et protéines de la journée</li>
        </ul>
      </section>
      <section class="card">
        <span class="label">Ton objectif</span>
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
          Gainer compris : {g.kcal} kcal · {g.prot} g de protéines.
        </div>
      </section>
    </Screen>
  );
}

export function WeightSoon() {
  const p = useProfile();
  if (!p) {
    return (
      <Screen title="Poids">
        <Loading />
      </Screen>
    );
  }
  return (
    <Screen title="Poids">
      <section class="card stack">
        <h2>⚖️ En construction (étape 3)</h2>
        <ul class="ticks">
          <li>Pesée le matin à jeun, 3-4 fois par semaine, avec rappel à l'ouverture de l'appli</li>
          <li>Moyenne de la semaine et courbe</li>
          <li>Ajustement automatique des calories, expliqué (stagnation → +150 à 200 kcal, trop rapide → −150 kcal)</li>
          <li>Alertes : pesée manquante, séance non saisie, planning du dimanche pas fait</li>
        </ul>
      </section>
      <section class="card">
        <span class="label">Poids de référence</span>
        <div>
          <span class="big-number">{fmtNum(p.weightKg, 1)}</span> <span class="muted">kg (modifiable dans Réglages)</span>
        </div>
      </section>
    </Screen>
  );
}

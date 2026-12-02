import { useProfile } from '../db/profile';
import { fmtNum } from '../core/format';
import { Loading, Screen } from '../ui/Screen';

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
      <section class="card stack-sm">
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

import type { FoodEntry, Plan, Profile, WeightEntry, Workout } from '../../db/types';
import { diffDays, fmtDay, parseDay, toDay, weekStart } from '../../core/dates';
import { navigate } from '../../core/router';
import { nextWeighDay } from '../weight/logic';

export interface Alert {
  id: string;
  icon: string;
  text: string;
  action?: { label: string; path: string };
}

interface Ctx {
  p: Profile;
  today: string;
  hour: number;
  weights: WeightEntry[];
  workouts: Workout[];
  plans: Plan[];
  /** repas notés hier */
  yesterdayFood: FoodEntry[];
  /** planning qui couvrait hier */
  planYesterday?: Plan;
  nextBatch: string;
  lastBackup: string | null;
}

/** Ce qui manque pour un suivi précis : pesées, séances, planning, repas, sauvegarde. */
export function buildAlerts(c: Ctx): Alert[] {
  const out: Alert[] = [];
  const wd = parseDay(c.today).getDay(); // 0 = dimanche
  const monday = weekStart(c.today);
  const daysLeft = wd === 0 ? 0 : 7 - wd; // jours restants après aujourd'hui (jusqu'à dimanche)

  // Pesées
  const weekWeights = c.weights.filter((w) => w.day >= monday && w.day <= c.today);
  const plannedSoFar = c.p.weighDays.filter((d) => {
    const iso = (d + 6) % 7; // lundi = 0
    const todayIso = (wd + 6) % 7;
    return iso < todayIso || (iso === todayIso && c.hour >= 13);
  }).length;
  const last = [...c.weights].sort((a, b) => a.day.localeCompare(b.day)).pop();
  const next = nextWeighDay(c.p, c.today);
  if (!last) {
    out.push({
      id: 'pesee-premiere',
      icon: '⚖️',
      text: `Aucune pesée pour l’instant : pèse-toi le matin à jeun, ça donne ta moyenne de départ.${next ? ` Prochaine : ${fmtDay(next)}.` : ''}`,
      action: { label: 'Poids', path: '/progres/poids' },
    });
  } else if (diffDays(last.day, c.today) >= 4) {
    out.push({
      id: 'pesee-ancienne',
      icon: '⚖️',
      text: `Pas de pesée depuis ${diffDays(last.day, c.today)} jours.${next ? ` Prochaine : ${fmtDay(next)} matin, à jeun.` : ''}`,
      action: { label: 'Poids', path: '/progres/poids' },
    });
  } else if (weekWeights.length < Math.min(3, plannedSoFar)) {
    out.push({
      id: 'pesee-semaine',
      icon: '⚖️',
      text: `Pesées cette semaine : ${weekWeights.length} sur 3 minimum.${next ? ` Prochaine : ${fmtDay(next)} matin.` : ''}`,
      action: { label: 'Poids', path: '/progres/poids' },
    });
  }

  // Séances
  const active = c.workouts.find((w) => w.status === 'active');
  if (active && Date.now() - Date.parse(active.startedAt) > 8 * 3600_000) {
    out.push({
      id: 'seance-ouverte',
      icon: '🏋️',
      text: `La séance « ${active.title} » du ${fmtDay(active.day)} n’est pas terminée.`,
      action: { label: 'Ouvrir', path: `/seance/${active.id}` },
    });
  }
  const weekDone = c.workouts.filter((w) => w.status === 'done' && w.day >= monday).length;
  const missing = c.p.sessionsPerWeek - weekDone;
  if (missing > 0 && (wd === 0 || wd >= 5) && missing > daysLeft) {
    out.push({
      id: 'seances',
      icon: '🏋️',
      text: `${weekDone} séance${weekDone > 1 ? 's' : ''} sur ${c.p.sessionsPerWeek} cette semaine. Si tu en as fait d’autres, pense à les saisir.`,
      action: { label: 'Séances', path: '/seances' },
    });
  }

  // Planning du dimanche
  const hasPlan = c.plans.some((p) => p.batchDay === c.nextBatch);
  const toBatch = diffDays(c.today, c.nextBatch);
  if (!hasPlan && toBatch <= 3) {
    out.push({
      id: 'planning',
      icon: '🍳',
      text: toBatch === 0 ? 'C’est dimanche : le planning du batch n’est pas fait.' : `Le planning du batch du ${fmtDay(c.nextBatch)} n’est pas fait (et donc la liste de courses).`,
      action: { label: 'Le faire', path: `/nutrition/batch?jour=${c.nextBatch}` },
    });
  }

  // Repas
  if (c.planYesterday && c.yesterdayFood.length === 0) {
    out.push({
      id: 'repas',
      icon: '🍽️',
      text: 'Rien de noté hier. Coche tes repas : c’est ce qui permet de comprendre ta prise de poids.',
      action: { label: 'Repas', path: '/nutrition' },
    });
  }

  // Sauvegarde
  const backupDays = c.lastBackup ? diffDays(toDay(new Date(c.lastBackup)), c.today) : null;
  if ((c.workouts.length > 0 || c.weights.length > 0) && (backupDays === null || backupDays >= 7)) {
    out.push({
      id: 'sauvegarde',
      icon: '💾',
      text: backupDays === null ? 'Aucune sauvegarde : tes données ne sont que sur ce téléphone.' : `Dernière sauvegarde il y a ${backupDays} jours.`,
      action: { label: 'Sauvegarder', path: '/reglages?section=sauvegarde' },
    });
  }
  return out;
}

export function AlertsCard({ alerts }: { alerts: Alert[] }) {
  if (!alerts.length) return null;
  return (
    <section class="card stack-sm">
      <span class="label">Pour un suivi précis</span>
      {alerts.map((a) => (
        <div key={a.id} class="alert-row">
          <span class="alert-icon" aria-hidden="true">
            {a.icon}
          </span>
          <span class="grow small">{a.text}</span>
          {a.action && (
            <button type="button" class="btn btn-sm" onClick={() => navigate(a.action!.path)}>
              {a.action.label}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}

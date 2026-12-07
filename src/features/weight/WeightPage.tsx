import { useEffect } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { addDays, capitalize, fmtDay, fmtDM, toDay, weekStart } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { computeTargets } from '../../core/targets';
import { Loading, Screen, Stat } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { ProgressTabs } from '../progress/ProgressTabs';
import { deleteWeight, runWeeklyCheck, undoAdjustment } from './data';
import { MIN_WEIGHINS, nextWeighDay, phaseWeeks, TARGET_GAIN, VERDICT_LABEL, weekStats } from './logic';
import { WeighInCard } from './WeighInCard';
import { WeightChart } from './WeightChart';
import { CalendarReminders } from './CalendarReminders';

const DAY_NAMES = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

export function WeightPage() {
  const p = useProfile();
  const entries = useLive(() => db.weights.orderBy('day').toArray(), []);
  const adjustments = useLive(() => db.adjustments.orderBy('week').toArray(), []);
  const food = useLive(() => db.foodLog.where('day').between(addDays(toDay(), -7), addDays(toDay(), -1), true, true).toArray(), []);
  const today = toDay();

  useEffect(() => {
    void runWeeklyCheck();
  }, []);

  if (!p || !entries || !adjustments || !food) {
    return (
      <Screen title="Progrès">
        <ProgressTabs active="/progres/poids" />
        <Loading />
      </Screen>
    );
  }

  const t = computeTargets(p);
  const thisWeek = weekStats(entries, weekStart(today));
  const lastWeek = weekStats(entries, addDays(weekStart(today), -7));
  const { baseline } = phaseWeeks(p);
  const base = weekStats(entries, baseline);
  const latest = entries[entries.length - 1];
  const since = base.avg !== null && thisWeek.avg !== null && weekStart(today) > baseline ? thisWeek.avg - base.avg : null;
  const next = nextWeighDay(p, today);
  const activeAdj = adjustments.filter((a) => a.delta !== 0 && !a.undone);
  const lastAdj = activeAdj[activeAdj.length - 1];
  const loggedDays = new Set(food.map((f) => f.day)).size;
  const avgFood = loggedDays ? Math.round(food.reduce((s, f) => s + f.kcal, 0) / loggedDays) : null;

  // semaines à afficher : départ → semaine en cours
  const { weeks } = phaseWeeks(p);
  const shownWeeks = [baseline, ...weeks].filter((w) => w <= today).reverse();

  return (
    <Screen title="Progrès" sub="Poids et objectif calorique">
      <ProgressTabs active="/progres/poids" />

      <WeighInCard p={p} entries={entries} />

      <section class="card stack-sm">
        <div class="grid3">
          <Stat value={thisWeek.avg !== null ? `${fmtNum(thisWeek.avg, 1)}` : '—'} label={`moy. semaine (${thisWeek.count}/${MIN_WEIGHINS} pesées)`} />
          <Stat value={lastWeek.avg !== null ? `${fmtNum(lastWeek.avg, 1)}` : '—'} label="moy. semaine dernière" />
          <Stat value={since !== null ? `${since >= 0 ? '+' : '−'}${fmtNum(Math.abs(since), 1)}` : '—'} label="kg depuis le départ" />
        </div>
        <div class="muted small">
          Objectif actuel : <b>{fmtNum(t.kcal, 0)} kcal/jour</b>
          {p.kcalAdjust !== 0 ? ` (dont ${p.kcalAdjust > 0 ? '+' : ''}${p.kcalAdjust} kcal d’ajustements)` : ''}.
          {next ? ` Prochaine pesée : ${fmtDay(next)} matin.` : ''}
        </div>
        {avgFood !== null && (
          <div class="muted small">
            Tes repas notés ces 7 derniers jours : ≈ {fmtNum(avgFood, 0)} kcal/jour sur {loggedDays} jour{loggedDays > 1 ? 's' : ''} notés.
            {avgFood < t.kcal - 250 && loggedDays >= 4 ? ' C’est en dessous de ton objectif : avant tout, mange tout ton plan.' : ''}
          </div>
        )}
      </section>

      <section class="card stack-sm">
        <h2>Ta courbe</h2>
        <WeightChart entries={entries} p={p} today={today} />
        <p class="hint">
          Petits points = tes pesées · gros points = moyenne de la semaine · bande verte = le couloir visé (+{fmtNum(TARGET_GAIN.min, 2)} à +
          {fmtNum(TARGET_GAIN.max, 2)} kg par semaine, soit 1 à 1,5 kg par mois).
        </p>
      </section>

      {lastAdj && !lastAdj.undone && (
        <section class="card stack-sm">
          <span class="label">Dernier ajustement · semaine du {fmtDM(lastAdj.week)}</span>
          <b>
            {VERDICT_LABEL[lastAdj.verdict].icon} {VERDICT_LABEL[lastAdj.verdict].label}
          </b>
          <p class="small">{lastAdj.text}</p>
          <button
            type="button"
            class="btn btn-sm"
            onClick={async () => {
              if (!confirm('Annuler cet ajustement et revenir à l’objectif d’avant ?')) return;
              await undoAdjustment(lastAdj.id!);
              toast('Ajustement annulé');
            }}
          >
            Annuler cet ajustement
          </button>
        </section>
      )}

      <h2 class="section-title">Semaine par semaine</h2>
      <section class="card list">
        {shownWeeks.map((w) => {
          const s = weekStats(entries, w);
          const a = adjustments.find((x) => x.week === w);
          const current = w === weekStart(today);
          return (
            <div key={w} class="week-row">
              <div class="row between">
                <b>
                  {w === baseline ? 'Départ' : `Semaine du ${fmtDM(w)}`}
                  {current ? ' (en cours)' : ''}
                </b>
                <span class="muted small">
                  {s.avg !== null ? `${fmtNum(s.avg, 1)} kg` : '—'} · {s.count} pesée{s.count > 1 ? 's' : ''}
                </span>
              </div>
              {a ? (
                <div class={`small ${a.undone ? 'muted strike' : ''}`}>
                  {VERDICT_LABEL[a.verdict].icon} {a.text}
                  {a.undone ? ' (annulé)' : ''}
                </div>
              ) : (
                <div class="muted small">
                  {current ? `Bilan lundi prochain. Vise ${MIN_WEIGHINS} à 4 pesées.` : 'Bilan à la prochaine ouverture.'}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <section class="card stack-sm">
        <h2>Comment ça marche</h2>
        <ul class="ticks small">
          <li>
            Pèse-toi <b>le matin à jeun</b>, après les toilettes, 3 à 4 fois par semaine ({p.weighDays.map((d) => DAY_NAMES[d]).join(', ')}). Le poids
            bouge de ±1 kg d’un jour à l’autre (eau, sel, glucides) : seule la moyenne de la semaine compte.
          </li>
          <li>Chaque lundi, l’appli fait le bilan de la semaine passée et met à jour ton poids de référence.</li>
          <li>La 1re semaine est ignorée : la créatine et les glucides font garder de l’eau.</li>
          <li>Moins de +0,2 kg en 2 semaines → +150 kcal (+200 si tu perds). Plus de +0,5 kg en une semaine → −150 kcal.</li>
          <li>Après une hausse, on attend 2 semaines avant de juger à nouveau. Tu peux toujours annuler un ajustement.</li>
        </ul>
      </section>

      <CalendarReminders only="pesee" />

      {entries.length > 0 && (
        <section class="card stack-sm">
          <h2>Dernières pesées</h2>
          <div class="list">
            {[...entries]
              .reverse()
              .slice(0, 14)
              .map((e) => (
                <div key={e.id} class="list-item static">
                  <div class="grow">{capitalize(fmtDay(e.day))}</div>
                  <b>{fmtNum(e.kg, 1)} kg</b>
                  <button
                    type="button"
                    class="icon-btn del"
                    aria-label={`Supprimer la pesée du ${fmtDay(e.day)}`}
                    onClick={() => confirm('Supprimer cette pesée ?') && deleteWeight(e.id!)}
                  >
                    ×
                  </button>
                </div>
              ))}
          </div>
          {latest && <span class="hint">Dernière : {fmtDay(latest.day)}.</span>}
        </section>
      )}
    </Screen>
  );
}

import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import type { Exercise, Muscle, Workout } from '../../db/types';
import { useLive } from '../../core/useLive';
import { relDay } from '../../core/dates';
import { normalizeSearch } from '../../core/format';
import { goBack, navigate } from '../../core/router';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { addExerciseToWorkout } from './data';
import { EQUIPMENT_LABEL, MUSCLES } from './muscles';
import { doneSets, fmtLoad } from './stats';
import { Thumb } from './Thumb';

/** Dernière perf de chaque exercice : « 60 kg × 8 · hier ». */
function lastPerformances(done: Workout[], exMap: Map<number, Exercise>): Map<number, string> {
  const out = new Map<number, string>();
  const sorted = [...done].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  for (const w of sorted) {
    for (const e of w.entries) {
      const ex = exMap.get(e.exerciseId);
      const ds = doneSets(e.sets);
      if (!ex || !ds.length) continue;
      const top = Math.max(...ds.map((s) => s.load));
      const reps = Math.max(...ds.filter((s) => s.load === top).map((s) => s.reps));
      const txt = ex.kind === 'pdc' ? `${reps} reps` : `${fmtLoad(ex.kind, top)} × ${reps}`;
      out.set(ex.id!, `${txt} · ${relDay(w.day)}`);
    }
  }
  return out;
}

function ExerciseList({ onPick, createHref }: { onPick: (ex: Exercise) => void; createHref: string }) {
  const exercises = useLive(() => db.exercises.toArray(), []);
  const done = useLive(() => db.workouts.where('status').equals('done').toArray(), []);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'all'>('all');
  const [showHidden, setShowHidden] = useState(false);

  if (!exercises || !done) return <Loading />;
  const exMap = new Map(exercises.map((e) => [e.id!, e]));
  const lastMap = lastPerformances(done, exMap);
  const nq = normalizeSearch(q.trim());
  const hiddenCount = exercises.filter((e) => e.archived).length;
  const list = exercises.filter(
    (e) =>
      (showHidden || !e.archived) &&
      (muscle === 'all' || e.muscle === muscle) &&
      (!nq || normalizeSearch(e.name).includes(nq)),
  );
  const groups = MUSCLES.map((m) => ({
    m,
    items: list
      .filter((e) => e.muscle === m.id)
      .sort((a, b) => Number(lastMap.has(b.id!)) - Number(lastMap.has(a.id!)) || a.name.localeCompare(b.name, 'fr')),
  })).filter((g) => g.items.length);

  return (
    <>
      <input
        class="input"
        type="search"
        placeholder="Rechercher un exercice…"
        value={q}
        onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)}
      />
      <div class="chips scroll-x">
        <button type="button" class={`chip ${muscle === 'all' ? 'on' : ''}`} onClick={() => setMuscle('all')}>
          Tous
        </button>
        {MUSCLES.map((m) => (
          <button key={m.id} type="button" class={`chip ${muscle === m.id ? 'on' : ''}`} onClick={() => setMuscle(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <button type="button" class="btn btn-block" onClick={() => navigate(createHref)}>
        + Créer un exercice (avec photo de la machine)
      </button>
      {groups.length === 0 && <div class="card muted">Aucun exercice trouvé.</div>}
      {groups.map(({ m, items }) => (
        <section key={m.id} class="stack-sm">
          <div class="week-title" style={{ color: m.color }}>
            {m.label}
          </div>
          <div class="card list">
            {items.map((ex) => (
              <button key={ex.id} type="button" class="list-item" onClick={() => onPick(ex)}>
                <Thumb ex={ex} />
                <div class="grow">
                  <div class="li-title">
                    {ex.name}
                    {ex.archived ? <span class="pill">masqué</span> : null}
                  </div>
                  <div class="muted small">
                    {EQUIPMENT_LABEL[ex.equipment]}
                    {lastMap.has(ex.id!) ? ` · ${lastMap.get(ex.id!)}` : ''}
                  </div>
                </div>
                <span class="chev">›</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {hiddenCount > 0 && (
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setShowHidden(!showHidden)}>
          {showHidden ? 'Cacher' : 'Afficher'} les exercices masqués ({hiddenCount})
        </button>
      )}
    </>
  );
}

export function ExerciseLibraryPage() {
  return (
    <Screen title="Exercices" back="/seances">
      <ExerciseList onPick={(ex) => navigate(`/exercice/${ex.id}`)} createHref="/exercice/nouveau" />
    </Screen>
  );
}

export function ExercisePickerPage({ workoutId }: { workoutId: number }) {
  return (
    <Screen title="Ajouter un exercice" back={`/seance/${workoutId}`}>
      <ExerciseList
        onPick={async (ex) => {
          await addExerciseToWorkout(workoutId, ex.id!);
          toast(`${ex.name} ajouté`);
          goBack(`/seance/${workoutId}`);
        }}
        createHref={`/exercice/nouveau?seance=${workoutId}`}
      />
    </Screen>
  );
}

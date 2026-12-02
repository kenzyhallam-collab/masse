import { useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { fmtDay, fmtDM } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { LineChart } from '../../ui/LineChart';
import { PhotoButton } from '../../ui/PhotoButton';
import { Loading, Screen, Stat } from '../../ui/Screen';
import { Segmented } from '../../ui/controls';
import { toast } from '../../ui/toast';
import { setExercisePhoto } from './data';
import { EQUIPMENT_LABEL, KIND_LABEL, MUSCLE } from './muscles';
import { adviceFor, fmtLoad, formatSets, historyFor, recordFlags } from './stats';

type Metric = 'e1rm' | 'load' | 'volume' | 'reps' | 'total';

export function ExerciseDetailPage({ id }: { id: number }) {
  const ex = useLive(() => db.exercises.get(id).then((x) => x ?? null), [id]);
  const photoId = ex?.photoId;
  const photo = useLive(async () => (photoId ? ((await db.photos.get(photoId)) ?? null) : null), [photoId]);
  const done = useLive(() => db.workouts.where('status').equals('done').toArray(), []);
  const p = useProfile();
  const [metric, setMetric] = useState<Metric | null>(null);
  const [notes, setNotes] = useState<string | null>(null);

  if (ex === undefined || !done || !p) {
    return (
      <Screen title="Exercice" back="/exercices">
        <Loading />
      </Screen>
    );
  }
  if (ex === null) {
    return (
      <Screen title="Exercice" back="/exercices">
        <div class="card">Cet exercice n'existe plus.</div>
      </Screen>
    );
  }

  const hist = historyFor(ex, done, p.weightKg);
  const advice = adviceFor(ex, hist);
  const isPdc = ex.kind === 'pdc';
  const m: Metric = metric ?? (isPdc ? 'reps' : 'e1rm');
  const values = hist.map((h) =>
    m === 'e1rm' ? h.bestE1rm : m === 'load' ? h.topLoad : m === 'volume' ? h.volume : m === 'reps' ? h.maxReps : h.totalReps,
  );
  const points = hist.map((h, i) => ({ label: fmtDM(h.day), v: Math.round(values[i] * 10) / 10 }));
  const unit = m === 'reps' || m === 'total' ? 'reps' : 'kg';

  const bestE1rm = Math.max(0, ...hist.map((h) => h.bestE1rm));
  const bestLoad = Math.max(0, ...hist.map((h) => h.topLoad));
  const bestVolume = Math.max(0, ...hist.map((h) => h.volume));
  const bestReps = Math.max(0, ...hist.map((h) => h.maxReps));

  const saveNotes = async () => {
    if (notes === null || notes === (ex.notes ?? '')) return;
    await db.exercises.update(id, { notes });
    toast('Note enregistrée');
  };

  return (
    <Screen
      title={ex.name}
      back="/exercices"
      sub={`${MUSCLE[ex.muscle].label} · ${EQUIPMENT_LABEL[ex.equipment]}`}
      actions={
        <button type="button" class="btn btn-sm" onClick={() => navigate(`/exercice/${id}/modifier`)}>
          Modifier
        </button>
      }
    >
      <section class="card stack">
        {photo?.dataUrl ? (
          <img class="photo-full" src={photo.dataUrl} alt={`Photo : ${ex.name}`} />
        ) : (
          <div class="photo-empty">Pas encore de photo. Prends la machine en photo pour la reconnaître à la salle.</div>
        )}
        <PhotoButton
          label={photo ? 'Reprendre la photo' : 'Photographier la machine'}
          onPhoto={async ({ full, thumb }) => {
            await setExercisePhoto(id, full, thumb);
            toast('Photo enregistrée 📸');
          }}
        />
        <textarea
          class="input"
          rows={3}
          placeholder="Réglages de la machine, astuces… (ex : siège cran 4)"
          value={notes ?? ex.notes ?? ''}
          onInput={(e) => setNotes((e.currentTarget as HTMLTextAreaElement).value)}
          onBlur={saveNotes}
        />
      </section>

      {advice.map((a, i) => (
        <div key={i} class={`advice advice-${a.tone}`}>
          {a.text}
        </div>
      ))}

      <section class="card stack">
        <div class="grid3">
          {isPdc ? (
            <>
              <Stat value={bestReps || '—'} label="Reps max" />
              <Stat value={hist.length} label="Séances" />
              <Stat value={hist.length ? Math.max(...hist.map((h) => h.totalReps)) : '—'} label="Total max" />
            </>
          ) : (
            <>
              <Stat value={bestE1rm ? `${fmtNum(bestE1rm, 1)}` : '—'} label="1RM estimé (kg)" />
              <Stat value={hist.length ? fmtLoad(ex.kind, bestLoad).replace(' de lest', '') : '—'} label={ex.kind === 'lest' ? 'Lest max' : 'Charge max'} />
              <Stat value={bestVolume ? `${fmtNum(bestVolume, 0)}` : '—'} label="Volume max (kg)" />
            </>
          )}
        </div>
        {isPdc ? (
          <Segmented
            options={[
              { value: 'reps', label: 'Reps max' },
              { value: 'total', label: 'Total reps' },
            ]}
            value={m}
            onChange={setMetric}
          />
        ) : (
          <Segmented
            options={[
              { value: 'e1rm', label: '1RM estimé' },
              { value: 'load', label: ex.kind === 'lest' ? 'Lest' : 'Charge' },
              { value: 'volume', label: 'Volume' },
            ]}
            value={m}
            onChange={setMetric}
          />
        )}
        <LineChart points={points} unit={unit} />
        {ex.kind === 'lest' && !isPdc && m !== 'load' && (
          <div class="hint">Pour les exercices lestés, le 1RM et le volume comptent ton poids de corps + le lest.</div>
        )}
        {!isPdc && m === 'e1rm' && <div class="hint">1RM estimé avec la formule d'Epley : charge × (1 + reps / 30).</div>}
      </section>

      <h2 class="section-title">Historique</h2>
      {hist.length === 0 && <div class="card muted">Aucune séance avec cet exercice pour l'instant.</div>}
      {hist.length > 0 && (
        <div class="card list">
          {[...hist].reverse().map((h) => {
            const idx = hist.indexOf(h);
            const before = hist.slice(0, idx);
            const rec = recordFlags(ex, h.sets.map((s) => ({ ...s, done: true })), before, h.bw).some(Boolean);
            return (
              <button key={h.workoutId} type="button" class="list-item" onClick={() => navigate(`/seance/${h.workoutId}`)}>
                <div class="grow">
                  <div class="li-title">
                    {fmtDay(h.day)} {rec ? '🏆' : ''}
                  </div>
                  <div class="muted small">{formatSets(ex.kind, h.sets)}</div>
                </div>
                {!isPdc && <span class="muted small">1RM {fmtNum(h.bestE1rm, 0)}</span>}
                <span class="chev">›</span>
              </button>
            );
          })}
        </div>
      )}
      <p class="hint">Type : {KIND_LABEL[ex.kind]} · Objectif {ex.targetReps} reps · Palier {fmtNum(ex.increment, 2)} kg</p>
    </Screen>
  );
}

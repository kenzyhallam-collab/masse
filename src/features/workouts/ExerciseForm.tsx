import { useEffect, useState } from 'preact/hooks';
import { db } from '../../db/db';
import type { Equipment, ExerciseKind, Muscle } from '../../db/types';
import { useLive } from '../../core/useLive';
import { goBack, navigate } from '../../core/router';
import { Field, NumInput, Segmented, Stepper } from '../../ui/controls';
import { PhotoButton } from '../../ui/PhotoButton';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { addExerciseToWorkout, createExercise, deleteExercise, type ExerciseDraft, exerciseUsage, setExercisePhoto } from './data';
import { EQUIPMENT_LABEL, KIND_LABEL, MUSCLES } from './muscles';

const EMPTY: ExerciseDraft = {
  name: '',
  muscle: 'pecs',
  kind: 'charge',
  equipment: 'machine',
  targetReps: 10,
  increment: 2.5,
  notes: '',
};

export function ExerciseFormPage({ id, workoutId }: { id?: number; workoutId?: number }) {
  const existing = useLive(async () => (id ? ((await db.exercises.get(id)) ?? null) : null), [id]);
  const usage = useLive(async () => (id ? await exerciseUsage(id) : 0), [id]);
  const [d, setD] = useState<ExerciseDraft | null>(null);
  const [photo, setPhoto] = useState<{ full: string; thumb: string } | null>(null);

  useEffect(() => {
    if (existing === undefined || d) return;
    setD(
      existing
        ? {
            name: existing.name,
            muscle: existing.muscle,
            kind: existing.kind,
            equipment: existing.equipment,
            targetReps: existing.targetReps,
            increment: existing.increment || 2.5,
            notes: existing.notes ?? '',
          }
        : EMPTY,
    );
  }, [existing]);

  const back = id ? `/exercice/${id}` : workoutId ? `/seance/${workoutId}` : '/exercices';
  if (!d || usage === undefined) {
    return (
      <Screen title="Exercice" back={back}>
        <Loading />
      </Screen>
    );
  }
  const set = (patch: Partial<ExerciseDraft>) => setD({ ...d, ...patch });

  const save = async () => {
    const name = d.name.trim();
    if (!name) {
      toast("Donne un nom à l'exercice");
      return;
    }
    const data: ExerciseDraft = {
      name,
      muscle: d.muscle,
      kind: d.kind,
      equipment: d.equipment,
      targetReps: d.targetReps,
      increment: d.kind === 'pdc' ? 0 : d.increment,
      notes: d.notes ?? '',
    };
    let exId = id;
    if (id) await db.exercises.update(id, data);
    else exId = await createExercise(data);
    if (photo && exId) await setExercisePhoto(exId, photo.full, photo.thumb);
    toast('Exercice enregistré ✓');
    if (!id && workoutId && exId) {
      await addExerciseToWorkout(workoutId, exId);
      navigate(`/seance/${workoutId}`, { replace: true });
    } else if (!id && exId) {
      navigate(`/exercice/${exId}`, { replace: true });
    } else {
      goBack(back);
    }
  };

  const hide = async (archived: boolean) => {
    if (!id) return;
    await db.exercises.update(id, { archived });
    toast(archived ? 'Exercice masqué des listes' : 'Exercice de nouveau visible');
    if (archived) navigate('/exercices', { replace: true });
  };

  const remove = async () => {
    if (!id || !confirm('Supprimer définitivement cet exercice ?')) return;
    await deleteExercise(id);
    toast('Exercice supprimé');
    navigate('/exercices', { replace: true });
  };

  return (
    <Screen title={id ? "Modifier l'exercice" : 'Nouvel exercice'} back={back}>
      <section class="card stack">
        <Field label="Nom">
          <input
            class="input"
            value={d.name}
            placeholder="ex : Presse pectoraux Technogym"
            onInput={(e) => set({ name: (e.currentTarget as HTMLInputElement).value })}
          />
        </Field>
        {!id && (
          <Field label="Photo de la machine" hint="Pour la reconnaître du premier coup d'œil dans la liste.">
            {photo && <img class="photo-full" src={photo.full} alt="" />}
            <PhotoButton label={photo ? 'Reprendre la photo' : 'Photographier la machine'} onPhoto={setPhoto} />
          </Field>
        )}
        <Field label="Groupe musculaire">
          <div class="chips">
            {MUSCLES.map((m) => (
              <button
                key={m.id}
                type="button"
                class={`chip ${d.muscle === m.id ? 'on' : ''}`}
                onClick={() => set({ muscle: m.id as Muscle })}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Type">
          <div class="stack-sm">
            {(Object.keys(KIND_LABEL) as ExerciseKind[]).map((k) => (
              <label key={k} class="radio-row">
                <input type="radio" name="kind" checked={d.kind === k} onChange={() => set({ kind: k })} />
                <span>{KIND_LABEL[k]}</span>
              </label>
            ))}
          </div>
        </Field>
        <Field label="Matériel">
          <div class="chips">
            {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((k) => (
              <button key={k} type="button" class={`chip ${d.equipment === k ? 'on' : ''}`} onClick={() => set({ equipment: k })}>
                {EQUIPMENT_LABEL[k]}
              </button>
            ))}
          </div>
        </Field>
        <div class="grid2">
          <Field label="Reps visées / série">
            <Stepper value={d.targetReps} min={1} max={30} onChange={(targetReps) => set({ targetReps })} />
          </Field>
          {d.kind !== 'pdc' && (
            <Field label="Palier (kg)">
              <NumInput value={d.increment} onCommit={(v) => v !== null && v >= 0 && v <= 20 && set({ increment: v })} />
            </Field>
          )}
        </div>
        {d.kind !== 'pdc' && (
          <Segmented
            options={[1, 1.25, 2, 2.5, 5].map((v) => ({ value: v, label: String(v).replace('.', ',') }))}
            value={d.increment}
            onChange={(increment) => set({ increment })}
          />
        )}
        <Field label="Notes / réglages">
          <textarea
            class="input"
            rows={2}
            value={d.notes ?? ''}
            placeholder="ex : siège cran 4, dossier incliné"
            onInput={(e) => set({ notes: (e.currentTarget as HTMLTextAreaElement).value })}
          />
        </Field>
        <button type="button" class="btn btn-primary btn-block" onClick={save}>
          Enregistrer
        </button>
      </section>

      {id && existing && (
        <section class="card stack">
          {existing.archived ? (
            <button type="button" class="btn" onClick={() => hide(false)}>
              Afficher de nouveau dans les listes
            </button>
          ) : (
            <button type="button" class="btn" onClick={() => hide(true)}>
              Masquer cet exercice
            </button>
          )}
          {existing.custom && usage === 0 && (
            <button type="button" class="btn btn-danger" onClick={remove}>
              Supprimer définitivement
            </button>
          )}
          {usage > 0 && <p class="hint">Utilisé dans {usage} séance(s) : on peut le masquer mais pas le supprimer.</p>}
        </section>
      )}
    </Screen>
  );
}

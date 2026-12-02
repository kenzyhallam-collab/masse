import { db } from '../../db/db';
import { getProfile } from '../../db/profile';
import type { Exercise, ExerciseKind, SetRow, Workout } from '../../db/types';
import { toDay } from '../../core/dates';
import { uid } from '../../core/format';
import { historyFor, suggestSets } from './stats';

const unique = (a: number[]) => [...new Set(a)];

export async function currentBodyweight(): Promise<number> {
  const last = await db.weights.orderBy('day').last();
  return last?.kg ?? (await getProfile()).weightKg;
}

export function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.where('status').equals('active').first();
}

export function doneWorkouts(): Promise<Workout[]> {
  return db.workouts.where('status').equals('done').toArray();
}

/** Démarre une séance. Avec un modèle : reprend les exercices de la dernière séance du même type. */
export async function startWorkout(templateId?: number): Promise<number> {
  const active = await getActiveWorkout();
  if (active?.id) return active.id;
  const bw = await currentBodyweight();
  const tpl = templateId ? await db.templates.get(templateId) : undefined;
  const done = await doneWorkouts();
  let ids: number[] = [];
  if (tpl) {
    const prev = done
      .filter((w) => w.templateId === tpl.id)
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
      .at(-1);
    ids = prev ? unique(prev.entries.map((e) => e.exerciseId)) : tpl.exerciseIds;
  }
  const exs = (await db.exercises.bulkGet(ids)).filter((e): e is Exercise => !!e && !e.archived);
  const entries = exs.map((ex) => ({
    uid: uid(),
    exerciseId: ex.id!,
    sets: suggestSets(ex, historyFor(ex, done, bw)),
  }));
  const now = new Date();
  return db.workouts.add({
    day: toDay(now),
    startedAt: now.toISOString(),
    status: 'active',
    title: tpl?.name ?? 'Séance libre',
    templateId: tpl?.id,
    entries,
    exerciseIds: entries.map((e) => e.exerciseId),
    bodyweight: bw,
  });
}

async function mutate(id: number, fn: (w: Workout) => void): Promise<Workout | undefined> {
  return db.transaction('rw', db.workouts, async () => {
    const w = await db.workouts.get(id);
    if (!w) return undefined;
    fn(w);
    w.exerciseIds = unique(w.entries.map((e) => e.exerciseId));
    await db.workouts.put(w);
    return w;
  });
}

export async function addExerciseToWorkout(id: number, exId: number): Promise<void> {
  const [ex, w, done] = await Promise.all([db.exercises.get(exId), db.workouts.get(id), doneWorkouts()]);
  if (!ex || !w) return;
  const bw = w.bodyweight ?? (await currentBodyweight());
  const sets = suggestSets(ex, historyFor(ex, done, bw, w.startedAt));
  await mutate(id, (x) => {
    x.entries.push({ uid: uid(), exerciseId: exId, sets });
  });
}

export const removeEntry = (id: number, ei: number) =>
  mutate(id, (w) => {
    w.entries.splice(ei, 1);
  });

export const moveEntry = (id: number, ei: number, dir: -1 | 1) =>
  mutate(id, (w) => {
    const j = ei + dir;
    if (j < 0 || j >= w.entries.length) return;
    [w.entries[ei], w.entries[j]] = [w.entries[j], w.entries[ei]];
  });

export const updateSet = (id: number, ei: number, si: number, patch: Partial<SetRow>) =>
  mutate(id, (w) => {
    const s = w.entries[ei]?.sets[si];
    if (s) Object.assign(s, patch);
  });

export const addSet = (id: number, ei: number) =>
  mutate(id, (w) => {
    const e = w.entries[ei];
    if (!e) return;
    const last = e.sets.at(-1);
    e.sets.push({ load: last?.load ?? null, reps: last?.reps ?? null, done: false });
  });

export const removeSet = (id: number, ei: number, si: number) =>
  mutate(id, (w) => {
    w.entries[ei]?.sets.splice(si, 1);
  });

/** Valide / dévalide une série. Lit la base à jour (la saisie vient peut-être juste d'être enregistrée). */
export async function toggleSet(
  id: number,
  ei: number,
  si: number,
  kind: ExerciseKind,
): Promise<{ error?: string; workout?: Workout }> {
  let error: string | undefined;
  const workout = await mutate(id, (w) => {
    const s = w.entries[ei]?.sets[si];
    if (!s) return;
    if (s.done) {
      s.done = false;
      return;
    }
    if (!s.reps || s.reps <= 0) {
      error = 'Indique le nombre de reps';
      return;
    }
    if (kind === 'charge' && s.load == null) {
      error = 'Indique la charge';
      return;
    }
    if (s.load == null) s.load = 0;
    s.done = true;
    w.lastSetAt = new Date().toISOString();
    // Recopie la charge dans les séries suivantes encore vides : on tape la charge une fois, puis ✓ ✓ ✓.
    for (const next of w.entries[ei].sets.slice(si + 1)) {
      if (!next.done && next.load == null) next.load = s.load;
    }
  });
  return { error, workout };
}

/** Saisie rapide : remplace les séries non validées par celles comprises dans le texte. */
export const applyParsedSets = (id: number, ei: number, rows: SetRow[]) =>
  mutate(id, (w) => {
    const e = w.entries[ei];
    if (!e) return;
    e.sets = [...e.sets.filter((s) => s.done), ...rows];
    w.lastSetAt = new Date().toISOString();
  });

/** Termine la séance : garde seulement les séries validées. Supprime la séance si elle est vide. */
export async function finishWorkout(id: number): Promise<'done' | 'deleted'> {
  const w = await mutate(id, (x) => {
    x.entries = x.entries
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done && (s.reps ?? 0) > 0) }))
      .filter((e) => e.sets.length > 0);
    x.status = 'done';
    x.endedAt = new Date().toISOString();
  });
  if (w && w.entries.length === 0) {
    await db.workouts.delete(id);
    return 'deleted';
  }
  return 'done';
}

export const deleteWorkout = (id: number) => db.workouts.delete(id);

export const reopenWorkout = (id: number) =>
  mutate(id, (w) => {
    w.status = 'active';
    w.endedAt = undefined;
  });

// ---------- Exercices ----------

export type ExerciseDraft = Pick<
  Exercise,
  'name' | 'muscle' | 'kind' | 'equipment' | 'targetReps' | 'increment' | 'notes'
>;

export function createExercise(d: ExerciseDraft): Promise<number> {
  return db.exercises.add({ ...d, slug: `perso-${uid()}`, custom: true, createdAt: new Date().toISOString() });
}

export async function setExercisePhoto(exId: number, full: string, thumb: string): Promise<void> {
  await db.transaction('rw', db.exercises, db.photos, async () => {
    const ex = await db.exercises.get(exId);
    if (!ex) return;
    if (ex.photoId) await db.photos.delete(ex.photoId);
    const photoId = await db.photos.add({ kind: 'exercise', refId: exId, dataUrl: full, createdAt: new Date().toISOString() });
    await db.exercises.update(exId, { photoId, thumb });
  });
}

export function exerciseUsage(exId: number): Promise<number> {
  return db.workouts.where('exerciseIds').equals(exId).count();
}

export async function deleteExercise(exId: number): Promise<void> {
  await db.transaction('rw', db.exercises, db.photos, async () => {
    const ex = await db.exercises.get(exId);
    if (ex?.photoId) await db.photos.delete(ex.photoId);
    await db.exercises.delete(exId);
  });
}

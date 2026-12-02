import { db, getMeta, setMeta } from './db';
import { DEFAULT_PROFILE } from './profile';
import { SEED_EXERCISES, SEED_TEMPLATES, SEED_VERSION } from '../features/workouts/exercises-seed';

/** Remplit la base au premier lancement (et ajoute les nouveautés des futures versions). */
export async function ensureSeed(): Promise<void> {
  if (!(await db.profile.get('me'))) await db.profile.put(DEFAULT_PROFILE);
  const version = (await getMeta<number>('seedVersion')) ?? 0;
  if (version >= SEED_VERSION) return;

  await db.transaction('rw', db.exercises, db.templates, db.meta, async () => {
    const now = new Date().toISOString();
    const existing = new Set((await db.exercises.toArray()).map((e) => e.slug));
    const toAdd = SEED_EXERCISES.filter((s) => !existing.has(s.slug)).map((s) => ({
      ...s,
      custom: false,
      createdAt: now,
    }));
    if (toAdd.length) await db.exercises.bulkAdd(toAdd);

    const bySlug = new Map((await db.exercises.toArray()).map((e) => [e.slug, e.id!]));
    const tplExisting = new Set((await db.templates.toArray()).map((t) => t.slug));
    for (const [order, t] of SEED_TEMPLATES.entries()) {
      if (tplExisting.has(t.slug)) continue;
      await db.templates.add({
        slug: t.slug,
        name: t.name,
        order,
        exerciseIds: t.exercises.map((s) => bySlug.get(s)).filter((id): id is number => id !== undefined),
      });
    }
    await setMeta('seedVersion', SEED_VERSION);
  });
}

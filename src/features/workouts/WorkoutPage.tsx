import { useEffect, useState } from 'preact/hooks';
import { db } from '../../db/db';
import { useProfile } from '../../db/profile';
import type { Exercise, SetRow, Workout } from '../../db/types';
import { useLive } from '../../core/useLive';
import { capitalize, fmtClock, fmtDayLong, fmtDuration, relDay } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { navigate } from '../../core/router';
import { NumInput } from '../../ui/controls';
import { Loading, Screen, Stat } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import {
  addSet,
  applyParsedSets,
  deleteWorkout,
  finishWorkout,
  moveEntry,
  removeEntry,
  removeSet,
  reopenWorkout,
  toggleSet,
  updateSet,
} from './data';
import { parseSetsText } from './parse';
import {
  adviceFor,
  doneSets,
  effLoad,
  type ExSession,
  formatSets,
  historyFor,
  recordFlags,
  recordMessage,
} from './stats';
import { Thumb } from './Thumb';

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function LiveClock({ start, lastSet }: { start: string; lastSet?: string }) {
  const now = useNow(1000);
  return (
    <span>
      ⏱ {fmtClock(now - Date.parse(start))}
      {lastSet ? (
        <>
          {' '}
          · repos <b class="rest">{fmtClock(now - Date.parse(lastSet))}</b>
        </>
      ) : null}
    </span>
  );
}

export function WorkoutPage({ id }: { id: number }) {
  const w = useLive(() => db.workouts.get(id).then((x) => x ?? null), [id]);
  const exercises = useLive(() => db.exercises.toArray(), []);
  const done = useLive(() => db.workouts.where('status').equals('done').toArray(), []);
  const p = useProfile();

  if (w === undefined || !exercises || !done || !p) {
    return (
      <Screen title="Séance" back="/seances">
        <Loading />
      </Screen>
    );
  }
  if (w === null) {
    return (
      <Screen title="Séance" back="/seances">
        <div class="card">Cette séance n'existe plus.</div>
      </Screen>
    );
  }

  const exMap = new Map(exercises.map((e) => [e.id!, e]));
  const bw = w.bodyweight ?? p.weightKg;
  const active = w.status === 'active';
  const others = done.filter((d) => d.id !== w.id);
  const histOf = (ex: Exercise) => historyFor(ex, others, p.weightKg, w.startedAt);
  const pending = w.entries.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);

  const finish = async () => {
    const validated = w.entries.reduce((n, e) => n + doneSets(e.sets).length, 0);
    if (validated === 0) {
      if (!confirm("Aucune série validée : la séance sera supprimée. Continuer ?")) return;
    } else if (pending > 0 && !confirm(`${pending} série(s) non validée(s) seront ignorées. Terminer la séance ?`)) {
      return;
    }
    const r = await finishWorkout(w.id!);
    if (r === 'deleted') {
      toast('Séance vide supprimée');
      navigate('/seances', { replace: true });
    } else {
      toast('Séance enregistrée 💪');
      window.scrollTo(0, 0);
    }
  };

  const remove = async () => {
    if (!confirm('Supprimer définitivement cette séance ?')) return;
    await deleteWorkout(w.id!);
    navigate('/seances', { replace: true });
  };

  return (
    <Screen
      title={w.title}
      back="/seances"
      sub={
        active ? (
          <LiveClock start={w.startedAt} lastSet={w.lastSetAt} />
        ) : (
          capitalize(fmtDayLong(w.day))
        )
      }
      actions={
        active ? (
          <button type="button" class="btn btn-sm btn-ok" onClick={finish}>
            Terminer
          </button>
        ) : null
      }
    >
      {!active && <Summary w={w} exMap={exMap} histOf={histOf} bw={bw} />}

      {w.entries.length === 0 && (
        <div class="card muted">Ajoute ton premier exercice pour commencer.</div>
      )}

      {w.entries.map((entry, ei) => {
        const ex = exMap.get(entry.exerciseId);
        if (!ex) return null;
        return <EntryCard key={entry.uid} w={w} ei={ei} ex={ex} hist={histOf(ex)} bw={bw} active={active} />;
      })}

      <button type="button" class="btn btn-block" onClick={() => navigate(`/seance/${w.id}/ajouter`)}>
        + Ajouter un exercice
      </button>

      {active ? (
        <button type="button" class="btn btn-ok btn-block btn-lg" onClick={finish}>
          Terminer la séance
        </button>
      ) : (
        <div class="row wrap">
          <button type="button" class="btn btn-sm" onClick={() => reopenWorkout(w.id!)}>
            Rouvrir la séance
          </button>
          <button type="button" class="btn btn-sm btn-danger" onClick={remove}>
            Supprimer
          </button>
        </div>
      )}
    </Screen>
  );
}

function Summary({
  w,
  exMap,
  histOf,
  bw,
}: {
  w: Workout;
  exMap: Map<number, Exercise>;
  histOf: (ex: Exercise) => ExSession[];
  bw: number;
}) {
  let sets = 0;
  let volume = 0;
  const records: string[] = [];
  for (const e of w.entries) {
    const ex = exMap.get(e.exerciseId);
    if (!ex) continue;
    const ds = doneSets(e.sets);
    sets += ds.length;
    if (ex.kind !== 'pdc') for (const s of ds) volume += effLoad(ex.kind, s.load, bw) * s.reps;
    if (recordFlags(ex, e.sets, histOf(ex), bw).some(Boolean)) records.push(ex.name);
  }
  const dur = w.endedAt ? Date.parse(w.endedAt) - Date.parse(w.startedAt) : 0;
  return (
    <section class="card stack">
      <div class="grid3">
        <Stat value={fmtDuration(dur)} label="Durée" />
        <Stat value={sets} label="Séries" />
        <Stat value={volume >= 1000 ? `${fmtNum(volume / 1000, 1)} t` : `${fmtNum(volume, 0)} kg`} label="Volume" />
      </div>
      {records.length > 0 && <div class="record-line">🏆 Records : {records.join(', ')}</div>}
    </section>
  );
}

function EntryCard({
  w,
  ei,
  ex,
  hist,
  bw,
  active,
}: {
  w: Workout;
  ei: number;
  ex: Exercise;
  hist: ExSession[];
  bw: number;
  active: boolean;
}) {
  const entry = w.entries[ei];
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const flags = recordFlags(ex, entry.sets, hist, bw);
  const last = hist[hist.length - 1];
  const advice = active ? adviceFor(ex, hist) : [];

  const parsed = text.trim() ? parseSetsText(text) : null;
  const fallbackLoad = [...entry.sets].reverse().find((s) => s.load != null)?.load ?? last?.topLoad ?? null;
  const resolved = parsed?.map((s) => ({
    reps: s.reps,
    load: ex.kind === 'pdc' ? 0 : (s.load ?? fallbackLoad ?? (ex.kind === 'lest' ? 0 : null)),
  }));
  const missingLoad = !!resolved && resolved.some((s) => s.load === null);
  const loadWasGuessed = !!parsed && ex.kind !== 'pdc' && parsed.some((s) => s.load === null);

  const announce = (sets: SetRow[] | undefined, fallback?: string) => {
    if (sets) {
      const before = flags.filter(Boolean).length;
      const after = recordFlags(ex, sets, hist, bw);
      if (after.filter(Boolean).length > before) {
        toast(recordMessage(ex, sets, after, hist, bw), 4000);
        return;
      }
    }
    if (fallback) toast(fallback);
  };

  const onCheck = async (si: number) => {
    const r = await toggleSet(w.id!, ei, si, ex.kind);
    if (r.error) {
      toast(r.error);
      return;
    }
    announce(r.workout?.entries[ei]?.sets);
  };

  const apply = async () => {
    if (!resolved || missingLoad) return;
    const nw = await applyParsedSets(
      w.id!,
      ei,
      resolved.map((s) => ({ reps: s.reps, load: s.load ?? 0, done: true })),
    );
    setText('');
    announce(nw?.entries[ei]?.sets, `${resolved.length} série${resolved.length > 1 ? 's' : ''} enregistrée${resolved.length > 1 ? 's' : ''} ✓`);
  };

  return (
    <section class="card entry">
      <div class="entry-head">
        <button type="button" class="entry-link" onClick={() => navigate(`/exercice/${ex.id}`)}>
          <Thumb ex={ex} />
          <span class="grow">
            <span class="entry-name">{ex.name}</span>
            <span class="muted small block">
              {last ? `${capitalize(relDay(last.day))} : ${formatSets(ex.kind, last.sets)}` : 'Première fois'}
            </span>
          </span>
        </button>
        <button type="button" class="icon-btn" onClick={() => setMenu(!menu)} aria-label="Options de l'exercice">
          ⋯
        </button>
      </div>

      {menu && (
        <div class="entry-menu">
          <button type="button" class="btn btn-sm" disabled={ei === 0} onClick={() => (moveEntry(w.id!, ei, -1), setMenu(false))}>
            ↑ Monter
          </button>
          <button
            type="button"
            class="btn btn-sm"
            disabled={ei === w.entries.length - 1}
            onClick={() => (moveEntry(w.id!, ei, 1), setMenu(false))}
          >
            ↓ Descendre
          </button>
          <button
            type="button"
            class="btn btn-sm btn-danger"
            onClick={() => {
              if (confirm(`Retirer « ${ex.name} » de la séance ?`)) void removeEntry(w.id!, ei);
              setMenu(false);
            }}
          >
            Retirer
          </button>
        </div>
      )}

      {advice.map((a, i) => (
        <div key={i} class={`advice advice-${a.tone}`}>
          {a.text}
        </div>
      ))}

      <div class={`sets ${ex.kind === 'pdc' ? 'pdc' : ''}`}>
        <div class="set-row set-head">
          <span>#</span>
          {ex.kind !== 'pdc' && <span>{ex.kind === 'lest' ? 'Lest kg' : 'Kg'}</span>}
          <span>Reps</span>
          <span />
          <span />
        </div>
        {entry.sets.map((s, si) => (
          <div key={si} class={`set-row ${s.done ? 'done' : ''} ${flags[si] ? 'rec' : ''}`}>
            <span class="set-idx">{flags[si] ? '🏆' : si + 1}</span>
            {ex.kind !== 'pdc' && (
              <NumInput
                value={s.load}
                placeholder={ex.kind === 'lest' ? '0' : 'kg'}
                label={`Charge série ${si + 1}`}
                onCommit={(v) => void updateSet(w.id!, ei, si, { load: v })}
              />
            )}
            <NumInput
              value={s.reps}
              decimals={false}
              placeholder="reps"
              label={`Reps série ${si + 1}`}
              onCommit={(v) => void updateSet(w.id!, ei, si, { reps: v })}
            />
            <button
              type="button"
              class={`check ${s.done ? 'on' : ''}`}
              onClick={() => onCheck(si)}
              aria-label={s.done ? 'Annuler la validation' : 'Valider la série'}
            >
              ✓
            </button>
            <button type="button" class="icon-btn del" onClick={() => removeSet(w.id!, ei, si)} aria-label="Supprimer la série">
              ×
            </button>
          </div>
        ))}
      </div>

      <div class="entry-actions">
        <button type="button" class="btn btn-sm" onClick={() => addSet(w.id!, ei)}>
          + Série
        </button>
      </div>

      <div class="quick">
        <input
          class="input"
          type="text"
          value={text}
          enterKeyHint="done"
          autoComplete="off"
          autoCorrect="off"
          placeholder="Saisie rapide : 4x8 60 · ou dicte 🎙️"
          aria-label={`Saisie rapide pour ${ex.name}`}
          onInput={(e) => setText((e.currentTarget as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void apply();
            }
          }}
        />
        <button type="button" class="btn btn-primary" disabled={!resolved || missingLoad} onClick={apply}>
          OK
        </button>
      </div>
      {text.trim() !== '' && (
        <div class={`parse-preview ${resolved && !missingLoad ? '' : 'bad'}`}>
          {!resolved
            ? 'Pas compris. Exemples : « 4x8 60 » ou « 4 séries de 8 à 60 kg »'
            : missingLoad
              ? 'Précise la charge, par exemple : 4x8 60'
              : `→ ${formatSets(ex.kind, resolved as { load: number; reps: number }[])}${loadWasGuessed ? ' (charge reprise)' : ''}`}
        </div>
      )}
    </section>
  );
}

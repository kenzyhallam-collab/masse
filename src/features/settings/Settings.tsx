import { useEffect, useRef, useState } from 'preact/hooks';
import { getMeta } from '../../db/db';
import { saveProfile, useProfile } from '../../db/profile';
import { useLive } from '../../core/useLive';
import { exportBackup, readBackup, restoreBackup, wipeAll } from '../../core/backup';
import { fmtDay, toDay, relDay } from '../../core/dates';
import { fmtNum } from '../../core/format';
import { Loading, Screen } from '../../ui/Screen';
import { toast } from '../../ui/toast';
import { BodySection, FoodSection, KitchenSection, PeriodSection, TargetsCard, WeighDaysSection } from './ProfileSections';
import { CalendarReminders } from '../weight/CalendarReminders';
import { AI_STATUS } from '../../ai';

export const APP_VERSION = '0.3.0';

export function SettingsPage({ focus }: { focus?: string }) {
  const p = useProfile();
  useEffect(() => {
    if (!focus) return;
    // après le retour en haut de page fait par la navigation
    const t = setTimeout(() => document.getElementById(focus)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 500);
    return () => clearTimeout(t);
  }, [focus]);
  if (!p) {
    return (
      <Screen title="Réglages">
        <Loading />
      </Screen>
    );
  }
  const set = (patch: Parameters<typeof saveProfile>[0]) => void saveProfile(patch);
  return (
    <Screen title="Réglages">
      <BodySection p={p} set={set} />
      <TargetsCard p={p} />
      <FoodSection p={p} set={set} />
      <KitchenSection p={p} set={set} />
      <PeriodSection p={p} set={set} />
      <WeighDaysSection p={p} set={set} />
      <CalendarReminders />
      <BackupSection />
      <AISection />
      <AboutSection />
    </Screen>
  );
}

function useStorage() {
  const [info, setInfo] = useState<{ usage?: number; persisted?: boolean }>({});
  useEffect(() => {
    (async () => {
      const est = await navigator.storage?.estimate?.().catch(() => undefined);
      const persisted = await navigator.storage?.persisted?.().catch(() => undefined);
      setInfo({ usage: est?.usage, persisted });
    })();
  }, []);
  return info;
}

function BackupSection() {
  const lastBackup = useLive(() => getMeta<string>('lastBackup').then((v) => v ?? null), []);
  const storage = useStorage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    try {
      if (await exportBackup()) toast('Sauvegarde créée ✅');
    } catch (e) {
      console.error(e);
      toast("La sauvegarde n'a pas pu être créée");
    } finally {
      setBusy(false);
    }
  };
  const doImport = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const data = await readBackup(file);
      const date = data.exportedAt ? fmtDay(toDay(new Date(data.exportedAt))) : '?';
      if (!confirm(`Remplacer TOUTES les données de ce téléphone par la sauvegarde du ${date} ?`)) return;
      await restoreBackup(data);
      toast('Sauvegarde restaurée ✅');
    } catch (err) {
      toast((err as Error).message || 'Restauration impossible');
    }
  };
  const doWipe = async () => {
    if (!confirm('Effacer toutes tes données (séances, photos, profil) ? Fais une sauvegarde avant.')) return;
    if (!confirm('Dernière confirmation : tout effacer définitivement ?')) return;
    await wipeAll();
    location.reload();
  };

  return (
    <section class="card stack" id="sauvegarde">
      <h2>Sauvegarde</h2>
      <p class="hint">
        Tes données sont uniquement sur ce téléphone. Exporte une sauvegarde chaque semaine (dans Fichiers ou iCloud
        Drive) pour ne rien perdre si tu changes de téléphone.
      </p>
      <div class="row wrap">
        <span class="muted small">
          Dernière sauvegarde :{' '}
          {lastBackup === undefined ? '…' : lastBackup ? relDay(toDay(new Date(lastBackup))) : 'jamais'}
        </span>
      </div>
      <div class="grid2">
        <button type="button" class="btn btn-primary" disabled={busy} onClick={doExport}>
          Exporter
        </button>
        <button type="button" class="btn" onClick={() => fileRef.current?.click()}>
          Importer
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" class="visually-hidden" onChange={doImport} />
      <div class="hint">
        Espace utilisé : {storage.usage !== undefined ? `${fmtNum(storage.usage / 1_048_576, 1)} Mo` : '—'}
        {storage.persisted ? ' · stockage protégé ✓' : ''}
      </div>
      <button type="button" class="btn btn-danger btn-sm" onClick={doWipe}>
        Tout effacer
      </button>
    </section>
  );
}

function AISection() {
  return (
    <section class="card stack">
      <h2>Module IA</h2>
      <div class="row between">
        <span>Statut</span>
        <span class="pill">{AI_STATUS.label}</span>
      </div>
      <p class="hint">
        Désactivé pour rester 100 % gratuit. Plus tard, il pourra reconnaître une machine ou des aliments en photo et
        proposer des plats sur mesure (avec l'API Claude, payante, via un petit serveur).
      </p>
    </section>
  );
}

function AboutSection() {
  return (
    <section class="card">
      <div class="row between">
        <span class="muted small">Masse v{APP_VERSION}</span>
        <span class="muted small">Données stockées sur ce téléphone</span>
      </div>
    </section>
  );
}

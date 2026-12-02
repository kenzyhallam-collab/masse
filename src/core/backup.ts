import { db, setMeta } from '../db/db';
import { toDay } from './dates';

/**
 * Sauvegarde complète (profil, exercices, photos, séances, poids…) dans un fichier JSON.
 * Sur iPhone, le menu Partager permet de l'enregistrer dans Fichiers / iCloud Drive.
 */
interface BackupFile {
  app: 'masse';
  schema: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function buildBackup(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) tables[t.name] = await t.toArray();
  return { app: 'masse', schema: db.verno, exportedAt: new Date().toISOString(), tables };
}

/** Renvoie true si la sauvegarde est partie (false si annulée). */
export async function exportBackup(): Promise<boolean> {
  const data = await buildBackup();
  const name = `masse-sauvegarde-${toDay()}.json`;
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Masse' });
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return false;
      downloadFile(file);
    }
  } else {
    downloadFile(file);
  }
  await setMeta('lastBackup', new Date().toISOString());
  return true;
}

function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function readBackup(file: File): Promise<BackupFile> {
  let data: BackupFile;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("Ce fichier n'est pas lisible.");
  }
  if (!data || data.app !== 'masse' || typeof data.tables !== 'object') {
    throw new Error("Ce fichier n'est pas une sauvegarde de l'appli Masse.");
  }
  if (data.schema > db.verno) {
    throw new Error("Cette sauvegarde vient d'une version plus récente de l'appli : mets l'appli à jour d'abord.");
  }
  return data;
}

/** Remplace TOUTES les données du téléphone par celles de la sauvegarde. */
export async function restoreBackup(data: BackupFile): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
      const rows = data.tables[t.name];
      if (Array.isArray(rows) && rows.length) await t.bulkAdd(rows);
    }
  });
}

export async function wipeAll(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}

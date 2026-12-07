import { render } from 'preact';
import './styles.css';
import { App } from './app';
import { ensureSeed } from './db/seed';
import { runWeeklyCheck } from './features/weight/data';

async function boot() {
  const root = document.getElementById('app')!;
  try {
    await ensureSeed();
  } catch (err) {
    console.error(err);
    root.innerHTML =
      '<div class="splash-error">Impossible d’ouvrir la base de données du téléphone. Vérifie que tu n’es pas en navigation privée, puis relance l’appli.</div>';
    return;
  }
  // Demande au navigateur de ne pas effacer les données (accordé surtout quand l'appli est installée).
  navigator.storage?.persist?.().catch(() => undefined);
  // Bilan des semaines de pesée terminées (le lundi) : en tâche de fond.
  void runWeeklyCheck().catch((e) => console.error(e));
  render(<App />, root);
}

void boot();

import { render } from 'preact';
import './styles.css';
import { App } from './app';
import { ensureSeed } from './db/seed';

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
  render(<App />, root);
}

void boot();

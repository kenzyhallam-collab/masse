export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Explique comment ajouter l'appli à l'écran d'accueil (si ce n'est pas déjà fait). */
export function InstallHelp({ compact = false }: { compact?: boolean }) {
  if (isStandalone()) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <section class="card stack install">
      <h2>📲 Installe l'appli sur ton écran d'accueil</h2>
      {ios ? (
        <ol class="steps">
          <li>
            Ouvre cette page dans <b>Safari</b>.
          </li>
          <li>
            Touche le bouton <b>Partager</b> (carré avec une flèche ; sur iOS 26 il est dans le menu <b>⋯</b>).
          </li>
          <li>
            Choisis <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.
          </li>
        </ol>
      ) : (
        <ol class="steps">
          <li>Ouvre le menu du navigateur (⋮).</li>
          <li>
            Choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.
          </li>
        </ol>
      )}
      {!compact && (
        <p class="hint">
          Important : utilise toujours l'icône de l'écran d'accueil. Sur iPhone, c'est elle qui protège tes données.
        </p>
      )}
    </section>
  );
}

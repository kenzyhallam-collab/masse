const REMINDERS = [
  { id: 'pesee', title: '⚖️ Pesée à jeun', when: 'lun., mer., ven. et dim. à 7 h' },
  { id: 'batch', title: '🛒 Courses et 🍳 batch', when: 'samedi 11 h et dimanche 10 h' },
  { id: 'congelateur', title: '🧊 Sortir le plat du congélateur', when: 'mer. → sam. à 20 h 30' },
  { id: 'creatine', title: '💊 Créatine 5 g', when: 'tous les jours à 12 h 30' },
];

/** Liens vers les rappels .ics : l'iPhone les ajoute au Calendrier et envoie de vraies notifications. */
export function CalendarReminders({ only }: { only?: string }) {
  const list = only ? REMINDERS.filter((r) => r.id === only) : REMINDERS;
  return (
    <section class="card stack-sm">
      <h2>🔔 {only ? 'Rappel de pesée' : 'Rappels sur ton iPhone'}</h2>
      <p class="hint">
        L’appli ne peut pas t’envoyer de notification toute seule (ce serait payant). Astuce gratuite : ajoute ces rappels à ton
        Calendrier. Touche-en un, puis « Tout ajouter » : tu recevras une vraie notification, jusqu’au 31 janvier.
      </p>
      <div class="list">
        {list.map((r) => (
          <a key={r.id} class="list-item" href={`${import.meta.env.BASE_URL}rappels/${r.id}.ics`} target="_blank" rel="noopener">
            <div class="grow">
              <div class="li-title">{r.title}</div>
              <div class="muted small">{r.when}</div>
            </div>
            <span class="chev">＋</span>
          </a>
        ))}
      </div>
      <p class="hint">Si rien ne s’ouvre, ouvre l’adresse de l’appli dans Safari et touche le rappel depuis là.</p>
    </section>
  );
}

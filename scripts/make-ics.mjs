// Génère les rappels Calendrier (.ics) dans public/rappels/ : de vraies notifications sur iPhone, sans serveur.
// Usage : node scripts/make-ics.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_URL = 'https://kenzyhallam-collab.github.io/masse/';
const UNTIL = '20270131T235959';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'rappels');
mkdirSync(OUT, { recursive: true });

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Plie les lignes à 75 octets (norme iCalendar). */
function fold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

function event({ uid, start, minutes, rule, summary, description, path = '' }) {
  const [d, t] = start.split('T');
  const h = Number(t.slice(0, 2));
  const m = Number(t.slice(2, 4)) + minutes;
  const end = `${d}T${String(h + Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00`;
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@masse-appli`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `RRULE:${rule};UNTIL=${UNTIL}`,
    `SUMMARY:${esc(summary)}`,
    `DESCRIPTION:${esc(description)}`,
    `URL:${APP_URL}${path}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ];
}

function calendar(name, events) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Masse//Rappels//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
    ...events.flat(),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

const files = {
  'pesee.ics': calendar('Masse – pesée', [
    event({
      uid: 'pesee',
      start: '20261207T070000',
      minutes: 5,
      rule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR,SU',
      summary: '⚖️ Pesée à jeun (Masse)',
      description: 'Après les toilettes, avant de boire ou de manger. Note ton poids dans l’appli Masse.',
      path: '#/progres/poids',
    }),
  ]),
  'batch.ics': calendar('Masse – courses et batch', [
    event({
      uid: 'courses',
      start: '20261212T110000',
      minutes: 60,
      rule: 'FREQ=WEEKLY;BYDAY=SA',
      summary: '🛒 Courses du batch (Masse)',
      description: 'La liste est prête dans Masse : onglet Repas → Courses.',
      path: '#/nutrition/courses',
    }),
    event({
      uid: 'batch',
      start: '20261213T100000',
      minutes: 150,
      rule: 'FREQ=WEEKLY;BYDAY=SU',
      summary: '🍳 Batch cooking du dimanche (Masse)',
      description: 'Ouvre Masse : onglet Repas → Batch → « Le dimanche » pour l’ordre de préparation.',
      path: '#/nutrition/batch',
    }),
  ]),
  'congelateur.ics': calendar('Masse – congélateur', [
    event({
      uid: 'congelateur',
      start: '20261216T203000',
      minutes: 5,
      rule: 'FREQ=WEEKLY;BYDAY=WE,TH,FR,SA',
      summary: '🧊 Sors le plat de demain du congélateur',
      description: 'Mets la boîte au frigo pour qu’elle décongèle doucement. Masse te dit lequel sur l’accueil.',
      path: '#/',
    }),
  ]),
  'creatine.ics': calendar('Masse – créatine', [
    event({
      uid: 'creatine',
      start: '20261213T123000',
      minutes: 5,
      rule: 'FREQ=DAILY',
      summary: '💊 Créatine 5 g',
      description: 'Tous les jours, même les jours sans séance. Coche-la sur l’accueil de Masse.',
      path: '#/',
    }),
  ]),
};

for (const [name, body] of Object.entries(files)) {
  writeFileSync(join(OUT, name), body);
  console.log('✓', name);
}

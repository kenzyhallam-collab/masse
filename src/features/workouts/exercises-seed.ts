import type { Equipment, ExerciseKind, Muscle } from '../../db/types';

// Bibliothèque fournie au premier lancement. [slug, nom, muscle, type, matériel, reps visées, palier kg, note]
type Row = [string, string, Muscle, ExerciseKind, Equipment, number, number, string?];

const PLATES_NOTE = 'Machine à disques : note la charge d’UN seul côté (ex : 2 disques de 20 kg de chaque côté → 40).';

const ROWS: Row[] = [
  // Pecs
  ['dc-barre', 'Développé couché (barre)', 'pecs', 'charge', 'barre', 8, 2.5],
  ['dc-halteres', 'Développé couché haltères', 'pecs', 'charge', 'halteres', 8, 2],
  ['di-halteres', 'Développé incliné haltères', 'pecs', 'charge', 'halteres', 8, 2],
  ['di-barre', 'Développé incliné (barre)', 'pecs', 'charge', 'barre', 8, 2.5],
  ['chest-press', 'Chest press (machine)', 'pecs', 'charge', 'machine', 10, 2.5],
  ['hammer-dc-iso', 'Développé couché iso-latéral (Hammer Strength)', 'pecs', 'charge', 'machine', 8, 2.5, PLATES_NOTE],
  ['ecarte-poulie', 'Écarté poulie vis-à-vis', 'pecs', 'charge', 'poulie', 12, 2.5],
  ['pec-deck', 'Pec deck (butterfly)', 'pecs', 'charge', 'machine', 12, 2.5],
  ['ecarte-halteres', 'Écarté couché haltères', 'pecs', 'charge', 'halteres', 12, 2],
  ['dips-lestes', 'Dips lestés', 'pecs', 'lest', 'corps', 8, 2.5],
  ['pompes', 'Pompes', 'pecs', 'pdc', 'corps', 15, 0],
  // Dos
  ['tractions-lestees', 'Tractions lestées', 'dos', 'lest', 'corps', 6, 2.5],
  ['tirage-vertical', 'Tirage vertical (poulie haute)', 'dos', 'charge', 'poulie', 10, 2.5],
  ['tirage-horizontal', 'Tirage horizontal (poulie basse)', 'dos', 'charge', 'poulie', 10, 2.5],
  ['rowing-barre', 'Rowing barre', 'dos', 'charge', 'barre', 8, 2.5],
  ['rowing-haltere', 'Rowing haltère un bras', 'dos', 'charge', 'halteres', 10, 2],
  ['rowing-machine', 'Rowing assis (machine)', 'dos', 'charge', 'machine', 10, 2.5],
  ['pull-over-poulie', 'Pull-over à la poulie', 'dos', 'charge', 'poulie', 12, 2.5],
  ['souleve-de-terre', 'Soulevé de terre', 'dos', 'charge', 'barre', 5, 5],
  ['shrugs', 'Shrugs (haussements d’épaules)', 'dos', 'charge', 'halteres', 12, 2],
  ['lombaires', 'Extensions lombaires', 'dos', 'pdc', 'corps', 15, 0],
  // Épaules
  ['dev-militaire', 'Développé militaire (barre)', 'epaules', 'charge', 'barre', 8, 2.5],
  ['dev-epaules-halteres', 'Développé épaules haltères', 'epaules', 'charge', 'halteres', 10, 2],
  ['dev-epaules-machine', 'Développé épaules (machine)', 'epaules', 'charge', 'machine', 10, 2.5],
  ['elev-laterales', 'Élévations latérales haltères', 'epaules', 'charge', 'halteres', 12, 1],
  ['elev-laterales-poulie', 'Élévations latérales poulie', 'epaules', 'charge', 'poulie', 12, 1.25],
  ['oiseau', 'Oiseau haltères', 'epaules', 'charge', 'halteres', 12, 1],
  ['reverse-pec-deck', 'Reverse pec deck (arrière d’épaule)', 'epaules', 'charge', 'machine', 12, 2.5],
  ['face-pull', 'Face pull', 'epaules', 'charge', 'poulie', 12, 2.5],
  // Biceps
  ['curl-barre', 'Curl barre (EZ)', 'biceps', 'charge', 'barre', 10, 2.5],
  ['curl-halteres', 'Curl haltères', 'biceps', 'charge', 'halteres', 10, 2],
  ['curl-marteau', 'Curl marteau', 'biceps', 'charge', 'halteres', 10, 2],
  ['curl-incline', 'Curl incliné haltères', 'biceps', 'charge', 'halteres', 10, 2],
  ['curl-pupitre', 'Curl pupitre (machine)', 'biceps', 'charge', 'machine', 10, 2.5],
  ['curl-poulie', 'Curl à la poulie', 'biceps', 'charge', 'poulie', 12, 2.5],
  // Triceps
  ['ext-poulie-corde', 'Extension triceps poulie (corde)', 'triceps', 'charge', 'poulie', 12, 2.5],
  ['barre-front', 'Barre au front', 'triceps', 'charge', 'barre', 10, 2.5],
  ['ext-nuque', 'Extension nuque haltère', 'triceps', 'charge', 'halteres', 10, 2],
  ['dc-prise-serree', 'Développé couché prise serrée', 'triceps', 'charge', 'barre', 8, 2.5],
  ['dips-banc', 'Dips entre deux bancs', 'triceps', 'pdc', 'corps', 15, 0],
  ['kickback', 'Kickback haltère', 'triceps', 'charge', 'halteres', 12, 1],
  // Jambes
  ['squat', 'Squat (barre)', 'jambes', 'charge', 'barre', 8, 2.5],
  ['presse', 'Presse à cuisses', 'jambes', 'charge', 'machine', 10, 5],
  ['leg-extension', 'Leg extension', 'jambes', 'charge', 'machine', 12, 2.5],
  ['leg-curl', 'Leg curl', 'jambes', 'charge', 'machine', 12, 2.5],
  ['fentes', 'Fentes haltères', 'jambes', 'charge', 'halteres', 10, 2],
  ['mollets', 'Mollets debout (machine)', 'jambes', 'charge', 'machine', 15, 5],
  // Abdos
  ['releve-jambes', 'Relevés de jambes suspendu', 'abdos', 'pdc', 'corps', 12, 0],
  ['crunch-poulie', 'Crunch à la poulie', 'abdos', 'charge', 'poulie', 15, 2.5],
  ['crunch', 'Crunch au sol', 'abdos', 'pdc', 'corps', 20, 0],
];

export const SEED_EXERCISES = ROWS.map(([slug, name, muscle, kind, equipment, targetReps, increment, notes]) => ({
  slug,
  name,
  muscle,
  kind,
  equipment,
  targetReps,
  increment,
  ...(notes ? { notes } : {}),
}));

/** Tes 4 types de séances. La 1re fois on propose ces exercices, ensuite on reprend ceux de ta dernière séance du même type. */
export const SEED_TEMPLATES = [
  {
    slug: 'pecs-biceps',
    name: 'Pecs – Biceps',
    exercises: ['dc-barre', 'di-halteres', 'ecarte-poulie', 'curl-barre', 'curl-marteau'],
  },
  {
    slug: 'dos-triceps',
    name: 'Dos – Triceps',
    exercises: ['tirage-vertical', 'rowing-haltere', 'tirage-horizontal', 'ext-poulie-corde', 'barre-front'],
  },
  {
    slug: 'epaules-bras',
    name: 'Épaules – rappel bras',
    exercises: ['dev-epaules-halteres', 'elev-laterales', 'reverse-pec-deck', 'curl-incline', 'ext-nuque'],
  },
  {
    slug: 'poids-du-corps',
    name: 'Poids du corps lesté',
    exercises: ['dips-lestes', 'tractions-lestees', 'pompes', 'releve-jambes'],
  },
];

/** À augmenter à chaque ajout : les téléphones déjà installés reçoivent les nouveaux exercices. */
export const SEED_VERSION = 2;

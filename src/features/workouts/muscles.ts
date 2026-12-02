import type { Equipment, ExerciseKind, Muscle } from '../../db/types';

export const MUSCLES: { id: Muscle; label: string; short: string; color: string }[] = [
  { id: 'pecs', label: 'Pecs', short: 'PEC', color: '#ff7a59' },
  { id: 'dos', label: 'Dos', short: 'DOS', color: '#4da3ff' },
  { id: 'epaules', label: 'Épaules', short: 'ÉP', color: '#b48cff' },
  { id: 'biceps', label: 'Biceps', short: 'BI', color: '#3ddc97' },
  { id: 'triceps', label: 'Triceps', short: 'TRI', color: '#ffc145' },
  { id: 'jambes', label: 'Jambes', short: 'JAM', color: '#ff5d8f' },
  { id: 'abdos', label: 'Abdos', short: 'ABS', color: '#5ee0e6' },
];

export const MUSCLE = Object.fromEntries(MUSCLES.map((m) => [m.id, m])) as Record<
  Muscle,
  (typeof MUSCLES)[number]
>;

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  machine: 'Machine',
  halteres: 'Haltères',
  barre: 'Barre',
  poulie: 'Poulie',
  corps: 'Poids du corps',
  autre: 'Autre',
};

export const KIND_LABEL: Record<ExerciseKind, string> = {
  charge: 'Charge en kg',
  lest: 'Lesté (poids du corps + lest)',
  pdc: 'Poids du corps (reps seulement)',
};

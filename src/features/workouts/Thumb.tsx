import type { Exercise } from '../../db/types';
import { MUSCLE } from './muscles';

/** Vignette : la photo de la machine si elle existe, sinon une pastille de couleur du muscle. */
export function Thumb({ ex, size = 48 }: { ex: Pick<Exercise, 'thumb' | 'muscle'>; size?: number }) {
  if (ex.thumb) return <img class="thumb" src={ex.thumb} width={size} height={size} alt="" />;
  const m = MUSCLE[ex.muscle];
  return (
    <div class="thumb" style={{ width: `${size}px`, height: `${size}px`, background: `${m.color}22`, color: m.color }}>
      {m.short}
    </div>
  );
}

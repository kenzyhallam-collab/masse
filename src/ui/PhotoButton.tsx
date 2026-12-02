import { useRef, useState } from 'preact/hooks';
import { processPhoto } from '../core/images';
import { IconCamera } from './icons';
import { toast } from './toast';

/** Bouton qui ouvre directement l'appareil photo du téléphone. */
export function PhotoButton({
  onPhoto,
  label = 'Prendre une photo',
  class: cls = 'btn',
}: {
  onPhoto: (p: { full: string; thumb: string }) => void | Promise<void>;
  label?: string;
  class?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onChange = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await onPhoto(await processPhoto(file));
    } catch (err) {
      console.error(err);
      toast('Impossible de lire cette photo');
    } finally {
      setBusy(false);
      input.value = '';
    }
  };
  return (
    <>
      <button type="button" class={cls} disabled={busy} onClick={() => ref.current?.click()}>
        <IconCamera /> {busy ? 'Traitement…' : label}
      </button>
      <input ref={ref} type="file" accept="image/*" capture="environment" class="visually-hidden" onChange={onChange} />
    </>
  );
}

import { useEffect, useState } from 'preact/hooks';

interface Msg {
  id: number;
  text: string;
}

let listeners: ((m: Msg | null) => void)[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

/** Petit message en bas de l'écran. */
export function toast(text: string, ms = 2800): void {
  const msg = { id: Date.now(), text };
  listeners.forEach((l) => l(msg));
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => listeners.forEach((l) => l(null)), ms);
}

export function ToastHost() {
  const [msg, setMsg] = useState<Msg | null>(null);
  useEffect(() => {
    listeners.push(setMsg);
    return () => {
      listeners = listeners.filter((l) => l !== setMsg);
    };
  }, []);
  if (!msg) return null;
  return (
    <div class="toast" key={msg.id} role="status" onClick={() => setMsg(null)}>
      {msg.text}
    </div>
  );
}

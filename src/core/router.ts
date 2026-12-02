import { useEffect, useState } from 'preact/hooks';

// Navigation par « #/chemin » : fonctionne sur GitHub Pages et hors connexion sans réglage serveur.

function currentPath(): string {
  return decodeURI(location.hash.replace(/^#/, '')) || '/';
}

const stack: string[] = [currentPath()];
const scrollMemory = new Map<string, number>();
let pendingReplace = false;
let lastPath = currentPath();
let wentBack = false;

window.addEventListener('hashchange', () => {
  const p = currentPath();
  scrollMemory.set(lastPath, window.scrollY);
  wentBack = false;
  if (pendingReplace) {
    stack[stack.length - 1] = p;
    pendingReplace = false;
  } else if (stack.length >= 2 && stack[stack.length - 2] === p) {
    stack.pop();
    wentBack = true;
  } else {
    stack.push(p);
  }
  lastPath = p;
});

export function navigate(path: string, opts: { replace?: boolean } = {}): void {
  if (path === currentPath()) return;
  if (opts.replace) {
    pendingReplace = true;
    location.replace('#' + path);
  } else {
    location.hash = path;
  }
}

/** Retour arrière dans l'appli (pas de bouton « retour » sur iPhone en mode appli). */
export function goBack(fallback: string): void {
  if (stack.length > 1) history.back();
  else navigate(fallback, { replace: true });
}

export function useRoute(): string {
  const [path, setPath] = useState(currentPath());
  useEffect(() => {
    const onChange = () => {
      const p = currentPath();
      setPath(p);
      const target = wentBack ? (scrollMemory.get(p) ?? 0) : 0;
      // Les listes se chargent en léger différé : on réessaie quelques fois.
      [0, 60, 180, 400].forEach((ms) =>
        setTimeout(() => {
          if (currentPath() === p) window.scrollTo(0, target);
        }, ms),
      );
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

export function splitPath(path: string): [string, URLSearchParams] {
  const [p, q = ''] = path.split('?');
  return [p, new URLSearchParams(q)];
}

/** match('/seance/:id', '/seance/3') → { id: '3' } */
export function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

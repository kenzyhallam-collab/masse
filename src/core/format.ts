export function fmtNum(n: number, maxDecimals = 1): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: maxDecimals });
}

export const fmtKg = (n: number) => `${fmtNum(n, 2)} kg`;

/** « 62,5 » ou « 62.5 » → 62.5 ; vide → null */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function fmtInput(n: number | null | undefined): string {
  return n == null ? '' : String(n).replace('.', ',');
}

export function roundTo(x: number, step: number): number {
  if (step <= 0) return x;
  return Math.round(Math.round(x / step) * step * 100) / 100;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export const plural = (n: number, one: string, many: string) => `${fmtNum(n, 1)} ${n > 1 ? many : one}`;

export function normalizeSearch(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

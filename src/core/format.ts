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
  return s
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** 0,5 → « ½ », 1,5 → « 1 ½ », 0,25 → « ¼ » */
export function fmtCount(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const f = Math.abs(frac - 0.5) < 0.01 ? '½' : Math.abs(frac - 0.25) < 0.01 ? '¼' : Math.abs(frac - 0.75) < 0.01 ? '¾' : '';
  if (f) return whole ? `${whole} ${f}` : f;
  return fmtNum(n, 1);
}

export function fmtEuro(n: number): string {
  return `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

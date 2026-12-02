// Dates « locales » au format AAAA-MM-JJ (pas d'UTC : un jour = un jour sur le téléphone).

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDay(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

/** nombre de jours de a vers b (b - a) */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
}

/** lundi de la semaine du jour donné */
export function weekStart(s: string): string {
  const d = parseDay(s);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return toDay(d);
}

const F_SHORT = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const F_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const F_DM = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

export const fmtDay = (s: string) => F_SHORT.format(parseDay(s));
export const fmtDayLong = (s: string) => F_LONG.format(parseDay(s));
export const fmtDM = (s: string) => F_DM.format(parseDay(s));

export function relDay(s: string, today: string = toDay()): string {
  const n = diffDays(s, today);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'hier';
  if (n > 1 && n < 7) return `il y a ${n} j`;
  return fmtDM(s);
}

/** 65 min → « 1 h 05 », 42 min → « 42 min » */
export function fmtDuration(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${pad(min % 60)}`;
}

/** chrono « 1:05:09 » ou « 5:09 » */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

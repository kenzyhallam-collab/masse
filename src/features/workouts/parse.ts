// Comprend une saisie libre (tapée ou dictée au micro du clavier) et la transforme en séries.
// Exemples : « 4x8 60 », « 4 séries de 8 à 60 kg », « quatre séries de huit à soixante kilos »,
// « 8 8 7 6 à 60 », « 2x10 50 puis 2x8 60 », « 4x6 +10 » (lest), « 3 séries de 12 poids du corps ».

export interface ParsedSet {
  reps: number;
  /** null = charge non précisée (on reprendra la dernière charge) */
  load: number | null;
}

// ---------- Nombres écrits en lettres (la dictée iPhone écrit souvent « huit » au lieu de « 8 ») ----------

const NUM: Record<string, number> = {
  zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9,
  dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
  vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100,
};
const isWordNum = (w: string | undefined): w is string => w !== undefined && Object.hasOwn(NUM, w);
const isUnit = (w: string | undefined) => isWordNum(w) && NUM[w] >= 1 && NUM[w] <= 9;
const isTeen = (w: string | undefined) => isWordNum(w) && NUM[w] >= 11 && NUM[w] <= 16;

type Read = [value: number, next: number];

function etUn(ws: string[], i: number, allowOnze: boolean): number | null {
  const n = ws[i + 1];
  if (ws[i] === 'et' && (n === 'un' || n === 'une' || (allowOnze && n === 'onze'))) return NUM[n];
  return null;
}
function dixExt(ws: string[], i: number, base: number): Read {
  const w = ws[i];
  if (w === 'sept' || w === 'huit' || w === 'neuf') return [base + NUM[w], i + 1];
  return [base, i];
}
function withUnits(ws: string[], i: number, base: number): Read {
  const e = etUn(ws, i, false);
  if (e !== null) return [base + e, i + 2];
  if (isUnit(ws[i])) return [base + NUM[ws[i]], i + 1];
  return [base, i];
}
/** après « soixante » ou « quatre-vingt » : 1 à 19 */
function withTeens(ws: string[], i: number, base: number, soixante: boolean): Read {
  if (soixante) {
    const e = etUn(ws, i, true);
    if (e !== null) return [base + e, i + 2];
  }
  if (ws[i] === 'dix') return dixExt(ws, i + 1, base + 10);
  if (isUnit(ws[i]) || isTeen(ws[i])) return [base + NUM[ws[i]], i + 1];
  return [base, i];
}
function below100(ws: string[], i: number): Read | null {
  const w = ws[i];
  if (!isWordNum(w) || w === 'zero' || NUM[w] === 100) return null;
  if (w === 'quatre' && (ws[i + 1] === 'vingt' || ws[i + 1] === 'vingts')) return withTeens(ws, i + 2, 80, false);
  if (w === 'soixante') return withTeens(ws, i + 1, 60, true);
  const v = NUM[w];
  if (v >= 20 && v <= 50) return withUnits(ws, i + 1, v);
  if (v === 10) return dixExt(ws, i + 1, 10);
  return [v, i + 1];
}
function numberAt(ws: string[], i: number): Read | null {
  const w = ws[i];
  if (w === 'zero') return [0, i + 1];
  if (w === 'cent' || w === 'cents') {
    const sub = below100(ws, i + 1);
    return sub ? [100 + sub[0], sub[1]] : [100, i + 1];
  }
  const first = below100(ws, i);
  if (!first) return null;
  const [v, j] = first;
  if (v >= 2 && v <= 9 && (ws[j] === 'cent' || ws[j] === 'cents')) {
    const sub = below100(ws, j + 1);
    return sub ? [v * 100 + sub[0], sub[1]] : [v * 100, j + 1];
  }
  return first;
}

export function normalizeText(input: string): string {
  let t = input.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/\r?\n+/g, ' ; ');
  t = t.replace(/[×*]/g, ' x ').replace(/[’`]/g, "'");
  // virgule décimale : « 62,5 » → 62.5 (mais pas une liste « 8,8,7,6 »)
  t = t.replace(/(^|[^\d,])(\d+),(\d{1,2})(?![\d,])/g, '$1$2.$3');
  t = t.replace(/([,;:@+()])/g, ' $1 ');
  // « 60kg » → « 60 kg », « 4x8 » → « 4 x 8 »
  t = t.replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2');
  t = t.replace(/([a-z])-(?=[a-z])/g, '$1 ');
  t = t.replace(/\s+/g, ' ').trim();
  const ws = t.split(' ');
  const out: string[] = [];
  for (let i = 0; i < ws.length; ) {
    const r = numberAt(ws, i);
    if (r) {
      out.push(String(r[0]));
      i = r[1];
    } else {
      out.push(ws[i]);
      i++;
    }
  }
  t = out.join(' ');
  t = t.replace(/(\d+) (?:virgule|point) (\d+)/g, '$1.$2');
  t = t.replace(/(\d+)( kg| kilos?)? et demie?\b/g, (_m, n: string, u?: string) => `${n}.5${u ?? ''}`);
  return t;
}

// ---------- Lecture des séries ----------

const SERIES = new Set(['serie', 'series', 'set', 'sets']);
const REPS = new Set(['rep', 'reps', 'repetition', 'repetitions', 'repet', 'repets']);
const KG = new Set(['kg', 'kgs', 'kilo', 'kilos', 'kilogramme', 'kilogrammes']);
const LOAD_PREP = new Set(['@', 'a', 'avec', '+', 'charge']);
const isNum = (s: string | undefined): s is string => s !== undefined && /^\d+(\.\d+)?$/.test(s);

function splitGroups(toks: string[]): string[][] {
  const groups: string[][] = [];
  let cur: string[] = [];
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    const startsNew = isNum(toks[i + 1]) && (toks[i + 2] === 'x' || SERIES.has(toks[i + 2] ?? ''));
    const isSep =
      tk === ';' || tk === 'puis' || tk === 'ensuite' || ((tk === ',' || tk === 'et') && startsNew && cur.length > 0);
    if (isSep) {
      if (cur.length) groups.push(cur);
      cur = [];
      continue;
    }
    cur.push(tk);
  }
  if (cur.length) groups.push(cur);
  return groups;
}

function parseGroup(toks: string[]): ParsedSet[] | null {
  const used = toks.map(() => false);
  const free = () => toks.flatMap((t, i) => (!used[i] && isNum(t) ? [Number(t)] : []));
  let load: number | null = null;

  // « poids du corps », « pdc », « sans charge »
  for (let i = 0; i < toks.length; i++) {
    if (
      toks[i] === 'pdc' ||
      (toks[i] === 'poids' && toks[i + 1] === 'du' && toks[i + 2] === 'corps') ||
      (toks[i] === 'sans' && ['charge', 'lest', 'poids'].includes(toks[i + 1] ?? ''))
    ) {
      load = 0;
    }
  }
  // « 60 kg »
  let kgIdx = -1;
  for (let i = 0; i < toks.length - 1; i++) if (isNum(toks[i]) && KG.has(toks[i + 1])) kgIdx = i;
  if (kgIdx >= 0) {
    load = Number(toks[kgIdx]);
    used[kgIdx] = used[kgIdx + 1] = true;
  } else if (load === null) {
    // « à 60 », « @60 », « +10 », « lesté de 10 »
    let cand = -1;
    for (let i = 0; i < toks.length - 1; i++) {
      let j = -1;
      if (LOAD_PREP.has(toks[i])) j = i + 1;
      else if (/^lest(e|ee|es|ees)?$/.test(toks[i])) j = toks[i + 1] === 'de' || toks[i + 1] === 'a' ? i + 2 : i + 1;
      if (j > 0 && isNum(toks[j])) cand = j;
    }
    if (cand >= 0) {
      load = Number(toks[cand]);
      used[cand] = true;
    }
  }

  let reps: number[] | null = null;
  let setsOnly: number | null = null;

  // « 4 x 8 » / « 4 fois 8 » / « 60 x 8 »
  for (let i = 1; i < toks.length - 1 && !reps; i++) {
    if ((toks[i] === 'x' || toks[i] === 'fois') && isNum(toks[i - 1]) && isNum(toks[i + 1]) && !used[i - 1] && !used[i + 1]) {
      const a = Number(toks[i - 1]);
      const b = Number(toks[i + 1]);
      used[i - 1] = used[i] = used[i + 1] = true;
      if (load === null && free().length === 0 && a > 10 && b <= 30) {
        load = a; // « 60x8 » = 8 reps à 60 kg
        reps = [b];
      } else {
        reps = Array.from({ length: Math.round(a) }, () => b);
      }
    }
  }
  // « 4 séries de 8 », « 4 séries de 8, 8, 7 et 6 »
  for (let i = 0; i < toks.length - 1 && !reps && setsOnly === null; i++) {
    if (isNum(toks[i]) && !used[i] && SERIES.has(toks[i + 1])) {
      const n = Number(toks[i]);
      used[i] = used[i + 1] = true;
      let j = i + 2;
      if (['de', 'x', 'a', ':'].includes(toks[j] ?? '')) j++;
      const list: number[] = [];
      while (j < toks.length) {
        if (isNum(toks[j]) && !used[j]) {
          list.push(Number(toks[j]));
          used[j] = true;
          j++;
        } else if ((toks[j] === ',' || toks[j] === 'et') && isNum(toks[j + 1]) && !used[j + 1] && list.length) {
          j++;
        } else break;
      }
      if (REPS.has(toks[j] ?? '')) used[j] = true;
      if (list.length === 0) setsOnly = n;
      else if (list.length === 1) reps = Array.from({ length: n }, () => list[0]);
      else reps = list;
    }
  }
  // « 12 reps »
  if (!reps) {
    const list: number[] = [];
    for (let i = 0; i < toks.length - 1; i++) {
      if (isNum(toks[i]) && !used[i] && REPS.has(toks[i + 1])) {
        list.push(Number(toks[i]));
        used[i] = used[i + 1] = true;
      }
    }
    if (list.length) reps = setsOnly && list.length === 1 ? Array.from({ length: setsOnly }, () => list[0]) : list;
  }

  const rest = free();
  if (reps) {
    if (load === null && rest.length === 1) load = rest[0]; // « 4x8 60 »
  } else if (rest.length) {
    // « 8 8 7 6 à 60 » ou « 8 8 7 6 60 »
    const last = rest[rest.length - 1];
    if (load === null && rest.length >= 2 && last >= 20 && last > Math.max(...rest.slice(0, -1))) {
      load = last;
      rest.pop();
    }
    if (rest.length === 1 && load === null && rest[0] > 30) return null; // juste une charge, pas de reps
    reps = setsOnly && rest.length === 1 ? Array.from({ length: setsOnly }, () => rest[0]) : rest;
  }

  if (!reps || reps.length === 0 || reps.length > 20) return null;
  if (reps.some((r) => !Number.isInteger(r) || r < 1 || r > 100)) return null;
  if (load !== null && (load < 0 || load > 500)) return null;
  return reps.map((r) => ({ reps: r, load }));
}

export function parseSetsText(input: string): ParsedSet[] | null {
  if (!input || !input.trim()) return null;
  const toks = normalizeText(input).split(' ').filter(Boolean);
  const out: ParsedSet[] = [];
  for (const g of splitGroups(toks)) {
    const sets = parseGroup(g);
    if (!sets) return null;
    out.push(...sets);
  }
  return out.length ? out : null;
}

// Génère les icônes PNG de l'appli sans aucune dépendance (dessin pixel par pixel + encodeur PNG maison).
// Usage : npm run icons
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(OUT, { recursive: true });

const BG = [17, 20, 26];
const C1 = [110, 231, 168]; // vert
const C2 = [77, 163, 255]; // bleu

// Haltère dessinée dans un carré de 512 unités.
const SHAPES = [
  [96, 196, 40, 120, 12],
  [144, 160, 46, 192, 14],
  [186, 238, 140, 36, 10],
  [322, 160, 46, 192, 14],
  [376, 196, 40, 120, 12],
];

function inRoundRect(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const dx = Math.max(x + r - px, 0, px - (x + w - r));
  const dy = Math.max(y + r - py, 0, py - (y + h - r));
  return dx * dx + dy * dy <= r * r;
}

function render(size, { rounded, scale }) {
  const px = Buffer.alloc(size * size * 4);
  const SS = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = ((x + (sx + 0.5) / SS) / size) * 512;
          const v = ((y + (sy + 0.5) / SS) / size) * 512;
          const inBg = rounded ? inRoundRect(u, v, 0, 0, 512, 512, 112) : true;
          if (!inBg) continue;
          // coordonnées dans le dessin (mis à l'échelle autour du centre)
          const du = (u - 256) / scale + 256;
          const dv = (v - 256) / scale + 256;
          const inFg = SHAPES.some(([sx0, sy0, w, h, rr]) => inRoundRect(du, dv, sx0, sy0, w, h, rr));
          let col = BG;
          if (inFg) {
            const t = Math.min(1, Math.max(0, (du + dv - 260) / 560));
            col = [0, 1, 2].map((i) => C1[i] + (C2[i] - C1[i]) * t);
          }
          r += col[0]; g += col[1]; b += col[2]; a += 255;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      const cov = a / n;
      px[i] = cov ? Math.round((r / n) * (255 / cov)) : 0;
      px[i + 1] = cov ? Math.round((g / n) * (255 / cov)) : 0;
      px[i + 2] = cov ? Math.round((b / n) * (255 / cov)) : 0;
      px[i + 3] = Math.round(cov);
    }
  }
  return png(size, size, px);
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(w, h, rgba) {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const jobs = [
  ['icon-192.png', 192, { rounded: true, scale: 1 }],
  ['icon-512.png', 512, { rounded: true, scale: 1 }],
  ['icon-maskable-512.png', 512, { rounded: false, scale: 0.72 }],
  ['apple-touch-icon.png', 180, { rounded: false, scale: 0.86 }],
];
for (const [name, size, opts] of jobs) {
  writeFileSync(join(OUT, name), render(size, opts));
  console.log('✓', name);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7a8"/><stop offset="1" stop-color="#4da3ff"/></linearGradient></defs>
<rect width="512" height="512" rx="112" fill="#11141a"/>
<g fill="url(#g)">${SHAPES.map(([x, y, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`).join('')}</g>
</svg>
`;
writeFileSync(join(OUT, 'favicon.svg'), svg);
console.log('✓ favicon.svg');

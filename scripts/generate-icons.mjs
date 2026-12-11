// Генерирует PNG-иконки приложения без зависимостей (docs/design/design.md, research R13):
// фон primary, рубашка карточки с ромбом и лицевая карточка с золотой звездой.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x5b, 0x4b, 0xdb];
const BACK = [0x8e, 0x80, 0xff];
const BACK_MARK = [0xb9, 0xaf, 0xff];
const FACE = [0xff, 0xff, 0xff];
const STAR = [0xf5, 0xb8, 0x00];
const SHADOW = [0x1c, 0x18, 0x30];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Расстояние со знаком до скруглённого прямоугольника с центром (cx, cy), повёрнутого на angle. */
function roundRectSdf(x, y, cx, cy, hw, hh, r, angle) {
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const px = (x - cx) * cos - (y - cy) * sin;
  const py = (x - cx) * sin + (y - cy) * cos;
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function insidePolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function rotated(points, cx, cy, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return points.map(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]);
}

function scene(size, scale) {
  const s = size * scale;
  const c = size / 2;
  const deg = Math.PI / 180;
  const card = { hw: 0.21 * s, hh: 0.27 * s, r: 0.06 * s };
  const back = { cx: c - 0.11 * s, cy: c - 0.03 * s, a: -12 * deg };
  const front = { cx: c + 0.11 * s, cy: c + 0.04 * s, a: 9 * deg };
  const diamond = rotated(
    [[0, -0.09 * s], [0.07 * s, 0], [0, 0.09 * s], [-0.07 * s, 0]],
    back.cx,
    back.cy,
    back.a,
  );
  const star = rotated(
    Array.from({ length: 10 }, (_, i) => {
      const rad = (i % 2 === 0 ? 0.13 : 0.055) * s;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      return [Math.cos(t) * rad, Math.sin(t) * rad];
    }),
    front.cx,
    front.cy + 0.01 * s,
    front.a,
  );
  return { s, card, back, front, diamond, star };
}

function colorAt(x, y, sc) {
  const { s, card, back, front, diamond, star } = sc;
  let col = BG;
  const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  if (roundRectSdf(x, y, back.cx, back.cy, card.hw, card.hh, card.r, back.a) <= 0) {
    col = insidePolygon(x, y, diamond) ? BACK_MARK : BACK;
  }
  const shadow = roundRectSdf(x, y, front.cx, front.cy + 0.025 * s, card.hw, card.hh, card.r, front.a);
  const shadowA = Math.min(Math.max(0.5 - shadow / (0.05 * s), 0), 1) * 0.28;
  col = mix(col, SHADOW, shadowA);
  if (roundRectSdf(x, y, front.cx, front.cy, card.hw, card.hh, card.r, front.a) <= 0) {
    col = insidePolygon(x, y, star) ? STAR : FACE;
  }
  return col;
}

function png(size, scale) {
  const sc = scene(size, scale);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const N = 4;
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0;
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let dy = 0; dy < N; dy++)
        for (let dx = 0; dx < N; dx++) {
          const col = colorAt(x + (dx + 0.5) / N, y + (dy + 0.5) / N, sc);
          for (let i = 0; i < 3; i++) acc[i] += col[i];
        }
      for (let i = 0; i < 3; i++) raw[o++] = Math.round(acc[i] / (N * N));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public', { recursive: true });
writeFileSync('public/icon-192.png', png(192, 1));
writeFileSync('public/icon-512.png', png(512, 1));
writeFileSync('public/icon-maskable-512.png', png(512, 0.78));
writeFileSync('public/apple-touch-icon.png', png(180, 1));
console.log('Icons written to public/');

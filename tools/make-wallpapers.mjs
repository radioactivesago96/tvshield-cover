// Generates the nature wallpapers as SVG (app/wallpapers/*.svg). Seeded, so output is reproducible.
// Run: node tools/make-wallpapers.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'wallpapers');
fs.mkdirSync(OUT, { recursive: true });

const W = 1920, H = 1080;

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => n.toFixed(1);

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// midpoint-displacement ridge line -> array of y values across the width
function ridgePts(r, base, amp, rough, steps = 7) {
  let pts = [base + (r() - 0.5) * amp, base + (r() - 0.5) * amp];
  let disp = amp;
  for (let s = 0; s < steps; s++) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) { out.push(pts[i]); out.push((pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * disp); }
    out.push(pts[pts.length - 1]); pts = out; disp *= rough;
  }
  return pts;
}
function ridgePath(pts, bottom = H) {
  const n = pts.length; let d = `M0 ${bottom} L0 ${f(pts[0])}`;
  pts.forEach((y, i) => { d += ` L${f((i * W) / (n - 1))} ${f(y)}`; });
  return d + ` L${W} ${bottom} Z`;
}

function pine(x, y, h, w) { // y = base, tip at y-h
  let d = `M${f(x - w * 0.05)} ${f(y)} L${f(x - w * 0.05)} ${f(y - h * 0.12)} L${f(x + w * 0.05)} ${f(y - h * 0.12)} L${f(x + w * 0.05)} ${f(y)} Z `;
  for (let i = 0; i < 4; i++) {
    const y0 = y - h + i * h * 0.19, y1 = y0 + h * 0.36, hw = (w / 2) * (0.45 + 0.18 * i);
    d += `M${f(x)} ${f(y0)} L${f(x + hw)} ${f(y1)} L${f(x - hw)} ${f(y1)} Z `;
  }
  return d;
}

const stars = (r, n, maxY) => Array.from({ length: n }, () =>
  `<circle cx="${f(r() * W)}" cy="${f(r() * maxY)}" r="${f(0.7 + r() * 1.6)}" fill="#fff" opacity="${f(0.25 + r() * 0.6)}"/>`).join('');

const lin = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const rad = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;

const svg = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>\n`;

const fog = (id, y, h, color, a) =>
  `<rect x="0" y="${f(y)}" width="${W}" height="${f(h)}" fill="url(#${id})"/>`;
const fogDef = (id, color, a) => lin(id, [[0, color, 0], [0.55, color, a], [1, color, 0]]);

/* ---------- 1. Misty mountains at dawn ---------- */
function mountains() {
  const r = rng(11);
  let defs = lin('sky', [[0, '#171c40'], [0.42, '#59407c'], [0.76, '#e98f7a'], [1, '#ffd6a2']]) +
    rad('sun', [[0, '#fff0cf', 0.95], [0.35, '#ffc9a0', 0.45], [1, '#ff9f80', 0]]) + fogDef('fog', '#ffd5bd', 0.28);
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(r, 70, 330)}` +
    `<circle cx="1390" cy="640" r="520" fill="url(#sun)"/><circle cx="1390" cy="640" r="62" fill="#fff4dc"/>`;
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1), base = 500 + i * 92, amp = 280 - i * 32;
    body += `<path d="${ridgePath(ridgePts(r, base, amp, 0.52))}" fill="${mix('#9a7fa6', '#0b0e1d', Math.pow(t, 0.8))}"/>`;
    if (i < layers - 1) body += fog('fog', base - 30, 190, '#ffd5bd', 0.28);
  }
  return svg(defs, body);
}

/* ---------- 2. Pine forest in mist ---------- */
function forest() {
  const r = rng(23);
  let defs = lin('sky', [[0, '#0a1a26'], [0.5, '#1c4448'], [1, '#9cc3ae']]) +
    rad('moon', [[0, '#f4f2dc', 0.85], [0.25, '#cfe6dc', 0.28], [1, '#cfe6dc', 0]]) + fogDef('fog', '#cfe6dc', 0.34);
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(r, 50, 300)}` +
    `<circle cx="1640" cy="200" r="260" fill="url(#moon)"/><circle cx="1640" cy="200" r="64" fill="#f6f4e2"/>`;
  body += `<path d="${ridgePath(ridgePts(r, 600, 230, 0.5))}" fill="#5f8c80"/>` + fog('fog', 560, 220, '', 0);
  const rows = 6;
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1), baseY = 640 + j * 78, color = mix('#4b7a70', '#050f13', Math.pow(t, 0.75));
    const step = 58 - j * 6, avail = baseY - 520; // tree tops stay below the clock area
    let d = '';
    for (let x = -40; x < W + 60; x += step * (0.7 + r() * 0.6)) {
      const h = avail * (0.55 + 0.45 * r());
      d += pine(x, baseY + r() * 14, h, h * 0.46);
    }
    body += `<path d="${d}" fill="${color}"/>` + `<rect x="0" y="${baseY - 10}" width="${W}" height="${H}" fill="${color}"/>`;
    if (j < rows - 1) body += fog('fog', baseY - 150, 230, '', 0);
  }
  return svg(defs, body);
}

/* ---------- 3. Moonlit lake ---------- */
function lake() {
  const r = rng(37), HZ = 640;
  let defs = lin('sky', [[0, '#040712'], [0.7, '#14224a'], [1, '#2a3f76']]) +
    lin('water', [[0, '#16254f'], [1, '#040813']]) +
    rad('moon', [[0, '#f2f4ff', 0.8], [0.22, '#a9bcf5', 0.3], [1, '#6f89e6', 0]]) +
    `<clipPath id="lakeclip"><rect x="0" y="${HZ}" width="${W}" height="${H - HZ}"/></clipPath>`;
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(r, 170, 520)}` +
    `<circle cx="1600" cy="220" r="320" fill="url(#moon)"/><circle cx="1600" cy="220" r="78" fill="#f4f6ff"/>`;
  const far = ridgePts(r, HZ - 70, 250, 0.52), near = ridgePts(r, HZ - 10, 170, 0.5);
  body += `<path d="${ridgePath(far, HZ)}" fill="#18264f"/><path d="${ridgePath(near, HZ)}" fill="#0a1022"/>`;
  body += `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#water)"/>`;
  // mirrored mountains
  const mirror = (pts) => ridgePath(pts.map((y) => 2 * HZ - y), H);
  body += `<g clip-path="url(#lakeclip)" opacity="0.5"><path d="${mirror(far)}" fill="#18264f"/><path d="${mirror(near)}" fill="#0a1022"/></g>`;
  // moon glitter
  for (let k = 0; k < 16; k++) {
    const y = HZ + 18 + k * 25, w = 220 - k * 9 + r() * 30;
    body += `<rect x="${f(1600 - w / 2 + (r() - 0.5) * 24)}" y="${f(y)}" width="${f(w)}" height="5" rx="2.5" fill="#cfdbff" opacity="${f(0.55 - k * 0.03)}"/>`;
  }
  for (let k = 0; k < 40; k++)
    body += `<rect x="${f(r() * W)}" y="${f(HZ + 10 + r() * (H - HZ - 20))}" width="${f(60 + r() * 160)}" height="2" rx="1" fill="#8aa3ea" opacity="${f(0.05 + r() * 0.1)}"/>`;
  return svg(defs, body);
}

/* ---------- 4. Golden hills at sunset ---------- */
function hills() {
  const r = rng(53);
  let defs = lin('sky', [[0, '#3b2c63'], [0.45, '#d9667a'], [0.72, '#f9a15f'], [1, '#ffe2a8']]) +
    rad('sun', [[0, '#fff6d8', 1], [0.2, '#ffd89a', 0.6], [1, '#ffb070', 0]]) + fogDef('fog', '#ffd9a8', 0.22);
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>` +
    `<circle cx="1500" cy="700" r="640" fill="url(#sun)"/><circle cx="1500" cy="700" r="96" fill="#fff4d2"/>`;
  // a few distant birds
  for (let k = 0; k < 6; k++) {
    const x = 1000 + r() * 420, y = 440 + r() * 90, s = 12 + r() * 14;
    body += `<path d="M${f(x - s)} ${f(y)} Q${f(x - s / 2)} ${f(y - s * 0.7)} ${f(x)} ${f(y)} Q${f(x + s / 2)} ${f(y - s * 0.7)} ${f(x + s)} ${f(y)}" fill="none" stroke="#3a2848" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`;
  }
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1), base = 640 + i * 72, A = 70 - i * 6, p1 = r() * 6, p2 = r() * 6, f1 = 0.0022 + r() * 0.0012, f2 = 0.0061 + r() * 0.002;
    let d = `M0 ${H} `;
    for (let x = 0; x <= W; x += 20) d += `L${x} ${f(base - A * Math.sin(x * f1 + p1) - A * 0.4 * Math.sin(x * f2 + p2))} `;
    d += `L${W} ${H} Z`;
    body += `<path d="${d}" fill="${mix('#e08a6c', '#1c1428', Math.pow(t, 0.85))}"/>`;
    if (i < layers - 1) body += fog('fog', base - 90, 200, '', 0);
  }
  return svg(defs, body);
}

const scenes = { mountains, forest, lake, hills };
for (const [name, fn] of Object.entries(scenes)) {
  const file = path.join(OUT, name + '.svg');
  fs.writeFileSync(file, fn());
  console.log(name + '.svg', fs.statSync(file).size + ' bytes');
}

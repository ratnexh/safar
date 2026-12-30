/* पहाड़ी सफ़र: noise, the spline road and the height of the land.
   Everything here is a pure function of (x, z), so the world is endless and always the same. */
window.G = {};
(() => {
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

/* ---------- 1. Perlin noise ---------- */
const P = new Uint8Array(512);
{ const r = rng(1947), a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const GX = new Float64Array(16), GY = new Float64Array(16);
for (let i = 0; i < 16; i++) { GX[i] = Math.cos(i * Math.PI / 8); GY[i] = Math.sin(i * Math.PI / 8); }
/* wrap > 0 makes the noise tile every `wrap` cells (used for textures) */
function perlin(x, y, wrap = 0) {
  const fx = Math.floor(x), fy = Math.floor(y), u = x - fx, v = y - fy;
  let x0 = fx, y0 = fy, x1 = fx + 1, y1 = fy + 1;
  if (wrap) { x0 = ((x0 % wrap) + wrap) % wrap; x1 = ((x1 % wrap) + wrap) % wrap; y0 = ((y0 % wrap) + wrap) % wrap; y1 = ((y1 % wrap) + wrap) % wrap; }
  x0 &= 255; x1 &= 255; y0 &= 255; y1 &= 255;
  const a = P[P[x0] + y0] & 15, b = P[P[x1] + y0] & 15, c = P[P[x0] + y1] & 15, d = P[P[x1] + y1] & 15;
  const su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10);
  const n0 = GX[a] * u + GY[a] * v, n1 = GX[b] * (u - 1) + GY[b] * v;
  const n2 = GX[c] * u + GY[c] * (v - 1), n3 = GX[d] * (u - 1) + GY[d] * (v - 1);
  const p = n0 + (n1 - n0) * su, q = n2 + (n3 - n2) * su;
  return (p + (q - p) * sv) * 1.5;
}
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * perlin(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; };
const ridged = (x, y, o) => { let s = 0, a = .55, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(perlin(x, y)); n *= n; s += a * n * w; w = clamp(n * 1.4, 0, 1); x = x * 2.07 + 31.3; y = y * 2.07 + 11.9; a *= .47; } return s; };

/* ---------- 2. The road: a Catmull-Rom spline through endless control points ---------- */
let Lc = null;                               // the chosen place, see locations.js
const SEG = 120, cp = new Map();
function control(i) {
  let c = cp.get(i);
  if (!c) {
    if (cp.size > 4000) cp.clear();
    const u = i + Lc.ri; c = { x: Lc.wind * (230 * perlin(u * .127 + .5, 3.3) + 62 * perlin(u * .46, 71.7)), y: Math.max(5, Lc.ry + Lc.rg * (13 * perlin(u * .21, 40.2) + 6 * perlin(u * .5, 90.4))) };
    cp.set(i, c);
  }
  return c;
}
const RO = { x: 0, y: 0, s: 0, g: 0 };           // x, height, dx/dz, dy/dz
function road(z, o = RO) {
  const f = z / SEG, i = Math.floor(f), t = f - i, t2 = t * t, t3 = t2 * t;
  const a = control(i - 1), b = control(i), c = control(i + 1), d = control(i + 2);
  const w0 = -.5 * t3 + t2 - .5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + .5 * t, w3 = .5 * t3 - .5 * t2;
  const v0 = -1.5 * t2 + 2 * t - .5, v1 = 4.5 * t2 - 5 * t, v2 = -4.5 * t2 + 4 * t + .5, v3 = 1.5 * t2 - t;
  o.x = a.x * w0 + b.x * w1 + c.x * w2 + d.x * w3; o.y = a.y * w0 + b.y * w1 + c.y * w2 + d.y * w3;
  o.s = (a.x * v0 + b.x * v1 + c.x * v2 + d.x * v3) / SEG; o.g = (a.y * v0 + b.y * v1 + c.y * v2 + d.y * v3) / SEG;
  return o;
}
/* nearest point of the road; d > 0 is the left side when you drive towards +z */
function nearest(x, z, out = {}) {
  let zc = z, r;
  for (let k = 0; k < 4; k++) { r = road(zc); const dz = ((x - r.x) * r.s + (z - zc)) / (1 + r.s * r.s); zc += clamp(dz, -40, 40); }
  r = road(zc); const l = Math.sqrt(1 + r.s * r.s);
  out.z = zc; out.x = r.x; out.y = r.y; out.s = r.s; out.g = r.g; out.d = ((x - r.x) - (z - zc) * r.s) / l;
  return out;
}

/* ---------- stops (villages) ---------- */
const STOP0 = 60, STOPD = 420;
const stopZ = j => STOP0 + j * STOPD, stopNear = z => Math.round((z - STOP0) / STOPD);
const isPump = j => ((j % 3) + 3) % 3 === 1;

/* ---------- height ---------- */
const WATER = 0, HALF = 4.6, NR = {};
const T = { h: 0, d: 999, lake: 0 };
function terrain(x, z, cell = 2.5) {
  const r = road(z), dx = x - r.x, dm = Math.abs(dx), rx = r.x;
  const zn = z + Lc.oz; let n = Lc.base + Lc.hill * fbm(x * .0062, zn * .0062, 4);
  if (Lc.dune) n += Lc.dune * Math.pow(1 - Math.abs(perlin(x * .0105 + zn * .003, zn * .0065)), 2.6) * smooth(16, 90, dm);
  const mt = smooth(55, 560, dm);
  if (mt > 0) n += mt * (Lc.mb + Lc.mh * Math.pow(ridged(x * .00155 + 5, zn * .00155, 5), 1.55));
  // lakes sit on one side of the road at a time
  const lk = perlin(zn * .00135 + 7.7, dx > 0 ? 12.5 : 55.5);
  let lake = 0;
  if (lk > Lc.lake) {
    const wob = 60 * perlin(x * .008, zn * .008);
    lake = smooth(Lc.lake, Lc.lake + .2, lk) * smooth(24, 74, dm) * (1 - smooth(230 + wob, 400 + wob, dm));
    if (lake > 0) n = lerp(n, -13 + 5 * perlin(x * .02, z * .02), lake);
  }
  let d = dm;
  if (dm < 150) {
    const q = nearest(x, z, NR); d = Math.abs(q.d);
    const a = Math.abs(z - stopZ(stopNear(z))), pad = 1 - smooth(24, 52, a);
    const half = 7 + (cell - 2.5) * .8 + 15 * pad;
    if (d < half + 38) n = lerp(q.y - (cell <= 2.5 ? .16 : cell * .12), n, smooth(half, half + 38, d));
  }
  T.h = n; T.d = d; T.lake = lake; T.rx = rx;
  return n;
}
/* what the wheels touch: tarmac on the road, land elsewhere */
function ground(x, z) {
  const h = terrain(x, z), d = T.d;
  if (d < 8) { const y = nearest(x, z, NR).y; return lerp(y + .04, h, smooth(HALF, 6.5, d)); }
  return h;
}
const forest = (x, z, h, slope, d) =>
  Lc.tree * smooth(-.22, .3, Lc.tb + perlin(x * .0085, z * .0085) + .5 * perlin(x * .03, z * .03)) * smooth(1.3, 6, h) * (1 - smooth(120, 185, h)) * (1 - smooth(.28, .5, slope)) * smooth(9, 17, d);

/* ---------- 6. Poisson-disk points on a tile that repeats without a seam ---------- */
function poisson(size, r, seed) {
  const cell = r / Math.SQRT2, n = Math.floor(size / cell), cs = size / n, grid = new Int32Array(n * n).fill(-1), pts = [], act = [], R = rng(seed), r2 = r * r;
  const ok = (x, z) => {
    const cx = x / cs | 0, cz = z / cs | 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const g = grid[(cx + i + n) % n + ((cz + j + n) % n) * n]; if (g < 0) continue;
      let dx = Math.abs(pts[g][0] - x), dz = Math.abs(pts[g][1] - z);
      if (dx > size / 2) dx = size - dx; if (dz > size / 2) dz = size - dz;
      if (dx * dx + dz * dz < r2) return false;
    } return true;
  };
  const add = (x, z) => { grid[(x / cs | 0) + (z / cs | 0) * n] = pts.length; act.push(pts.length); pts.push([x, z, R(), R(), R()]); };
  add(R() * size, R() * size);
  while (act.length) {
    const k = R() * act.length | 0, p = pts[act[k]]; let hit = false;
    for (let t = 0; t < 22; t++) {
      const a = R() * 6.2832, l = r * (1 + R()), x = (p[0] + Math.cos(a) * l + size) % size, z = (p[1] + Math.sin(a) * l + size) % size;
      if (ok(x, z)) { add(x, z); hit = true; break; }
    }
    if (!hit) { act[k] = act[act.length - 1]; act.pop(); }
  }
  return pts;
}

Object.assign(G, { setLoc: l => { Lc = G.loc = l; cp.clear(); }, clamp, lerp, smooth, rng, hash, perlin, fbm, ridged, road, nearest, terrain, ground, forest, poisson, T, WATER, HALF, STOPD, stopZ, stopNear, isPump });
})();

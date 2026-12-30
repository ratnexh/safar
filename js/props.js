/* Everything Indian on the road: the auto, trucks, cows, dhabas, temples, flags, milestones, people. */
(() => {
const { part: pt, bake, atmo, U, rng, hash } = G;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s), sph = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const HP = Math.PI / 2;
const mesh = (parts, shadow = true) => { const m = new THREE.Mesh(bake(parts), G.propMat); m.castShadow = m.receiveShadow = shadow; return m; };
const FONT = '"Yatra One","Nirmala UI","Mangal",sans-serif';
/* side profile (z, y) pulled across the width */
const slab = (pts, w, bev = .04) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); const g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 }); g.rotateY(-HP); g.translate(w / 2 - bev, 0, 0); return g; };

/* painted boards */
const signCache = {};
function sign(w, h, draw, key, glow = .0) {
  let mat = signCache[key];
  if (!mat) {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    mat = signCache[key] = atmo(new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow }), { key: 'sign' });
    mat.userData.glow = glow;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.castShadow = false; return m;
}
const text = (x, s, cx, cy, size, col, max) => { s = G.t(s); x.font = `${size}px ${FONT}`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy, max); };
const board = (bg, fg, lines, edge) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = edge || fg; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); lines.forEach((l, i) => text(x, l, w / 2, h * (i + .5) / lines.length * .84 + h * .09, h / lines.length * .56, fg, w - 60)); };

/* ---------- people ---------- */
const SK = [0x8d5a3a, 0xa86f48, 0x74462c];
function person(seed, sit = false) {
  const r = rng(seed * 77 + 5), sk = SK[r() * 3 | 0], cols = [0xd8315b, 0xf0a202, 0x1f8a70, 0x3d5a98, 0x8e3b8c, 0xe4572e], c = cols[r() * 6 | 0], c2 = cols[r() * 6 | 0], woman = r() < .5, p = [], y = sit ? -.38 : 0;
  if (!sit) woman ? p.push(pt(cyl(.17, .34, .95, 10), c, 0, .48, 0)) : p.push(pt(cyl(.07, .08, .8, 6), 0xefe8da, .1, .4, 0), pt(cyl(.07, .08, .8, 6), 0xefe8da, -.1, .4, 0));
  else p.push(pt(box(.4, .16, .5), woman ? c : 0xefe8da, 0, .5, .2), pt(box(.36, .42, .14), woman ? c : 0xefe8da, 0, .25, .42));
  p.push(pt(cyl(.17, .21, .62, 9), c, 0, 1.12 + y, 0), pt(cyl(.05, .05, .5, 5), sit ? c : sk, .25, 1.12 + y, .08, .5, 0, .25), pt(cyl(.05, .05, .5, 5), sit ? c : sk, -.25, 1.12 + y, .08, .5, 0, -.25), pt(sph(.15), sk, 0, 1.6 + y, 0));
  if (woman) p.push(pt(sph(.165, 10, 6), c2, 0, 1.64 + y, -.035), pt(cyl(.1, .24, .5, 8), c2, 0, 1.32 + y, -.09), pt(sph(.016, 5, 4), 0xd01030, 0, 1.65 + y, .148));
  else p.push(pt(sph(.17, 10, 6), c2, 0, 1.7 + y, -.01, 0, 0, 0, 1.05, .7, 1.05), pt(new THREE.TorusGeometry(.13, .045, 6, 12), c2, 0, 1.67 + y, 0, HP + .15), pt(box(.12, .025, .03), 0x201812, 0, 1.55 + y, .145));
  return mesh(p);
}

/* ---------- the auto-rickshaw (nose towards +z) ---------- */
function auto() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const GR = 0x138a43, YL = 0xffc414, BK = 0x1c1d22, CR = 0xd9dde2, MR = 0xb0182c;
  body.add(mesh([
    pt(slab([[-1.38, .34], [-1.42, .98], [-.42, .98], [-.34, .46], [.62, .4], [.72, .34]], 1.36), GR),
    pt(slab([[.52, .34], [1.16, .46], [1.24, .74], [1.0, 1.1], [.82, 1.12], [.68, .5]], .98, .07), GR),
    pt(slab([[-1.44, .78], [-1.44, .86], [-.42, .86], [-.42, .78]], 1.38, .01), YL),
    pt(slab([[-1.42, .98], [-1.3, 1.74], [-.86, 1.76], [-.72, .98]], 1.34, .03), YL),
    pt(slab([[-1.33, 1.68], [-1.22, 1.86], [-.9, 1.94], [.5, 1.94], [.86, 1.84], [.98, 1.72], [.86, 1.72], [.5, 1.8], [-.9, 1.8]], 1.42, .04), YL),
    pt(box(.05, .68, .05), BK, .6, 1.42, .88, -.2), pt(box(.05, .68, .05), BK, -.6, 1.42, .88, -.2), pt(box(1.2, .05, .05), BK, 0, 1.11, .95),
    pt(box(.045, .95, .045), BK, .64, 1.36, -.2), pt(box(.045, .95, .045), BK, -.64, 1.36, -.2),
    pt(box(1.18, .14, .5), MR, 0, .82, -.72), pt(box(1.18, .62, .12), MR, 0, 1.2, -1.02, -.12), pt(box(.62, .12, .36), MR, 0, .8, .1),
    pt(box(1.26, .06, 1.1), BK, 0, .47, .15), pt(cyl(.03, .03, .7, 6), BK, 0, 1.0, .72, -.5), pt(cyl(.025, .025, .74, 6), BK, 0, 1.24, .6, 0, 0, HP),
    pt(cyl(.15, .15, .1, 14), CR, 0, .84, 1.22, HP - .3), pt(new THREE.TorusGeometry(.3, .07, 6, 14, Math.PI), GR, 0, .28, 1.02, 0, HP, 0),
    pt(box(1.1, .07, .07), CR, 0, .34, -1.46), 
    pt(box(.05, .16, .12), BK, .76, 1.28, .92), pt(box(.05, .16, .12), BK, -.76, 1.28, .92),
    ...Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return pt(sph(.055, 7, 5), i % 2 ? 0xff8a00 : 0xffb703, t * .56, 1.74 - .16 * (1 - t * t), .99 + .03 * (1 - t * t)); }),
    ...Array.from({ length: 9 }, (_, i) => pt(box(.035, .1, .02), [0xd8315b, 0xffffff, 0x1f8a70][i % 3], -.56 + i * .14, 1.68, -1.36))
  ]));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.14, .62), new THREE.MeshLambertMaterial({ color: 0xbfe3ea, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(0, 1.42, .9); glass.rotation.x = -.2; body.add(glass);
  const back = sign(1.1, .3, (x, w, h) => { x.fillStyle = '#ffc414'; x.fillRect(0, 0, w, h); text(x, 'फिर मिलेंगे', w / 2, h * .52, 88, '#b0182c', w - 30); }, 'phir'); back.position.set(0, 1.18, -1.44); back.rotation.set(0, Math.PI, 0); back.rotateX(-.155); body.add(back);
  const plates = G.LOCS.map(L => { const np = sign(.56, .15, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.font = 'bold 84px Arial'; x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.plate, w / 2, h / 2 + 4, w - 20); }, 'np' + L.id); np.position.set(0, .56, -1.475); np.rotation.y = Math.PI; body.add(np); return np; });
  for (const s of [-1, 1]) { const q = sign(.62, .2, (x, w, h) => { x.fillStyle = '#138a43'; x.fillRect(0, 0, w, h); text(x, 'सफ़र', w / 2, h * .53, 92, '#ffe08a', w - 20); }, 'side'); q.position.set(s * .69, .64, -.92); q.rotation.y = s * HP; body.add(q); }
  // khaki driver, simply seated
  const K = 0x9a7b4a;
  body.add(mesh([pt(cyl(.17, .2, .52, 9), K, 0, 1.14, .08), pt(box(.36, .15, .46), 0x4a4438, 0, .9, .26), pt(box(.32, .4, .13), 0x4a4438, 0, .68, .46), pt(sph(.14), SK[1], 0, 1.53, .1), pt(sph(.165, 10, 6), 0xe4572e, 0, 1.61, .08, 0, 0, 0, 1, .72, 1), pt(new THREE.TorusGeometry(.125, .045, 6, 12), 0xe4572e, 0, 1.585, .09, HP), pt(box(.1, .024, .03), 0x201812, 0, 1.485, .235), pt(cyl(.045, .045, .52, 6), K, .27, 1.22, .33, 1.15, 0, .1), pt(cyl(.045, .045, .52, 6), K, -.27, 1.22, .33, 1.15, 0, -.1)]));
  const tyre = () => { const m = mesh([pt(cyl(.27, .27, .15, 18), 0x18181b, 0, 0, 0, 0, 0, HP), pt(cyl(.14, .14, .17, 10), 0xd0d4d8, 0, 0, 0, 0, 0, HP), pt(box(.175, .2, .04), 0x55585e)]); return m; };
  const wheels = [[0, .27, 1.02], [.6, .27, -.88], [-.6, .27, -.88]].map(([x, y, z]) => { const p = new THREE.Group(), t = tyre(); p.position.set(x, y, z); p.add(t); g.add(p); return { p, t }; });
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff1c4 }), lamp = new THREE.Mesh(sph(.115, 12, 8), lampM); lamp.position.set(0, .86, 1.25); lamp.scale.z = .5; body.add(lamp);
  const tailM = new THREE.MeshBasicMaterial({ color: 0xc01c10 }); body.add(new THREE.Mesh(bake([pt(box(.18, .11, .04), 0xffffff, .52, .62, -1.46), pt(box(.18, .11, .04), 0xffffff, -.52, .62, -1.46)]), tailM));
  const seat = new THREE.Group(); seat.position.set(0, .4, -.78); body.add(seat);
  g.scale.setScalar(1.18); return { g, body, wheels, seat, lampM, tailM, plates };
}

/* ---------- truck with truck art ---------- */
const TC = [[0xc2331f, 0xf0a202], [0x1c5fa8, 0xf6c324], [0x18794e, 0xf26b21], [0x7d2a7a, 0xf2c230]];
function truck(i) {
  const g = new THREE.Group(), [a, b] = TC[i % 4], css = '#' + a.toString(16).padStart(6, '0'), cs2 = '#' + b.toString(16).padStart(6, '0');
  g.add(mesh([
    pt(box(2.2, 1.1, 1.6), a, 0, 1.45, 2.6), pt(box(2.2, .9, 1.45), b, 0, 2.4, 2.5), pt(box(2.3, .16, 1.8), a, 0, 2.93, 2.55), pt(box(2.0, .62, .06), 0x23343c, 0, 2.38, 3.25), pt(box(2.3, .3, .2), 0xe8e8e8, 0, .85, 3.45), pt(box(1.5, .5, .06), 0x2b2b30, 0, 1.4, 3.42),
    pt(box(2.4, .22, 5), 0x3a2d26, 0, 1.0, -.8), pt(box(.12, 1.9, 5), a, 1.18, 2.05, -.8), pt(box(.12, 1.9, 5), a, -1.18, 2.05, -.8), pt(box(2.4, 1.9, .1), a, 0, 2.05, 1.65), pt(box(2.4, 1.9, .1), a, 0, 2.05, -3.25),
    ...[-2.6, -1.4, -.2, 1].flatMap(z => [pt(box(.05, 1.4, .8), b, 1.26, 2.05, z), pt(box(.05, 1.4, .8), b, -1.26, 2.05, z), pt(new THREE.OctahedronGeometry(.28), 0xffffff, 1.27, 2.05, z, 0, 0, 0, .15, 1, 1), pt(new THREE.OctahedronGeometry(.28), 0xffffff, -1.27, 2.05, z, 0, 0, 0, .15, 1, 1)]),
    ...[-2.2, -1.2, 2.6].flatMap(z => [1, -1].map(s => pt(cyl(.5, .5, .34, 14), 0x17171a, s * 1.0, .5, z, 0, 0, HP))),
    pt(sph(1, 10, 6), 0xc9ab6a, 0, 2.7, -1.8, 0, 0, 0, 1.05, .75, 1.3), pt(sph(1, 10, 6), 0xbd9c58, 0, 2.7, .2, 0, 0, 0, 1.05, .8, 1.3),
    pt(cyl(.02, .1, .5, 5), 0x111111, 1.12, .95, 3.55), pt(cyl(.02, .1, .5, 5), 0x111111, -1.12, .95, 3.55)]));
  const top = sign(2.1, .5, board(css, '#ffe9a8', ['शुभ यात्रा'], cs2), 'tt' + i % 4, .15); top.position.set(0, 3.2, 3.2); g.add(top);
  const bk = sign(2.3, 1.7, (x, w, h) => { board(cs2, '#7a1020', ['हॉर्न ओके प्लीज़', ['बुरी नज़र वाले', 'जगह मिलने पर', 'धीरे चलोगे तो'][i % 3], ['तेरा भी भला हो', 'पास दिया जाएगा', 'बार-बार मिलोगे'][i % 3]], css)(x, w, h); }, 'tb' + i % 12, .1); bk.position.set(0, 2.05, -3.32); bk.rotation.y = Math.PI; g.add(bk);
  const hl = new THREE.Mesh(bake([pt(sph(.14, 8, 6), 0xffffff, .8, 1.15, 3.45), pt(sph(.14, 8, 6), 0xffffff, -.8, 1.15, 3.45)]), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); g.add(hl);
  return g;
}

function cow(i) {
  const c = [0xf2ece0, 0xb98a5a, 0xe5d9c4, 0x6e5342][i % 4], g = new THREE.Group();
  g.add(mesh([pt(sph(.5, 12, 8), c, 0, 1.12, 0, 0, 0, 0, .78, .82, 1.65), pt(sph(.25, 8, 6), c, 0, 1.55, .42), pt(cyl(.17, .26, .7, 8), c, 0, 1.42, .88, .95), pt(sph(.2, 9, 7), c, 0, 1.68, 1.2, .5, 0, 0, .85, .9, 1.35), pt(sph(.13, 8, 6), 0x3a2b26, 0, 1.56, 1.43),
    pt(cyl(.012, .045, .4, 6), 0x3f3229, .15, 1.98, 1.1, -.2, 0, -.35), pt(cyl(.012, .045, .4, 6), 0x3f3229, -.15, 1.98, 1.1, -.2, 0, .35), pt(box(.3, .1, .05), c, .27, 1.72, 1.08, 0, 0, -.3), pt(box(.3, .1, .05), c, -.27, 1.72, 1.08, 0, 0, .3),
    ...[[.22, .5], [-.22, .5], [.22, -.55], [-.22, -.55]].map(([x, z]) => pt(cyl(.075, .06, .9, 6), c, x, .45, z)), pt(cyl(.02, .03, .8, 5), c, 0, .95, -.86, -.15), pt(sph(.07, 6, 4), 0x2c211d, 0, .55, -.92),
    pt(new THREE.TorusGeometry(.25, .055, 6, 14), 0xff8a00, 0, 1.4, .86, .7), pt(sph(.06, 6, 5), 0xd4a017, 0, 1.13, 1.04)]));
  return g;
}

/* ---------- buildings ---------- */
const gable = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
function house(i) {
  const wall = [0xe9dcc0, 0x8fc0c9, 0xf0b8a0, 0xd9e2b6][i % 4], w = 0x6b4529;
  const g = new THREE.Group(); g.add(mesh([pt(box(6.4, 3.4, 5), 0x9a9288, 0, .9, 0), pt(box(6.2, 2.3, 4.8), wall, 0, 3.7, 0), pt(box(7.2, .14, 6.2), w, 0, 2.6, 0), pt(gable(8, 1.9, 6.6), 0x4d5560, 0, 4.8, 0),
    ...[-3.4, -1.7, 0, 1.7, 3.4].map(x => pt(box(.12, 2.2, .12), w, x, 3.7, 2.95)), pt(box(7, .1, .1), w, 0, 3.4, 2.95), pt(box(1.1, 2, .1), 0x2f6f8f, -1.6, 1.6, 2.53), pt(box(1, 1.1, .1), 0x2f6f8f, 1.4, 1.7, 2.53), pt(box(1, 1.2, .1), 0xb5432e, -1.4, 3.8, 2.43), pt(box(1, 1.2, .1), 0xb5432e, 1.4, 3.8, 2.43)]));
  const win = new THREE.Mesh(bake([pt(box(.8, .9, .05), 0xffffff, 1.4, 1.7, 2.57), pt(box(.8, 1, .05), 0xffffff, 1.4, 3.8, 2.47), pt(box(.8, 1, .05), 0xffffff, -1.4, 3.8, 2.47)]), G.glowMat); g.add(win); return g;
}
G.glowMat = atmo(new THREE.MeshBasicMaterial({ color: 0x5a4630 }), { key: 'glow' });
function mandir() {
  const g = new THREE.Group(), S = 0xe8a26a, W = 0xf5ead6, p = [pt(box(8, .8, 8), 0xb9a58c, 0, .1, 0), pt(box(6.6, .5, 6.6), 0xc9b69c, 0, .7, 0), pt(box(4, 3, 4), W, 0, 2.4, -.8), pt(box(4.4, .3, 4.4), S, 0, 4, -.8)];
  for (let i = 0; i < 9; i++) { const t = i / 9, w = 3.7 * Math.pow(1 - t, .62) + .5; p.push(pt(box(w, .56, w), i % 2 ? S : 0xf0b47c, 0, 4.4 + i * .52, -.8)); }
  p.push(pt(sph(.5, 12, 6), S, 0, 9.1, -.8, 0, 0, 0, 1.2, .5, 1.2), pt(sph(.26), 0xf0c23c, 0, 9.5, -.8), pt(cyl(.01, .1, .5, 8), 0xf0c23c, 0, 9.95, -.8), pt(cyl(.03, .03, 2.4, 5), 0x7a5a3a, .5, 10, -.8), pt(box(1.5, 2.1, .1), 0x5a2a1a, 0, 1.95, 1.22), pt(new THREE.TorusGeometry(.75, .1, 6, 14, Math.PI), S, 0, 3, 1.25));
  for (const x of [-1.8, 1.8]) p.push(pt(cyl(.16, .2, 2.7, 10), W, x, 2.2, 2.7), pt(sph(.2, 8, 6), S, x, 3.6, 2.7)); p.push(pt(box(4.4, .22, 2.2), S, 0, 3.75, 2.2), pt(cyl(.05, .22, .3, 10), 0xd4a017, 0, 3.25, 2.6));
  for (let i = 0; i < 17; i++) { const t = i / 8 - 1; p.push(pt(sph(.09, 6, 5), i % 2 ? 0xff8a00 : 0xffc21a, t * 1.8, 3.5 - .5 * (1 - t * t), 3.25)); }
  g.add(mesh(p)); const f = flag(1.5, .8, 0xff7a00); f.position.set(.5, 10.7, -.8); g.add(f);
  const d = sign(2.6, .5, board('#7a1020', '#ffd76a', ['शिव मंदिर']), 'mandir', .2); d.position.set(0, 4.05, 3.32); g.add(d); return g;
}
function dhaba(i, L) {
  const g = new THREE.Group(), p = [pt(box(7, 3, .2), 0x2f8f83, 0, 1.5, -2), pt(box(.2, 3, 4), 0x2f8f83, 3.4, 1.5, 0), pt(box(.2, 3, 4), 0x2f8f83, -3.4, 1.5, 0), pt(box(7.8, .14, 6), 0xa8552e, 0, 3.15, .6, .09), pt(cyl(.07, .07, 3, 6), 0x6b4529, 3.5, 1.4, 3.2), pt(cyl(.07, .07, 3, 6), 0x6b4529, -3.5, 1.4, 3.2), pt(box(3, 1, .8), 0xd9c39a, -1.4, .5, 1.2), pt(cyl(.34, .3, .3, 12), 0xc8ccd0, -2.2, 1.15, 1.2), pt(cyl(.2, .16, .35, 10), 0xb87333, -1.4, 1.2, 1.2), ...[0, 1, 2, 3].map(k => pt(cyl(.05, .04, .12, 7), 0xc0703a, -.8 + k * .16, 1.06, 1.35))];
  for (const x of [1.6]) { for (const [a, b] of [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]]) p.push(pt(cyl(.045, .045, .5, 5), 0x6b4529, x + a, .25, 2 + b)); p.push(pt(box(1.95, .07, .95), 0xe4c48a, x, .5, 2), pt(box(1.95, .075, .2), 0xc2331f, x, .505, 2)); }
  g.add(mesh(p)); const b = sign(6.4, 1.1, board('#b0182c', '#ffe08a', [L.dh[i % 3]], '#ffc414'), 'dh' + L.id + i % 3, .25); b.position.set(0, 3.95, 3.3); g.add(b);
  const bulb = new THREE.Mesh(sph(.14, 8, 6), G.glowMat); bulb.position.set(0, 2.6, 1.5); g.add(bulb); return g;
}
function pump() {
  const g = new THREE.Group(); g.add(mesh([pt(box(9, .4, 6), 0xf5f5f5, 0, 5, 0), pt(box(9.1, .3, 6.1), 0xe4572e, 0, 4.75, 0), pt(cyl(.16, .16, 4.8, 8), 0xe8e8e8, 3.4, 2.4, 0), pt(cyl(.16, .16, 4.8, 8), 0xe8e8e8, -3.4, 2.4, 0), pt(box(1, 1.7, .7), 0xe4572e, -1.2, .95, 0), pt(box(1, 1.7, .7), 0x1c5fa8, 1.2, .95, 0), pt(box(.7, .4, .72), 0x1a2226, -1.2, 1.45, 0), pt(box(.7, .4, .72), 0x1a2226, 1.2, 1.45, 0), pt(box(5, .2, 1.6), 0xb8b4aa, 0, .08, 0)]));
  const b = sign(8.4, 1.3, board('#ffffff', '#c2331f', ['पेट्रोल पंप'], '#1c5fa8'), 'pump', .4); b.position.set(0, 5.9, 3); g.add(b); const b2 = b.clone(); b2.position.z = 2.95; b2.rotation.y = Math.PI; g.add(b2); return g;
}
function shelter(name) {
  const g = new THREE.Group(); g.add(mesh([pt(box(3.6, .14, 2), 0x1c5fa8, 0, 2.6, 0, -.08), pt(cyl(.06, .06, 2.6, 6), 0xf0c23c, 1.6, 1.3, .7), pt(cyl(.06, .06, 2.6, 6), 0xf0c23c, -1.6, 1.3, .7), pt(box(3.5, 1.7, .1), 0xe9dcc0, 0, 1.4, -.8), pt(box(3, .1, .5), 0x8a5a34, 0, .55, -.4), pt(box(.1, .5, .4), 0x8a5a34, 1.2, .27, -.4), pt(box(.1, .5, .4), 0x8a5a34, -1.2, .27, -.4)]));
  const b = sign(3.4, .7, board('#f7c820', '#1b1b1b', [name]), 'st' + name, .25); b.position.set(0, 3.05, .9); g.add(b); return g;
}

/* ---------- cloth in the wind ---------- */
function clothMat(o) { return atmo(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o }), { key: 'cloth', wind: true, vMain: `vec3 fp=(modelMatrix*vec4(position,1.)).xyz; float fw=uv.x*step(.5,uv.y*0.+uFlag)+(1.-uv.y)*step(uFlag,.5); transformed.z+=sin(uTime*7.+fp.x*2.6+fp.z*2.6+uv.y*2.)*.16*fw; transformed.y-=fw*fw*.10*uFlag;`, vPars: 'uniform float uFlag;', uniforms: { uFlag: { value: o.flagLike ?? 1 } } }); }
const flagMats = {};
function flag(w, h, color) { const g = new THREE.PlaneGeometry(w, h, 10, 4); g.translate(w / 2, 0, 0); if (!flagMats[color]) { flagMats[color] = clothMat({ color }); } const m = new THREE.Mesh(g, flagMats[color]); m.castShadow = true; return m; }
/* prayer flags: one merged strip, sagging between two poles */
const bunting = atmo(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'bunt', wind: true, vPars: 'attribute float hang;', vMain: 'vec3 fp=(modelMatrix*vec4(position,1.)).xyz; transformed.z+=hang*(sin(uTime*5.+position.x*2.3)*.26+.18); transformed.y+=hang*(.08+.08*sin(uTime*6.1+position.x*3.));' });
function prayerFlags(cols, w = 15, h = 6.4) {
  const g = new THREE.Group(), pos = [], nor = [], col = [], hang = [], C = cols.map(c => new THREE.Color(c)), n = 26, y = x => h - 1.5 * (1 - (2 * x / w) ** 2);
  for (let i = 0; i < n; i++) { const a = -w / 2 + (i + .08) * w / n, b = -w / 2 + (i + .92) * w / n, c = C[i % 5], q = [[a, y(a), 0], [b, y(b), 0], [a, y(a) - .55, 1], [a, y(a) - .55, 1], [b, y(b), 0], [b, y(b) - .55, 1]]; for (const v of q) { pos.push(v[0], v[1], 0); hang.push(v[2]); nor.push(0, .5, .87); col.push(c.r, c.g, c.b); } }
  const b = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['hang', hang, 1]]) b.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  const m = new THREE.Mesh(b, bunting); m.castShadow = true; g.add(m, mesh([pt(cyl(.07, .1, h + 1.5, 6), 0x7a5a3a, w / 2, h / 2 - .7, 0), pt(cyl(.07, .1, h + 1.5, 6), 0x7a5a3a, -w / 2, h / 2 - .7, 0)])); return g;
}

function milestone(t, n) {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.4, 0); s.lineTo(-.4, .8); s.absarc(0, .8, .4, Math.PI, 0, true); s.lineTo(.4, 0);
  const top = new THREE.Shape(); top.moveTo(-.4, .8); top.absarc(0, .8, .4, Math.PI, 0, true); const e = { depth: .24, bevelEnabled: false };
  g.add(mesh([pt(new THREE.ExtrudeGeometry(s, e), 0xf5f2e8), pt(new THREE.ExtrudeGeometry(top, { depth: .26, bevelEnabled: false }), 0xf7c820, 0, -.03, -.01, 0, 0, 0, 1.04)]));
  const b = sign(.7, .56, (x, w, h) => { x.fillStyle = '#f5f2e8'; x.fillRect(0, 0, w, h); text(x, t, w / 2, h * .28, 150, '#111', w - 20); text(x, n, w / 2, h * .74, 170, '#111', w - 20); }, 'ms' + t + n); b.position.set(0, .48, .255); g.add(b); g.scale.setScalar(1.35); return g;
}
function roadSign(i, L) { const g = new THREE.Group(), l = L.say[i % L.say.length]; g.add(mesh([pt(cyl(.05, .05, 2.6, 6), 0x9a9a9a, .9, 1, 0), pt(cyl(.05, .05, 2.6, 6), 0x9a9a9a, -.9, 1, 0), pt(box(2.8, 1.5, .06), 0x8a8a8a, 0, 2.6, -.04)])); const b = sign(2.7, 1.4, board('#f7c820', '#16161a', l), 'say' + L.id + i % L.say.length, .12); b.position.set(0, 2.6, .01); g.add(b); return g; }
function rupee() { const m = new THREE.Mesh(bake([pt(cyl(.42, .42, .09, 20), 0xf7b718, 0, 0, 0, HP)]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7a4a00, emissiveIntensity: .7 })); atmo(m.material, { key: 'coin' }); const s = (x, w, h) => { x.fillStyle = '#ffcf3a'; x.fillRect(0, 0, w, h); x.font = 'bold 400px "Nirmala UI",Arial'; x.fillStyle = '#8a4a00'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₹', w / 2, h / 2 + 20); }; for (const k of [0, 1]) { const b = sign(.5, .5, s, 'rs', .35); b.position.z = k ? -.05 : .05; b.rotation.y = k * Math.PI; m.add(b); } return m; }

/* ---------- animals of the other places (nose +z, like the cow) ---------- */
const legs = (c, x, z, h, a = .1, b = .08) => [[x, z], [-x, z], [x, -z], [-x, -z]].map(([p, q]) => pt(cyl(a, b, h, 6), c, p, h / 2, q));
function camel() { const c = 0xc99a5b, g = new THREE.Group(); g.add(mesh([...legs(c, .24, .62, 1.35), pt(sph(.5, 12, 8), c, 0, 1.6, 0, 0, 0, 0, .82, .8, 1.9), pt(sph(.42, 9, 7), 0xb98948, 0, 2.05, -.05, 0, 0, 0, .75, 1, 1), pt(cyl(.13, .22, 1, 7), c, 0, 1.85, 1.12, .9), pt(cyl(.12, .14, .85, 7), c, 0, 2.4, 1.5, .12), pt(sph(.17, 8, 6), c, 0, 2.82, 1.68, .2, 0, 0, .85, .85, 1.7), pt(cyl(.02, .03, .7, 5), c, 0, 1.45, -.98, -.2), pt(box(.95, .06, .9), 0xc2215a, 0, 1.98, -.05), pt(box(.98, .5, .7), 0xf0a202, 0, 1.75, -.05), pt(new THREE.TorusGeometry(.2, .05, 6, 12), 0xe0245e, 0, 2.15, 1.42, 1.3), ...[-1, 1].map(s => pt(cyl(.02, .05, .15, 5), c, s * .12, 3, 1.55))])); return g; }
function yak() { const c = 0x2e2522, g = new THREE.Group(); g.add(mesh([...legs(c, .24, .5, .8), pt(sph(.55, 12, 8), c, 0, 1.15, 0, 0, 0, 0, .85, .85, 1.7), pt(cyl(.42, .56, .7, 10), 0x1f1816, 0, .72, 0, 0, 0, 0, .95, 1, 1.6), pt(sph(.35, 8, 6), 0x3b302b, 0, 1.55, .45), pt(sph(.24, 9, 7), c, 0, 1.3, 1.05, .4, 0, 0, .9, 1, 1.25), pt(sph(.13, 7, 5), 0xb9a894, 0, 1.15, 1.3), ...[-1, 1].flatMap(s => [pt(cyl(.03, .06, .4, 6), 0xd8cbb0, s * .32, 1.52, 1, 0, 0, -s * 1.2), pt(cyl(.01, .035, .35, 6), 0xd8cbb0, s * .5, 1.75, 1, 0, 0, s * .1)]), pt(sph(.2, 7, 5), 0xe8dfd0, 0, .85, -1, 0, 0, 0, .7, 1.8, .7), pt(new THREE.TorusGeometry(.3, .05, 6, 12), 0xd9263a, 0, 1.2, .82, .5)])); return g; }
function elephant() { const c = 0x6d6a6c, G0 = 0xf0b429, g = new THREE.Group(), p = [...legs(c, .5, .75, 1.5, .27, .25), pt(sph(1, 14, 10), c, 0, 2, 0, 0, 0, 0, .95, .95, 1.45), pt(sph(.6, 12, 9), c, 0, 2.5, 1.55, 0, 0, 0, 1, 1.1, .9), pt(box(.62, .8, .1), G0, 0, 2.75, 2.03, -.25), pt(box(1.95, .06, 1.2), 0xb0182c, 0, 2.93, -.1), pt(box(1.96, .9, 1), 0xb0182c, 0, 2.4, -.1), pt(box(1.98, .1, 1.05), G0, 0, 1.98, -.1), pt(cyl(.03, .05, 1, 5), c, 0, 1.7, -1.42, -.2)]; for (let i = 0; i < 5; i++) p.push(pt(cyl(.2 - i * .028, .22 - i * .028, .46, 8), c, 0, 2.2 - i * .4, 2.05 + Math.sin(i * .8) * .12)); for (const s of [-1, 1]) p.push(pt(sph(.55, 9, 7), 0x7b7779, s * .72, 2.45, 1.3, 0, s * .5, 0, .85, 1.1, .14), pt(cyl(.02, .07, .7, 6), 0xf5efdf, s * .28, 1.95, 2.25, 1.0)); g.add(mesh(p)); return g; }

/* ---------- buildings of the other places ---------- */
const winAt = l => new THREE.Mesh(bake(l.map(([x, y, z, w = .7, h = .9]) => pt(box(w, h, .05), 0xffffff, x, y, z))), G.glowMat);
function jhopdi(i) { const g = new THREE.Group(), w = [0xc98d58, 0xd9a66c, 0xb9784a][i % 3], p = [pt(cyl(2.4, 2.5, 2.4, 16), w, 0, 1, 0), pt(cyl(2.55, 2.55, .25, 16), 0xf5ead6, 0, .5, 0), pt(new THREE.ConeGeometry(3.3, 2.3, 16), 0xb08a4a, 0, 3.3, 0), pt(cyl(.1, .25, .5, 6), 0x8a6a34, 0, 4.5, 0), pt(box(1, 1.7, .2), 0x2f6f8f, 0, 1, 2.42)]; for (let k = 0; k < 12; k++) { const a = k * .5236 + .26; p.push(pt(new THREE.OctahedronGeometry(.18), 0xffffff, Math.sin(a) * 2.45, 1.5, Math.cos(a) * 2.45, 0, a, 0, 1, 1, .3)); } p.push(pt(box(4.6, .7, .2), w, 4, .2, 1.4), pt(cyl(.32, .22, .5, 10), 0x9a4a2a, 2.9, .3, 2.5), pt(cyl(.32, .22, .5, 10), 0x9a4a2a, 3.6, .3, 2.7)); g.add(mesh(p), winAt([[1.3, 1.4, 2.12, .5, .5], [-1.3, 1.4, 2.12, .5, .5]])); return g; }
const chhatri = (x, y, z, s, c, t) => [...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => pt(cyl(.1 * s, .12 * s, 1.5 * s, 6), c, x + a * .7 * s, y + .75 * s, z + b * .7 * s)), pt(box(1.9 * s, .16 * s, 1.9 * s), c, x, y + 1.55 * s, z), pt(sph(.85 * s, 12, 7), t, x, y + 1.65 * s, z, 0, 0, 0, 1, .9, 1), pt(cyl(.01, .07 * s, .5 * s, 5), 0xf0c23c, x, y + 2.6 * s, z)];
function qila() { const S = 0xd99a5b, D = 0xc07f45, g = new THREE.Group(), p = [pt(box(9.4, 4.6, 4), S, 0, 1.9, -1), pt(box(9.8, .3, 4.4), D, 0, 4.3, -1), pt(box(3.2, 5.8, 1.2), S, 0, 2.5, 1.2), pt(box(1.9, 3, .1), 0x5a2a1a, 0, 1.4, 1.82), pt(new THREE.TorusGeometry(.95, .14, 6, 14, Math.PI), D, 0, 2.9, 1.82)]; for (const s of [-1, 1]) p.push(pt(cyl(1.25, 1.5, 6, 14), S, s * 4.6, 2.4, .8), pt(cyl(1.5, 1.4, .4, 14), D, s * 4.6, 5.4, .8), ...chhatri(s * 4.6, 5.6, .8, .9, S, D)); p.push(...chhatri(0, 5.4, 1, 1.05, S, D)); for (let i = -6; i <= 6; i++) if (Math.abs(i) > 2) p.push(pt(box(.42, .5, .3), S, i * .6, 4.65, 1)); g.add(mesh(p), winAt([-3, -2.2, 2.2, 3].map(x => [x, 3, 1.02, .4, .8]))); const d = sign(2.6, .55, board('#7a1020', '#ffd76a', ['केसरगढ़ क़िला']), 'qila', .2); d.position.set(0, 4.5, 1.84); g.add(d); const f = flag(1.5, .8, 0xff7a00); f.position.set(0, 8.4, 1); g.add(f); return g; }
function gharKL(i) { const R = 0xb5482c, W = [0xf7f0e0, 0xf2dfb0, 0xcfe6da][i % 3], w = 0x5f3d25, g = new THREE.Group(), p = [pt(box(7, .6, 5.6), 0x8a6a58, 0, .1, 0), pt(box(6, 2.6, 4), W, 0, 1.7, -.4), pt(gable(8.2, 2.1, 6.4), R, 0, 2.95, 0), pt(gable(8.4, .5, 6.6), 0x8f3820, 0, 2.85, 0), pt(gable(2.6, 1.3, 1.6), R, 0, 3.05, 3.2), pt(box(1, 2, .1), w, 0, 1.4, 1.63)]; for (const x of [-3, -1.2, 1.2, 3]) p.push(pt(cyl(.1, .1, 2.6, 7), w, x, 1.6, 2.5)); g.add(mesh(p), winAt([[-1.9, 1.8, 1.63], [1.9, 1.8, 1.63]])); return g; }
function gopuram() { const g = new THREE.Group(), C = [0xe8b04a, 0x4aa3a0, 0xd9604c, 0x6f9f4a, 0xc85a8a], p = [pt(box(8, .8, 6), 0xb9a58c, 0, .1, 0), pt(box(5.6, 3.2, 3.6), 0xf1e2c4, 0, 2.1, 0), pt(box(1.7, 2.6, .1), 0x4a2416, 0, 1.8, 1.84)]; for (let i = 0; i < 6; i++) { const w = 5.4 - i * .66, y = 4 + i * 1.02; p.push(pt(box(w, .84, 3.4 - i * .36), C[i % 5], 0, y, 0), pt(box(w + .35, .18, 3.7 - i * .36), 0xf6e3b0, 0, y + .5, 0)); for (let k = 0; k < 7 - i; k++) p.push(pt(cyl(.13, .16, .62, 6), C[(i + k + 2) % 5], (k - (6 - i) / 2) * .68, y, 1.78 - i * .18), pt(sph(.13, 6, 5), 0xf6e3b0, (k - (6 - i) / 2) * .68, y + .36, 1.8 - i * .18)); } p.push(pt(cyl(.6, .6, 2.6, 12), C[0], 0, 10.1, 0, 0, 0, HP), ...[-.9, 0, .9].map(x => pt(cyl(.01, .13, .7, 7), 0xf0c23c, x, 11, 0))); for (const s of [-1, 1]) p.push(pt(cyl(.1, .3, 2.6, 8), 0xd4a017, s * 3.3, 1.6, 2.4), pt(sph(.18, 7, 5), 0xffc21a, s * 3.3, 3, 2.4)); g.add(mesh(p)); return g; }
function naav() { const g = new THREE.Group(), T = 0xb68a4e, D = 0x3a2618, p = [pt(sph(1, 14, 8), D, 0, .25, 0, 0, 0, 0, 1.9, .9, 7.4), pt(box(2.9, .15, 9), 0x8a5f38, 0, .95, 0), pt(cyl(1.75, 1.75, 7.4, 14, 1), T, 0, 2.1, -.3, HP, 0, 0, 1, 1, .95), pt(box(2.6, 1.3, 5), 0x8a5f38, 0, 1.6, -.6), pt(cyl(.05, .3, 2.2, 6), D, 0, 1.4, 7.2, .7), pt(cyl(.05, .3, 2.2, 6), D, 0, 1.4, -7.2, -.7)]; g.add(mesh(p)); const w = winAt([-2, -.6, .8].map(z => [z, 1.9, 1.78, .8, .6])); w.rotation.y = HP; const w2 = w.clone(); w2.rotation.y = -HP; g.add(w, w2); return g; }
function gharLA(i) { const W = 0xf3ece0, R = 0x8c2f22, g = new THREE.Group(), h = 2.6 + (i % 2) * 2.2, p = [pt(box(6, h + 1.2, 4.6), W, 0, h / 2 - .4, 0), pt(box(6.3, .35, 4.9), R, 0, h + .2, 0), pt(box(6.2, .3, 4.8), 0x9a7b4a, 0, h + .5, 0), pt(box(1, 1.9, .1), 0x6a3a1a, -1.5, .9, 2.33)]; const w = []; for (let y = 1.5; y < h; y += 2.2) for (const x of y < 2 ? [.6, 2] : [-1.8, 0, 1.8]) { p.push(pt(box(1.1, 1.25, .08), 0x2a1a14, x, y, 2.32), pt(box(1.3, .16, .3), R, x, y + .7, 2.4)); w.push([x, y, 2.38, .75, .9]); } g.add(mesh(p), winAt(w)); return g; }
function stupa() { const W = 0xf7f3ea, G0 = 0xe8b22e, g = new THREE.Group(), p = [pt(box(6.4, .9, 6.4), W, 0, .1, 0), pt(box(5, .8, 5), W, 0, .95, 0), pt(box(5.1, .16, 5.1), 0x8c2f22, 0, 1.35, 0), pt(box(3.9, .7, 3.9), W, 0, 1.75, 0), pt(cyl(2, 1.5, 2, 18), W, 0, 3, 0), pt(sph(2, 18, 8), W, 0, 4, 0, 0, 0, 0, 1, .55, 1), pt(box(1.2, .8, 1.2), G0, 0, 5.3, 0)]; for (let i = 0; i < 8; i++) p.push(pt(cyl(.5 - i * .05, .55 - i * .05, .25, 10), i % 2 ? G0 : 0xc2331f, 0, 5.85 + i * .27, 0)); p.push(pt(cyl(.5, .5, .08, 12), G0, 0, 8.05, 0), pt(sph(.2, 8, 6), G0, 0, 8.4, 0)); for (let i = 0; i < 5; i++) p.push(pt(cyl(.26, .26, .8, 10), 0xc8902a, -1.6 + i * .8, .95, 3.4), pt(box(.1, 1.1, .1), 0x8c2f22, -2 + i * .8, .9, 3.4)); p.push(pt(box(4.4, .12, .7), 0x8c2f22, 0, 1.5, 3.4)); g.add(mesh(p)); return g; }
G.Props = { kit: { pt, box, cyl, sph, mesh, sign, board }, camel, yak, elephant, jhopdi, qila, gharKL, gopuram, naav, gharLA, stupa, person, auto, truck, cow, house, mandir, dhaba, pump, shelter, prayerFlags, milestone, roadSign, rupee, signCache };
})();

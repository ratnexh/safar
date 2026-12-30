/* Surprises: turbo chai, flying ramps, Holi, one big wonder for each place, and passengers who are not what they seem.
   The road between two villages is a "leg". Even legs hold things on the road, odd legs hold an event.
   Nothing in this file ever counts as a bump, so a level stays fair. */
G.Surprise = X => {
const _t = G.t, { U, clamp, lerp, smooth, hash, road, nearest, terrain, ground, stopZ, STOPD, Snd } = G;
const { scene, car, P, S, say, put, onRoad, flat, sky, trucks, coins, best, saveBest } = X;
const { pt, box, cyl, sph, mesh, sign, board } = G.Props.kit, HP = Math.PI / 2, $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });

/* ---------- the album ---------- */
const LIST = { turbo: _t('चाय टर्बो'), udaan: _t('छतरी उड़ान'), holi: _t('होली'), yeti: _t('येति'), tornado: _t('रेत का बवंडर'), coconut: _t('नारियल की बारिश'), ufo: _t('उड़न तश्तरी'), giant: _t('महा-ऑटो'), diwali: _t('अचानक दिवाली'), notes: _t('नोटों की बारिश'), alien: _t('एलियन सवारी'), ghost: _t('भूतनी'), hero: _t('फ़िल्मी हीरो'), thief: _t('चोर और पुलिस') };
const found = id => { best.seen = best.seen || []; if (!best.seen.includes(id)) { best.seen.push(id); saveBest(); } };
const wow = (id, t, s = 2.8) => { found(id); say(t, s, true); };
const pay = n => { S.money += n; S.earned += n; };

/* ---------- particles: one pool for powder, sparks, dust and fireworks ---------- */
const N = 1500, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), siz = new Float32Array(N), vel = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), grav = new Float32Array(N), pg = new THREE.BufferGeometry();
for (const [k, a, n] of [['position', pos, 3], ['aC', col, 4], ['aS', siz, 1]]) pg.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec4 aC;attribute float aS;uniform float uH;varying vec4 vC;void main(){vC=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=aS>0.?min(aS*uH/max(.1,-m.z),260.):0.;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.12,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.layers.set(1); scene.add(pts);
let pi = 0; const tc = new THREE.Color();
function emit(x, y, z, vx, vy, vz, c, size, t, g = 0, hot = 1) { const i = pi; pi = (pi + 1) % N; tc.set(c); pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); col.set([tc.r * hot, tc.g * hot, tc.b * hot, 1], i * 4); siz[i] = size; life[i] = full[i] = t; grav[i] = g; }
function parts(dt) { let live = false; for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; live = true; life[i] -= dt; if (life[i] <= 0) { siz[i] = 0; continue; } const j = i * 3, k = Math.exp(-dt * 1.3); vel[j] *= k; vel[j + 2] *= k; vel[j + 1] = vel[j + 1] * k - grav[i] * dt; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt; col[i * 4 + 3] = Math.min(1, life[i] / full[i] * 1.6); } pts.visible = live; if (live) for (const k in pg.attributes) pg.attributes[k].needsUpdate = true; pm.uniforms.uH.value = X.R.domElement.height; }
const puff = (x, y, z, n, cs, size, sp, t, g = 0, hot = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = rnd(-.3, 1), r = Math.sqrt(1 - u * u) * sp * rnd(.4, 1); emit(x, y, z, Math.cos(a) * r, u * sp * rnd(.4, 1), Math.sin(a) * r, one(cs), size * rnd(.6, 1.3), t * rnd(.6, 1.2), g, hot); } };
const PINKS = [0xff2d87, 0xffc21a, 0x1fc4e8, 0x33c75a, 0x9b3df0, 0xff6a1a], FIRE = [0xff5a1a, 0xffb52e, 0xfff0a0];

/* ---------- screen layers ---------- */
const veil = $('veil'), splat = $('splat'); let veilV = 0, veilTo = 0, veilC = '';
const cover = (c, v) => { if (c) veil.style.background = veilC = c; veilTo = v; };
const flash = (c, v = .5) => { if (calm) return; cover(c, 0); veilV = v; };
const splash = (cs, n = 9) => { splat.style.transition = 'none'; splat.style.opacity = 1; splat.style.background = Array.from({ length: n }, () => { const c = one(cs), x = rnd(4, 96), y = rnd(6, 94), R = rnd(3, 8), a0 = rnd(0, 6); return Array.from({ length: 9 }, (_, k) => { const a = a0 + k * 1.1, d = k ? k < 5 ? R * .75 : R * rnd(1.5, 2.3) : 0, r = k ? k < 5 ? R * rnd(.4, .75) : R * rnd(.08, .22) : R; return `radial-gradient(circle at calc(${x}% + ${Math.cos(a) * d}vmin) calc(${y}% + ${Math.sin(a) * d}vmin),${c} 0 ${r}vmin,#0000 ${r + .25}vmin)`; }).join(','); }).join(','); splat.offsetWidth; splat.style.transition = 'opacity 1.8s .5s'; splat.style.opacity = 0; };

/* ---------- on the auto: umbrella and turbo flames ---------- */
const brolly = new THREE.Group(); { const p = [pt(cyl(.035, .035, 1.5, 6), 0x6b4529, 0, .7, 0)]; for (let i = 0; i < 12; i++) { const g = new THREE.SphereGeometry(2.1, 3, 6, i * Math.PI / 6, Math.PI / 6, 0, 1.15); p.push(pt(g, [0xe0245e, 0xffc21a, 0x1f8a70, 0xff7a00][i % 4], 0, -.4, 0, 0, 0, 0, 1, .85, 1)); } for (let i = 0; i < 24; i++) p.push(pt(sph(.07, 6, 4), i % 2 ? 0xffffff : 0xffc21a, Math.sin(i * .2618) * 1.92, .32, Math.cos(i * .2618) * 1.92)); const m = mesh(p); m.material = m.material.clone(); m.material.onBeforeCompile = G.propMat.onBeforeCompile; m.material.customProgramCacheKey = G.propMat.customProgramCacheKey; m.material.side = THREE.DoubleSide; brolly.add(m); brolly.position.set(0, 1.9, -.1); brolly.visible = false; car.body.add(brolly); }
const jets = new THREE.Group(); for (const s of [-1, 1]) for (const [r, l, c] of [[.17, 1.5, 0xff5a10], [.09, .95, 0xffe9a0]]) { const g = new THREE.ConeGeometry(r, l, 10, 1, true); g.translate(0, l / 2, 0); g.rotateX(-HP); const m = new THREE.Mesh(g, glow(new THREE.Color(c).multiplyScalar(2), { opacity: .85, blending: THREE.AdditiveBlending })); m.position.set(s * .4, .5, -1.48); jets.add(m); } jets.visible = false; car.body.add(jets);

/* ---------- things and creatures ---------- */
function chai() { const g = new THREE.Group(); g.add(mesh([pt(cyl(.62, .44, 1.15, 14), 0xb5642c, 0, .6, 0), pt(cyl(.64, .64, .1, 14), 0xf7ead0, 0, 1.18, 0), pt(cyl(.55, .55, .04, 14), 0x7a3a14, 0, 1.24, 0), pt(new THREE.TorusGeometry(.56, .05, 6, 18), 0xffc21a, 0, .8, 0, HP)])); const r = new THREE.Mesh(new THREE.TorusGeometry(1.15, .07, 6, 30), glow(0xffb52e, { opacity: .9 })); r.position.y = .75; g.add(r); g.userData.ring = r; return g; }
function ramp() { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(3, 0); s.lineTo(3, 1.7); const w = new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }); w.rotateY(-HP); w.translate(1.8, 0, 0); const p = [pt(w, 0xc2331f)], a = Math.atan2(1.7, 6); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) p.push(pt(box(1.5, .05, .42), i % 2 ? 0xffffff : 0xffc21a, k * .6, .33 + i * .4, -1.85 + i * 1.4, -a, k * .6, 0)); for (const k of [-1, 1]) p.push(pt(cyl(.07, .07, 3.6, 6), 0xffc21a, k * 1.95, 1.8, 2.9), pt(sph(.2, 8, 6), 0xe0245e, k * 1.95, 3.7, 2.9)); g.add(mesh(p)); const b = sign(3.8, .8, board('#7a1020', '#ffd76a', ['उड़ान']), 'ramp', .5); b.position.set(0, 3.9, 2.9); b.rotation.y = Math.PI; g.add(b); return g; }
function yeti() {
  const g = new THREE.Group(), W = 0xeef4fa, W2 = 0xcfdcea, F = 0x6f9fc4; g.add(mesh([pt(sph(1, 14, 10), W, 0, 2.3, 0, 0, 0, 0, 1.05, 1.25, .85), pt(sph(.72, 12, 8), W2, 0, 2.1, .38, 0, 0, 0, 1, 1.1, .7), pt(sph(.62, 12, 9), W, 0, 3.75, .1), pt(sph(.45, 10, 8), F, 0, 3.68, .42, 0, 0, 0, 1, 1, .6), ...[-1, 1].flatMap(s => [pt(sph(.13, 8, 6), 0xffffff, s * .18, 3.82, .66), pt(sph(.07, 6, 5), 0x111111, s * .18, 3.82, .77), pt(new THREE.ConeGeometry(.05, .16, 5), 0xffffff, s * .12, 3.42, .68, Math.PI), pt(new THREE.ConeGeometry(.12, .4, 6), 0x3a4654, s * .42, 4.3, .05, 0, 0, -s * .4)]), pt(box(.4, .1, .06), 0x2a1a24, 0, 3.5, .66), pt(new THREE.TorusGeometry(.62, .13, 6, 16), 0xd9263a, 0, 3.2, .1, HP)]));
  const limb = (x, y, l, r) => { const a = new THREE.Group(); a.position.set(x, y, 0); a.add(mesh([pt(cyl(r, r * .85, l, 9), W, 0, -l / 2, 0), pt(sph(r * 1.25, 9, 7), F, 0, -l, .06)])); g.add(a); return a; };
  g.userData = { a: [limb(.88, 3, 1.75, .34), limb(-.88, 3, 1.75, .34)], l: [limb(.45, 1.65, 1.45, .42), limb(-.45, 1.65, 1.45, .42)] }; g.scale.setScalar(1.75); return g;
}
function saucer() { const g = new THREE.Group(); g.add(mesh([pt(sph(4.6, 28, 10), 0xb9c4d2, 0, 0, 0, 0, 0, 0, 1, .2, 1), pt(cyl(4.7, 4.7, .18, 28), 0x5d6b7c), pt(cyl(1.6, 1.1, .5, 18), 0x3d4754, 0, -.95, 0), pt(sph(.5, 10, 8), 0x6fd23c, 0, 1.45, 0, 0, 0, 0, 1, 1.15, 1)])); const d = new THREE.Mesh(sph(1.9, 18, 9), glow(0x9fe8ff, { opacity: .35 })); d.position.y = .7; g.add(d); const L = g.userData.L = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(sph(.26, 8, 6), new THREE.MeshBasicMaterial({ color: PINKS[i % 6] })); m.position.set(Math.sin(i * .5236) * 4.4, -.25, Math.cos(i * .5236) * 4.4); g.add(m); L.push(m); } const c = new THREE.CylinderGeometry(1.2, 3.2, 1, 24, 1, true); c.translate(0, -.5, 0); const b = new THREE.Mesh(c, glow(0x7dffb0, { opacity: .3, blending: THREE.AdditiveBlending })); b.position.y = -1; b.visible = false; g.add(b); g.userData.beam = b; return g; }
function funnel() { const g = new THREE.Group(); g.userData.r = []; for (let i = 0; i < 15; i++) { const r = 1.5 + i * .52 + i * i * .035, m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.16, r, 2.3, 18, 1, true), glow(i % 2 ? 0xc99355 : 0xb07a42, { opacity: .42 })); m.position.y = i * 1.9 + 1; g.add(m); g.userData.r.push(m); } return g; }
function jeep() { const g = new THREE.Group(); g.add(mesh([pt(box(1.9, .8, 3.9), 0xf2f2f2, 0, .95, 0), pt(box(1.92, .22, 3.92), 0x1c3f9a, 0, .95, 0), pt(box(1.8, .85, 2.1), 0xf2f2f2, 0, 1.75, -.35), pt(box(1.6, .6, .06), 0x23343c, 0, 1.78, .72), pt(box(1.4, .3, .06), 0x222222, 0, .95, 1.97), ...[-1, 1].flatMap(s => [1.25, -1.25].map(z => pt(cyl(.42, .42, .28, 14), 0x17171a, s * .9, .42, z, 0, 0, HP)))])); const b = sign(1.5, .34, board('#1c3f9a', '#ffffff', ['पुलिस']), 'police', .4); b.position.set(0, 1.27, 2.0); g.add(b); g.userData.s = [0xff2020, 0x2050ff].map((c, i) => { const m = new THREE.Mesh(box(.5, .22, .3), new THREE.MeshBasicMaterial({ color: c })); m.position.set(i ? .35 : -.35, 2.3, -.3); g.add(m); return m; }); return g; }
function who(sp, sit = false) {
  const p = [], y = sit ? -.38 : 0;
  if (sp === 'alien') p.push(pt(cyl(.12, .2, .75, 9), 0xc8d2dc, 0, 1 + y, 0), pt(cyl(.05, .05, .8, 6), 0x6fd23c, .1, .4, 0), pt(cyl(.05, .05, .8, 6), 0x6fd23c, -.1, .4, 0), pt(sph(.3, 14, 10), 0x6fd23c, 0, 1.66 + y, 0, 0, 0, 0, 1, 1.12, .95), ...[-1, 1].flatMap(s => [pt(sph(.12, 9, 7), 0x0c0c14, s * .13, 1.68 + y, .23, 0, 0, s * .5, .8, 1.3, .5), pt(cyl(.012, .012, .3, 4), 0x6fd23c, s * .12, 2.05 + y, 0, 0, 0, -s * .3), pt(sph(.05, 6, 5), 0xffe14a, s * .17, 2.2 + y, 0), pt(cyl(.04, .04, .55, 5), 0x6fd23c, s * .24, 1.1 + y, .06, .4, 0, s * .3)]));
  else if (sp === 'ghost') p.push(pt(cyl(.16, .4, 1.25, 12), 0xf4f6ff, 0, .68 + y * .5, 0), pt(sph(.16, 10, 8), 0xdfe6ee, 0, 1.52 + y, .02), pt(sph(.19, 10, 7), 0x0a0a0e, 0, 1.58 + y, -.05), pt(cyl(.2, .26, 1, 10), 0x0a0a0e, 0, 1.12 + y, -.13), ...[-1, 1].flatMap(s => [pt(sph(.035, 6, 5), 0xff1010, s * .06, 1.55 + y, .16), pt(cyl(.045, .045, .6, 5), 0xf4f6ff, s * .2, 1.25 + y, .27, HP)]));
  else if (sp === 'hero') p.push(pt(cyl(.075, .085, .8, 6), 0xffffff, .1, .4, 0), pt(cyl(.075, .085, .8, 6), 0xffffff, -.1, .4, 0), pt(cyl(.2, .19, .62, 9), 0xe8b32a, 0, 1.12 + y, 0), pt(sph(.15), 0xa86f48, 0, 1.6 + y, 0), pt(sph(.18, 10, 7), 0x120c0a, 0, 1.69 + y, -.03, 0, 0, 0, 1, .8, 1.1), pt(box(.27, .07, .05), 0x08080c, 0, 1.62 + y, .14), pt(new THREE.TorusGeometry(.17, .045, 6, 12), 0xd9263a, 0, 1.42 + y, 0, HP), pt(cyl(.05, .05, .55, 5), 0xe8b32a, .28, 1.45 + y, 0, 0, 0, 2.5), pt(cyl(.05, .05, .5, 5), 0xe8b32a, -.26, 1.12 + y, .05, .4, 0, -.4));
  else p.push(pt(cyl(.075, .085, .8, 6), 0x222226, .1, .4, 0), pt(cyl(.075, .085, .8, 6), 0x222226, -.1, .4, 0), pt(cyl(.18, .21, .62, 9), 0x222226, 0, 1.12 + y, 0), pt(cyl(.185, .2, .1, 9), 0xf2f2f2, 0, 1.2 + y, 0), pt(cyl(.2, .215, .1, 9), 0xf2f2f2, 0, 1 + y, 0), pt(sph(.15), 0xa86f48, 0, 1.6 + y, 0), pt(sph(.16, 10, 6), 0x222226, 0, 1.68 + y, -.02), pt(box(.29, .07, .05), 0x08080c, 0, 1.63 + y, .13), pt(sph(.3, 10, 8), 0xb08a4a, .42, 1.1 + y, -.02, 0, 0, 0, 1, 1.15, 1));
  return mesh(p);
}
const WHO = { alien: [_t('ज़ूज़ू'), _t('पृथ्वी अच्छी है, पर मीटर बहुत महँगा है!'), 3], ghost: [_t('सफ़ेद साड़ी वाली'), _t('भैया… शमशान घाट चलोगे?'), 2.5], hero: [_t('सुपरस्टार सितारा कुमार'), _t('चलो! पब्लिक पीछे पड़ी है!'), 2.5], thief: [_t('कल्लू चोर'), _t('भगाओ! पुलिस पीछे है!'), 4] };

/* ---------- things waiting on the road (even legs) ---------- */
const feats = new Map(), leg = z => Math.floor((z - stopZ(0)) / STOPD), even = j => ((j % 2) + 2) % 2 === 0;
const kind = j => even(j) ? (((j / 2) % 3) + 3) % 3 === 1 ? 'holi' : 'ramp' : null, rampZ = j => stopZ(j) + 235;
function makeFeat(j) {
  const f = { j, o: [], k: kind(j) }, z = stopZ(j), add = (m, a, d, r = 0) => { put(m, z + a, d, r); f.o.push(m); return m; };
  f.chai = add(chai(), 118, 2.2); f.chai.userData.y = f.chai.position.y;
  if (f.k === 'ramp') { const r = add(ramp(), 235, 2.2); r.rotation.order = 'YXZ'; r.rotation.x = -Math.atan(road(z + 235).g); }
  else { f.z = z + 245; for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; add(G.Props.person(j * 13 + i), 226 + i * 3.4, s * 6.3, -s * HP).userData.d = i; } f.crowd = f.o.slice(1); }
  return f;
}
const dropFeat = f => f.o.forEach(m => { scene.remove(m); flat(m); });
const noCow = z => { const j = leg(z), a = z - rampZ(j); return kind(j) === 'ramp' && a > -60 && a < 12; };

/* ---------- flying ---------- */
const floaters = [];              // coins and notes in the air
function skyCoins(v, vy, alt, n = 11) { let z = P.z, h = alt, u = vy; const d0 = nearest(P.x, P.z, {}).d; for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { u = Math.max(-4.2, u - (u > 0 ? 9.8 : 3) * .08); h += u * .08; z += v * .08; } if (h < 1.2) break; const q = onRoad(z, clamp(d0, -3.5, 3.5) + Math.sin(i * .8) * 1.1), m = X.coin(); m.position.set(q.x, road(z).y + h + .9, q.z); m.rotation.y = q.h; scene.add(m); floaters.push({ m, r: 3, n: 5, t: 14, coin: 1 }); } }
function launch(vy) { P.vy = vy; P.alt = Math.max(P.alt, .1); Snd.sweep(260, 900, .5, .16); }
let carry = null; const lift = (h, t, spin = 0) => { carry = { h, t, spin }; P.vy = 0; P.alt = Math.max(P.alt, .1); };
/* called from drive(), after the speed is known */
function fly(dt) {
  if (carry) { P.v += (31 - P.v) * Math.min(1, dt * 2); P.alt += (carry.h - P.alt) * Math.min(1, dt * 1.5); P.yaw += carry.spin * dt; carry.t -= dt; if (carry.t < 0 || rem() < 175) { carry = null; P.vy = 0; } }
  else if (P.alt > 0) { P.vy = Math.max(-4.2, P.vy - (P.vy > 0 ? 9.8 : 3) * dt); P.alt += P.vy * dt; if (P.alt <= 0) { P.alt = P.vy = 0; P.hit = Math.max(P.hit, .5); Snd.thud(); puff(P.x, P.y + .3, P.z, 26, [0xcbb592, 0xe5d6ba], 1.5, 5, .9); } }
  if (!carry) P.yaw += (Math.round(P.yaw / 6.28319) * 6.28319 - P.yaw) * Math.min(1, dt * 4);
}

/* ---------- things thrown at you ---------- */
const shots = [], ballG = sph(.8, 12, 9);
function shoot(from, T, snow) { const d0 = nearest(P.x, P.z, {}).d, z = P.z + Math.max(3, P.v) * T, q = onRoad(z, clamp(d0 + rnd(-3, 3), -3.9, 3.9)), m = mesh([pt(ballG.clone(), snow ? 0xf4f9ff : 0x5f8f2e), ...(snow ? [] : [pt(cyl(.1, .16, .3, 6), 0x4a3a1e, 0, .85, 0)])]), r = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.75, 28), glow(0xff3b2a, { opacity: .85 })); r.rotation.x = -HP; r.position.set(q.x, road(z).y + .28, q.z); scene.add(m, r); shots.push({ m, r, from: from || new THREE.Vector3(q.x, road(z).y + 26, q.z), to: new THREE.Vector3(q.x, road(z).y + .6, q.z), t: 0, T, snow, arc: from ? 6 : 0 }); }
function shotsUp(dt) {
  for (let i = shots.length; i--;) {
    const s = shots[i]; s.t += dt; const u = Math.min(1, s.t / s.T), w = s.arc ? u : u * u; s.m.position.lerpVectors(s.from, s.to, w); s.m.position.y += Math.sin(u * Math.PI) * s.arc; s.m.rotation.x += dt * 7; s.r.scale.setScalar(1.7 - .7 * u);
    if (u < 1) continue; const near = Math.hypot(P.x - s.to.x, P.z - s.to.z) < 2.3 && P.alt < 1.5; puff(s.to.x, s.to.y, s.to.z, 22, s.snow ? [0xffffff, 0xdcecff] : [0xffffff, 0xe8f4e0, 0x7a5a30], 1.1, 6, .8, 6); Snd.blast(.25, .22, s.snow ? 900 : 260);
    if (near) { P.v *= .55; ev && ev.hit++; splash(s.snow ? ['#ffffffee', '#e3f0ffe0'] : ['#ffffffd8', '#eef8e8d0', '#6d512ed0']); say(s.snow ? _t('छपाक! बर्फ़ का गोला') : _t('धम्म! नारियल गिरा'), 1.4); }
    scene.remove(s.m, s.r); flat(s.m); flat(s.r); shots.splice(i, 1);
  }
}

/* ---------- events (odd legs) ---------- */
let ev = null, evN = 0, uni = 0, done = null, tipT = '', nightT = null, big = 0, storm = 0, stormC = '';
const rem = () => { if (S.trip) return stopZ(S.trip.to) - P.z; let j = leg(P.z) + 1; for (let i = 0; i < 4; i++, j++) { const s = X.stops.get(j); if (!s || s.who) break; } return stopZ(j) - P.z; };
const night = on => { if (on && nightT === null && sky.el > -.12) { nightT = sky.t; sky.jump(.94); } else if (!on && nightT !== null) { sky.jump(nightT); nightT = null; } };
const BOSS = { himachal: 'yeti', rajasthan: 'tornado', kerala: 'coconut', ladakh: 'ufo' };
const EV = {
  yeti: { d: 17, start(e) { e.m = yeti(); scene.add(e.m); e.side = -1; e.x = -1; e.horn = 0; wow('yeti', _t('येति आ गया!')); Snd.sweep(150, 55, 1, .4, 'sawtooth'); },
    step(e, dt) {
      const T = U.uTime.value, gap = e.out ? e.gap += dt * 22 : e.gap = lerp(e.gap ?? 60, 19 + Math.sin(T * .7) * 3, Math.min(1, dt * 2.2)); tipT = e.out ? '' : _t`हॉर्न बजाकर येति को भगाओ! ${e.horn}/3`;
      if (!e.out && (e.jump = (e.jump ?? 4) - dt) < 0) { e.jump = 5; e.side *= -1; } e.x += clamp(e.side - e.x, -dt * 1.5, dt * 1.5);
      const z = P.z + gap, q = onRoad(z, e.x * 8), hop = Math.abs(e.side - e.x) > .02 ? 4.5 * (1 - e.x * e.x) : 0; e.m.position.set(q.x, Math.max(terrain(q.x, q.z), hop ? road(z).y : -9) + hop + Math.abs(Math.sin(T * 9)) * .5, q.z); e.m.rotation.y = q.h + (e.out ? 0 : Math.PI);
      const { a, l } = e.m.userData; a.forEach((m, i) => { m.rotation.x = e.out ? -2.8 : Math.sin(T * 9 + i * 3.14) * 1.1; }); l.forEach((m, i) => { m.rotation.x = Math.sin(T * 9 + i * 3.14) * .9; });
      if (!e.out && gap < 32 && (e.s = (e.s ?? 1) - dt) < 0) { e.s = 1.35; a[0].rotation.x = -2.6; shoot(e.m.position.clone().add(new THREE.Vector3(0, 7, 0)), 1.15, true); }
      if (e.horn >= 3 && !e.out) { e.out = true; e.t = Math.max(e.t, 14.5); pay(100); Snd.good(); say(_t('येति डरकर भाग गया! +₹100'), 2.6, true); puff(P.x, P.y + 3, P.z + 6, 40, [0xffffff, 0xdcecff], 1, 9, 1.2, 4); }
    }, end(e) { if (!e.out) say(_t('येति थक गया और लौट गया'), 2); } },
  tornado: { d: 13, start(e) { e.m = funnel(); scene.add(e.m); wow('tornado', _t('रेत का बवंडर!')); Snd.blast(6, .3, 380); stormC = '#c98a45'; storm = 1; },
    step(e, dt) {
      const T = U.uTime.value; e.gap = Math.max(0, (e.gap ?? 95) - dt * (18 + P.v * .9)); const q = onRoad(P.z + e.gap, nearest(P.x, P.z, {}).d * (e.gap < 40 ? 1 : 0)); if (!e.gone) e.m.position.set(q.x, road(P.z + e.gap).y - 1, q.z);
      e.m.userData.r.forEach((m, i) => { m.rotation.y -= dt * (9 - i * .35); m.position.x = Math.sin(T * 2.4 + i * .42) * i * .13; m.position.z = Math.cos(T * 2 + i * .4) * i * .13; });
      for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28), r = rnd(2, 7); emit(e.m.position.x + Math.cos(a) * r, e.m.position.y + rnd(0, 14), e.m.position.z + Math.sin(a) * r, -Math.sin(a) * 14, 4, Math.cos(a) * 14 + P.v, one([0xd9a663, 0xb07a42]), rnd(.5, 1.6), .8); }
      if (!e.up && e.gap <= 2) { e.up = 1; lift(11, 5.5, 5.5); skyRow(6, 11); say(_t('ऑटो उड़ गया! पकड़ के बैठो!'), 2.4, true); }
      if (e.up && !carry && !e.gone) { e.gone = 1; storm = 0; Snd.good(); } if (e.gone) { e.m.scale.multiplyScalar(1 - dt * .9); e.m.position.y -= dt * 4; } if (e.gone && P.alt <= 0) e.t = 99;
    }, end() { storm = 0; } },
  ufo: { d: 17, start(e) { e.m = saucer(); scene.add(e.m); e.h = 17; wow('ufo', _t('उड़न तश्तरी!')); Snd.sweep(300, 1200, 2.2, .1, 'sine', 9); },
    step(e, dt) {
      const T = U.uTime.value; e.gap = Math.max(0, (e.gap ?? 120) - dt * (6 + (e.gap ?? 120) * .55)); e.h = e.off ? e.h + dt * 45 : lerp(e.h, carry ? 15 : 12, Math.min(1, dt * 1.7)); const c = car.g.position, u = e.m.userData, y = (carry ? P.y : c.y - P.alt) + e.h + (carry ? 1.5 : 0);
      e.m.position.set(c.x + Math.sin(T * 1.7) * e.gap * .1, lerp(e.m.position.y || y, y, Math.min(1, dt * 6)), c.z + e.gap); e.m.rotation.set(Math.sin(T * 2) * .08, T * 1.6, Math.cos(T * 1.8) * .08); u.L.forEach((m, i) => m.material.color.set(PINKS[(i + (T * 6 | 0)) % 6]).multiplyScalar(2));
      u.beam.visible = !!carry || (e.gap < 6 && !e.off); u.beam.scale.set(1, Math.max(1, e.m.position.y - c.y), 1);
      if (!e.up && e.gap < 2.2) { e.up = 1; lift(10, 5.5, 1.6); skyRow(6, 10); Snd.sweep(180, 700, 3, .14, 'sine', 14); say(_t('एलियन ऑटो उठा ले गए!'), 2.4, true); }
      if (e.up && !carry && !e.off) { e.off = 1; say(_t('एलियन बोले: फिर मिलेंगे!'), 2.2); } if (e.off && P.alt <= 0 && e.h > 60) e.t = 99;
    } },
  coconut: { d: 15, start(e) { wow('coconut', _t('तूफ़ान! सिर बचाओ, नारियल गिर रहे हैं!'), 3); stormC = '#31424c'; storm = .75; rain.visible = true; e.b = 1.6; },
    step(e, dt) {
      tipT = _t('लाल घेरे से बचो!'); if (e.t < 11.5 && (e.s = (e.s ?? 1.6) - dt) < 0) { e.s = .75; shoot(null, 1.35, false); }
      if ((e.b -= dt) < 0) { e.b = rnd(3, 5); flash('#eaf4ff', .55); setTimeout(() => S.mode === 'play' && Snd.blast(1.8, .5, 130), 350); }
      if (e.t > 11.5 && !e.r) { e.r = 1; storm = 0; rain.visible = false; tipT = ''; const n = e.hit ? 30 : 90; pay(n); Snd.good(); say(e.hit ? _t`तूफ़ान रुक गया! +₹${n}` : _t`एक भी नारियल नहीं लगा! +₹${n}`, 2.6, true); e.m = bow(); const q = onRoad(P.z + 75, 0); e.m.position.set(q.x, road(P.z + 75).y - 2, q.z); e.m.rotation.y = q.h; scene.add(e.m); }
      if (e.r) tipT = '';
    }, end() { storm = 0; rain.visible = false; } },
  giant: { d: 11, start() { big = 1; for (const a of [120, 200, 280, 350]) if (trucks.every(t => Math.abs(t.z - P.z - a) > 25)) { const g = G.Props.truck(a / 10 | 0); scene.add(g); trucks.push({ g, z: P.z + a, v: 8, honk: 0 }); } wow('giant', _t('महा-ऑटो! ट्रक उड़ा दो!')); Snd.sweep(90, 420, 1.2, .3, 'square'); }, step(e, dt) { tipT = e.t < 10 ? _t`महा-ऑटो: ${Math.ceil(10 - e.t)}` : ''; if (e.t > 10) big = 0; if (P.v > 3 && Math.random() < dt * 14) emit(P.x + rnd(-2, 2), P.y + .4, P.z - 3, rnd(-2, 2), 2, -2, 0xcbb592, 2.2, .7); }, end() { big = 0; } },
  notes: { d: 13, start() { wow('notes', _t('नोटों की बारिश! लूट लो!')); Snd.good(); }, step(e, dt) { if (e.t < 10 && (e.s = (e.s ?? 0) - dt) < 0) { e.s = .07; const z = P.z + P.v * 1.8 + rnd(0, 30), q = onRoad(z, rnd(-4, 4)), m = note(); m.position.set(q.x, road(z).y + 9, q.z); scene.add(m); floaters.push({ m, r: 2.4, n: 5, t: 9, fall: road(z).y + .8, w: rnd(0, 6) }); } } },
  diwali: { d: 14, start() { if (!S.lv) night(true); wow('diwali', _t('अचानक दिवाली!')); }, step(e, dt) { if (e.t < 12.5 && (e.s = (e.s ?? .2) - dt) < 0) { e.s = .42; const q = onRoad(P.z + rnd(60, 115), rnd(-38, 38)), c = one(PINKS); puff(q.x, road(q.z).y + rnd(17, 34), q.z, 110, [c, c, 0xfff0c0], 1.5, 27, 1.8, 4, 3); Snd.blast(.5, .16, 200); Snd.sweep(1400, 500, .35, .02); if (Math.random() < .5) pay(2); } }, end() { night(false); } }
};
function note() { return sign(1.5, .68, (x, w, h) => { x.fillStyle = '#d58cc0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 12; x.strokeRect(16, 16, w - 32, h - 32); x.font = 'bold 170px "Nirmala UI",Arial'; x.fillStyle = '#5c1f4c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₹', w / 2, h / 2 + 10); }, 'note', .5); }
function bow() { const g = new THREE.Group(); [0xe5322d, 0xf58220, 0xf7d417, 0x35b44a, 0x2a7fd6, 0x7a3cc0].forEach((c, i) => g.add(new THREE.Mesh(new THREE.TorusGeometry(30 - i * 1.3, .66, 6, 60, Math.PI), glow(c, { opacity: .5 })))); return g; }
function skyRow(t, h) { for (let i = 0; i < 15; i++) { const z = P.z + 32 + i * 9, q = onRoad(z, nearest(P.x, P.z, {}).d + Math.sin(i * .7) * 1.4), m = X.coin(); m.position.set(q.x, road(z).y + h + .8, q.z); scene.add(m); floaters.push({ m, r: 4.5, n: 5, t: 15, coin: 1 }); } }
/* rain: lines wrapped around the camera on the graphics card */
const rain = (() => { const n = 900, a = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = [rnd(0, 40), rnd(0, 24), rnd(0, 40)]; a.set([...p, ...p], i * 6); e[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1)); const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: new THREE.Vector3() } }, vertexShader: 'attribute float aE;uniform float uTime;uniform vec3 uC;void main(){vec3 s=vec3(40.,24.,40.),o=position;o.y-=uTime*26.;vec3 p=mod(o-uC+s*.5,s)-s*.5+uC;p.y+=aE*.8;p.x+=aE*.08;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.8,.88,.95,.38);}' })); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return m; })();

function begin(id) { stop(); ev = { id, t: 0, hit: 0 }; EV[id].start(ev); }
function stop() { if (!ev) return; const e = ev; ev = null; EV[e.id].end?.(e); if (e.m) { scene.remove(e.m); flat(e.m); } tipT = ''; }
function events(dt) {
  if (ev) { ev.t += dt; EV[ev.id].step(ev, dt); if (ev && (ev.t > EV[ev.id].d || (rem() < 70 && !carry && P.alt <= 0))) stop(); return; }
  if (S.mode !== 'play') return; const j = leg(P.z), a = P.z - stopZ(j);
  if (even(j) || done === j || a < 45 || a > 190 || P.alt > 0 || rem() < 215 || P.v < 6) return; done = j;
  if (evN++ % 2 === 0) return begin(BOSS[G.loc.id]);
  let k = ['giant', 'diwali', 'notes'][uni++ % 3]; if (k === 'diwali' && (nightT !== null || (S.lv && sky.el > -.05))) k = 'notes'; begin(k);
}

/* ---------- odd passengers ---------- */
let cop = null, ride = null, pick = 0;
const special = j => { if ((((j % 3) + 3) % 3) !== 1) return null; const k = ['alien', 'ghost', 'hero', 'thief'][(Math.floor(j / 3) + pick) % 4]; return k === 'thief' && S.lv ? 'hero' : k; };
function board_(sp, seat) { ride = { sp, t: 0, seat }; found(sp); if (sp === 'ghost') { night(true); Snd.laugh(); } if (sp === 'thief') { cop = { m: jeep(), gap: 48 }; scene.add(cop.m); } if (sp === 'hero') puff(P.x, P.y + 2, P.z, 60, PINKS, .35, 8, 1.8, 5); if (sp === 'alien') Snd.sweep(500, 1500, .7, .1, 'sine', 12); }
function leave(sp, ok) { ride = null; if (cop) { scene.remove(cop.m); flat(cop.m); cop = null; } cover('', 0); if (sp === 'ghost') { night(false); if (ok) Snd.laugh(); } if (!ok) return; if (sp === 'ghost') puff(P.x, P.y + 1.6, P.z, 50, [0xffffff, 0xcfe0ff], 1.6, 5, 1.6, -1); if (sp === 'hero') puff(P.x, P.y + 2, P.z, 90, PINKS, .4, 10, 2, 5); if (sp === 'alien') { const m = saucer(); m.userData.beam.visible = true; scene.add(m); extra.push({ m, t: 0, x: P.x, y: P.y, z: P.z + 6 }); Snd.sweep(300, 1300, 2, .1, 'sine', 10); } }
const extra = [];
function passengers(dt) {
  for (let i = extra.length; i--;) { const e = extra[i]; e.t += dt; const h = e.t < 1.4 ? lerp(45, 11, smooth(0, 1.4, e.t)) : 11 + Math.max(0, e.t - 2.4) ** 2 * 26; e.m.position.set(e.x, e.y + h, e.z); e.m.rotation.y += dt * 2; e.m.userData.beam.scale.y = h; if (e.t < 2.4) emit(e.x + rnd(-1, 1), e.y, e.z + rnd(-1, 1), 0, 8, 0, 0x7dffb0, .4, 1, 0, 2); if (e.t > 4) { scene.remove(e.m); flat(e.m); extra.splice(i, 1); } }
  if (!ride) return; ride.t += dt; const t = ride.t, sp = ride.sp;
  if (sp === 'alien' && !ev && P.alt <= 0 && P.v > 9 && rem() > 110 && (ride.n = (ride.n ?? 2.5) - dt) < 0) { ride.n = 4; launch(5.5); puff(P.x, P.y + .3, P.z, 20, [0x7dffb0], .5, 4, .8, 0, 2); }
  if (sp === 'ghost') { const s = ride.seat; s.visible = Math.sin(t * 2.3) + Math.sin(t * 5.1) > -.9; s.position.y = Math.sin(t * 1.7) * .12; s.rotation.y = Math.sin(t * .8) > .55 ? Math.PI : 0; if ((ride.n = (ride.n ?? 9) - dt) < 0) { ride.n = 11; Snd.laugh(); say(_t('सीट पर… कोई नहीं है?!'), 2); } }
  if (sp === 'hero' && P.v > 4 && (ride.n = (ride.n ?? .5) - dt) < 0) { ride.n = .3; const q = onRoad(P.z + rnd(10, 40), one([-7, 7])); emit(q.x, q.y + 1.6, q.z, 0, 0, 0, 0xffffff, 3, .16, 0, 4); if (Math.random() < .3) Snd.tone(2400, 0, .04, .02, 'square'); }
  if (cop) {
    const u = cop.m.userData, on = Math.sin(t * 9) > 0; cop.gap = Math.min(90, cop.gap + (P.v - (P.alt > 0 ? 12 : Math.min(15.2, 7 + t * 2))) * dt); const z = P.z - Math.max(3, cop.gap), q = onRoad(z, clamp(nearest(P.x, P.z, {}).d - 1.6, -3, 3)); cop.m.position.set(q.x, q.y, q.z); cop.m.rotation.y = q.h; u.s[0].material.color.set(0xff2020).multiplyScalar(on ? 3 : .3); u.s[1].material.color.set(0x2050ff).multiplyScalar(on ? .3 : 3);
    if (!calm) { const k = clamp(1 - cop.gap / 45, 0, 1) * .3; cover(Math.sin(t * 5) > 0 ? 'radial-gradient(circle,#0000 45%,#ff2020)' : 'radial-gradient(circle,#0000 45%,#2050ff)', k); } if ((cop.s = (cop.s ?? 0) - dt) < 0) { cop.s = 1.1; Snd.sweep(650, 950, .5, clamp(.13 - cop.gap * .0014, .02, .13)); }
    if (!ev) tipT = _t`पुलिस ${cop.gap | 0} मीटर पीछे, भगाओ!`; if (cop.gap < 3.4) { const f = Math.min(40, S.money); S.money -= f; tipT = ''; X.endTrip(); say(_t`पकड़े गए! जुर्माना ₹${f | 0}`, 3, true); Snd.thud(); P.v *= .2; }
  }
}

/* ---------- every frame ---------- */
let turbo = 0, bigK = 0, fov = 58, hz = 1;
function update(dt) {
  if (S.mode === 'play') tipT = ''; const T = U.uTime.value, j0 = leg(P.z);
  for (let j = j0; j <= j0 + 1; j++) if (even(j) && !feats.has(j)) feats.set(j, makeFeat(j)); for (const [j, f] of feats) if (j < j0 - 1 || j > j0 + 2) { dropFeat(f); feats.delete(j); }
  for (const f of feats.values()) {
    const c = f.chai; if (c.visible) { c.rotation.y += dt * 2; c.position.y = c.userData.y + .25 + Math.sin(T * 3) * .15; c.userData.ring.rotation.x = T * 1.5; if (P.alt < 1.5 && Math.hypot(P.x - c.position.x, P.z - c.position.z) < 2.4) { c.visible = false; turbo = 4; S.fuel = Math.min(100, S.fuel + 8); wow('turbo', _t('कड़क चाय! टर्बो!'), 2); Snd.sweep(120, 700, .9, .25, 'sawtooth'); puff(P.x, P.y + 1, P.z, 26, [0xffffff, 0xe8d2b0], 1, 4, .9, -1); } }
    if (f.k === 'ramp' && !f.used && P.alt <= 0 && P.v > 4) { const q = nearest(P.x, P.z, {}); if (Math.abs(q.z - rampZ(f.j)) < 2.4 && Math.abs(q.d - 2.2) < 2.3) { f.used = 1; const v = Math.max(P.v, 15), vy = 6 + v * .3; P.v = v; launch(vy); P.alt = 1.7; skyCoins(v, vy, 1.7); wow('udaan', _t('उड़ चला ऑटो!'), 2); } }
    if (f.crowd) { const a = f.z - P.z; if (a > -60 && a < 110) { f.crowd.forEach((m, i) => { m.userData.y ??= m.position.y; m.position.y = m.userData.y + Math.abs(Math.sin(T * 6 + i)) * .35; }); if (Math.random() < dt * 22) { const m = one(f.crowd), d = Math.sign(m.position.x - road(m.position.z).x); emit(m.position.x, m.position.y + 1.7, m.position.z, -d * rnd(3, 8), rnd(2, 5), rnd(-1, 1), one(PINKS), rnd(1.4, 3), 1.6, 3); } } if (!f.used && a < 17 && a > -30) { f.used = 1; wow('holi', _t('बुरा न मानो, होली है!'), 2.6); pay(25); Snd.good(); splash(PINKS.map(c => '#' + c.toString(16).padStart(6, '0') + 'd0'), 13); for (const d of [-3, 0, 3]) { const q = onRoad(P.z + 10, d); puff(q.x, q.y + 1.5, q.z, 45, PINKS, 2.6, 8, 1.9, 2); } } if (f.used && a < 17 && a > -400) f.trail = 1; }
    if (f.trail && f.z - P.z > -120 && P.v > 3 && Math.random() < dt * 30) emit(P.x + rnd(-.7, .7), P.y + P.alt + .7, P.z - 1.5, 0, 1, 0, one(PINKS), .6, 1, .5);
  }
  events(dt); passengers(dt); shotsUp(dt); parts(dt);
  for (let i = floaters.length; i--;) { const f = floaters[i], p = f.m.position; f.t -= dt; if (f.coin) f.m.rotation.y += dt * 4; if (f.fall !== undefined) { f.m.rotation.set(Math.sin(T * 3 + f.w) * .6, f.w + T * 1.3, Math.cos(T * 2.3 + f.w) * .5); if (p.y > f.fall) p.y -= dt * 4.6; } const c = car.g.position, got = Math.hypot(p.x - c.x, p.z - c.z) < f.r * (big ? 2 : 1) && Math.abs(p.y - c.y - 1) < 4.5; if (got) { pay(f.n); if (f.coin) S.coins++; Snd.coin(); emit(p.x, p.y, p.z, 0, 3, 0, 0xffd23a, 1.4, .4, 0, 2); } if (got || f.t < 0 || p.z < P.z - 25) { scene.remove(f.m); f.coin ? X.dropCoin(f.m) : flat(f.m); floaters.splice(i, 1); } }
  // trucks sent flying by the giant auto
  for (let i = trucks.length; i--;) { const t = trucks[i]; if (t.f) { t.f.y -= 14 * dt; const p = t.g.position; p.x += t.f.x * dt; p.y += t.f.y * dt; p.z += t.f.z * dt; t.g.rotation.x += dt * 4; t.g.rotation.z += dt * 3; if ((t.life -= dt) < 0) { scene.remove(t.g); flat(t.g); trucks.splice(i, 1); } } else if (bigK > .5 && Math.hypot(t.g.position.x - P.x, t.g.position.z - P.z) < 8.5) { const s = Math.sign(t.g.position.x - P.x) || -1; t.f = new THREE.Vector3(s * 16, 15, 24); t.life = 3; pay(40); say(_t('ट्रक उड़ गया! +₹40'), 1.6, true); Snd.blast(.6, .5, 160); puff(t.g.position.x, t.g.position.y + 2, t.g.position.z, 40, FIRE, 1.4, 10, .8, 4, 2); } }
  // looks: size, umbrella, flames, haze, colour over the screen
  turbo = Math.max(0, turbo - dt); bigK += clamp(big - bigK, -dt * 1.6, dt * 1.3); car.g.scale.setScalar(1.18 * (1 + 2.3 * smooth(0, 1, bigK)));
  const open = !carry && P.alt > .8 && P.vy < 3, b = brolly.userData.k = clamp((brolly.userData.k || 0) + (open ? dt * 4 : -dt * 4), 0, 1); brolly.visible = b > .02; brolly.scale.set(Math.max(.05, b), .6 + .4 * b, Math.max(.05, b)); brolly.rotation.y += dt * .8;
  jets.visible = turbo > 0; if (jets.visible) { jets.scale.set(1, 1, .8 + Math.random() * .5); if (Math.random() < dt * 50) emit(P.x - Math.sin(P.h) * 2.4, P.y + P.alt + .6, P.z - Math.cos(P.h) * 2.4, rnd(-1, 1), rnd(0, 2), -3, one(FIRE), .3, .35, 0, 2); }
  hz += ((storm ? .14 : 1) - hz) * Math.min(1, dt * 1.6); U.uHaze.value = G.loc.haze * hz; if (storm && !(veilV > .4)) cover(stormC, storm * .42); else if (!storm && !cop) veilTo = 0; veilV += (veilTo - veilV) * Math.min(1, dt * 4); if (veilV < .004) veilV = 0; veil.style.opacity = veilV.toFixed(3);
  if (rain.visible) rain.material.uniforms.uC.value.copy(X.cam.position); const want = turbo > 0 ? 74 : P.alt > 1 ? 66 : 58; fov += (want - fov) * Math.min(1, dt * 3); if (Math.abs(X.cam.fov - fov) > .05) { X.cam.fov = fov; X.cam.updateProjectionMatrix(); }
}
function reset() {
  stop(); nightT = null; if (ride) leave('', false); for (const f of feats.values()) dropFeat(f); feats.clear(); for (const f of floaters) { scene.remove(f.m); f.coin ? X.dropCoin(f.m) : flat(f.m); } floaters.length = 0; for (const s of shots) { scene.remove(s.m, s.r); flat(s.m); flat(s.r); } shots.length = 0; for (const e of extra) { scene.remove(e.m); flat(e.m); } extra.length = 0;
  carry = null; turbo = big = bigK = storm = evN = 0; done = null; uni = Math.random() * 3 | 0; pick = Math.random() * 4 | 0; hz = 1; rain.visible = false; veilTo = veilV = 0; splat.style.opacity = 0; life.fill(0); siz.fill(0); Object.assign(P, { alt: 0, vy: 0, yaw: 0 }); tipT = '';
}
return { update, reset, fly, noCow, special, who, WHO, board: board_, leave, begin, LIST,
  horn() { if (ev?.id === 'yeti' && !ev.out) { ev.horn++; ev.gap += 5; } },
  get tip() { return tipT; }, get air() { return P.alt > 0 || !!carry; }, get carried() { return !!carry; }, get big() { return bigK > .3; }, get size() { return bigK; }, get turbo() { return turbo > 0; }, get event() { return ev?.id; }, get ride() { return ride?.sp; }, set pick(v) { pick = v; }, set uni(v) { uni = v; } };
};

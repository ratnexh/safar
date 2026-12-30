/* सफ़र: driving, passengers, traffic, camera and screens. */
(async () => {
const _t = G.t;
const { U, clamp, lerp, smooth, rng, hash, road, nearest, terrain, ground, stopZ, stopNear, isPump, Snd } = G;
const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const fail = t => { $('go').textContent = t; };
if (!window.THREE) return fail(_t('इंटरनेट चाहिए: 3D लाइब्रेरी नहीं मिली'));
let R; try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { return fail(_t('इस ब्राउज़र में 3D बंद है')); }
await new Promise(r => setTimeout(r, 30));
try { await Promise.race([Promise.all([document.fonts.load('40px "Yatra One"', 'सफ़र Safar'), document.fonts.load('700 20px "Baloo 2"', 'सफ़र Safar')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
const touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('touch');
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .3, 4000); cam.layers.enable(1);
let ratio = Math.min(devicePixelRatio || 1, 1.25);
const sky = new G.Sky(R, scene, touch ? 768 : 1024), world = new G.World(scene, touch ? 8 : 11), Pr = G.Props; if (touch) world.grassR = 42;
const refl = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 }), rc = new THREE.PerspectiveCamera(); G.waterU.tRefl.value = refl.texture; let useRefl = !touch;
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); refl.setSize(Math.max(8, w * .4 | 0), Math.max(8, h * .4 | 0)); cam.aspect = w / h; cam.fov = w < h ? 72 : 58; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

/* ---------- player ---------- */
const car = Pr.auto(); scene.add(car.g);
const lampL = new THREE.SpotLight(0xffe2a8, 0, 95, .62, .8, .9), lampT = new THREE.Object3D(); car.g.add(lampL, lampT); lampL.position.set(0, .95, 1.35); lampT.position.set(0, -.2, 14); lampL.target = lampT;
const P = { x: 0, y: 0, z: 0, h: 0, v: 0, st: 0, pitch: 0, roll: 0, spin: 0, slide: 0, hit: 0, lean: 0, alt: 0, vy: 0, yaw: 0 };
const S = { mode: 'menu', money: 50, fuel: 100, rides: 0, far: 0, trip: null, wait: 0, coins: 0, z0: 0, lv: null, li: -1, left: 0, hits: 0, earned: 0 };
let FX = null;                               // surprises, see surprise.js
let best = {}; const KEY = 'safar'; try { const old = Object.keys(localStorage).find(k => k.endsWith('-safar')); best = JSON.parse(localStorage.getItem(KEY) || (old && localStorage.getItem(old)) || '{}'); } catch (e) {}
const saveBest = () => { best.money = Math.max(best.money || 0, S.money | 0); best.far = Math.max(best.far || 0, S.far | 0); best.rides = Math.max(best.rides || 0, S.rides); try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) {} };
const onRoad = (z, d, o = {}) => { const r = road(z), l = Math.hypot(1, r.s); o.x = r.x + d / l; o.y = r.y; o.z = z - d * r.s / l; o.h = Math.atan2(r.s, 1); return o; };
const reset = z => { const q = onRoad(z, 2.2); Object.assign(P, { x: q.x, z: q.z, h: q.h, v: 0, st: 0, slide: 0, alt: 0, vy: 0 }); P.y = ground(P.x, P.z); };

/* ---------- places and names ---------- */
const vill = j => { const v = G.loc.vill; return v[((j % v.length) + v.length) % v.length]; };
const WHO = [[_t('पिंकी'), _t('भैया, जल्दी चलो, शादी में जाना है!')], [_t('गुप्ता जी'), _t('मीटर से चलोगे ना?')], [_t('शर्मा आंटी'), _t('बेटा, आराम से चलाना।')], [_t('बंटी'), _t('भैया, थोड़ा तेज़!')], [_t('दादी माँ'), _t('मंदिर के दर्शन करने हैं।')], [_t('मास्टर जी'), _t('स्कूल की घंटी बजने वाली है!')], [_t('रिंकू'), _t('खिड़की वाली सीट मेरी!')], [_t('फ़ौजी साहब'), _t('छुट्टी पर घर जा रहा हूँ।')], [_t('कमला दीदी'), _t('सेब की पेटी संभाल के!')]];

/* ---------- entities, made and removed as you travel ---------- */
const SLOT = 30, slots = new Map(), stops = new Map(), trucks = [], coins = new Set(), cows = new Set(), flat = o => { o.traverse(m => { if (m.isMesh && m.geometry && !m.geometry.shared) m.geometry.dispose(); }); };
const put = (o, z, d, face, sink = 0) => { const q = onRoad(z, d); o.position.set(q.x, (Math.abs(d) < 5 ? q.y : terrain(q.x, q.z)) - sink, q.z); o.rotation.y = q.h + face; scene.add(o); return o; };
const coinProto = Pr.rupee();
function makeSlot(k) {
  const z = k * SLOT + 15, a = hash(k, 1), b = hash(k, 2), nearStop = Math.abs(z - stopZ(stopNear(z))) < 48, s = { objs: [], coins: [], cows: [] };
  if (k % 17 === 0) { const j = Math.ceil((z + 60 - 60) / G.STOPD); s.objs.push(put(Pr.milestone(vill(j), Math.round((stopZ(j) - z) / 10) * 10 + _t(' मी')), z, 6.7, Math.PI, .1)); }
  if (!nearStop) {
    if (a < .11) s.objs.push(put(Pr.roadSign(b * 30 | 0, G.loc), z, 7.6, Math.PI + .12, .1));
    else if (a < .17) s.objs.push(put(Pr.prayerFlags(G.loc.flags), z, 0, 0, 0));
    if (b < .2 && Math.abs(z - S.z0) > 170 && !FX.noCow(z)) { const big = G.loc.animal === 'elephant', c = put(Pr[G.loc.animal](k), z, 1.6 + a * 1.6, a * 6.28); c.userData = { d: 1.6 + a * 1.6, z, to: null, r: big ? 1.7 : 1.2, base: c.position.y }; cows.add(c); s.cows.push(c); }
    else if (b < .55) { const w = a < .5 ? 2.2 : -2.2; for (let i = 0; i < 6; i++) { const m = coinProto.clone(); put(m, z - 12 + i * 4.4, b < .3 ? Math.sin(i * .9 + a * 6) * 2.4 : w, 0); m.position.y += 1; coins.add(m); s.coins.push(m); } }
  }
  if (G.loc.id === 'kerala' && k % 4 === 0) for (const d of [95, -95]) { const q = onRoad(z, d); if (terrain(q.x, q.z) < -3 && terrain(q.x + 9, q.z) < -1.5 && terrain(q.x - 9, q.z) < -1.5) { const n = Pr.naav(); n.position.set(q.x, 0, q.z); n.rotation.y = q.h + (a - .5) * 1.4; scene.add(n); s.objs.push(n); break; } }
  return s;
}
function dropSlot(s) { s.objs.forEach(o => { scene.remove(o); flat(o); }); s.cows.forEach(c => { scene.remove(c); flat(c); cows.delete(c); }); s.coins.forEach(c => { scene.remove(c); coins.delete(c); }); }
function makeStop(j) {
  const z = stopZ(j), o = [], solid = [], L = -Math.PI / 2, add = (m, dz, d, f, r) => { put(m, z + dz, d, f, .1); o.push(m); if (r) solid.push([m.position.x, m.position.z, r]); };
  const B = { himachal: ['house', 'mandir'], rajasthan: ['jhopdi', 'qila'], kerala: ['gharKL', 'gopuram'], ladakh: ['gharLA', 'stupa'] }[G.loc.id];
  add(Pr.shelter(vill(j)), 4, 9.4, L, 1.6);
  if (isPump(j)) add(Pr.pump(), -13, 15, L, 3); else if (((j % 3) + 3) % 3 === 0) add(Pr.dhaba(Math.abs(j / 3 | 0), G.loc), -10, 15, L, 3.4); else add(Pr[B[1]](), -12, 18, L, 4.6);
  for (const [i, dz, d, f] of [[0, 17, 16.5, L], [1, -14, -16, -L], [2, 8, -17, -L]]) add(Pr[B[0]](Math.abs(j) + i), dz, d, f, 3.8);
  add(Pr.prayerFlags(G.loc.flags, 17, 7), 24, 0, 0); add(Pr.person(j * 5 + 3), -5, -9, 1.2); add(Pr.person(j * 5 + 4), -5.9, -9.6, 1.9);
  const s = { j, z, o, solid, who: null };
  if (j !== S.noWait) { s.seed = Math.abs(j * 31 + 7); s.sp = FX.special(j); s.who = s.sp ? FX.who(s.sp) : Pr.person(s.seed); put(s.who, z, 6.5, L); s.who.userData.y = s.who.position.y; }
  return s;
}
const dropStop = s => { s.o.forEach(m => { scene.remove(m); flat(m); }); if (s.who) { scene.remove(s.who); flat(s.who); } };
let ez = 1e9;
function stream(force) {
  const k0 = Math.floor(P.z / SLOT); if (k0 === ez && !force) return; ez = k0;
  for (let k = k0 - 6; k <= k0 + 16; k++) if (!slots.has(k)) { slots.set(k, makeSlot(k)); if (!force) break; }
  for (const [k, s] of slots) if (k < k0 - 8 || k > k0 + 18) { dropSlot(s); slots.delete(k); }
  for (let j = stopNear(P.z) - 1; j <= stopNear(P.z) + 2; j++) if (!stops.has(j)) stops.set(j, makeStop(j));
  for (const [j, s] of stops) if (Math.abs(s.z - P.z) > 1150) { dropStop(s); stops.delete(j); }
  if (slots.size < 23) ez = 1e9;
}

/* ---------- messages ---------- */
let mT = 0; const say = (t, s = 2.4, big = false) => { if (!big && mT > .6 && $('msg').classList.contains('wow')) return; const m = $('msg'); m.textContent = t; m.classList.remove('wow'); m.classList.toggle('long', t.length > 26); if (big) { m.offsetWidth; m.classList.add('wow'); } m.classList.add('on'); mT = s; };
let tipNow = ''; const tip = t => { if (t === tipNow) return; tipNow = t; $('tip').hidden = !t; $('tip').textContent = t || ''; };

/* ---------- input ---------- */
const K = {}, MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'brake' };
let view = 0, ox = 0, oy = 0, drag = null, hornT = 0;
const horn = () => { if (S.mode !== 'play') return; Snd.horn(); hornT = .7; FX.horn(); };
const nextView = () => { view = (view + 1) % 3; ox = oy = 0; };
const nextTime = () => { if (S.lv) return; const L = [.27, .5, .715, .748, .95], i = L.findIndex(t => t > sky.t + .012), t = L[i < 0 ? 0 : i]; sky.jump(t); say([_t('सुबह'), _t('दोपहर'), _t('सुनहरी शाम'), _t('सूर्यास्त'), _t('रात')][i < 0 ? 0 : i], 1.4); };
const music = () => say(Snd.music() ? _t('संगीत चालू') : _t('संगीत बंद'), 1.2);
const pause = () => { if (S.mode === 'play') { S.mode = 'pause'; show(_t('चाय का ब्रेक'), S.lv ? _t`लेवल ${S.li + 1}: ${S.lv.n}। ${goalText(S.lv)}।` : _t`कमाई ₹${S.money | 0} • ${S.rides} सवारी • ${(S.far / 1000).toFixed(1)} किमी`, [[_t('आगे चलो'), resume], ...(S.lv ? [[_t('फिर से खेलो'), () => play(S.li)]] : []), [_t('मेन्यू'), toMenu]]); } else if (S.mode === 'pause') resume(); };
const resume = () => { S.mode = 'play'; $('over').hidden = true; $('hud').hidden = false; $('c').focus?.(); };
const show = (t, s, btns, stars = -1) => { $('overT').textContent = t; $('overS').textContent = s; $('overStars').hidden = stars < 0; $('overStars').innerHTML = starRow(stars); $('overB').replaceChildren(...btns.map(([n, f], i) => { const b = document.createElement('button'); b.className = i ? 'go alt' : 'go'; b.textContent = n; b.onclick = () => { Snd.start(); f(); }; return b; })); $('over').hidden = false; $('hud').hidden = true; $('overB').firstChild.focus(); for (const k in K) K[k] = 0; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const m = MAP[e.code];
  if (m && S.mode === 'play') { K[m] = 1; e.preventDefault(); } if (e.repeat) return;
  if (S.mode === 'play') { if (e.code === 'KeyH') horn(); if (e.code === 'KeyC') nextView(); if (e.code === 'KeyT') nextTime(); if (e.code === 'KeyR') { reset(P.z); say(_t('सड़क पर वापस'), 1.2); } if (e.code === 'KeyM') music(); }
  if (e.code === 'Escape' || e.code === 'KeyP') pause();
});
addEventListener('keyup', e => { const m = MAP[e.code]; if (m) K[m] = 0; });
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
document.addEventListener('visibilitychange', () => { Snd.mute(document.hidden); if (document.hidden && S.mode === 'play' && !G.testing) pause(); });
$('c').addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; $('c').setPointerCapture(e.pointerId); });
$('c').addEventListener('pointermove', e => { if (!drag) return; ox -= (e.clientX - drag[0]) * .005; oy = clamp(oy + (e.clientY - drag[1]) * .004, -.35, .9); drag = [e.clientX, e.clientY]; });
for (const ev of ['pointerup', 'pointercancel']) $('c').addEventListener(ev, () => { drag = null; });
document.querySelectorAll('.pad button').forEach(b => { const k = b.dataset.k, f = v => e => { e.preventDefault(); b.classList.toggle('on', !!v); if (k === 'horn') { if (v) horn(); } else K[k] = v; }; b.addEventListener('pointerdown', f(1)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, f(0)); b.addEventListener('contextmenu', e => e.preventDefault()); });
for (const [id, f] of [['bTime', nextTime], ['bCam', nextView], ['bMus', music], ['bPause', pause]]) $(id).onclick = e => { f(); e.currentTarget.blur(); };

/* ---------- driving ---------- */
const NR = {}, mood = n => { if (S.trip) S.trip.mood = clamp(S.trip.mood - n, 0, 100); };
function bump(t, n, back) { if (P.hit > 0) return; P.hit = .9; P.v = back; S.hits++; mood(n); Snd.thud(); say(t, 1.6); }
function kerb(z, side) { if (Math.abs(z - stopZ(stopNear(z))) < 34) return false; const r = road(z), l = Math.hypot(1, r.s); return terrain(r.x + side * 26 / l, z - side * 26 * r.s / l) < r.y - 4; }
function drive(dt) {
  const play = S.mode === 'play', gas = play && S.fuel > 0 ? (K.up ? 1 : 0) : 0, br = play && (K.down || K.brake) ? 1 : 0, steer = play ? (K.right ? 1 : 0) - (K.left ? 1 : 0) : 0;
  P.st += (steer - P.st) * Math.min(1, dt * (steer ? 5 : 8)); P.hit = Math.max(0, P.hit - dt);
  const q = nearest(P.x, P.z, NR), air = FX.air, free = air || FX.big, off = !air && Math.abs(q.d) > 5, rh = Math.atan2(q.s, 1), top = (off ? 8 : 20) + (FX.turbo ? 13 : 0);
  let a = gas * (P.v < 0 ? 9 : 5.6 * (1 - Math.max(0, P.v) / (top + .01)));
  if (br) a -= P.v > .3 ? 12 : K.down ? 3.2 * (1 + P.v / 4) : 0; 
  a -= P.v * (.05 + (gas ? 0 : .22)) + Math.sin(-P.pitch) * -9.8 * -.45;
  if (FX.turbo && play && !br) a += 9 * Math.max(0, 1 - P.v / top);
  if (P.v > top) a -= (P.v - top) * 1.6;
  if (!gas) a -= Math.sign(P.v) * Math.min(.45, Math.abs(P.v) / dt);
  P.v += a * dt; if (!gas && !br && Math.abs(P.v) < .25) P.v = 0; if (K.brake && Math.abs(P.v) < .4) P.v = 0; P.v = clamp(P.v, -4, 34); FX.fly(dt);
  const ang = P.st * lerp(.52, .085, clamp(Math.abs(P.v) / 20, 0, 1) ** .7); P.h -= P.v * Math.tan(ang) / 2.3 * dt;
  let dh = rh - P.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); if (!steer && !off && Math.abs(dh) < .7 && P.v > 2) P.h += dh * Math.min(1, dt * 1.5);
  let nx = P.x + Math.sin(P.h) * P.v * dt, nz = P.z + Math.cos(P.h) * P.v * dt;
  if (air) { P.h += dh * Math.min(1, dt * (steer ? 1.5 : 5)); const e = nearest(nx, nz, NR), l = Math.hypot(1, e.s), D = clamp(steer ? e.d : e.d + (2.2 - e.d) * Math.min(1, dt), -4.2, 4.2); nx = e.x + D / l; nz = e.z - D * e.s / l; q.d = D; }
  // steep cliffs simply refuse you
  const gy = ground(nx, nz), rise = (gy - P.y) / Math.max(.02, Math.abs(P.v) * dt); if (off && rise > .75 && Math.abs(P.v) > .2) { P.v *= -.25; nx = P.x; nz = P.z; }
  const e = nearest(nx, nz, NR); if (Math.abs(q.d) < 5.05 && Math.abs(e.d) > 4.95 && kerb(e.z, Math.sign(e.d))) { const l = Math.hypot(1, e.s), D = Math.sign(e.d) * 4.93; nx = e.x + D / l; nz = e.z - D * e.s / l; if (P.v > 7) { P.v *= 1 - dt * 1.8; mood(dt * 6); } P.h += dh * Math.min(1, dt * 4); }
  P.x = nx; P.z = nz;
  const hit = (x, z, r) => { const dx = P.x - x, dz = P.z - z, l = Math.hypot(dx, dz), m = r + .85; if (l < m && l > 0) { P.x = x + dx / l * m; P.z = z + dz / l * m; return true; } };
  if (off && !free) for (const [x, z, r] of world.treesNear(P.x, P.z)) if (hit(x, z, r)) { if (Math.abs(P.v) > 3) bump(_t('ध्यान से!'), 14, -P.v * .3); else P.v *= .5; }
  if (!free) for (const s of stops.values()) if (Math.abs(s.z - P.z) < 50) for (const [x, z, r] of s.solid) if (hit(x, z, r)) { if (Math.abs(P.v) > 3) bump(_t('अरे, घर है!'), 12, -P.v * .3); else P.v *= .5; }
  if (!free) for (const c of cows) if (Math.abs(c.userData.z - P.z) < 12 && hit(c.position.x, c.position.z, c.userData.r)) { if (P.v > 2) bump(G.loc.aSay, 16, -1.5); c.userData.to = 8.2; }
  if (!free) for (const t of trucks) { if (t.f) continue; const dx = P.x - t.g.position.x, dz = P.z - t.g.position.z, c = Math.cos(t.g.rotation.y), s = Math.sin(t.g.rotation.y), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < 1.95 && Math.abs(lz) < 4.8) { const push = (lx < 0 ? -1.97 : 1.97) - lx; P.x += push * c; P.z -= push * s; bump(_t('ट्रक वाले भैया!'), 34, -Math.abs(P.v) * .4); } }
  if (!air && terrain(P.x, P.z) < -.35) { Snd.thud(); say(_t('ऑटो पानी में चला गया!')); S.hits++; mood(40); reset(P.z); }
  P.y = ground(P.x, P.z);
  const sH = Math.sin(P.h), cH = Math.cos(P.h), f = ground(P.x + sH * 1.2, P.z + cH * 1.2), b = ground(P.x - sH, P.z - cH), l = ground(P.x + cH * .7, P.z - sH * .7), r = ground(P.x - cH * .7, P.z + sH * .7), k = Math.min(1, dt * 9);
  P.pitch += (-Math.atan2(f - b, 2.2) - P.pitch) * k; P.roll += (Math.atan2(l - r, 1.4) - P.roll) * k; P.lean += (P.st * P.v * .006 - P.lean) * Math.min(1, dt * 5);
  const y = P.gy = lerp(P.gy ?? P.y, Math.max(P.y, (f + b) / 2), Math.abs((P.gy ?? 0) - P.y) > 3 ? 1 : Math.min(1, dt * 18));
  car.g.position.set(P.x, y + P.alt, P.z); car.g.rotation.set(P.pitch - (air ? clamp(P.vy * .035, -.12, .4) : 0), P.h + P.yaw, P.roll, 'YXZ');
  const T = U.uTime.value, j = off ? Math.min(1, Math.abs(P.v) / 6) : .12; car.body.position.y = Math.sin(T * 47) * .004 + Math.sin(T * 19) * .03 * j; car.body.rotation.set(-a * .004, 0, P.lean + Math.sin(T * 13) * .02 * j);
  P.spin += P.v * dt / .32; car.wheels.forEach((w, i) => { w.t.rotation.x = P.spin; if (!i) w.p.rotation.y = -P.st * .5; });
  if (play) { S.fuel = Math.max(0, S.fuel - Math.abs(P.v) * dt / 38 - gas * dt * .03); S.far += Math.abs(P.v) * dt; }
  Snd.update(Math.abs(P.v), gas, play);
}

/* ---------- traffic and cows ---------- */
let tN = 0;
function traffic(dt) {
  if (trucks.length < 3 && Math.random() < dt * .35) { const z = P.z + 380 + Math.random() * 160; if (trucks.every(t => Math.abs(t.z - z) > 80)) { const g = Pr.truck(tN++); scene.add(g); trucks.push({ g, z, v: 8 + Math.random() * 4, honk: 0 }); } }
  for (let i = trucks.length; i--;) {
    const t = trucks[i]; if (t.f) continue; let block = false; const q = nearest(P.x, P.z, NR); if (q.d < -.2 && q.d > -5.5 && t.z - q.z > 0 && t.z - q.z < 15) block = true;
    t.s = lerp(t.s ?? t.v, block ? 0 : t.v, Math.min(1, dt * 2)); const r = road(t.z); t.z -= t.s * dt / Math.hypot(1, r.s); const p = onRoad(t.z, -2.55); t.g.position.set(p.x, p.y + .03, p.z); t.g.rotation.set(Math.atan(road(t.z).g), p.h + Math.PI, 0, 'YXZ');
    if (block && (t.honk -= dt) < 0) { t.honk = 2.5; Snd.horn(); }
    if (t.z < P.z - 90 || t.z > P.z + 800) { scene.remove(t.g); flat(t.g); trucks.splice(i, 1); }
  }
  hornT = Math.max(0, hornT - dt);
  for (const c of cows) { const u = c.userData, gap = u.z - P.z; if (hornT > 0 && gap > -4 && gap < 38) u.to = 8.4; if (u.to !== null && u.d < u.to) { u.d += dt * 2.6; const q = onRoad(u.z, u.d); c.position.set(q.x, ground(q.x, q.z) + Math.abs(Math.sin(U.uTime.value * 7)) * .06, q.z); let a = q.h + Math.PI / 2 - c.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); c.rotation.y += a * Math.min(1, dt * 5); } }
  for (const m of coins) { if (m.userData.got) continue; m.rotation.y += dt * 3; m.visible = Math.abs(m.position.z - P.z) < 190; if (m.visible && (m.position.x - P.x) ** 2 + (m.position.z - P.z) ** 2 < (FX.big ? 14 : 2.6) && P.alt < 2) { m.visible = false; m.userData.got = true; S.money += 2; S.earned += 2; S.coins++; Snd.coin(); } }
}

/* ---------- passengers ---------- */
let seated = null;
const endTrip = ok => { const sp = S.trip?.sp; if (seated) { car.seat.remove(seated); flat(seated); seated = null; } S.trip = null; if (sp) FX.leave(sp, ok); };
function rides(dt) {
  const j = stopNear(P.z), s = stops.get(j), q = nearest(P.x, P.z, NR), near = s && Math.abs(P.z - s.z) < 15 && Math.abs(q.d) < 9, still = Math.abs(P.v) < 1.4 && !FX.air; let t = '';
  const tr = S.trip;
  if (tr) {
    tr.time += dt; const left = stopZ(tr.to) - P.z;
    if (tr.to === j && near) {
      t = _t('सवारी उतारने के लिए रुको'); if (still && (S.wait += dt) > .7) {
        S.wait = 0; const quick = clamp(1.35 - tr.time / (tr.dist / 9), 0, 1), tipR = Math.round(tr.fare * (.5 * tr.mood / 100 + .3 * quick)); S.money += tr.fare + tipR; S.earned += tr.fare + tipR; S.rides++; Snd.good();
        say(tr.sp === 'ghost' ? _t`सीट खाली थी… बस ₹${tr.fare + tipR} के सोने के सिक्के पड़े थे` : _t`${tr.name} पहुँच गए! किराया ₹${tr.fare} + बख़्शीश ₹${tipR}`, 3.4, !!tr.sp); endTrip(true); saveBest();
      }
    } else if (left < -160) { say(_t`${vill(tr.to)} पीछे छूट गया! सवारी नाराज़ होकर उतर गई`, 3.2); endTrip(); }
    else if (left < 90 && left > 15) t = _t`${vill(tr.to)} आ गया, धीरे करो`;
  } else if (near && s.who) {
    t = _t('सवारी बैठाने के लिए रुको'); if (still && (S.wait += dt) > .7) {
      S.wait = 0; const w = s.sp ? FX.WHO[s.sp] : WHO[s.seed % WHO.length], to = j + 1 + (hash(j, S.rides) > .6 ? 1 : 0), dist = stopZ(to) - P.z;
      S.trip = { name: w[0], sp: s.sp, to, dist, fare: Math.round((25 + dist * .11) * (s.sp ? w[2] : 1)), mood: 100, time: 0 }; scene.remove(s.who); flat(s.who); s.who = null; seated = s.sp ? FX.who(s.sp, true) : Pr.person(s.seed, true); seated.scale.setScalar(.86); car.seat.add(seated); say(`${w[0]}: “${w[1]}”`, 3.4, !!s.sp); Snd.bell(); if (s.sp) FX.board(s.sp, seated);
    }
  } else if (s && s.who) { const g = s.z - P.z; if (g > 0 && g < 110) t = _t('आगे सवारी खड़ी है'); }
  if (!still) S.wait = 0;
  if (s && isPump(j) && Math.abs(P.z - (s.z - 6)) < 20 && Math.abs(q.d) < 13 && still && S.fuel < 99.5) {
    if (S.money >= 1 || S.fuel < 22) { const f = Math.min(100 - S.fuel, dt * 28); S.fuel += f; S.money = Math.max(0, S.money - f * .6); t = _t('पेट्रोल भर रहा है…'); } else t = _t('पैसे ख़त्म! पहले सवारी बैठाओ');
  } else if (S.fuel < 25 && !t) { let k = j; while (!isPump(k) || stopZ(k) < P.z - 20) k++; t = _t`पेट्रोल कम है, पंप ${Math.max(0, stopZ(k) - P.z | 0)} मीटर आगे`; }
  if (Math.abs(q.d) > 45) t = _t('रास्ता भटक गए? R दबाओ');
  tip(t && !FX.event ? t : FX.tip || t);
  S.dry = S.fuel <= 0 && Math.abs(P.v) < 1.8 ? (S.dry || 0) + dt : 0;
  if (S.dry > 1.2) { S.dry = 0; if (S.lv) return lose(_t('पेट्रोल ख़त्म!'), _t('पंप हर तीसरे गाँव में है, रुककर भर लो।')); S.mode = 'over'; saveBest(); show(_t('पेट्रोल ख़त्म!'), _t`कमाई ₹${S.money | 0} • ${S.rides} सवारी • ${(S.far / 1000).toFixed(1)} किमी। सबसे अच्छी कमाई ₹${best.money}`, [[_t('फिर से चलो'), () => play(-1)], [_t('मेन्यू'), toMenu]]); }
}

/* ---------- levels ---------- */
const starRow = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');
const starsOf = (id, i) => best.stars?.[id]?.[i] || 0, open_ = (id, i) => i <= 0 || starsOf(id, i - 1) > 0;
const goalText = l => (l.ride ? _t`${l.ride} सवारी पहुँचाओ` : l.coin ? _t`${l.coin} सिक्के जमा करो` : l.dist ? _t`${(l.dist / 1000).toFixed(1)} किमी आगे पहुँचो` : _t`₹${l.earn} कमाओ`) + _t`, ${l.time / 60 | 0}:${String(l.time % 60).padStart(2, '0')} मिनट में` + (l.hits === 0 ? _t(', एक भी टक्कर नहीं') : l.hits ? _t`, ज़्यादा से ज़्यादा ${l.hits} टक्कर` : '');
const value = l => l.ride ? S.rides : l.coin ? S.coins : l.dist ? Math.max(0, P.z - S.z0) : S.earned, target = l => l.ride || l.coin || l.dist || l.earn;
const progress = l => { const v = Math.min(value(l), target(l)) | 0; return l.ride ? _t`सवारी ${v}/${l.ride}` : l.coin ? _t`सिक्के ${v}/${l.coin}` : l.dist ? _t`${v}/${l.dist} मीटर` : `₹${v}/${l.earn}`; };
function goal(dt) {
  const l = S.lv; if (!l || S.mode !== 'play') return; S.left -= dt;
  if (l.hits !== undefined && S.hits > l.hits) return lose(_t('बहुत टक्कर हो गई!'), l.hits ? _t`इस लेवल में ${l.hits} से ज़्यादा टक्कर नहीं चलेगी।` : _t('इस लेवल में एक भी टक्कर नहीं चलेगी।'));
  if (value(l) >= target(l)) return win();
  if (S.left <= 0) lose(_t('समय ख़त्म!'), _t`${progress(l)} तक पहुँचे।`);
}
function win() {
  const l = S.lv, id = G.loc.id, i = S.li, n = 1 + (S.hits === 0 ? 1 : 0) + (S.left >= l.time * .2 ? 1 : 0); S.mode = 'over'; Snd.good();
  best.stars = best.stars || {}; (best.stars[id] = best.stars[id] || [])[i] = Math.max(starsOf(id, i), n); saveBest();
  const why = [S.hits === 0 ? _t('बिना टक्कर का सितारा मिला') : _t('बिना टक्कर चलाओ तो एक सितारा और'), S.left >= l.time * .2 ? _t('तेज़ी का सितारा मिला') : _t`${Math.ceil(l.time * .2)} सेकंड बचाओ तो एक सितारा और`].join(_t('। '));
  show(i === 4 ? _t`${G.loc.name} पूरा!` : _t('लेवल पूरा!'), _t`${l.n}: ${Math.max(0, S.left | 0)} सेकंड बाकी, ${S.hits} टक्कर। ${why}।`, [...(i < 4 ? [[_t('अगला लेवल'), () => play(i + 1)]] : []), [_t('फिर से खेलो'), () => play(i)], [_t('मेन्यू'), toMenu]], n);
}
function lose(t, s) { S.mode = 'over'; Snd.thud(); show(t, s, [[_t('फिर से खेलो'), () => play(S.li)], [_t('मेन्यू'), toMenu]], 0); }

/* build a place, then hand control back; a newer request cancels an older one */
let token = 0;
async function load(loc, z, t, on = () => {}, lv = null) {
  const my = ++token; S.mode = 'load'; S.lv = lv; for (const k in K) K[k] = 0;
  endTrip(); FX.reset(); S.z0 = z;
  for (const s of slots.values()) dropSlot(s); slots.clear(); for (const s of stops.values()) dropStop(s); stops.clear(); for (const k of trucks) { scene.remove(k.g); flat(k.g); } trucks.length = 0; ez = 1e9;
  G.setLoc(loc); world.reset(); car.plates.forEach((p, i) => { p.visible = G.LOCS[i] === loc; }); reset(z); stream(true); world.update(P.x, P.z, 0);
  const all = world.todo.length || 1; on(0);
  for (let i = 0; world.todo.length; i++) { world.update(P.x, P.z, 40); on(Math.round(100 - world.todo.length / all * 100)); await new Promise(r => setTimeout(r)); if (my !== token) return false; }
  sky.jump(t); snap = true; view = 0; ox = oy = 0; return true;
}
async function play(i) {
  const loc = G.loc, l = i < 0 ? null : loc.levels[i]; $('over').hidden = true; $('start').hidden = true; $('hud').hidden = true; $('loading').hidden = false;
  $('loadT').textContent = l ? _t`लेवल ${i + 1}: ${l.n}` : _t('खुला सफ़र'); $('loadS').textContent = l ? goalText(l) : _t('जहाँ मन करे चलो, कोई घड़ी नहीं');
  await new Promise(r => setTimeout(r, 60));
  if (!await load(loc, (i < 0 ? 0 : i) * 2520 + 8, l ? l.t : loc.start, p => { $('loadB').style.width = p + '%'; }, l)) return;
  Object.assign(S, { money: 50, fuel: 100, rides: 0, far: 0, trip: null, wait: 0, coins: 0, hits: 0, earned: 0, dry: 0, lv: l, li: i, left: l ? l.time : 0, z0: P.z }); P.hit = 0;
  $('loading').hidden = true; $('goal').hidden = !l; $('bTime').hidden = !!l; resume(); say(l ? goalText(l) : _t('चलो, सवारी आगे खड़ी है!'), 3.4);
}

/* ---------- menu ---------- */
let pick = 0;
function drawMenu() {
  $('locs').replaceChildren(...G.LOCS.map(L => {
    const b = document.createElement('button'), n = L.levels.reduce((a, _, i) => a + starsOf(L.id, i), 0); b.className = 'loc' + (L === G.loc ? ' on' : ''); b.style.background = L.bg; b.setAttribute('aria-pressed', L === G.loc);
    b.innerHTML = `<b class="yt">${L.name}</b><span>${L.sub}</span><em>★ ${n}/15</em>`; b.onclick = () => choose(L); return b;
  }));
  const L = G.loc; $('lvls').replaceChildren(...[...L.levels, null].map((l, i) => {
    const b = document.createElement('button'), ix = l ? i : -1, ok = open_(L.id, ix); b.className = 'lvl' + (ix === pick ? ' on' : '') + (l ? '' : ' free'); b.disabled = !ok; b.setAttribute('aria-pressed', ix === pick);
    b.innerHTML = l ? `<b>${i + 1}</b><span class="stars">${ok ? starRow(starsOf(L.id, i)) : _t('बंद')}</span>` : _t('<b>खुला सफ़र</b><span>बिना घड़ी</span>'); if (l) b.setAttribute('aria-label', _t`लेवल ${i + 1}, ${l.n}` + (ok ? '' : _t(', बंद'))); b.onclick = () => { pick = ix; drawMenu(); }; return b;
  }));
  const seen = best.seen || [], ids = Object.keys(FX.LIST); $('album').textContent = _t`अजूबे मिले ${seen.length}/${ids.length}` + (seen.length ? ': ' + ids.filter(k => seen.includes(k)).map(k => FX.LIST[k]).join(', ') : _t('। रास्ते में नज़र रखो!'));
  const l = L.levels[pick]; $('lead').innerHTML = ''; const t = document.createElement('b'); t.textContent = l ? `${pick + 1}. ${l.n}` : _t('खुला सफ़र'); $('lead').append(t, l ? goalText(l) + _t('।') : _t('सवारी बैठाओ, किराया कमाओ, जितनी दूर जा सको जाओ।') + (best.money ? _t` सबसे अच्छी कमाई ₹${best.money}।` : ''));
}
const firstOpen = L => { const i = L.levels.findIndex((_, i) => !starsOf(L.id, i)); return i < 0 ? 4 : i; };
async function choose(L, force) {
  if (L === G.loc && !force) return; const go = $('go'); go.disabled = true; best.loc = L.id; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) {}
  G.setLoc(L); pick = firstOpen(L); drawMenu(); go.textContent = _t`${L.name} बन रहा है…`; await new Promise(r => setTimeout(r, 40));
  if (!await load(L, 8, L.start, p => { go.textContent = _t`${L.name} बन रहा है… ${p}%`; })) return;
  S.mode = 'menu'; S.lv = null; go.disabled = false; go.textContent = _t('चलो!');
}
function toMenu() { $('over').hidden = true; $('hud').hidden = true; $('start').hidden = false; choose(G.loc, true); }

/* ---------- camera ---------- */
const cp = V(0, 8, -10), ct = V(0, 0, 0); let snap = true, lifted = 0;
function camera(dt) {
  if (!drag) { const k = Math.min(1, dt * (P.v > 3 ? 1.2 : 0)); ox -= ox * k; oy -= oy * k; }
  const c = car.g.position, menu = S.mode === 'menu'; let want, look;
  if (view === 1 && !menu) { const f = V(0, 1.98, 1.02).multiplyScalar(car.g.scale.x / 1.18).applyEuler(car.g.rotation).add(c), a = P.h + ox; cp.copy(f); ct.set(f.x + Math.sin(a) * 10, f.y - P.pitch * 10 - .5 - oy * 8, f.z + Math.cos(a) * 10); cam.position.copy(cp); cam.lookAt(ct); snap = true; return; }
  const T = U.uTime.value, a = menu ? P.h + Math.PI + .62 + Math.sin(T * .08) * .3 : P.h + Math.PI + ox + (view === 2 ? T * .16 : 0), dist = menu ? 7.6 : view === 2 ? 10 : 7.8 + Math.abs(P.v) * .085, up = menu ? 2.1 : view === 2 ? 3.2 : 3.7 + oy * 7;
  lifted += ((FX.carried ? .75 : 0) - lifted) * Math.min(1, dt * 2); const bg = 1 + FX.size * 2.3 + lifted; want = V(c.x + Math.sin(a) * dist * bg, c.y + up * bg, c.z + Math.cos(a) * dist); want.y = Math.max(want.y, terrain(want.x, want.z) + .9, .7);
  look = V(c.x + Math.sin(P.h) * (menu ? 1 : 3.2), c.y + (menu ? 2.1 : 1.75) * bg, c.z + Math.cos(P.h) * (menu ? 1 : 3.2));
  const k = snap ? 1 : 1 - Math.exp(-dt * 6.5); if (cp.distanceTo(want) > 40) cp.copy(want); cp.lerp(want, k); ct.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 11)); snap = false;
  cam.position.copy(cp); if (P.hit > .5) cam.position.y += Math.sin(T * 70) * .06; cam.lookAt(ct); if (menu && cam.aspect > 1.1) { cam.rotateY(.42); cam.rotateX(-.06); }
}

/* ---------- lake reflection (mirrored camera) ---------- */
let odd = false; const pl = new THREE.Plane(), v4 = new THREE.Vector4(), qv = new THREE.Vector4();
function reflect() {
  const on = useRefl && cam.position.y > .2 && world.hasWater(); G.waterU.uUseRefl.value = on ? 1 : 0; if (!on || (odd && !G.still)) return;
  const d = cam.getWorldDirection(V(0, 0, 0)), u = V(0, 1, 0).applyQuaternion(cam.quaternion); rc.position.set(cam.position.x, -cam.position.y, cam.position.z); rc.up.set(u.x, -u.y, u.z).negate().multiplyScalar(-1); rc.lookAt(rc.position.x + d.x, rc.position.y - d.y, rc.position.z + d.z);
  rc.near = cam.near; rc.far = cam.far; rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix);
  G.waterU.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  pl.set(V(0, 1, 0), .05).applyMatrix4(rc.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const m = rc.projectionMatrix.elements;
  qv.set((Math.sign(v4.x) + m[8]) / m[0], (Math.sign(v4.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); v4.multiplyScalar(2 / v4.dot(qv)); m[2] = v4.x; m[6] = v4.y; m[10] = v4.z + 1; m[14] = v4.w;
  R.setRenderTarget(refl); R.clear(); R.render(scene, rc); R.setRenderTarget(null);
}

/* ---------- frame ---------- */
const spd = $('spd').firstChild; let hudT = 0;
function hud(dt) {
  if (mT > 0 && (mT -= dt) <= 0) $('msg').classList.remove('on'); if ((hudT -= dt) > 0) return; hudT = .1;
  spd.nodeValue = Math.round(Math.abs(P.v) * 3.2); $('money').textContent = '₹ ' + (S.money | 0); $('fuelN').textContent = Math.ceil(S.fuel) + '%'; $('fuel').firstChild.style.width = S.fuel + '%'; $('fuel').classList.toggle('low', S.fuel < 25);
  const t = S.trip; if (t) { const l = stopZ(t.to) - P.z; $('tripT').textContent = `${t.name} → ${vill(t.to)}`; $('tripS').textContent = (l > 15 ? _t`${l | 0} मीटर` : l > -15 ? _t('पहुँच गए') : _t`${-l | 0} मीटर पीछे`) + ` • ₹${t.fare} • ${t.mood > 75 ? _t('ख़ुश') : t.mood > 40 ? _t('ठीक-ठाक') : _t('नाराज़')}`; $('tripB').style.width = clamp(100 - l / t.dist * 100, 0, 100) + '%'; }
  else { let j = stopNear(P.z); while (stopZ(j) < P.z - 15 || (stops.get(j) && !stops.get(j).who)) j++; $('tripT').textContent = _t('ऑटो ख़ाली है'); $('tripS').textContent = _t`अगली सवारी: ${vill(j)}, ${Math.max(0, stopZ(j) - P.z | 0)} मीटर`; $('tripB').style.width = '0'; }
  if (S.lv) { $('goalT').textContent = progress(S.lv); const s = Math.max(0, Math.ceil(S.left)); $('goalC').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('goalC').classList.toggle('low', s <= 20); $('goalH').textContent = S.lv.hits !== undefined ? _t`टक्कर ${S.hits}/${S.lv.hits}` : _t`टक्कर ${S.hits}`; }
}
function tick(dt, ms = 4) {
  U.uTime.value += dt;
  if (S.mode === 'play' || S.mode === 'over') { drive(dt); traffic(dt); FX.update(dt); if (S.mode === 'play') { rides(dt); goal(dt); } } else if (S.mode === 'menu') { drive(dt); } else Snd.update(0, 0, false);
  for (const s of stops.values()) if (s.who && Math.abs(s.z - P.z) < 80) s.who.position.y = s.who.userData.y + Math.abs(Math.sin(U.uTime.value * 4)) * .07;
  stream(); world.update(P.x, P.z, ms); U.uPlayer.value.set(P.x, P.y, P.z); camera(dt); sky.update(dt, P);
  const dark = 1 - smooth(-.06, .12, sky.el); lampL.intensity = dark * 110; car.tailM.color.setRGB(lerp(.5, 2.2, Math.max(dark * .5, K.brake || K.down ? 1 : 0)), .03, .02); R.toneMappingExposure = lerp(.95, 1.45, 1 - smooth(-.12, .22, sky.el)); G.glowMat.color.setRGB(lerp(.10, 2.4, dark), lerp(.08, 1.35, dark), lerp(.06, .5, dark)); car.lampM.color.setScalar(lerp(.8, 3, dark));
  hud(dt);
}
const render = () => { cam.updateMatrixWorld(); odd = !odd; reflect(); if (odd || G.still) R.shadowMap.needsUpdate = true; R.render(scene, cam); };
let last = 0, slow = 0, n = 0, sum = 0;
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); if (S.mode === 'pause' || S.mode === 'load') return;
  tick(dt); render();
  // step the picture quality down if this machine is struggling
  if (raw < .2 && !world.todo.length) { sum += raw; if (++n === 90) { if (sum / n > 1 / 38 && slow < 4) { slow++; if (slow === 1) { ratio = Math.min(ratio, 1); size(); } else if (slow === 2) { useRefl = false; world.grassR = 40; } else if (slow === 3) { ratio = .75; size(); } else world.grassR = 0; } n = sum = 0; } }
}

/* ---------- surprises ---------- */
FX = G.Surprise({ scene, cam, R, car, P, S, say, put, onRoad, flat, sky, trucks, coins, stops, best, saveBest, endTrip, coin: () => coinProto.clone(), dropCoin: () => {} });

/* ---------- begin ---------- */
$('go').onclick = () => { Snd.start(); play(pick); };
await choose(G.LOCS.find(l => l.id === best.loc) || G.LOCS[0], true);
G.game = { FX, best, play, choose, load, P, S, K, tick, render, sky, world, R, scene, cam, stops, cows, trucks, coins, reset, stream, setView: v => { view = v; }, get slow() { return slow; } };
tick(.016); render();
requestAnimationFrame(t => { last = t; loop(t); });
})();

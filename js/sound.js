/* All sound is made live: engine, horn, wind, bells and a soft folk tune. */
(() => {
let A, master, eng, engG, lfo, windG, musG, on = true, nextNote = 0, step = 0;
const noise = () => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = A.createBufferSource(); s.buffer = b; s.loop = true; return s; };
const Snd = G.Snd = {
  start() {
    if (A) return A.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C();
    master = A.createGain(); master.gain.value = .8; const cmp = A.createDynamicsCompressor(); master.connect(cmp); cmp.connect(A.destination);
    // two-stroke tuk-tuk-tuk: a buzzy tone chopped by a square wave
    eng = A.createOscillator(); eng.type = 'sawtooth'; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 2; const chop = A.createGain(); chop.gain.value = .5; lfo = A.createOscillator(); lfo.type = 'square'; const la = A.createGain(); la.gain.value = .5; lfo.connect(la); la.connect(chop.gain); engG = A.createGain(); engG.gain.value = 0; eng.connect(f); f.connect(chop); chop.connect(engG); engG.connect(master); eng.start(); lfo.start();
    const w = noise(), wf = A.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 480; wf.Q.value = .5; windG = A.createGain(); windG.gain.value = .02; w.connect(wf); wf.connect(windG); windG.connect(master); w.start();
    musG = A.createGain(); musG.gain.value = .5; musG.connect(master); const dl = A.createDelay(1), fb = A.createGain(); dl.delayTime.value = .36; fb.gain.value = .32; musG.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(master); nextNote = A.currentTime + .4;
  },
  tone(f, t, d, v, type = 'sine', to = master) { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .05); return o; },
  flute(f, t, d, v) { const o = A.createOscillator(), g = A.createGain(), vb = A.createOscillator(), vg = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .09); vb.frequency.value = 5; vg.gain.value = f * .008; vb.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(musG); o.start(t); vb.start(t); o.stop(t + d + .1); vb.stop(t + d + .1); },
  update(speed, gas, play) {
    if (!A) return; const t = A.currentTime, r = 11 + speed * 1.15 + gas * 4; eng.frequency.setTargetAtTime(52 + speed * 3.4 + gas * 12, t, .08); lfo.frequency.setTargetAtTime(r, t, .08); engG.gain.setTargetAtTime(play ? .10 + gas * .07 : 0, t, .1); windG.gain.setTargetAtTime(.012 + speed * .0045, t, .3);
    if (!on || !play) { nextNote = Math.max(nextNote, t + .3); return; }
    const S = G.loc.scale, b = G.loc.beat;             // each place has its own raag-like scale
    while (nextNote < t + .5) {
      const n = nextNote, q = step % 16;
      if (q % 8 === 0) for (const [f, o] of [[98, 0], [147, .15], [196, .3]]) Snd.tone(f, n + o, 2.6, .045, 'triangle', musG);
      if ([0, 3, 6, 8, 10, 14].includes(q)) Snd.tone(q % 8 ? 190 : 82, n, .16, q % 8 ? .05 : .14, 'sine', musG);
      if (step % 64 >= 8 && Math.random() < (q % 2 ? .22 : .6)) { Snd.i = Math.max(0, Math.min(7, (Snd.i ?? 3) + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); Snd.flute(392 * Math.pow(2, S[Snd.i] / 12), n, b * (Math.random() < .3 ? 3 : 1.5), .06); }
      step++; nextNote += b;
    }
  },
  horn() { if (!A) return; const t = A.currentTime; for (const [o, d] of [[0, .14], [.2, .34]]) for (const f of [415, 523]) Snd.tone(f, t + o, d, .11, 'square'); },
  coin() { if (A) { const t = A.currentTime; Snd.tone(988, t, .12, .1); Snd.tone(1319, t + .07, .25, .1); } },
  good() { if (A) [392, 440, 494, 587, 784].forEach((f, i) => Snd.tone(f, A.currentTime + i * .1, .5, .12, 'triangle')); },
  bell() { if (A) for (const [m, v] of [[1, .1], [2.76, .05], [5.4, .025]]) Snd.tone(620 * m, A.currentTime, 2.2, v); },
  thud() { if (!A) return; const t = A.currentTime, o = Snd.tone(110, t, .3, .5); o.frequency.exponentialRampToValueAtTime(38, t + .25); },
  sweep(a, b, d, v, type = 'triangle', wob = 0) { if (!A) return; const t = A.currentTime, o = Snd.tone(a, t, d, v, type); o.frequency.exponentialRampToValueAtTime(b, t + d); if (wob) { const l = A.createOscillator(), g = A.createGain(); l.frequency.value = wob; g.gain.value = a * .25; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d); } },
  blast(d, v, f) { if (!A) return; const t = A.currentTime, n = noise(), q = A.createBiquadFilter(), g = A.createGain(); q.type = 'lowpass'; q.frequency.value = f * 2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(q); q.connect(g); g.connect(master); n.start(t); n.stop(t + d + .05); },
  laugh() { if (A) for (let i = 0; i < 7; i++) { const t = A.currentTime + i * .17, o = Snd.tone(760 - i * 45, t, .15, .09, 'triangle'); o.frequency.exponentialRampToValueAtTime(520 - i * 35, t + .14); } },
  music() { on = !on; return on; }, mute(m) { if (A) master.gain.value = m ? 0 : .8; }
};
})();

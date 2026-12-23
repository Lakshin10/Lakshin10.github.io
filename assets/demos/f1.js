// F1 demo: read the speed of the car from the pitch of its engine.
import { C, font, h, stage, clamp, rng, gauss, still } from './kit.js';

const TOP = [105, 140, 176, 212, 248, 284, 318, 352], RPM = 12000, SPAN = 9, DT = 1 / 50;   // top speed of each gear, km/h
const fire = (v, g) => RPM * v / TOP[g] / 60 * 3;                                            // V6 four-stroke: three firings per turn
export function reader(r) { let est = 0; return { reset(v) { est = v; }, read(f) { const m = f * (1 + gauss(r) * .012); let b = est, d = 1e9; TOP.forEach((t, g) => { const v = m / fire(1, g); if (v > TOP[g] * 1.02 || (g && v < TOP[g - 1] * .8)) return; const e = Math.abs(v - est); if (e < d) { d = e; b = v; } }); est += (b - est) * .35; return est; } }; }

export default function (root) {
  const r = rng(3), ear = reader(r); let v = 210, g = 3, on = false, t = 0, H = [], raf = 0, last = 0, idle = 0, audio = null, sound = false, shift = 0;
  const pedal = h('button', { class: 'btn main pedal', type: 'button', 'aria-pressed': 'false' }, 'Hold to accelerate');
  const mute = h('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: () => { sound = !sound; mute.setAttribute('aria-pressed', sound); mute.textContent = sound ? 'Sound is on' : 'Turn sound on'; if (sound) hear(); else audio?.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, .03); } }, 'Turn sound on');
  const read = h('div', { class: 'd-stats three' }), note = h('p', { class: 'd-note' }, 'Within one gear, pitch rises with speed. At each upshift it drops. Knowing the last speed is enough to tell which gear the car is in, so the pitch gives the speed back.'), view = h('div', { class: 'd-view dark' });
  root.append(h('div', { class: 'd-bar' }, pedal, mute), h('div', { class: 'd-split' }, view, h('div', { class: 'd-side' }, read, note, h('ul', { class: 'd-key' }, h('li', {}, h('i', { style: 'background:#ffb35c' }), 'engine pitch and its harmonics'), h('li', {}, h('i', { style: 'background:#7fd8ff' }), 'true speed'), h('li', {}, h('i', { style: 'background:#fff' }), 'speed read from the sound')))));
  const st = stage(view, { ratio: w => w > 520 ? 1.6 : 1.2, maxH: 460, label: 'Scrolling plot of engine pitch and speed' }, draw);
  function sim(dt) {
    if (on) v += (72 * (1 - v / 372) + 6) * dt; else v -= (v > 90 ? 78 : 78 * Math.max(0, (v - 70) / 20)) * dt; v = clamp(v, 70, 345);
    if (g < 7 && v > TOP[g] * .975) { g++; shift = .07; } else if (g && v < TOP[g - 1] * .86) { g--; shift = .05; } shift = Math.max(0, shift - dt);
    const f = fire(v, g); t += dt; H.push({ t, v, f, g, e: ear.read(f), cut: shift > 0 }); while (H.length && H[0].t < t - SPAN) H.shift();
  }
  ear.reset(v); { const p = [[1.7, 1], [2.1, 0], [3.6, 1], [1.6, 0]]; for (const [d, a] of p) { on = !!a; for (let i = 0; i < d / DT; i++) sim(DT); } on = false; }
  function text() { const l = H[H.length - 1]; read.replaceChildren(h('div', {}, h('b', {}, `${Math.round(l.v)} km/h`), 'true speed'), h('div', {}, h('b', { class: 'good' }, `${Math.round(l.e)} km/h`), 'read from the sound'), h('div', {}, h('b', {}, String(l.g + 1)), 'gear')); }
  function hear() {
    if (!audio) { const ctx = new (window.AudioContext || window.webkitAudioContext)(), gain = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; gain.gain.value = 0; lp.connect(gain).connect(ctx.destination); const o = [[1, .5], [.5, .4], [.334, .35]].map(([m, a]) => { const q = ctx.createOscillator(), z = ctx.createGain(); q.type = 'sawtooth'; z.gain.value = a; q.connect(z).connect(lp); q.start(); return [q, m]; }); audio = { ctx, gain, lp, o }; }
    audio.ctx.resume();
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let q = dt; while (q > 0) { sim(Math.min(DT, q)); q -= DT; }
    const l = H[H.length - 1]; if (audio) { const a = audio.ctx.currentTime; audio.o.forEach(([o, m]) => o.frequency.setTargetAtTime(l.f * m, a, .012)); audio.lp.frequency.setTargetAtTime(on ? 2300 : 900, a, .05); audio.gain.gain.setTargetAtTime(sound && l.v > 71 ? (l.cut ? .01 : on ? .085 : .04) : 0, a, .02); }
    text(); st.redraw(); idle = on || v > 71 ? 0 : idle + dt; if (idle < 1.2) raf = requestAnimationFrame(loop); else { raf = 0; audio?.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, .05); }
  }
  const press = d => e => { if (e.type.startsWith('key')) { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; } on = d; pedal.classList.toggle('down', d); pedal.setAttribute('aria-pressed', d); pedal.textContent = d ? 'Accelerating, let go to brake' : 'Hold to accelerate'; if (d && sound) hear(); if (!raf) { last = performance.now(); idle = 0; raf = requestAnimationFrame(loop); } };
  pedal.addEventListener('pointerdown', e => { pedal.setPointerCapture(e.pointerId); press(true)(e); }); for (const n of ['pointerup', 'pointercancel', 'blur']) pedal.addEventListener(n, e => { if (on) press(false)(e); }); pedal.addEventListener('keydown', press(true)); pedal.addEventListener('keyup', press(false)); pedal.addEventListener('contextmenu', e => e.preventDefault());
  new IntersectionObserver(e => { if (!e[0].isIntersecting && audio) audio.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, .05); }).observe(root);

  function draw(c, W, HH) {
    const L = 44, R = 44, T = 14, B = 26, w = W - L - R, hh = HH - T - B, now = t, X = q => L + (q - now + SPAN) / SPAN * w, F0 = Math.log(90), F1 = Math.log(1900), Y = f => T + hh * (1 - (Math.log(f) - F0) / (F1 - F0)), V = s => T + hh * (1 - (s - 40) / 330);
    c.fillStyle = '#10201e'; c.fillRect(0, 0, W, HH); c.font = font(11.5, 500); c.textBaseline = 'middle';
    for (const f of [100, 200, 400, 800, 1600]) { c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(f)); c.lineTo(W - R, Y(f)); c.stroke(); c.fillStyle = '#ffc98d'; c.textAlign = 'right'; c.fillText(f, L - 7, Y(f)); }
    c.textAlign = 'left'; c.fillStyle = '#9fe0ff'; for (const s of [100, 200, 300]) c.fillText(s, W - R + 7, V(s)); c.fillStyle = '#aebbb8'; c.fillText('Pitch, Hz', L + 4, HH - 12); c.textAlign = 'right'; c.fillText('Speed, km/h', W - R - 2, HH - 12);
    c.save(); c.beginPath(); c.rect(L, T, w, hh); c.clip(); c.lineCap = 'butt';
    for (const [m, a] of [[.5, .55], [1, 1], [1.5, .5], [2, .75], [2.5, .3], [3, .42], [4, .28]]) for (const [lw, al] of [[7, .16], [2.6, .85]]) { c.strokeStyle = `rgba(255,${150 + 40 * a | 0},${70 + 40 * a | 0},${al * a})`; c.lineWidth = lw; c.beginPath(); let p = null; for (const q of H) { const f = q.f * m; if (!p || p.g !== q.g) c.moveTo(X(q.t), Y(f)); else c.lineTo(X(q.t), Y(f)); p = q; } c.stroke(); }
    c.lineJoin = 'round'; c.strokeStyle = '#7fd8ff'; c.lineWidth = 2.4; c.beginPath(); H.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q.t), V(q.v))); c.stroke();
    c.fillStyle = '#fff'; for (let i = H.length - 1; i >= 0; i -= 14) { const q = H[i]; c.beginPath(); c.arc(X(q.t), V(q.e), 2.3, 0, 7); c.fill(); } c.restore();
  }
  text();
}

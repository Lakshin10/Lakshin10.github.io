// Penalty demo: a cartoon kicker runs up and freezes just before contact. Guess the side, then see the cues.
import { C, font, h, stage, rng, gauss, clamp, still } from './kit.js';

const D = Math.PI / 180, V = (x, y, z) => [x, y, z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const CAM = V(.1, 2.4, -5.7), LOOK = V(.12, .66, 2.2);
const fwd = (() => { const d = add(LOOK, CAM, -1), l = Math.hypot(...d); return d.map(v => v / l); })(), rgt = (() => { const l = Math.hypot(fwd[2], fwd[0]); return [fwd[2] / l, 0, -fwd[0] / l]; })(), upv = [fwd[1] * rgt[2] - fwd[2] * rgt[1], fwd[2] * rgt[0] - fwd[0] * rgt[2], fwd[0] * rgt[1] - fwd[1] * rgt[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function newKick(r) {
  const q = r(), dir = q < .43 ? -1 : q < .57 ? 0 : 1;
  return { dir, foot: dir * 11 + gauss(r) * 13, hip: dir * 9 + gauss(r) * 12, y: .25 + r() * 1.35, x: dir ? dir * (1.9 + r() * 1.2) : (r() - .5) * .9, keep: [-1, -1, -1, 0, 1, 1, 1][Math.floor(r() * 7)], start: -1.3 + r() * .5 };
}
// Joint positions u = 0 (start of the run) to 1 (just before contact); f = follow-through after the freeze.
function pose(K, u, f) {
  const e = clamp((u - .72) / .28, 0, 1), s = e * e * (3 - 2 * e), P0 = [K.start, -2.75], P1 = [-.24, -.4], hx = P1[0] - P0[0], hz = P1[1] - P0[1], head = Math.atan2(hx, hz) / D, a = 4 * Math.PI * (u - 1);
  const px = P0[0] + hx * u + f * .18, pz = P0[1] + hz * u + f * .5, yaw = (head * (1 - s) + (K.hip + head * .1) * s) * D + f * -.25;
  const thR = (4 - 40 * Math.cos(a)) * (1 - f) + 78 * f, knR = (14 + 74 * Math.pow((1 + Math.cos(a - .3)) / 2, 1.4)) * (1 - f) + 12 * f, thL = (4 + 40 * Math.cos(a)) * (1 - s) + 20 * s - f * 22, knL = (14 + 74 * Math.pow((1 - Math.cos(a - .3)) / 2, 1.4)) * (1 - s) + 24 * s - f * 10;
  const F = y => [Math.sin(y), 0, Math.cos(y)], R = y => [Math.cos(y), 0, -Math.sin(y)], leg = (hip, y, th, kn, out, footYaw) => { const d = F(y), o = R(y), t = th * D, k = (th - kn) * D, knee = add(add(add(hip, d, .44 * Math.sin(t)), [0, 1, 0], -.44 * Math.cos(t)), o, out), an = add(add(add(knee, d, .43 * Math.sin(k)), [0, 1, 0], -.43 * Math.cos(k)), o, out * .5), fd = F(footYaw), pitch = clamp(-k * .75, -.2, 1.2), toe = add(add(an, fd, .25 * Math.cos(pitch)), [0, 1, 0], -.05 - .25 * Math.sin(pitch) * .8); return [knee, an, toe]; };
  const pel = [px, 0, pz], hR = add(pel, R(yaw), .13), hL = add(pel, R(yaw), -.13), fy = yaw * (1 - s) + K.foot * D * s, L1 = leg(hR, yaw, thR, knR, (.02 + s * .13) * (1 - f), yaw + .3 * s), L2 = leg(hL, yaw, thL, knL, -.02, fy);
  const low = Math.min(L1[1][1], L1[2][1], L2[1][1], L2[2][1]), up = -low + .03 + Math.abs(Math.sin(a)) * .03 * (1 - s), lift = p => [p[0], p[1] + up, p[2]];
  const lean = (9 - 6 * s) * D, side = -13 * D * s, sh = yaw + (Math.cos(a) * 13 * (1 - s) - 16 * s) * D + f * .5, n = add(add(add([px, up, pz], F(yaw), .52 * Math.sin(lean)), R(yaw), .52 * Math.sin(side)), [0, 1, 0], .52 * Math.cos(lean) * Math.cos(side)), sR = add(add(n, R(sh), .19), [0, 1, 0], -.02), sL = add(add(n, R(sh), -.19), [0, 1, 0], -.02);
  const arm = (S, w, o) => { const t = w * D, el = add(add(add(S, F(sh), .28 * Math.sin(t)), [0, 1, 0], -.28 * Math.cos(t) * Math.cos(o * D)), R(sh), .28 * Math.sin(o * D)), wr = add(add(add(el, F(sh), .25 * Math.sin(t + .9 * (1 - s))), [0, 1, 0], -.25 * Math.cos(t + .9 * (1 - s)) * Math.cos(o * D)), R(sh), .27 * Math.sin(o * D)); return [el, wr]; };
  const A1 = arm(sR, 38 * Math.cos(a) * (1 - s) - 38 * s + f * 50, 12 + 22 * s), A2 = arm(sL, -38 * Math.cos(a) * (1 - s) + 25 * s - f * 60, -12 - 62 * s), hd = add(add(n, [0, 1, 0], .2), F(yaw), .05);
  return { hR: lift(hR), hL: lift(hL), kR: lift(L1[0]), aR: lift(L1[1]), tR: lift(L1[2]), kL: lift(L2[0]), aL: lift(L2[1]), tL: lift(L2[2]), n, sR, sL, eR: A1[0], wR: A1[1], eL: A2[0], wL: A2[1], hd };
}
export default function (root) {
  const r = rng((Math.random() * 1e9) | 0); let K = newKick(r), state = 'ready', t0 = 0, u = .4, f = 0, raf = 0, n = 0, ok = 0, guess = null, z = 0;
  const go = h('button', { class: 'btn main', type: 'button', onclick: () => { K = newKick(r); state = 'run'; u = 0; f = 0; z = 0; guess = null; t0 = performance.now(); if (still) { u = 1; state = 'ask'; } ui(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } }, 'Start the run-up');
  const ask = h('div', { class: 'seg', role: 'group', 'aria-label': 'Where will the ball go?' }, ...[['Left', -1], ['Middle', 0], ['Right', 1]].map(([t, d]) => h('button', { type: 'button', onclick: () => answer(d) }, t)));
  const read = h('div', { class: 'd-stats' }), note = h('p', { class: 'd-note', 'aria-live': 'polite' }), view = h('div', { class: 'd-view' });
  root.append(h('div', { class: 'd-bar' }, go, ask), h('div', { class: 'd-split' }, view, h('div', { class: 'd-side' }, read, note, h('ul', { class: 'd-key' }, h('li', {}, h('i', { style: `background:${C.ray}` }), 'planted foot direction'), h('li', {}, h('i', { style: `background:${C.virt}` }), 'hip direction')))));
  const st = stage(view, { ratio: w => w > 520 ? 1.5 : 1.08, maxH: 500, label: 'A cartoon footballer runs up to take a penalty, seen from behind' }, draw);
  const side = d => d < 0 ? 'left' : d > 0 ? 'right' : 'the middle', deg = v => Math.abs(v) < 2 ? 'straight ahead' : `${Math.abs(Math.round(v))}° ${v < 0 ? 'left' : 'right'}`;
  function ui() {
    ask.classList.toggle('off', state !== 'ask'); for (const b of ask.children) b.disabled = state !== 'ask'; go.disabled = state === 'run' || state === 'ask'; go.textContent = n || state !== 'ready' ? 'Next kick' : 'Start the run-up';
    read.replaceChildren(h('div', {}, h('b', {}, n ? `${ok} of ${n}` : 'None yet'), 'you, on cartoon kicks'), h('div', {}, h('b', {}, '68%'), 'our model, on real clips'));
    note.textContent = state === 'ask' ? 'Frozen just before contact. Look at the planted foot and the hips. Where is it going?' : state === 'run' ? 'Watch the last steps.' : state === 'done' ? `It went ${K.dir ? side(K.dir) : 'down the middle'}. The planted foot pointed ${deg(K.foot)} and the hips ${deg(K.hip)}. ${guess === K.dir ? 'You read it.' : 'The body does not always give it away.'}` : 'The video stops just before the foot meets the ball, so the body is the only clue. Always guessing the most common side is right 43% of the time.';
  }
  function answer(d) { if (state !== 'ask') return; guess = d; n++; if (d === K.dir) ok++; state = 'fly'; t0 = performance.now(); if (still) { f = 1; state = 'done'; } ui(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  function loop(now) { if (state === 'run') { u = Math.min(1, (now - t0) / 1500); if (u >= 1) { state = 'ask'; ui(); } } if (state === 'ask') { z += (1 - z) * .14; } if (state === 'fly') { f = Math.min(1, (now - t0) / 850); if (f >= 1) { state = 'done'; ui(); } } st.redraw(); if (state === 'run' || state === 'fly' || (state === 'ask' && z < .99)) raf = requestAnimationFrame(loop); }
  addEventListener('keydown', e => { if (state === 'ask' && root.matches(':hover,:focus-within')) { const d = { ArrowLeft: -1, ArrowDown: 0, ArrowUp: 0, ArrowRight: 1 }[e.key]; if (d !== undefined) { e.preventDefault(); answer(d); } } });

  function draw(c, W, H) {
    const S = Math.min(H * 1.6, W * 1.26), P = p => { const q = add(p, CAM, -1), d = dot(q, fwd); return [W / 2 + dot(q, rgt) / d * S, H * .5 - dot(q, upv) / d * S, S / d]; };
    const line = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => { const q = P(p); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.stroke(); }; c.lineCap = c.lineJoin = 'round';
    const hz = P([0, 0, 400])[1]; c.fillStyle = '#d6e3e6'; c.fillRect(0, 0, W, hz); c.fillStyle = '#9fc9a6'; c.fillRect(0, hz, W, H - hz);
    c.fillStyle = 'rgba(255,255,255,.1)'; for (let q = -6; q < 30; q += 4) { const a = P([-60, 0, Math.max(-3.6, q)]), b = P([60, 0, Math.max(-3.6, q)]), d = P([60, 0, q + 2]), e = P([-60, 0, q + 2]); if (q + 2 < -3.6) continue; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.fill(); }
    line([[-30, 0, 11], [30, 0, 11]], 2, '#fff'); line([[-9.16, 0, 11], [-9.16, 0, 5.5], [9.16, 0, 5.5], [9.16, 0, 11]], 2, '#fff');
    c.globalAlpha = .55; for (let q = -3.66; q <= 3.67; q += .61) line([[q, 0, 12.6], [q, 2.3, 12.4], [q, 2.44, 11]], .7, '#fff'); for (let q = 0; q <= 2.4; q += .48) line([[-3.66, q, 11], [-3.66, q, 12.5], [3.66, q, 12.5], [3.66, q, 11]], .7, '#fff'); c.globalAlpha = 1;
    line([[-3.66, 0, 11], [-3.66, 2.44, 11], [3.66, 2.44, 11], [3.66, 0, 11]], 4.5, '#fff');
    // goalkeeper
    const g = clamp((f - .12) / .75, 0, 1), dv = K.keep * g, kx = dv * 1.75, tilt = dv * 1.12, kp = (a, b) => [kx + a * Math.cos(tilt) + b * Math.sin(tilt), .12 * Math.abs(dv) + b * Math.cos(tilt) + Math.abs(a * Math.sin(tilt)) * .4, 10.9], kw = P([0, 1, 10.9])[2];
    line([kp(-.13, .9), kp(-.24, .45), kp(-.26, .03)], kw * .13, '#2f3b3a'); line([kp(.13, .9), kp(.24, .45), kp(.26, .03)], kw * .13, '#2f3b3a'); line([kp(0, .95), kp(0, 1.38)], kw * .3, '#e0b22f'); const r1 = g > .1 && K.keep; line([kp(-.2, 1.42), kp(-.5, r1 ? 1.75 : 1.2), kp(-.62, r1 ? 2.05 : 1.05)], kw * .1, '#e0b22f'); line([kp(.2, 1.42), kp(.5, r1 ? 1.75 : 1.2), kp(.62, r1 ? 2.05 : 1.05)], kw * .1, '#e0b22f'); { const q = P(kp(0, 1.68)); c.fillStyle = '#c98f66'; c.beginPath(); c.arc(q[0], q[1], kw * .13, 0, 7); c.fill(); }
    // ball
    const b = f > .06 ? (f - .06) / .94 : 0, B = [K.x * b, .11 + (K.y - .11) * b + Math.sin(b * Math.PI) * .35, 11.4 * b], ball = () => { const s = P([B[0], 0, B[2]]), q = P(B); c.fillStyle = 'rgba(13,43,40,.25)'; c.beginPath(); c.ellipse(s[0], s[1], s[2] * .13, s[2] * .05, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 1.2; c.beginPath(); c.arc(q[0], q[1], q[2] * .11, 0, 7); c.fill(); c.stroke(); c.fillStyle = C.ink; for (let i = 0; i < 4; i++) { const a = i * 1.6 + b * 9; c.beginPath(); c.arc(q[0] + Math.cos(a) * q[2] * .06, q[1] + Math.sin(a) * q[2] * .06, q[2] * .024, 0, 7); c.fill(); } }; if (b > .02) ball();
    // kicker
    const J = pose(K, u, clamp(f * 3.2, 0, 1)), sh = P([J.hR[0] / 2 + J.hL[0] / 2, 0, J.hR[2] / 2 + J.hL[2] / 2]); c.fillStyle = 'rgba(13,43,40,.22)'; c.beginPath(); c.ellipse(sh[0], sh[1], sh[2] * .5, sh[2] * .13, 0, 0, 7); c.fill();
    const figure = () => {
      const w = P(J.n)[2], shirt = '#2f49b8', skin = '#b9805a', short = '#ffffff', sock = '#2f49b8', L = [[J.eL, J.wL, .07, skin], [J.sL, J.eL, .095, shirt], [J.hL, J.kL, .15, short], [J.kL, J.aL, .105, sock], [J.aL, J.tL, .1, C.ray], [J.hR, J.kR, .15, short], [J.kR, J.aR, .105, sock], [J.aR, J.tR, .095, C.ink], [J.eR, J.wR, .07, skin], [J.sR, J.eR, .095, shirt]];
      L.sort((a, b) => dot(add(add(b[0], b[1]), CAM, -2), fwd) - dot(add(add(a[0], a[1]), CAM, -2), fwd)); for (const [a, b, q, col] of L) { if (col === '#ffffff') line([a, b], w * q + 1.6, 'rgba(13,43,40,.4)'); line([a, b], w * q, col); }
      const q = [J.sL, J.sR, J.hR, J.hL].map(P); c.fillStyle = c.strokeStyle = shirt; c.lineWidth = w * .12; c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fill(); c.stroke(); const hd = P(J.hd); c.fillStyle = skin; c.beginPath(); c.arc(hd[0], hd[1], hd[2] * .125, 0, 7); c.fill(); c.fillStyle = '#2b211b'; c.beginPath(); c.arc(hd[0], hd[1] - hd[2] * .015, hd[2] * .128, Math.PI * .95, Math.PI * 2.05); c.fill();
      if (u > .02) { c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 1; for (const j of [J.hL, J.hR, J.kL, J.kR, J.aL, J.aR, J.tL, J.tR, J.sL, J.sR, J.eL, J.eR, J.wL, J.wR]) { const p = P(j); c.beginPath(); c.arc(p[0], p[1], 2.7, 0, 7); c.fill(); c.stroke(); } }
      if (state === 'done' || state === 'fly') { const arrow = (o, a, col, len) => { const d = [Math.sin(a * D), 0, Math.cos(a * D)], e = add(o, d, len), s = [d[2], 0, -d[0]]; line([o, e], 8, '#fff'); line([add(add(e, d, -.22), s, .13), e, add(add(e, d, -.22), s, -.13)], 8, '#fff'); line([o, e], 4.5, col); line([add(add(e, d, -.22), s, .13), e, add(add(e, d, -.22), s, -.13)], 4.5, col); }; const A = pose(K, 1, 0); arrow([A.aL[0], .04, A.aL[2]], K.foot, C.ray, 1.5); arrow([(A.hL[0] + A.hR[0]) / 2, 1.0, (A.hL[2] + A.hR[2]) / 2], K.hip, C.virt, 1.25); }
    };
    if (b <= .02) ball(); figure();
    // close-up of the planted foot while the picture is frozen
    if (state === 'ask' && z > .05) { const A = P(add(J.aL, [.1, -.02, .12])), R = Math.min(W * .17, 98) * z, m = 2.6; c.save(); c.globalAlpha = z; c.beginPath(); c.arc(R + 14, H - R - 14, R, 0, 7); c.fillStyle = '#9fc9a6'; c.fill(); c.clip(); c.translate(R + 14, H - R - 14); c.scale(m, m); c.translate(-A[0], -A[1]); if (b <= .02) ball(); figure(); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(R + 14, H - R - 14, R, 0, 7); c.stroke(); }
  }
  ui(); return { play: () => go.click(), answer, force(k, s, uu, ff) { K = k; state = s; u = uu; f = ff; z = 1; ui(); st.redraw(); } };
}

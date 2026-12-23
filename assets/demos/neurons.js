// Neuron matching demo: line up two sets of cells by hand, or find the alignment by voting.
import { C, font, h, stage, at, clamp, rng, gauss, still } from './kit.js';

// Made-up cells. 34 cells exist in both images; every other cell has no partner.
function world() {
  const r = rng(20), W = 640, H = 440, living = [], slice = [], pairs = [], th = -13 * Math.PI / 180, far = (L, x, y, d) => L.every(p => Math.hypot(p.x - x, p.y - y) > d);
  while (living.length < 84) { const x = (r() - .5) * 300, y = (r() - .5) * 270; if (far(living, x, y, 17)) living.push({ x, y, s: 5 + r() * 2.4, e: .7 + r() * .3, a: r() * 3 }); }
  const T = p => { const X = p.x * .98, Y = p.y * .9; return [368 + X * Math.cos(th) - Y * Math.sin(th) + 5 * Math.sin(p.y / 70), 212 + X * Math.sin(th) + Y * Math.cos(th) + 5 * Math.sin(p.x / 60)]; };
  for (let i = 0; i < living.length && pairs.length < 34; i += 2) { const [x, y] = T(living[i]); if (x < 20 || y < 20 || x > W - 20 || y > H - 20) continue; pairs.push([i, slice.length]); slice.push({ x: x + gauss(r) * 1.3, y: y + gauss(r) * 1.3, s: 4.6 + r() * 2.2, e: .6 + r() * .4, a: r() * 3 }); }
  while (slice.length < 150) { const x = 14 + r() * (W - 28), y = 14 + r() * (H - 28); if (far(slice, x, y, 15)) slice.push({ x, y, s: 4.4 + r() * 2.2, e: .6 + r() * .4, a: r() * 3 }); }
  return { W, H, living, slice, pairs };
}
const apply = (m, p) => [m[0] * p.x + m[1] * p.y + m[2], m[3] * p.x + m[4] * p.y + m[5]];
const rigid = (rot, x, y) => { const c = Math.cos(rot), s = Math.sin(rot); return [.97 * c, -.93 * s, x, .97 * s, .93 * c, y]; };
// Every pair of cells votes for where the centre of the living image would have to be.
function votes(w, rot, B = 9) { const nx = Math.ceil(w.W / B), ny = Math.ceil(w.H / B), g = new Float32Array(nx * ny), m = rigid(rot, 0, 0); let top = 0, ti = 0; for (const p of w.living) { const [u, v] = apply(m, p); for (const q of w.slice) { const x = Math.floor((q.x - u) / B), y = Math.floor((q.y - v) / B); if (x >= 0 && y >= 0 && x < nx && y < ny && ++g[y * nx + x] > top) { top = g[y * nx + x]; ti = y * nx + x; } } } return { g, nx, ny, top, x: (ti % nx + .5) * B, y: (Math.floor(ti / nx) + .5) * B }; }
function nearest(w, m, R) { const used = new Set(), c = []; w.living.forEach((p, i) => { const [x, y] = apply(m, p); w.slice.forEach((q, j) => { const d = Math.hypot(q.x - x, q.y - y); if (d < R) c.push([d, i, j]); }); }); c.sort((a, b) => a[0] - b[0]); const ui = new Set(), out = []; for (const [, i, j] of c) if (!ui.has(i) && !used.has(j)) { ui.add(i); used.add(j); out.push([i, j]); } return out; }
function affine(w, P) { let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0]; for (const [i, j] of P) { const v = [w.living[i].x, w.living[i].y, 1], q = w.slice[j]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) A[a][b] += v[a] * v[b]; bx[a] += v[a] * q.x; by[a] += v[a] * q.y; } } const solve = b => { const M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;[M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < 3; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let c = i; c < 4; c++) M[k][c] -= f * M[i][c]; } } return M.map((r, i) => r[3] / r[i]); }; return [...solve(bx), ...solve(by)]; }
export function solve(w) {
  let best = null; for (let d = -30; d <= 30; d++) { const v = votes(w, d * Math.PI / 180); if (!best || v.top > best.top) best = { ...v, rot: d * Math.PI / 180 }; }
  let m = rigid(best.rot, best.x, best.y); for (const R of [16, 12, 9, 7, 6, 5]) { const P = nearest(w, m, R); if (P.length > 6) m = affine(w, P); } return { rot: best.rot, x: best.x, y: best.y, m, top: best.top };
}
export { world, votes };

export default function (root) {
  const w = world(); let rot = 14 * Math.PI / 180, x = 235, y = 205, m = rigid(rot, x, y), ans = null, raf = 0, vote = votes(w, rot);
  const read = h('p', { class: 'd-read', 'aria-live': 'polite' }), tip = h('p', { class: 'd-note' });
  const slide = h('input', { type: 'range', min: -30, max: 30, step: .5, value: 14, 'aria-label': 'Rotate the living cells', oninput: () => { stop(); rot = +slide.value * Math.PI / 180; m = rigid(rot, x, y); vote = votes(w, rot); update(); } });
  const go = h('button', { class: 'btn main', type: 'button', onclick: auto }, 'Align automatically'), back = h('button', { class: 'btn', type: 'button', onclick: () => { stop(); rot = 14 * Math.PI / 180; x = 235; y = 205; slide.value = 14; m = rigid(rot, x, y); vote = votes(w, rot); update(); } }, 'Start again');
  const view = h('div', { class: 'd-view' });
  root.append(h('div', { class: 'd-bar' }, go, back, h('label', { class: 'd-slide' }, 'Rotate', slide)), h('div', { class: 'd-split' }, view, h('div', { class: 'd-side' }, read, tip, h('ul', { class: 'd-key' }, h('li', {}, h('i', { style: `background:${C.virt}` }), 'living tissue, drag to move'), h('li', {}, h('i', { style: `background:${C.ray}` }), 'sliced tissue'), h('li', {}, h('i', { style: `background:${C.glass}` }), 'same neuron, lined up')))));
  const st = stage(view, { ratio: w.W / w.H, label: 'Two overlaid sets of cells. Drag the blue cells until they match the orange ones.' }, draw);
  let k = 1;
  function count() { return w.pairs.filter(([i, j]) => { const [a, b] = apply(m, w.living[i]); return Math.hypot(a - w.slice[j].x, b - w.slice[j].y) < 5; }).length; }
  function update() {
    const n = count(), near = nearest(w, m, 5).length; read.replaceChildren(h('b', { class: n > 25 ? 'good' : n > 8 ? 'warn' : 'bad' }, `${n} of 34`), ' true partners line up.');
    tip.textContent = n > 25 ? 'One smooth map places almost every partner. The cells that are left over have no partner in this slice.' : `${near} cells sit on top of another cell, ${n < near ? 'mostly by chance. That is why counting overlaps alone is misleading.' : 'and they are real partners.'}`; st.redraw();
  }
  function stop() { cancelAnimationFrame(raf); go.disabled = false; }
  function auto() {
    stop(); ans ||= solve(w); go.disabled = true; const r0 = rot, x0 = x, y0 = y, t0 = performance.now(), D = still ? 1 : 1500;
    const f = now => { const t = Math.min(1, (now - t0) / D), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; rot = r0 + (ans.rot - r0) * e; x = x0 + (ans.x - x0) * e; y = y0 + (ans.y - y0) * e; const a = rigid(rot, x, y), z = clamp((e - .6) / .4, 0, 1); m = a.map((v, i) => v + (ans.m[i] - v) * z); slide.value = rot * 180 / Math.PI; vote = votes(w, rot); update(); if (t < 1) raf = requestAnimationFrame(f); else go.disabled = false; }; raf = requestAnimationFrame(f);
  }
  let drag = null;
  st.cv.style.cursor = 'grab'; st.cv.style.touchAction = 'none';
  st.cv.addEventListener('pointerdown', e => { stop(); const [a, b] = at(e, st.cv); drag = [a, b, x, y]; st.cv.setPointerCapture(e.pointerId); st.cv.style.cursor = 'grabbing'; });
  st.cv.addEventListener('pointermove', e => { if (!drag) return; const [a, b] = at(e, st.cv); x = clamp(drag[2] + (a - drag[0]) / k, 40, w.W - 40); y = clamp(drag[3] + (b - drag[1]) / k, 40, w.H - 40); m = rigid(rot, x, y); update(); });
  for (const t of ['pointerup', 'pointercancel']) st.cv.addEventListener(t, () => { drag = null; st.cv.style.cursor = 'grab'; });

  function draw(c, W, H) {
    k = W / w.W; c.fillStyle = '#10201e'; c.fillRect(0, 0, W, H); c.save(); c.scale(k, k);
    const hit = new Map(); for (const [i, j] of w.pairs) { const [a, b] = apply(m, w.living[i]); if (Math.hypot(a - w.slice[j].x, b - w.slice[j].y) < 5) hit.set(i, j); } const got = new Set(hit.values());
    const cell = (x, y, p, f, s) => { c.beginPath(); c.ellipse(x, y, p.s, p.s * p.e, p.a, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = 1.4; c.stroke(); } };
    w.slice.forEach((p, j) => cell(p.x, p.y, p, got.has(j) ? '#3ddc9b' : 'rgba(255,122,82,.62)'));
    c.strokeStyle = 'rgba(150,165,255,.6)'; c.lineWidth = 1.2; c.beginPath(); [[-158, -143], [158, -143], [158, 143], [-158, 143]].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...apply(m, { x: q[0], y: q[1] }))); c.closePath(); c.stroke(); c.fillStyle = 'rgba(110,130,255,.07)'; c.fill();
    w.living.forEach((p, i) => { const [a, b] = apply(m, p); cell(a, b, p, hit.has(i) ? 'rgba(61,220,155,.35)' : 'rgba(120,140,255,.4)', hit.has(i) ? '#b9ffe2' : '#a9b6ff'); });
    c.restore();
    // vote map
    const s = Math.max(96, W * .2), hh = s * vote.ny / vote.nx, X = W - s - 10, Y = H - hh - 10, bx = s / vote.nx, by = hh / vote.ny; c.fillStyle = 'rgba(8,18,17,.9)'; c.fillRect(X - 1, Y - 19, s + 2, hh + 20);
    for (let q = 0; q < vote.g.length; q++) { const v = Math.min(1, vote.g[q] / 16); if (v > .16) { c.fillStyle = `rgba(255,${150 + 100 * v | 0},${70 + 170 * v | 0},${Math.min(1, .1 + v * v * 1.5)})`; c.fillRect(X + (q % vote.nx) * bx, Y + Math.floor(q / vote.nx) * by, bx + .3, by + .3); } }
    if (vote.top > 15.5) { c.strokeStyle = '#3ddc9b'; c.lineWidth = 2; c.beginPath(); c.arc(X + vote.x / w.W * s, Y + vote.y / w.H * hh, 9, 0, 7); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.strokeRect(X - .5, Y - 18.5, s + 1, hh + 19); c.fillStyle = '#e4e8e7'; c.font = font(11.5, 500); c.textBaseline = 'middle'; c.fillText(s > 135 ? 'Votes for this rotation' : 'Votes', X + 6, Y - 9);
  }
  update(); return { auto };
}

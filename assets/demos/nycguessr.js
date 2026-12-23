// NYCGuessr demo: how 20 candidate matches become one point, and why a few look-alikes cause a far miss.
import { C, font, h, stage, at, clamp, rng, gauss } from './kit.js';
import B from './boroughs.js';

const LON = -74.255, LAT = 40.92, KX = 84.4, KY = 111.2;                       // local plane, in km
const km = (lon, lat) => [(lon - LON) * KX, (LAT - lat) * KY], W = 47.5, H = 48;
const TRUE = km(-73.792, 40.741);
const FAKE = [[-74.158, 40.602], [-74.171, 40.556], [-74.132, 40.612], [-74.149, 40.587], [-74.118, 40.597], [-74.183, 40.545], [-74.163, 40.615], [-74.140, 40.572], [-74.176, 40.592], [-74.110, 40.585], [-74.128, 40.560], [-74.153, 40.548], [-74.105, 40.609], [-74.190, 40.562]];

export function geoMedian(P, w) { let x = 0, y = 0, s = 0; P.forEach((p, i) => { x += p[0] * w[i]; y += p[1] * w[i]; s += w[i]; }); x /= s; y /= s; for (let k = 0; k < 200; k++) { let a = 0, b = 0, c = 0; P.forEach((p, i) => { const d = w[i] / Math.max(1e-4, Math.hypot(p[0] - x, p[1] - y)); a += p[0] * d; b += p[1] * d; c += d; }); const nx = a / c, ny = b / c, m = Math.hypot(nx - x, ny - y); x = nx; y = ny; if (m < 1e-5) break; } return [x, y]; }
export function make(n) { const r = rng(4), good = Array.from({ length: 20 }, () => [TRUE[0] + gauss(r) * .62, TRUE[1] + gauss(r) * .62]), w = Array.from({ length: 20 }, () => .7 + r() * .6); return { P: good.map((p, i) => i < n ? km(...FAKE[i % FAKE.length]) : p), w }; }

export default function (root) {
  let n = 4, { P, w } = make(n), mean, med, k = 1, ox = 0, oy = 0;
  const read = h('div', { class: 'd-stats', 'aria-live': 'polite' }), note = h('p', { class: 'd-note' });
  const s = h('input', { type: 'range', min: 0, max: 14, step: 1, value: n, 'aria-label': 'Number of look-alikes among the 20 matches', oninput: () => { n = +s.value; ({ P, w } = make(n)); update(); } }), lab = h('output', {}, String(n));
  const view = h('div', { class: 'd-view' });
  root.append(h('div', { class: 'd-bar' }, h('label', { class: 'd-slide wide' }, 'Look-alikes from Staten Island', s, lab)), h('div', { class: 'd-split' }, view, h('div', { class: 'd-side' }, read, note, h('ul', { class: 'd-key' }, h('li', {}, h('i', { style: `background:${C.ink}` }), 'the real place'), h('li', {}, h('i', { style: `background:${C.virt}` }), 'one of 20 matches, drag any'), h('li', {}, h('i', { style: `background:${C.glass}` }), 'geometric median, what we used'), h('li', {}, h('i', { style: `background:${C.ray}` }), 'plain average')))));
  const st = stage(view, { ratio: w => w > 520 ? 1.25 : 1.02, maxH: 540, label: 'Map of New York City with 20 candidate matches and the final prediction' }, draw);
  const dist = p => Math.hypot(p[0] - TRUE[0], p[1] - TRUE[1]), f = d => d < 1 ? `${Math.round(d * 1000 / 10) * 10} m` : `${d.toFixed(1)} km`;
  function update() {
    const S = w.reduce((a, b) => a + b); mean = P.reduce((a, p, i) => [a[0] + p[0] * w[i] / S, a[1] + p[1] * w[i] / S], [0, 0]); med = geoMedian(P, w); lab.textContent = n;
    const bad = P.reduce((a, p, i) => a + (dist(p) > 5 ? w[i] : 0), 0) / S;
    read.replaceChildren(h('div', {}, h('b', { class: dist(med) < 1 ? 'good' : dist(med) < 5 ? 'warn' : 'bad' }, f(dist(med))), 'error with the median'), h('div', {}, h('b', {}, f(dist(mean))), 'error with the average'));
    note.textContent = bad > .5 ? 'The look-alikes now hold the majority, so the answer jumps across the city. In our results, 8.8% of locations were more than 5 km off, and they made up 60% of the total error.' : bad > 0 ? 'The average gets pulled towards the look-alikes. The median ignores them while they are a minority.' : 'With no look-alikes, both methods land close to the real place.'; st.redraw();
  }
  let drag = -1; const find = (x, y) => { let b = -1, d = 15; P.forEach((p, i) => { const q = Math.hypot(ox + p[0] * k - x, oy + p[1] * k - y); if (q < d) { d = q; b = i; } }); return b; };
  st.cv.addEventListener('pointerdown', e => { drag = find(...at(e, st.cv)); if (drag >= 0) st.cv.setPointerCapture(e.pointerId); });
  st.cv.addEventListener('pointermove', e => { const [x, y] = at(e, st.cv); if (drag < 0) { st.cv.style.cursor = find(x, y) >= 0 ? 'grab' : 'default'; return; } P[drag] = [clamp((x - ox) / k, .5, W - .5), clamp((y - oy) / k, .5, H - .5)]; update(); });
  for (const t of ['pointerup', 'pointercancel']) st.cv.addEventListener(t, () => drag = -1);
  st.cv.addEventListener('touchstart', e => { const t = e.touches[0], r = st.cv.getBoundingClientRect(); if (find(t.clientX - r.left, t.clientY - r.top) >= 0) e.preventDefault(); }, { passive: false });
  function draw(c, cw, ch) {
    k = Math.min(cw / W, ch / H) * .98; ox = (cw - W * k) / 2; oy = (ch - H * k) / 2; const X = p => ox + p[0] * k, Y = p => oy + p[1] * k;
    c.fillStyle = '#c9dbe0'; c.fillRect(0, 0, cw, ch); c.lineJoin = 'round';
    for (const b in B) for (const r of B[b]) { c.beginPath(); r.forEach((q, i) => { const p = km(...q); c[i ? 'lineTo' : 'moveTo'](X(p), Y(p)); }); c.closePath(); c.fillStyle = '#f4f5f1'; c.fill(); c.strokeStyle = '#9fb1b0'; c.lineWidth = 1; c.stroke(); }
    c.fillStyle = '#5d716d'; c.font = font(Math.max(11.5, cw / 52), 500); c.textAlign = 'center'; for (const [t, lo, la] of [['Bronx', -73.865, 40.853], ['Manhattan', -73.998, 40.79], ['Queens', -73.80, 40.692], ['Brooklyn', -73.95, 40.642], ['Staten Island', -74.145, 40.528]]) { const p = km(lo, la); c.fillText(t, X(p), Y(p)); }
    c.textAlign = 'left'; P.forEach((p, i) => { c.strokeStyle = 'rgba(14,107,88,.25)'; c.lineWidth = w[i] * 1.3; c.beginPath(); c.moveTo(X(p), Y(p)); c.lineTo(X(med), Y(med)); c.stroke(); });
    P.forEach((p, i) => { c.beginPath(); c.arc(X(p), Y(p), 3.6 + w[i] * 2, 0, 7); c.fillStyle = 'rgba(74,95,224,.72)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); });
    c.lineWidth = 4; c.strokeStyle = '#fff'; const cross = p => { c.beginPath(); c.moveTo(X(p) - 7, Y(p) - 7); c.lineTo(X(p) + 7, Y(p) + 7); c.moveTo(X(p) + 7, Y(p) - 7); c.lineTo(X(p) - 7, Y(p) + 7); c.stroke(); }; c.lineCap = 'round'; c.lineWidth = 6; cross(mean); c.strokeStyle = C.ray; c.lineWidth = 3; cross(mean);
    c.beginPath(); c.arc(X(med), Y(med), 11, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); c.strokeStyle = C.glass; c.lineWidth = 3.2; c.stroke();
    const tx = X(TRUE), ty = Y(TRUE); c.fillStyle = C.ink; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx, ty); c.bezierCurveTo(tx - 3, ty - 9, tx - 9, ty - 12, tx - 9, ty - 19); c.arc(tx, ty - 19, 9, Math.PI, 0); c.bezierCurveTo(tx + 9, ty - 12, tx + 3, ty - 9, tx, ty); c.fill(); c.stroke(); c.beginPath(); c.arc(tx, ty - 19, 3.2, 0, 7); c.fillStyle = '#fff'; c.fill();
  }
  update();
}

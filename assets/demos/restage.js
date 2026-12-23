// ReStage demo: drag furniture and see the rules react, or let the solver furnish the room.
import { C, font, h, stage, at, clamp, rng, still } from './kit.js';
import { ROOM, PIECES, rect, check, scatter, annealer } from './layout.js';

const STYLES = {
  Scandinavian: { floor: '#ecdcc0', plank: '#e0cdac', wall: '#ffffff', sofa: '#b9c6c4', wood: '#d3ab73', dark: '#a97f4a', rug: '#f7f4ec', arm: '#e3b04b', leaf: '#5f9a6b' },
  Industrial: { floor: '#c3c4c1', plank: '#b6b8b5', wall: '#8a5a44', sofa: '#7d4a30', wood: '#6b513f', dark: '#2f3332', rug: '#8f9896', arm: '#3f4a4a', leaf: '#4c7b57' },
  Japandi: { floor: '#dcc9ab', plank: '#d0bb99', wall: '#ece6da', sofa: '#8d9a83', wood: '#94714c', dark: '#5a4431', rug: '#e9e0cf', arm: '#c9b79c', leaf: '#6f8f5b' },
};
const TEXT = {
  hit: (a, b) => `${a} overlaps the ${b.toLowerCase()}.`, out: a => `${a} sticks out of the room.`, door: a => `${a} blocks the door.`, path: a => `No walking path from the door to the ${a.toLowerCase()}.`,
  window: a => `${a} stands in front of the window.`, wall: a => `${a} should stand against a wall.`, clear: (a, b) => `${a} needs more space from the ${b.toLowerCase()}.`, tv: () => 'The TV is too far from the sofa, or off to one side.',
};
export default function (root) {
  let style = 'Scandinavian', seed = 5, L = scatter(rng(seed)), sel = -1, run = null, res = check(L), k = 1, ox = 0, oy = 0, raf = 0;
  const msg = h('ul', { class: 'd-list', 'aria-live': 'polite' }), head = h('p', { class: 'd-read' });
  const go = h('button', { class: 'btn main', type: 'button', onclick: furnish }, 'Furnish the room'), mess = h('button', { class: 'btn', type: 'button', onclick: () => { stop(); L = scatter(rng(++seed * 7919)); sel = -1; update(); } }, 'Shuffle'), turn = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => rotate() }, 'Rotate piece');
  const pick = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Style' }, ...Object.keys(STYLES).map(s => h('button', { type: 'button', role: 'radio', 'aria-checked': String(s === style), onclick: e => { style = s; for (const b of pick.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); st.redraw(); } }, s)));
  const view = h('div', { class: 'd-view' }), side = h('div', { class: 'd-side' }, head, msg);
  root.append(h('div', { class: 'd-bar' }, go, mess, turn, pick), h('div', { class: 'd-split' }, view, side));
  const st = stage(view, { ratio: 1.3, maxH: 520, label: 'Top view of a room with furniture. Drag a piece to move it.' }, draw); st.cv.tabIndex = 0;

  function update() {
    res = check(L); const hard = res.why.filter(w => w[3]), soft = res.why.filter(w => !w[3]);
    head.replaceChildren(h('b', { class: hard.length ? 'bad' : soft.length ? 'warn' : 'good' }, hard.length ? `${hard.length} broken rule${hard.length > 1 ? 's' : ''}` : soft.length ? 'Valid, with advice' : 'Every rule passes'), ` Layout cost ${res.e.toFixed(0)}.`);
    const seen = new Set(); msg.replaceChildren(...[...hard, ...soft].map(([i, r, j]) => TEXT[r](PIECES[i].name, j != null ? PIECES[j].name : '')).filter(t => !seen.has(t) && seen.add(t)).slice(0, 5).map(t => h('li', {}, t)));
    turn.disabled = sel < 0; st.redraw();
  }
  function stop() { cancelAnimationFrame(raf); run = null; go.disabled = false; go.textContent = 'Furnish the room'; }
  function furnish() {
    stop(); sel = -1; const r = rng(++seed * 104729); let tries = 0, top = null; run = annealer(L, r); go.disabled = true; go.textContent = 'Solving…';
    const step = () => {
      run.run(still ? 1e9 : 170); L = run.layout.map(s => ({ ...s }));
      if (run.done) { if (!top || run.bestE < top.e) top = { e: run.bestE, L: run.best.map(s => ({ ...s })) }; if (check(top.L).hard && ++tries < 3) run = annealer(scatter(r), r); else { L = top.L; stop(); update(); return; } }
      update(); raf = requestAnimationFrame(step);
    }; step();
  }
  function rotate() { if (sel < 0) return; stop(); L[sel].r = (L[sel].r + 1) & 3; update(); }
  const hitAt = (x, y) => { const X = (x - ox) / k, Y = (y - oy) / k; let b = -1; L.forEach((s, i) => { const r = rect(i, s); if (X >= r[0] - .04 && X <= r[2] + .04 && Y >= r[1] - .04 && Y <= r[3] + .04 && (b < 0 || PIECES[b].flat || !PIECES[i].flat && PIECES[i].w < PIECES[b].w)) b = i; }); return b; };
  let drag = null;
  st.cv.addEventListener('pointerdown', e => { const [x, y] = at(e, st.cv), i = hitAt(x, y); sel = i; if (i >= 0) { stop(); drag = { dx: L[i].x - (x - ox) / k, dy: L[i].y - (y - oy) / k }; st.cv.setPointerCapture(e.pointerId); } update(); });
  st.cv.addEventListener('pointermove', e => { const [x, y] = at(e, st.cv); if (!drag) { st.cv.style.cursor = hitAt(x, y) >= 0 ? 'grab' : 'default'; return; } L[sel].x = clamp((x - ox) / k + drag.dx, .1, ROOM.w - .1); L[sel].y = clamp((y - oy) / k + drag.dy, .1, ROOM.d - .1); update(); });
  for (const t of ['pointerup', 'pointercancel']) st.cv.addEventListener(t, () => drag = null);
  st.cv.addEventListener('touchstart', e => { const t = e.touches[0], r = st.cv.getBoundingClientRect(); if (hitAt(t.clientX - r.left, t.clientY - r.top) >= 0) e.preventDefault(); }, { passive: false });
  st.cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (e.key === 'r') rotate(); else if (e.key === 'n') { sel = (sel + 1) % L.length; update(); } else if (m && sel >= 0) { e.preventDefault(); stop(); L[sel].x += m[0]; L[sel].y += m[1]; update(); } });

  function draw(c, W, H) {
    const S = STYLES[style], pad = 16; k = Math.min((W - 2 * pad) / ROOM.w, (H - 2 * pad) / ROOM.d); ox = (W - ROOM.w * k) / 2; oy = (H - ROOM.d * k) / 2;
    const X = v => ox + v * k, Y = v => oy + v * k, t = Math.max(5, k * .09);
    c.fillStyle = S.wall; c.strokeStyle = C.ink; c.lineWidth = 1; c.beginPath(); c.rect(X(0) - t, Y(0) - t, ROOM.w * k + 2 * t, ROOM.d * k + 2 * t); c.fill(); c.stroke();
    c.fillStyle = S.floor; c.fillRect(X(0), Y(0), ROOM.w * k, ROOM.d * k); c.strokeStyle = S.plank; c.lineWidth = 1.2;
    for (let y = .3, n = 0; y < ROOM.d; y += .3, n++) { c.beginPath(); c.moveTo(X(0), Y(y)); c.lineTo(X(ROOM.w), Y(y)); c.stroke(); for (let x = n % 2 ? .8 : 1.7; x < ROOM.w; x += 1.8) { c.beginPath(); c.moveTo(X(x), Y(y - .3)); c.lineTo(X(x), Y(y)); c.stroke(); } }
    // door and window
    const D = ROOM.door; c.fillStyle = S.floor; c.fillRect(X(D.x), Y(ROOM.d) - 1, D.w * k, t + 2); c.fillStyle = 'rgba(217,67,28,.13)'; c.fillRect(X(D.x), Y(ROOM.d - D.depth), D.w * k, D.depth * k);
    c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(D.x), Y(ROOM.d)); c.lineTo(X(D.x), Y(ROOM.d - D.w)); c.arc(X(D.x), Y(ROOM.d), D.w * k, -Math.PI / 2, 0); c.stroke();
    const w = ROOM.window; c.fillStyle = '#cfe6f2'; c.fillRect(X(ROOM.w), Y(w.y), t, w.h * k); c.strokeRect(X(ROOM.w), Y(w.y), t, w.h * k);
    const state = L.map(() => 0); res.why.forEach(([i, r, j, hard]) => { state[i] = Math.max(state[i], hard ? 2 : 1); if (r === 'hit') state[j] = 2; });
    const order = L.map((_, i) => i).sort((a, b) => (PIECES[b].flat || 0) - (PIECES[a].flat || 0) || (PIECES[a].tall || 0) - (PIECES[b].tall || 0));
    for (const i of order) {
      const p = PIECES[i], s = L[i], a = p.w * k, b = p.d * k; c.save(); c.translate(X(s.x), Y(s.y)); c.rotate(s.r * Math.PI / 2);
      const R = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
      if (!p.flat) { c.shadowColor = 'rgba(13,43,40,.28)'; c.shadowBlur = 7; c.shadowOffsetY = 2; }
      if (p.id === 'sofa' || p.id === 'arm') { const f = p.id === 'sofa' ? S.sofa : S.arm, m = p.id === 'sofa' ? .17 * k : .12 * k; R(-a / 2, -b / 2, a, b, 6, f); c.shadowColor = 'transparent'; const n = p.id === 'sofa' ? 2 : 1, cw = (a - 2 * m) / n; for (let q = 0; q < n; q++) { R(-a / 2 + m + q * cw + 1.5, -b / 2 + m * 1.35, cw - 3, b - m * 1.35 - 2, 5, 'rgba(255,255,255,.26)'); } }
      else if (p.id === 'lamp' || p.id === 'plant') { c.beginPath(); c.arc(0, 0, a / 2, 0, 7); c.fillStyle = p.id === 'lamp' ? '#fbf1cf' : S.dark; c.fill(); c.shadowColor = 'transparent'; if (p.id === 'lamp') { c.beginPath(); c.arc(0, 0, a / 6, 0, 7); c.fillStyle = S.dark; c.fill(); } else for (let q = 0; q < 7; q++) { c.save(); c.rotate(q * .9); c.beginPath(); c.ellipse(a * .28, 0, a * .3, a * .13, 0, 0, 7); c.fillStyle = S.leaf; c.fill(); c.restore(); } }
      else if (p.id === 'rug') { R(-a / 2, -b / 2, a, b, 3, S.rug); c.strokeStyle = S.dark; c.globalAlpha = .35; c.lineWidth = 1.5; c.strokeRect(-a / 2 + 6, -b / 2 + 6, a - 12, b - 12); c.globalAlpha = 1; }
      else { R(-a / 2, -b / 2, a, b, p.id === 'coffee' ? b / 2 : 2.5, p.id === 'chair' ? S.dark : S.wood); c.shadowColor = 'transparent'; if (p.id === 'tv') R(-a * .36, -b * .12, a * .72, b * .16, 1, '#1b2222'); if (p.id === 'shelf') for (let q = 1; q < 6; q++) R(-a / 2 + q * a / 6, -b / 2, 1.2, b, 0, 'rgba(0,0,0,.25)'); if (p.id === 'desk') R(-a * .16, -b * .3, a * .32, b * .34, 2, '#38484a'); if (p.id === 'chair') R(-a / 2, -b / 2, a, b * .2, 2, S.wood); }
      c.shadowColor = 'transparent'; if (state[i] || i === sel) { c.lineWidth = i === sel ? 3 : 2.2; c.strokeStyle = state[i] === 2 ? '#c8281a' : state[i] === 1 ? '#d98a00' : '#128a55'; c.beginPath(); c.roundRect(-a / 2 - 1.5, -b / 2 - 1.5, a + 3, b + 3, p.w === p.d && (p.id === 'lamp' || p.id === 'plant') ? a : 6); c.stroke(); if (state[i] === 2) { c.fillStyle = 'rgba(200,40,26,.2)'; c.fill(); } }
      c.restore();
    }
    if (sel >= 0) { const p = PIECES[sel], r = rect(sel, L[sel]), s = `${p.name}, ${p.w.toFixed(2)} × ${p.d.toFixed(2)} m`; c.font = font(12.5, 600); const tw = c.measureText(s).width + 14, x = clamp(X((r[0] + r[2]) / 2) - tw / 2, 2, W - tw - 2), y = Y(r[1]) - 28 < 2 ? Y(r[3]) + 6 : Y(r[1]) - 28; c.fillStyle = C.ink; c.beginPath(); c.roundRect(x, y, tw, 22, 4); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(s, x + 7, y + 11.5); }
  }
  update(); return { furnish };
}

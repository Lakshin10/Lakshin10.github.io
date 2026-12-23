// A small version of the ReStage layout solver: score a room, then lower the score with simulated annealing.
// Units are metres. A piece faces: 0 = down, 1 = left, 2 = up, 3 = right.
export const ROOM = { w: 5.6, d: 4.2, door: { x: .45, w: .9, depth: .9 }, window: { y: 1.3, h: 1.7 } };
export const PIECES = [
  { id: 'sofa', name: 'Sofa', w: 2.0, d: .9, wall: 1, front: .5 },
  { id: 'tv', name: 'TV unit', w: 1.6, d: .4, wall: 1, front: 0 },
  { id: 'coffee', name: 'Coffee table', w: 1.0, d: .55 },
  { id: 'rug', name: 'Rug', w: 2.1, d: 1.5, flat: 1 },
  { id: 'arm', name: 'Armchair', w: .8, d: .8, front: .3 },
  { id: 'shelf', name: 'Bookcase', w: .9, d: .32, wall: 1, tall: 1, front: .5 },
  { id: 'desk', name: 'Desk', w: 1.2, d: .6, wall: 1 },
  { id: 'chair', name: 'Desk chair', w: .48, d: .48, light: 1 },
  { id: 'lamp', name: 'Lamp', w: .36, d: .36, tall: 1, light: 1 },
  { id: 'plant', name: 'Plant', w: .44, d: .44, light: 1 },
];
const N = PIECES.length, I = Object.fromEntries(PIECES.map((p, i) => [p.id, i])), DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const G = .1, GX = Math.round(ROOM.w / G), GY = Math.round(ROOM.d / G), grid = new Uint8Array(GX * GY), queue = new Int32Array(GX * GY);
const DEPENDS = { coffee: 'sofa', rug: 'sofa', arm: 'sofa', lamp: 'sofa', chair: 'desk' };
const over = (a, b) => { const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return x > 0 && y > 0 ? x * y : 0; };
export const rect = (i, s) => { const p = PIECES[i], o = s.r & 1, w = (o ? p.d : p.w) / 2, d = (o ? p.w : p.d) / 2; return [s.x - w, s.y - d, s.x + w, s.y + d]; };
const DOOR = [ROOM.door.x, ROOM.d - ROOM.door.depth, ROOM.door.x + ROOM.door.w, ROOM.d], WIN = [ROOM.w - .45, ROOM.window.y, ROOM.w, ROOM.window.y + ROOM.window.h];
const inFront = (s, k) => { const d = DIR[s.r]; return [s.x + d[0] * k, s.y + d[1] * k]; };
const partner = (a, b) => DEPENDS[PIECES[a].id] === PIECES[b].id || DEPENDS[PIECES[b].id] === PIECES[a].id;

// Everything except walking paths. Fills `why` with [piece, rule, other piece, hard?] when asked.
export function quick(L, why) {
  let e = 0; const R = L.map((s, i) => rect(i, s)), say = (i, rule, v, hard, j) => { if (v > .012 && why) why.push([i, rule, j, hard]); };
  for (let i = 0; i < N; i++) {
    const p = PIECES[i], s = L[i], r = R[i], area = p.w * p.d;
    const out = area - over(r, [0, 0, ROOM.w, ROOM.d]); e += 200 * out; say(i, 'out', out, 1);
    const dz = p.flat ? 0 : over(r, DOOR); e += 200 * dz; say(i, 'door', dz, 1);
    if (p.tall) { const v = over(r, WIN); e += 15 * v; say(i, 'window', v, 0); }
    if (p.wall) { const v = s.r === 0 ? r[1] : s.r === 1 ? ROOM.w - r[2] : s.r === 2 ? ROOM.d - r[3] : r[0]; e += 14 * Math.abs(v); say(i, 'wall', v - .15, 0); }
    if (p.front) { const d = DIR[s.r], z = d[0] ? [d[0] > 0 ? r[2] : r[0] - p.front, r[1], d[0] > 0 ? r[2] + p.front : r[0], r[3]] : [r[0], d[1] > 0 ? r[3] : r[1] - p.front, r[2], d[1] > 0 ? r[3] + p.front : r[1]]; for (let j = 0; j < N; j++) if (j !== i && !PIECES[j].flat && !partner(i, j) && !PIECES[j].light) { const v = over(z, R[j]); e += 25 * v; say(i, 'clear', v - .02, 0, j); } }
    if (!p.flat) for (let j = i + 1; j < N; j++) if (!PIECES[j].flat) { const v = over(r, R[j]); e += 200 * v; say(i, 'hit', v, 1, j); }
  }
  // how the pieces belong together
  const so = L[I.sofa], tv = L[I.tv], d = DIR[so.r], dx = tv.x - so.x, dy = tv.y - so.y, along = dx * d[0] + dy * d[1], side = Math.abs(dx * d[1] - dy * d[0]);
  const far = Math.max(0, 2.0 - along) + Math.max(0, along - 3.7) + side + (((so.r + 2) & 3) === tv.r ? 0 : 1.5); e += 6 * far; if (why && far > .9) why.push([I.tv, 'tv', I.sofa, 0]);
  const near = (i, x, y, k) => { const v = Math.hypot(L[i].x - x, L[i].y - y); e += k * v; return v; };
  const c = inFront(so, .45 + .45 + .275); near(I.coffee, c[0], c[1], 10); e += (L[I.coffee].r & 1) === (so.r & 1) ? 0 : 6;
  near(I.rug, c[0], c[1], 6); e += (L[I.rug].r & 1) === (so.r & 1) ? 0 : 6;
  const ar = L[I.arm], cd = Math.hypot(ar.x - c[0], ar.y - c[1]), fa = DIR[ar.r], face = (c[0] - ar.x) * fa[0] + (c[1] - ar.y) * fa[1]; e += 4 * (Math.max(0, 1.0 - cd) + Math.max(0, cd - 1.45)) + (face > cd * .7 ? 0 : 5);
  const dk = L[I.desk], q = inFront(dk, .3 + .3); near(I.chair, q[0], q[1], 10); e += ((dk.r + 2) & 3) === L[I.chair].r ? 0 : 3;
  const s1 = [so.x + d[1] * 1.25 - d[0] * .15, so.y - d[0] * 1.25 - d[1] * .15], s2 = [so.x - d[1] * 1.25 - d[0] * .15, so.y + d[0] * 1.25 - d[1] * .15], lm = L[I.lamp]; e += 5 * Math.min(Math.hypot(lm.x - s1[0], lm.y - s1[1]), Math.hypot(lm.x - s2[0], lm.y - s2[1]));
  const pl = L[I.plant]; e += 2 * (Math.min(pl.x, ROOM.w - pl.x) + Math.min(pl.y, ROOM.d - pl.y)); return e;
}
// Walk from the door on a 10 cm grid with a 60 cm wide body. Light pieces can be moved by hand, so they never count as unreachable.
export function paths(L, why) {
  grid.fill(0); const R = L.map((s, i) => rect(i, s)), B = .3;
  for (let i = 0; i < N; i++) { if (PIECES[i].flat || PIECES[i].light) continue; const r = R[i], x0 = Math.max(0, Math.ceil((r[0] - B) / G - .5)), x1 = Math.min(GX - 1, Math.floor((r[2] + B) / G - .5)), y0 = Math.max(0, Math.ceil((r[1] - B) / G - .5)), y1 = Math.min(GY - 1, Math.floor((r[3] + B) / G - .5)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * GX + x] = 1; }
  const m = Math.floor(B / G); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) if (x < m || y < m || x >= GX - m || (y >= GY - m && !(x * G > ROOM.door.x + .2 && x * G < ROOM.door.x + ROOM.door.w - .2))) grid[y * GX + x] = 1;
  let a = 0, b = 0; const s = (GY - 1) * GX + Math.floor((ROOM.door.x + ROOM.door.w / 2) / G); if (!grid[s]) { grid[s] = 2; queue[b++] = s; }
  while (a < b) { const c = queue[a++], x = c % GX; if (x && !grid[c - 1]) { grid[c - 1] = 2; queue[b++] = c - 1; } if (x < GX - 1 && !grid[c + 1]) { grid[c + 1] = 2; queue[b++] = c + 1; } if (c >= GX && !grid[c - GX]) { grid[c - GX] = 2; queue[b++] = c - GX; } if (c < GX * (GY - 1) && !grid[c + GX]) { grid[c + GX] = 2; queue[b++] = c + GX; } }
  let e = 0;
  for (let i = 0; i < N; i++) { const p = PIECES[i]; if (p.flat || p.light) continue; const r = R[i], K = .5, x0 = Math.max(0, Math.floor((r[0] - K) / G)), x1 = Math.min(GX - 1, Math.ceil((r[2] + K) / G)), y0 = Math.max(0, Math.floor((r[1] - K) / G)), y1 = Math.min(GY - 1, Math.ceil((r[3] + K) / G)); let ok = false; for (let y = y0; y <= y1 && !ok; y++) for (let x = x0; x <= x1; x++) if (grid[y * GX + x] === 2) { ok = true; break; } if (!ok) { e += 40; why?.push([i, 'path', undefined, 1]); } }
  return e;
}
export function check(L) { const why = []; const e = quick(L, why) + paths(L, why); return { e, why, hard: why.filter(w => w[3]).length }; }
export const scatter = r => PIECES.map(p => { const q = Math.floor(r() * 4), w = (q & 1 ? p.d : p.w) / 2, d = (q & 1 ? p.w : p.d) / 2; return { x: w + r() * (ROOM.w - 2 * w), y: d + r() * (ROOM.d - 2 * d), r: q }; });
function snap(i, s, r) { const p = PIECES[i], q = Math.floor(r() * 4), u = r(), b = p.d / 2 + .02; s.r = q; if (q === 0) { s.y = b; s.x = p.w / 2 + u * (ROOM.w - p.w); } if (q === 2) { s.y = ROOM.d - b; s.x = p.w / 2 + u * (ROOM.w - p.w); } if (q === 3) { s.x = b; s.y = p.w / 2 + u * (ROOM.d - p.w); } if (q === 1) { s.x = ROOM.w - b; s.y = p.w / 2 + u * (ROOM.d - p.w); } }
export function annealer(L0, r, total = 2500 * N) {
  let L = L0.map(s => ({ ...s })), q = quick(L), pa = paths(L), best = L, bestE = q + pa, t = 0, ds = [], T0 = 60;
  const move = f => {
    const M = L.map(s => ({ ...s })), i = Math.floor(r() * N), s = M[i], p = PIECES[i], x = s.x, y = s.y, u = r();
    if (u < .4) { const k = .55 * (1 - f) + .02; s.x += (r() - .5) * 2 * k; s.y += (r() - .5) * 2 * k; } else if (u < .53) s.r = (s.r + 1 + Math.floor(r() * 3)) & 3; else if (u < .62) { const j = Math.floor(r() * N);[s.x, M[j].x] = [M[j].x, s.x];[s.y, M[j].y] = [M[j].y, s.y]; } else if (u < .93 && p.wall) snap(i, s, r);
    else if (u < .93) { const o = M[I[DEPENDS[p.id] || 'sofa']], c = inFront(o, p.id === 'chair' ? .6 : 1.17); s.x = c[0] + (r() - .5) * (p.id === 'arm' ? 2.8 : p.id === 'lamp' ? 2.6 : .3); s.y = c[1] + (r() - .5) * (p.id === 'arm' ? 2.8 : p.id === 'lamp' ? 2.6 : .3); if (p.id === 'chair') s.r = (o.r + 2) & 3; else if (p.id !== 'arm') s.r = o.r; if (p.id === 'plant') { s.x = r() < .5 ? .25 : ROOM.w - .25; s.y = r() < .5 ? .25 : ROOM.d - .25; } } else { s.x = r() * ROOM.w; s.y = r() * ROOM.d; }
    if (r() < .7) { const turn = (s.r - L[i].r) & 3; PIECES.forEach((k, j) => { if (DEPENDS[k.id] !== p.id) return; let ax = L[j].x - x, ay = L[j].y - y; for (let n = 0; n < turn; n++) [ax, ay] = [-ay, ax]; M[j].x = s.x + ax; M[j].y = s.y + ay; M[j].r = (L[j].r + turn) & 3; }); }
    return M;
  };
  for (let k = 0; k < 40; k++) ds.push(Math.abs(quick(move(0)) - q)); T0 = ds.sort((a, b) => a - b)[20] || 60;
  return {
    get layout() { return L; }, get best() { return best; }, get bestE() { return bestE; }, get done() { return t >= total; }, get progress() { return t / total; },
    run(n) { for (; n-- && t < total; t++) { const f = t / total, T = T0 * Math.pow(1e-4, f), M = move(f), lim = q + pa - T * Math.log(1 - r()), nq = quick(M); if (nq > lim) continue; const np = paths(M); if (nq + np > lim) continue; L = M; q = nq; pa = np; if (q + pa < bestE) { best = L; bestE = q + pa; } } },
  };
}

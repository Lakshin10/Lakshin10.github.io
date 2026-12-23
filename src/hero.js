// The mirror room at the top of the home page.
// Built into assets/hero.min.js with:  npx esbuild src/hero.js --bundle --minify --format=esm --outfile=assets/hero.min.js
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const SILVER = 0xe4e8e7, INK = 0x0d2b28, GLASS = 0x0e6b58, RAY = 0xe8502a, VIRT = 0x4a5fe0;
const MIRROR = { w: 5.4, h: 3.1, z: -2.3 }, MAX = THREE.MathUtils.degToRad(20);
const GREETING = "Hi, I'm Lakshin";

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .72, ...o });
function part(geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.rotation.set(rx, ry, rz);
  p.castShadow = true; p.receiveShadow = true; return p;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);

/* ---------- the five objects ---------- */
function football() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), P = (1 + Math.sqrt(5)) / 2, faces = [];
  const add = (v, d) => { const l = Math.hypot(...v); faces.push([v[0] / l, v[1] / l, v[2] / l, d]); };
  for (const s of [1, -1]) for (const t of [1, -1]) { add([0, s, t * P], 2.32744); add([s, t * P, 0], 2.32744); add([t * P, 0, s], 2.32744); }
  for (const s of [1, -1]) for (const t of [1, -1]) {
    for (const u of [1, -1]) add([s, t, u], 2.26728);
    add([0, s / P, t * P], 2.26728); add([s / P, t * P, 0], 2.26728); add([t * P, 0, s / P], 2.26728);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const th = (y + .5) / H * Math.PI, ph = (x + .5) / W * 2 * Math.PI;
    const d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
    let a = 1e9, b = 1e9, k = 0;
    faces.forEach((f, i) => { const q = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (q <= .1) return; const r = f[3] / q; if (r < a) { b = a; a = r; k = i; } else if (r < b) b = r; });
    const seam = b - a < .035, dark = k < 12, v = dark ? 28 : seam ? 120 : 246, i = (y * W + x) * 4;
    img.data[i] = v; img.data[i + 1] = v + (dark ? 14 : 0); img.data[i + 2] = v + (dark ? 12 : 0); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const o = new THREE.Group(); o.add(part(new THREE.SphereGeometry(.42, 48, 32), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 0, .42, 0, .4, .5, .2));
  return o;
}
function raceCar() {
  const o = new THREE.Group(), red = mat(0xc9371f, { roughness: .45 }), dk = mat(0x1d2524), ty = mat(0x1a1d1d, { roughness: .9 }), rim = mat(0xb9c2c0, { metalness: .3 }), ye = mat(0xf1c232);
  const nose = new THREE.CylinderGeometry(.07, .2, 1.05, 4, 1); nose.rotateY(Math.PI / 4); nose.rotateZ(-Math.PI / 2);
  o.add(part(nose, red, 1.0, .27, 0));
  o.add(part(box(1.15, .26, .44), red, -.02, .3, 0), part(box(.8, .22, .98), red, -.22, .26, 0), part(box(.95, .3, .2), red, -.5, .52, 0), part(box(.34, .2, .22), dk, -.05, .62, 0));
  o.add(part(box(2.3, .04, .9), dk, 0, .12, 0));
  o.add(part(box(.26, .04, 1.3), dk, 1.46, .16, 0), part(box(.3, .18, .03), red, 1.46, .22, .65), part(box(.3, .18, .03), red, 1.46, .22, -.65));
  o.add(part(box(.26, .05, 1.0), red, -1.3, .78, 0), part(box(.24, .04, 1.0), dk, -1.28, .66, 0), part(box(.34, .5, .03), red, -1.28, .58, .5), part(box(.34, .5, .03), red, -1.28, .58, -.5));
  const halo = new THREE.TorusGeometry(.2, .028, 10, 28, Math.PI * 1.25); halo.rotateX(Math.PI / 2); halo.rotateY(-Math.PI * .62);
  o.add(part(halo, dk, .2, .6, 0), part(cyl(.022, .022, .2, 8), dk, .41, .51, 0, 0, 0, .35));
  o.add(part(new THREE.SphereGeometry(.115, 20, 14), ye, .16, .55, 0));
  for (const [x, z, r, w] of [[.98, .52, .27, .26], [.98, -.52, .27, .26], [-.92, .52, .29, .34], [-.92, -.52, .29, .34]]) {
    const t = cyl(r, r, w, 32); t.rotateX(Math.PI / 2); o.add(part(t, ty, x, r, z));
    const h = cyl(r * .55, r * .55, w + .012, 24); h.rotateX(Math.PI / 2); o.add(part(h, rim, x, r, z));
  }
  o.scale.setScalar(.82); return o;
}
function tower() {
  const o = new THREE.Group(), st = mat(0xcdb98c), tr = mat(0xb49c69), win = new THREE.MeshStandardMaterial({ color: 0x47605c, roughness: .4 });
  const tiers = [[.98, .34, .8], [.78, .5, .62], [.58, 1.15, .46], [.42, .26, .34], [.28, .2, .22]]; let y = 0;
  for (const [w, h, d] of tiers) {
    o.add(part(box(w, h, d), st, 0, y + h / 2, 0));
    const n = Math.round(w / .1);
    for (let i = 0; i < n; i++) for (const s of [1, -1]) o.add(part(box(.035, h * .84, .012), win, -w / 2 + (i + .5) * w / n, y + h / 2, s * d / 2));
    const m = Math.round(d / .1);
    for (let i = 0; i < m; i++) for (const s of [1, -1]) o.add(part(box(.012, h * .84, .035), win, s * w / 2, y + h / 2, -d / 2 + (i + .5) * d / m));
    y += h;
  }
  o.add(part(cyl(.05, .1, .18, 12), tr, 0, y + .09, 0), part(cyl(.008, .03, .5, 8), tr, 0, y + .42, 0)); return o;
}
function neuron() {
  const o = new THREE.Group(), m = mat(0x6a59cf, { roughness: .55 }), tip = mat(0x9b8cf0);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, soma = new THREE.Vector3(0, .82, 0);
  o.add(part(new THREE.SphereGeometry(.2, 32, 24), m, 0, .82, 0));
  const grow = (p, dir, len, r, depth) => {
    const pts = [p.clone()]; let q = p.clone(), d = dir.clone();
    for (let i = 0; i < 4; i++) { d.add(new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(.55)).normalize(); q = q.clone().addScaledVector(d, len / 4); if (q.y < .07) q.y = .07; pts.push(q); }
    const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, 14, r, 7), pos = g.attributes.position, tmp = new THREE.Vector3();
    for (let i = 0; i <= 14; i++) { const c = curve.getPointAt(i / 14), k = 1 - .55 * i / 14; for (let j = 0; j <= 7; j++) { const id = i * 8 + j; tmp.fromBufferAttribute(pos, id).sub(c).multiplyScalar(k).add(c); pos.setXYZ(id, tmp.x, tmp.y, tmp.z); } }
    g.computeVertexNormals(); o.add(part(g, m));
    if (depth) { grow(q, d.clone().add(new THREE.Vector3(R() - .5, R() * .5, R() - .5)), len * .68, r * .5, depth - 1); grow(q, d.clone().add(new THREE.Vector3(R() - .5, R() * .3 - .2, R() - .5).multiplyScalar(1.4)), len * .6, r * .5, depth - 1); }
    else o.add(part(new THREE.SphereGeometry(r * 1.25, 10, 8), tip, q.x, q.y, q.z));
  };
  [[1, .5, .2], [-.9, .7, .3], [.2, 1, -.6], [-.3, .3, 1], [.5, -.1, -1], [-1, 0, -.4]].forEach(v => grow(soma, new THREE.Vector3(...v).normalize(), .5, .075, 1));
  grow(soma, new THREE.Vector3(.05, -1, .1), .78, .06, 0); return o;
}
function chair() {
  const o = new THREE.Group(), w = mat(0xa06a37, { roughness: .6 }), s = mat(0xf4f3ee);
  o.add(part(cyl(.36, .33, .08, 36), s, 0, .62, 0), part(cyl(.37, .37, .035, 36), w, 0, .57, 0));
  for (const [x, z] of [[.27, .25], [-.27, .25], [.27, -.25], [-.27, -.25]]) { const l = new THREE.Group(); l.position.set(x * 1.06, 0, z * 1.06); l.add(part(cyl(.03, .018, z < 0 ? 1.02 : .58, 12), w, 0, z < 0 ? .51 : .29, 0, z < 0 ? .06 : -.06, 0, x > 0 ? .06 : -.06)); o.add(l); }
  const b = new THREE.TorusGeometry(.36, .045, 12, 40, Math.PI * 1.02); b.rotateX(-Math.PI / 2); b.scale(1, 2.6, 1);
  o.add(part(b, w, 0, 1.06, .0)); return o;
}
function card() {
  const o = new THREE.Group(), c = document.createElement('canvas'); c.width = 1024; c.height = 400;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const paint = () => {
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 400);
    g.translate(1024, 0); g.scale(-1, 1);                       // painted back to front, so only the mirror can read it
    g.fillStyle = '#0d2b28'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 118px "Mona Sans", sans-serif'; g.fillText(GREETING, 512, 206); t.needsUpdate = true;
  };
  paint(); document.fonts?.load('800 118px "Mona Sans"').then(() => { paint(); o.userData.ready?.(); });
  const white = mat(0xffffff), face = new THREE.MeshBasicMaterial({ map: t });
  const b = part(box(1.95, .76, .035), [white, white, white, white, white, face], 0, .46, 0, -.1, 0, 0); o.add(b);
  o.add(part(box(.05, .5, .05), mat(0xa06a37), .6, .24, .13, .32), part(box(.05, .5, .05), mat(0xa06a37), -.6, .24, .13, .32)); return o;
}

/* ---------- the scene ---------- */
export function mirrorRoom({ canvas, range, toggle, labels, caption }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); } catch { return false; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), bg = new THREE.Color(SILVER), bgMirror = new THREE.Color(0xc9d6d2); scene.background = bg;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaab8b4, 2.1));
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.3); sun.position.set(-4.5, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 }); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: INK, opacity: .24 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const items = [
    { id: 'penalty', make: football, at: [-1.15, 0, 1.75], ry: 0, top: .98 },
    { id: 'f1', make: raceCar, at: [1.15, 0, 1.35], ry: 2.75, top: .95 },
    { id: 'nycguessr', make: tower, at: [2.78, 0, .1], ry: -.3, top: 3.25 },
    { id: 'neurons', make: neuron, at: [.95, 0, -.75], ry: .4, top: 1.75 },
    { id: 'restage', make: chair, at: [-2.85, 0, .95], ry: 2.5, top: 1.3 },
  ];
  const things = new THREE.Group(); scene.add(things);
  for (const it of items) { it.obj = it.make(); it.obj.position.set(...it.at); it.obj.rotation.y = it.ry; it.obj.traverse(m => m.userData.id = it.id); things.add(it.obj); }
  const note = card(); note.position.set(-1.35, 0, -.35); note.rotation.y = .1; things.add(note);

  // mirror
  const pivot = new THREE.Group(); pivot.position.set(0, 0, MIRROR.z); scene.add(pivot);
  const glass = new Reflector(new THREE.PlaneGeometry(MIRROR.w, MIRROR.h), { textureWidth: 1024, textureHeight: 1024, multisample: 4, color: 0xa9b5b1, clipBias: .001 });
  glass.position.y = MIRROR.h / 2 + .1; pivot.add(glass);
  const frame = mat(GLASS, { roughness: .35 }), f = .07, H = MIRROR.h, W = MIRROR.w, cy = H / 2 + .1;
  pivot.add(part(box(W + 2 * f, f, .1), frame, 0, .1 - f / 2, -.03), part(box(W + 2 * f, f, .1), frame, 0, .1 + H + f / 2, -.03), part(box(f, H, .1), frame, -W / 2 - f / 2, cy, -.03), part(box(f, H, .1), frame, W / 2 + f / 2, cy, -.03), part(box(W, H, .03), frame, 0, cy, -.05));
  pivot.add(part(box(.12, .06, .9), frame, -W / 2 + .5, .03, -.1), part(box(.12, .06, .9), frame, W / 2 - .5, .03, -.1));

  // light paths: ghosts behind the glass, an eye, and rays
  const ghosts = new THREE.Group(), rays = new THREE.Group(); scene.add(ghosts, rays); ghosts.matrixAutoUpdate = false;
  const gm = new THREE.MeshBasicMaterial({ color: VIRT, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
  things.children.forEach(c => { const g = c.clone(true); g.traverse(m => { if (m.isMesh) { m.material = gm; m.castShadow = m.receiveShadow = false; } }); ghosts.add(g); });
  const EYE = new THREE.Vector3(.1, 1.15, 5.2), eye = new THREE.Group();
  eye.add(part(box(.5, .34, .34), mat(INK), 0, 0, 0), (() => { const c = cyl(.15, .15, .22, 24); c.rotateX(Math.PI / 2); return part(c, mat(0x33504b), 0, 0, -.26); })());
  for (const a of [0, 2.1, 4.2]) eye.add(part(cyl(.022, .022, 1.15, 8), mat(INK), Math.sin(a) * .18, -.6, Math.cos(a) * .18, Math.cos(a) * -.3, 0, Math.sin(a) * .3));
  eye.position.copy(EYE); scene.add(eye);
  const solid = new THREE.MeshBasicMaterial({ color: RAY }), dash = new THREE.LineDashedMaterial({ color: VIRT, dashSize: .14, gapSize: .1 });
  const seg = (a, b) => { const d = b.clone().sub(a), m = new THREE.Mesh(cyl(.018, .018, d.length(), 6), solid); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };

  let angle = 0, target = 0, mode = 0, modeT = 0, px = 0, pxT = 0, size = [1, 1], wide = true, raf = 0, intro = null, visible = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, tmp = new THREE.Vector3();
  const base = glass.onBeforeRender;
  glass.onBeforeRender = function (r, s, c) { const g = ghosts.visible, y = rays.visible, e = eye.visible; ghosts.visible = rays.visible = eye.visible = false; s.background = bgMirror; base.call(this, r, s, c); s.background = bg; ghosts.visible = g; rays.visible = y; eye.visible = e; };

  function optics() {
    const n = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)), p0 = new THREE.Vector3(0, 0, MIRROR.z), d = n.dot(p0);
    ghosts.matrix.set(1 - 2 * n.x * n.x, 0, -2 * n.x * n.z, 2 * d * n.x, 0, 1, 0, 0, -2 * n.x * n.z, 0, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1); ghosts.matrixWorldNeedsUpdate = true;
    rays.children.forEach(m => m.geometry.dispose()); rays.clear();
    const right = new THREE.Vector3(n.z, 0, -n.x);
    for (const c of [...items.map(i => ({ p: i.obj.position, h: i.top * .55 })), { p: note.position, h: .5 }]) {
      const P = c.p.clone().setY(c.h), V = P.clone().addScaledVector(n, -2 * (P.dot(n) - d)), dir = V.clone().sub(EYE), t = (d - EYE.dot(n)) / dir.dot(n), hit = EYE.clone().addScaledVector(dir, t), u = hit.clone().sub(p0);
      if (Math.abs(u.dot(right)) > MIRROR.w / 2 || hit.y < .1 || hit.y > MIRROR.h + .1) continue;
      rays.add(seg(P, hit), seg(hit, EYE)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([hit, V]), dash); l.computeLineDistances(); rays.add(l);
    }
  }
  function place() {
    const k = mode * mode * (3 - 2 * mode), asp = size[0] / size[1], far = wide ? Math.max(1, 1.68 / asp) : 1.12 / Math.min(1.12, asp), a = new THREE.Vector3(px * .5, 1.2 + 1.65 * far * (wide ? 1 : .95), -1.2 + (wide ? 13.9 : 12.6) * far), b = new THREE.Vector3(0, (wide ? 20 : 20) * far, .5 + (wide ? 10 : 9.5) * far);
    camera.position.lerpVectors(a, b, k); camera.lookAt(tmp.set(0, (wide ? 1.12 : 1.3) * (1 - k), -1.2 + 1.15 * k));
    const [w, h] = size; if (wide) camera.setViewOffset(w, h, -w * .195, h * (-.02 + .0 * k), w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix();
    ghosts.visible = rays.visible = eye.visible = mode > .02; gm.opacity = .22 * k;
  }
  function tick(now) {
    raf = 0; if (!visible) return; let more = false;
    if (intro) { const t = Math.min(1, (now - intro) / 2200), e = 1 - Math.pow(1 - t, 3); target = THREE.MathUtils.lerp(MAX, -.06, e); if (range) range.value = THREE.MathUtils.radToDeg(target); if (t < 1) more = true; else intro = null; }
    const step = (v, t, k) => Math.abs(t - v) < .0006 ? t : (more = true, still ? t : v + (t - v) * k);
    angle = step(angle, target, .2); mode = step(mode, modeT, .085); px = step(px, pxT, .06);
    pivot.rotation.y = angle; if (mode > .01) optics(); place(); renderer.render(scene, camera); layLabels(); if (more) go();
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function layLabels() {
    for (const it of items) { const el = labels[it.id]; if (!el) continue; tmp.copy(it.obj.position).setY(it.top + .12).project(camera); el.style.transform = `translate(${((tmp.x + 1) / 2 * size[0]).toFixed(1)}px,${((1 - tmp.y) / 2 * size[1]).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  function resize() { const r = canvas.parentElement.getBoundingClientRect(); size = [Math.max(1, r.width), Math.max(1, r.height)]; wide = size[0] > 860; renderer.setSize(size[0], size[1], false); camera.aspect = size[0] / size[1]; const q = Math.min(devicePixelRatio, 2); glass.getRenderTarget().setSize(Math.round(Math.min(size[0] * q, 2048)), Math.round(Math.min(size[1] * q, 2048))); go(); }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) go(); }).observe(canvas);
  note.userData.ready = go;

  // input
  const setAngle = r => { intro = null; target = THREE.MathUtils.clamp(r, -MAX, MAX); if (range) range.value = THREE.MathUtils.radToDeg(target); go(); };
  range?.addEventListener('input', () => setAngle(THREE.MathUtils.degToRad(+range.value)));
  toggle?.addEventListener('click', () => { modeT = modeT ? 0 : 1; toggle.setAttribute('aria-pressed', !!modeT); toggle.textContent = modeT ? 'Hide the light paths' : 'Show the light paths'; if (caption) caption.hidden = !modeT; go(); });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let drag = null;
  const pick = e => { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera); return ray.intersectObjects(items.map(i => i.obj), true)[0]?.object.userData.id; };
  const hover = id => { for (const k in labels) labels[k].classList.toggle('on', k === id); canvas.style.cursor = id ? 'pointer' : 'grab'; };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, a: target, moved: false, id: pick(e) }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) drag.moved = true; if (drag.moved) { setAngle(drag.a + dx * .0032); canvas.style.cursor = 'grabbing'; } }
    else if (e.pointerType === 'mouse') { hover(pick(e)); pxT = still ? 0 : v2.x; go(); }
  });
  const up = e => { if (drag && !drag.moved && drag.id && e.type === 'pointerup') labels[drag.id]?.click(); drag = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => hover(null));
  if (!still) { angle = target = MAX; intro = performance.now() + 250; } go();
  canvas.dataset.ready = '1';
  return { setAngle, snap(a, m) { intro = null; angle = target = a; mode = modeT = m; go(); } };
}

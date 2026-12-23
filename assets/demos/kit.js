// Small helpers shared by every demo.
export const C = { ink: '#0d2b28', silver: '#e4e8e7', sheet: '#f7f9f8', glass: '#0e6b58', ray: '#d9431c', virt: '#4a5fe0', brass: '#b98412', line: '#b9c4c1', mute: '#566b67', soft: '#d2dad8' };
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const font = (px, w = 500) => `${w} ${px}px "Mona Sans", system-ui, sans-serif`;

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());

// h(tag, attributes, ...children)
export function h(tag, at = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in at) { if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]); else if (at[k] === true) e.setAttribute(k, ''); else if (at[k] !== false && at[k] != null) e.setAttribute(k, at[k]); }
  e.append(...kids.filter(k => k != null)); return e;
}
// A canvas that follows its box. draw(ctx, width, height) runs once per frame at most.
export function stage(parent, { ratio, minH = 0, maxH = 1e4, label }, draw) {
  const cv = h('canvas', { role: 'img', 'aria-label': label }), ctx = cv.getContext('2d'); parent.append(cv);
  const s = { cv, ctx, w: 0, h: 0, raf: 0, redraw() { if (!s.raf) s.raf = requestAnimationFrame(() => { s.raf = 0; if (!s.w) return; ctx.setTransform(s.d, 0, 0, s.d, 0, 0); ctx.clearRect(0, 0, s.w, s.h); draw(ctx, s.w, s.h); }); } };
  new ResizeObserver(() => { const w = parent.clientWidth; if (!w) return; s.w = w; s.h = Math.max(minH, Math.min(maxH, w / (typeof ratio === 'function' ? ratio(w) : ratio))); s.d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(s.w * s.d); cv.height = Math.round(s.h * s.d); cv.style.height = s.h + 'px'; s.redraw(); }).observe(parent);
  document.fonts?.ready.then(() => s.redraw()); return s;
}
export const at = (e, cv) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

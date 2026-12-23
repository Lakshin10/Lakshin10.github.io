// Loads the mirror room and each demo only when it is about to be seen.
const mail = ['ln2614', 'nyu.edu'].join('@');
document.querySelectorAll('[data-mail]').forEach(a => { a.href = 'mailto:' + mail; if (a.dataset.mail === 'show') a.textContent = mail; });

const room = document.querySelector('.room');
if (room) {
  const all = s => [...document.querySelectorAll(s)], ranges = all('.turn'), paths = all('.paths'), notes = all('.paths-note');
  import('./hero.min.js').then(({ mirrorRoom }) => {
    const api = mirrorRoom({ canvas: room.querySelector('canvas'), range: ranges[0], toggle: paths[0], caption: notes[0], labels: Object.fromEntries(all('.tags a').map(a => [a.dataset.id, a])) });
    if (!api) return;
    // the phone layout has its own copy of the controls
    ranges[1]?.addEventListener('input', () => api.setAngle(ranges[1].value * Math.PI / 180));
    paths[1]?.addEventListener('click', () => { paths[0].click(); paths[1].textContent = paths[0].textContent; paths[1].setAttribute('aria-pressed', paths[0].getAttribute('aria-pressed')); notes[1].hidden = notes[0].hidden; });
  }).catch(() => {});
}
const io = new IntersectionObserver(list => list.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); import(`./demos/${e.target.dataset.demo}.js`).then(m => m.default(e.target)).catch(() => { e.target.textContent = 'This demo could not start in your browser.'; }); }), { rootMargin: '500px' });
document.querySelectorAll('[data-demo]').forEach(d => io.observe(d));

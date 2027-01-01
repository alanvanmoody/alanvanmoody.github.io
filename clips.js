// Clips: v/<name>-s.mp4 is the small silent loop, v/<name>.mp4 the full video with sound, v/<name>-l.mp4 a large loop, v/<name>.jpg the poster.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
const vids = [...document.querySelectorAll('video')], shown = new Set(), over = new Set(), hid = new Set();
const paused = calm.matches; // reduced motion: clips stay still
const covered = v => { for (const h of hid) if (h.contains(v)) return true; return false; };
// A clip plays while it is on screen, not hidden behind a later section, and not paused.
// Clips inside [data-hover] wait for the mouse, except on touch screens.
const sync = () => { const busy = document.querySelector('dialog[open]'); for (const v of vids) {
  const host = v.closest('[data-hover]'), go = !paused && !busy && shown.has(v) && !covered(v) && (!host || touch.matches || over.has(host));
  if (go) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); } else if (!v.paused) v.pause(); } };
window.cover = (el, on) => { if (on === hid.has(el)) return; if (on && !document.fullscreenElement) quiet(el.querySelector('.player')); on ? hid.add(el) : hid.delete(el); sync(); };
const watch = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); sync(); }); vids.forEach(v => watch.observe(v));
document.querySelectorAll('[data-hover]').forEach(h => { for (const [t, on] of [['pointerenter', 1], ['pointerleave', 0], ['focusin', 1], ['focusout', 0]]) h.addEventListener(t, () => { on ? over.add(h) : over.delete(h); sync(); }); });

// Loading order: the reel first, then the grid loops, then each section's clips as it gets near.
const load = v => { if (!v.src && v.dataset.src) { v.preload = 'auto'; v.src = v.dataset.src; sync(); } };
const grid = [...document.querySelectorAll('#grid video[data-src]')], hero = document.querySelector('video[data-reel]');
const early = () => grid.forEach(load); hero.readyState > 3 ? early() : hero.addEventListener('canplay', early, { once: true }); addEventListener('scroll', early, { once: true, passive: true });
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: '120% 0px' });
document.querySelectorAll('#flow video[data-src]').forEach(v => near.observe(v));

// The flicker: every grid loop restarts once per cycle, each a beat after another, so the whole grid
// cuts back in a quick ripple. One shared clock keeps them together however long the page is open.
const CYCLE = 5850, RIPPLE = 720, order = [4, 0, 6, 2, 7, 3, 1, 5];
const began = performance.now(), turn = grid.map(() => 0);
if (!calm.matches) (function beat() { requestAnimationFrame(beat); const t = performance.now() - began; grid.forEach((v, i) => { const n = Math.floor((t - order[i] * RIPPLE / 7) / CYCLE); if (n > turn[i]) { turn[i] = n; if (!v.paused) v.currentTime = 0; } }); })();

calm.addEventListener('change', () => location.reload());

// Viewer: opens a clip large, with sound
const d = document.createElement('dialog'); d.className = 'viewer'; d.innerHTML = '<div class="vbox"></div><p></p><button type="button">Close</button>'; document.body.append(d);
d.querySelector('button').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { if (d.open) return; d.querySelector('.vbox').replaceChildren(); sync(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-open],[data-photo]'); if (!b) return; const k = b.dataset.open, m = document.createElement(k ? 'video' : 'img');
  // The window takes the shape of the clip or photo: first from its box, then from the file itself
  const shape = r => d.style.setProperty('--r', r || 16 / 9); shape(b.closest('li')?.style.getPropertyValue('--r'));
  if (k) { m.onloadedmetadata = () => shape(m.videoWidth / m.videoHeight); Object.assign(m, { src: `v/${k}.mp4`, poster: `v/${k}.jpg`, controls: true, playsInline: true, loop: true }); }
  else { m.onload = () => shape(m.naturalWidth / m.naturalHeight); Object.assign(m, { src: b.dataset.photo, alt: b.querySelector('img').alt }); }
  const box = d.querySelector('.vbox'), pre = k ? `v/${k}.jpg` : b.querySelector('img').currentSrc; // the small picture shows while the large file loads
  box.style.background = pre ? `url("${pre}") center/contain no-repeat` : ''; box.replaceChildren(m); d.showModal(); sync(); if (k) m.play().catch(() => {}); });

// YouTube players pause when they scroll away or another section covers them
const quiet = b => b?.querySelector('iframe').contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', 'https://www.youtube.com');
const away = new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio < .4 && !document.fullscreenElement) quiet(e.target); }), { threshold: .4 });
document.querySelectorAll('.player').forEach(b => away.observe(b));

// Sideways post rows: arrows move one screen at a time and hide at each end
document.querySelectorAll('.feed').forEach(f => { const u = f.querySelector('.track'), [b, n] = f.querySelectorAll('.go');
  const ends = () => { b.disabled = u.scrollLeft < 8; n.disabled = u.scrollLeft > u.scrollWidth - u.clientWidth - 8; };
  for (const [x, dir] of [[b, -1], [n, 1]]) x.addEventListener('click', () => u.scrollBy({ left: dir * u.clientWidth * .85, behavior: calm.matches ? 'auto' : 'smooth' }));
  u.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends(); });

// Scroll progress, read once per frame: fn(p) with p from 0 to 1 while the element is pinned
window.CALM = calm.matches;
const pins = []; let due = false; const run = () => { due = false; for (const [el, fn] of pins) { const r = el.getBoundingClientRect(), len = r.height - innerHeight; fn(Math.min(1, Math.max(0, len > 0 ? -r.top / len : 0)), r); } };
const ask = () => { if (!due) { due = true; requestAnimationFrame(run); } };
window.pin = (el, fn) => { pins.push([el, fn]); ask(); }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
}

/**
 * Version 02, the TV (the tape deck): the portfolio on an old screen. The home page is a row of VHS tapes (one per project); a tape opens into its
 * project page. Profile is a tape you can turn over; Contact is a form, the details and the socials. The synth (synth.html) is the last tape.
 * Content: src/content.js + /admin overrides (core/data.js). Routes: /  /profile  /contact  /work/<tape>  (netlify.toml rewrites).
 */
import { CH, LINKS } from '../core/data.js';
import { sleeve, shell, back } from './art.js';

const $ = (id) => document.getElementById(id);
const EMAIL = 'vickhal10@gmail.com';
const SYNTH = '/synth.html';
const SHELVES = ['ux', 'gd', 'mo', 'xp'];
const SERVICE = { ux: 'UX/UI design', gd: 'Graphic design', mo: 'Motion & 3D', xp: 'Experimental' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
if (coarse) document.documentElement.classList.add('touch');

const plain = (s = '') =>
  String(s)
    .replace(/<br[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pad = (n, l = 2) => String(n).padStart(l, '0');
const slug = (s) =>
  plain(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* each tape's heading: short, plain, and worth reading (a new tape without one uses its summary's first sentence) */
const HEADS = {
  'plug-our-potholes': 'A road repair app run by the people who drive on the roads',
  'fleet-receiving': 'Every truck offload tracked, so bottlenecks have nowhere to hide',
  'a-journey-with-kal': 'Two rare conditions, drawn funny enough to share',
  'a-noobs-guide-to-building-a-pc': 'The parts of a PC, explained for Grade 7s',
  'imvelo-care': 'A brand for a spa that comes to your door',
  'takkie-wash-squeaky-kleen': 'Two cleaning brands, finally easy to tell apart',
  'clover-festive-display': 'A festive in-store display with a car up for grabs',
  'pulse-hybrid-inverter': 'Packaging that sells an inverter without a salesperson',
  'saddler-repositioning': 'From white label to fashion label',
  'retro-grade': 'Fifty years of gaming, printed on T-shirts',
  'jonsson-workwear-siyapusha': 'Taking a workwear brand into lifestyle shoes',
  'yoh-in-motion': 'One word, animated to land like a punchline',
  'retro-grade-pixel-art': 'Every pixel placed by hand',
  'vr-17-portfolio-synth': 'My portfolio, as a synth you can play',
};
/* keep the words short: the first two sentences of a paragraph */
const brief = (s, n = 2) => (plain(s).match(/[^.!?]+[.!?]+["”’)]*\s*/g) || [plain(s)]).slice(0, n).join('').trim();
/* ── the tapes: every project with pictures, once each, shelf by shelf; the synth last ── */
const TAPES = [];
{
  const seen = new Set();
  let synth = null;
  for (const k of SHELVES)
    (CH[k]?.items || []).forEach((it, i) => {
      if (!it || /^open slot$/i.test(it.t || '') || seen.has(it.t)) return;
      if (k === 'xp' && /synth/i.test(it.t)) return void (synth = { k, i, it });
      if (!it.img?.length) return;
      seen.add(it.t);
      TAPES.push({ k, i, it });
    });
  if (synth) TAPES.push({ ...synth, synth: 1 });
  TAPES.forEach((t, n) => {
    t.n = n;
    t.slug = slug(t.it.t);
    t.no = pad(n + 1, 3);
    t.head = HEADS[slug(t.it.t)] || brief(t.it.sum || t.it.k || t.it.t, 1).replace(/[.]$/, '');
    t.cover = t.it.img?.[0]?.s || (t.synth ? 'assets/ui/og-image.jpg' : '');
    t.services = [t.synth ? 'Experimental' : SERVICE[t.k], ...(t.it.k ? plain(t.it.k).split(/\s*·\s*/) : [])].filter(
      (s, j, a) => s && a.indexOf(s) === j,
    );
  });
}
const tapeBy = (s) => TAPES.find((t) => t.slug === s);

/* ── Vick, from the About and CV items (so /admin edits show up here too) ── */
const infoItem = (re) => CH.info?.items?.find((x) => re.test(x.k || '') || re.test(x.t || ''));
function timeline(item) {
  if (!item?.d) return [];
  const doc = new DOMParser().parseFromString(item.d, 'text/html');
  return [...doc.querySelectorAll('li')].map((li) => ({
    when: plain(li.querySelector('time')?.textContent || ''),
    what: plain(li.querySelector('b')?.textContent || ''),
    note: plain((li.querySelector('div')?.innerHTML || '').split(/<br[^>]*>/)[1] || ''),
  }));
}
const HISTORY = timeline(infoItem(/experience/i)).filter((x) => x.what && !/^since/i.test(x.when));
const AWARDS = timeline(infoItem(/award/i));
const BRANDS = TAPES.filter((t) => t.k === 'gd')
  .map((t) =>
    plain(t.it.t)
      .split(/[:&]/)[0]
      .replace(/\s+(festive display|hybrid inverter|repositioning)$/i, '')
      .trim(),
  )
  .filter((b) => !/guide|journey|retro/i.test(b))
  .slice(0, 6);
const ACHIEVEMENTS = AWARDS.flatMap((a) =>
  /gold pack/i.test(a.what)
    ? ['SA Gold Pack bronze', 'WorldStar Student top 100']
    : /loeries/i.test(a.what)
      ? ['Loeries Bootcamp top 3, Africa']
      : [a.what],
);
const SOCIALS = [
  ['LinkedIn', LINKS.find((l) => /linkedin/i.test(l[0]))?.[1]],
  ['Email', `mailto:${EMAIL}`],
  ['Behance', LINKS.find((l) => /behance/i.test(l[0]))?.[1]],
  ['Instagram', LINKS.find((l) => /instagram/i.test(l[0]))?.[1]],
].filter((l) => l[1]);

/* ── the picture: what's on screen ── */
const views = $('views');
const S = { route: null, pos: 0, target: 0, hover: false };

function linkTo(path, e) {
  if (e) e.preventDefault();
  if (path === location.pathname) return;
  cut(() => {
    history.pushState(null, '', path);
    route();
  }, path);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || a.target || e.metaKey || e.ctrlKey || /\.html$|^\/portfolio/.test(a.getAttribute('href'))) return;
  linkTo(a.getAttribute('href'), e);
});
addEventListener('popstate', () => cut(route));

/* between pages: a channel change. Static, then the VCR's blue screen counting a quick load (the page changes behind it),
   static again, and the new page tunes in, blurred and rolling, until it holds. The same screen is the first loader. */
const ACC = '#f3e8a6'; // the site's accent: a light yellow
let vcrT = [];
function vcrTicks(p) {
  const bt = $('boot-ticks');
  if (!bt.children.length) bt.innerHTML = '<i></i>'.repeat(90);
  $('boot-n').textContent = Math.round(p * 100);
  [...bt.children].forEach((t, i) => t.classList.toggle('on', i < p * bt.children.length));
}
/* snow: drawn small and stretched, a little blue like the tube, with a sync bar rolling through */
let snowOn = false,
  snowRoll = 0;
function snow() {
  const c = $('snow'),
    g = c.getContext('2d'),
    img = g.createImageData(c.width, c.height),
    d = img.data,
    w = c.width,
    h = c.height;
  if (snowOn) return;
  snowOn = true;
  (function draw() {
    if (!$('vcr').classList.contains('show')) return void (snowOn = false);
    snowRoll = (snowRoll + 7) % h;
    for (let y = 0; y < h; y++) {
      const bar = Math.abs(y - snowRoll) < 9 ? 0.55 : 1,
        tear = Math.random() < 0.08 ? (Math.random() * 18) | 0 : 0;
      for (let x = 0; x < w; x++) {
        const v = Math.random() * 255 * bar,
          i = (y * w + ((x + tear) % w)) * 4;
        d[i] = v * 0.86;
        d[i + 1] = v * 0.9;
        d[i + 2] = Math.min(255, v * 1.05 + 18);
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    setTimeout(() => requestAnimationFrame(draw), 33);
  })();
}
const phase = (name) => {
  const v = $('vcr');
  v.classList.remove('snow', 'blue-on');
  if (name) v.classList.add(name);
};
function vcrOut() {
  const v = $('vcr'),
    pic = $('picture');
  phase('snow');
  vcrT.push(
    setTimeout(() => {
      v.classList.remove('in');
      v.classList.add('out');
      pic.classList.remove('tuning');
      void pic.offsetWidth;
      pic.classList.add('tuning'); // the new page comes into focus
    }, 200),
    setTimeout(() => v.classList.remove('show', 'out', 'snow'), 480),
    setTimeout(() => pic.classList.remove('tuning'), 1000),
  );
}
function osdFor(path) {
  const p = path.replace(/\/+$/, '') || '/';
  if (p === '/profile') return 'Profile';
  if (p === '/contact') return 'Contact';
  if (p.startsWith('/work/')) return `▶ Play · ${plain(tapeBy(p.slice(6))?.it.t || '')}`;
  return 'Home';
}
function cut(then, path = location.pathname) {
  if (!S.route || reduce) return then();
  const v = $('vcr');
  vcrT.forEach(clearTimeout);
  vcrT = [];
  $('osd').textContent = osdFor(path);
  vcrTicks(0);
  v.classList.remove('out');
  v.classList.add('show', 'in');
  phase('snow');
  snow();
  vcrT.push(
    setTimeout(() => {
      phase('blue-on');
      const t0 = performance.now();
      (function fill() {
        const p = Math.min(1, (performance.now() - t0) / 360);
        vcrTicks(p);
        if (p < 1 && v.classList.contains('blue-on')) requestAnimationFrame(fill);
      })();
    }, 240),
    setTimeout(then, 420),
    setTimeout(vcrOut, 640),
  );
}

function route() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  let r = 'home',
    t = null;
  if (p === '/profile') r = 'profile';
  else if (p === '/contact') r = 'contact';
  else if (p.startsWith('/work/')) ((t = tapeBy(p.slice(6))), (r = t ? 'work' : 'home'));
  S.route = r;
  document.documentElement.dataset.route = r;
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === r));
  document.title =
    (r === 'home' ? '' : r === 'work' ? plain(t.it.t) + ' · ' : r === 'profile' ? 'Profile · ' : 'Contact · ') +
    'Vickhal Roopram · Home Video';
  views.scrollTop = 0;
  stopLoops();
  if (r === 'home') home();
  else if (r === 'work') work(t);
  else if (r === 'profile') profile();
  else contact();
  ticks();
}

/* ── HOME: the row of tapes ── */
/* the filter: Visual design (graphic + motion), UX, Experiments */
const FILTERS = [
  ['all', 'All', () => true],
  ['visual', 'Visual design', (t) => !t.synth && (t.k === 'gd' || t.k === 'mo')],
  ['ux', 'UX', (t) => t.k === 'ux'],
  ['experiments', 'Experiments', (t) => t.synth || t.k === 'xp'],
];
let FILTER = 'all',
  SHOWN = TAPES;
let shellURL = '';
function home() {
  shellURL ||= shell();
  SHOWN = TAPES.filter(FILTERS.find((f) => f[0] === FILTER)[2]);
  views.innerHTML = `<section class="v home" aria-roledescription="carousel" aria-label="Projects">
    <p class="sr">Use the left and right arrow keys to move between tapes, and Enter to open the one in the middle.</p>
    <nav class="filter" aria-label="Show projects">${FILTERS.map(
      ([key, label]) =>
        `<button type="button" data-f="${key}" aria-pressed="${key === FILTER}"><span>[</span>${label}<span>]</span></button>`,
    ).join('')}</nav>
    <div class="rail" id="rail">${SHOWN.map(
      (
        t,
        n,
      ) => `<a class="tape" href="/work/${t.slug}" draggable="false" data-n="${n}" aria-label="Open ${esc(plain(t.it.t))}, tape ${t.no}">
        <img class="shell" src="${shellURL}" alt="" draggable="false" />
        <span class="sleeve"><img alt="" draggable="false" data-tape="${t.n}" /></span>
      </a>`,
    ).join('')}</div>
    <div class="capt" id="cap" aria-live="polite"><p class="c-t"></p><p class="c-s"></p><p class="c-k"></p></div>
  </section>`;
  TAPES.forEach((t) => t.art && paintTape(t));
  S.target = clamp(Math.round(S.target), 0, SHOWN.length - 1);
  S.pos = S.target;
  loop(homeFrame);
  caption();
}
views.addEventListener('click', (e) => {
  const b = e.target.closest('[data-f]');
  if (!b || b.dataset.f === FILTER) return;
  FILTER = b.dataset.f;
  S.target = 0;
  stopLoops();
  home();
  views.querySelector(`[data-f="${FILTER}"]`)?.focus();
});
function paintTape(t) {
  views.querySelectorAll(`img[data-tape="${t.n}"]`).forEach((im) => (im.src = t.art));
}
const mod = (n, m) => ((n % m) + m) % m;
const midTape = () => SHOWN[mod(Math.round(S.target), SHOWN.length)];

function caption() {
  const t = midTape(),
    c = $('cap');
  if (!c || !t) return;
  c.children[0].textContent = plain(t.it.t);
  c.children[1].textContent = t.head;
  c.children[2].textContent = t.services.join(' • ');
}

function homeFrame() {
  const rail = $('rail');
  if (!rail) return;
  S.pos = lerp(S.pos, S.target, reduce ? 1 : 0.12);
  if (Math.abs(S.pos - S.target) < 0.0005) S.pos = S.target;
  const vw = rail.clientWidth,
    vh = rail.clientHeight,
    L = SHOWN.length;
  /* sizes follow the screen's shape: wide screens show a fan of tapes, tall ones one big tape with slivers either side */
  const aspect = vw / vh,
    k = clamp((aspect - 0.55) / (1.6 - 0.55), 0, 1),
    th = Math.min(vh * lerp(0.62, 0.6, k), (vw * lerp(0.62, 0.26, k)) / 0.66),
    tw = th * 0.66,
    base = lerp(0.62, 1.32, k),
    step = lerp(0.5, 0.62, k),
    ang = lerp(68, 36, k);
  rail.style.setProperty('--tw', `${tw}px`);
  rail.style.setProperty('--th', `${th}px`);
  /* the filter sits just above the cassette, the caption just under the sleeve */
  const mid = rail.offsetTop + vh / 2,
    f = views.querySelector('.filter'),
    c = $('cap');
  if (f) f.style.top = `${mid - th / 2 - tw * 0.84 * (170 / 600) * 0.42 - f.offsetHeight - 22}px`;
  if (c) c.style.top = `${mid + th / 2 + 18}px`;
  for (const el of rail.children) {
    let o = +el.dataset.n - S.pos;
    if (L > 2) o = o - L * Math.round(o / L); // the row loops
    const a = Math.abs(o),
      s = Math.sign(o),
      near = Math.min(a, 1),
      x = s * tw * (near * base + Math.max(0, a - 1) * step),
      ry = -s * near * ang - s * Math.max(0, a - 1) * 8,
      z = -near * tw * 0.35 - Math.max(0, a - 1) * tw * 0.4;
    el.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${ry}deg)`;
    el.style.zIndex = 100 - Math.round(a * 10);
    el.style.opacity = a > 2.6 ? 0 : 1;
    el.style.setProperty('--dim', (0.25 + 0.75 * (1 - near)).toFixed(3));
    el.style.setProperty('--up', (1 - near).toFixed(3));
    el.classList.toggle('mid', a < 0.5);
    el.tabIndex = a < 0.5 ? 0 : -1;
  }
}
/* one tape at a time, whatever the input */
function go(d) {
  if (SHOWN.length < 2) return;
  const t = Math.round(S.target) + Math.sign(d);
  S.target = SHOWN.length > 2 ? t : clamp(t, 0, SHOWN.length - 1);
  caption();
}

/* home input: arrows, wheel, drag, click */
addEventListener('keydown', (e) => {
  if (S.route !== 'home' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('[data-f]')) return;
  if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
  else if (e.key === 'Enter') openMid();
  else return;
  e.preventDefault();
});
function openMid() {
  const t = midTape(),
    el = [...($('rail')?.children || [])].find((x) => x.classList.contains('mid'));
  if (!t) return;
  if (el) el.classList.add('out');
  setTimeout(() => linkTo(`/work/${t.slug}`), reduce ? 0 : 420);
}
/* a wheel notch or a trackpad swipe moves one tape. A swipe's momentum doesn't count again, but a fresh swipe does,
   even while the last one is still coasting (it shows up as the deltas getting bigger again) */
const W = { acc: 0, at: 0, step: 0, mag: 0, locked: false };
views.addEventListener(
  'wheel',
  (e) => {
    if (S.route !== 'home') return;
    e.preventDefault();
    const now = performance.now(),
      d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY,
      mag = Math.abs(d) * (e.deltaMode ? 30 : 1);
    if (now - W.at > 120)
      ((W.locked = false), (W.acc = 0)); // a pause: a new gesture
    else if (W.locked && mag > W.mag * 1.6 && mag > 8 && now - W.step > 200) ((W.locked = false), (W.acc = 0));
    W.mag = mag;
    W.at = now;
    if (W.locked) return;
    W.acc += Math.sign(d) * mag;
    if (Math.abs(W.acc) > 18) (go(W.acc), (W.locked = true), (W.acc = 0), (W.step = now));
  },
  { passive: false },
);
/* a drag follows the finger up to one tape either way, and lets go on the nearest */
let drag = null;
views.addEventListener('pointerdown', (e) => {
  if (S.route !== 'home' || e.button || e.target.closest('[data-f]')) return;
  drag = { x: e.clientX, start: Math.round(S.target), moved: 0 };
});
addEventListener('pointermove', (e) => {
  const c = $('cur'),
    r = $('picture').getBoundingClientRect();
  document.documentElement.classList.add('moved');
  c.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 12}px)`;
  if (!drag) return;
  const dx = e.clientX - drag.x,
    w = parseFloat($('rail')?.style.getPropertyValue('--tw')) || 300;
  drag.moved = Math.max(drag.moved, Math.abs(dx));
  S.target = drag.start - clamp(dx / w, -1, 1);
});
addEventListener('pointercancel', () => (drag && (S.target = drag.start), (drag = null)));
addEventListener('pointerup', (e) => {
  if (!drag) return;
  const { moved, start, x } = drag,
    dx = e.clientX - x;
  drag = null;
  S.target = start;
  if (moved > Math.min(40, (parseFloat($('rail')?.style.getPropertyValue('--tw')) || 300) * 0.12)) go(-dx);
  caption();
  if (moved > 6) {
    const block = (ev) => (ev.preventDefault(), ev.stopPropagation());
    addEventListener('click', block, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', block, { capture: true }), 60);
  }
});
views.addEventListener('click', (e) => {
  const a = e.target.closest('.tape');
  if (!a || S.route !== 'home') return;
  e.preventDefault();
  e.stopPropagation();
  const L = SHOWN.length;
  let o = +a.dataset.n - mod(Math.round(S.target), L);
  if (L > 2) o = o - L * Math.round(o / L);
  if (o === 0) openMid();
  else go(o);
});

/* when the pointer rests, the picture around it warps like a tube losing hold, with a little static in it.
   Any input counts as activity: moving, scrolling, dragging, typing. Pause stops it. */
let PAUSED = false;
{
  const cv = $('static'),
    g = cv.getContext('2d'),
    img = g.createImageData(cv.width, cv.height);
  let idle = 0,
    on = false,
    px = -999,
    py = -999;
  /* a few frames of warp: wavy lines (horizontal hold) inside a soft oval, fading to nothing at its edge */
  const WW = 180,
    WH = 120,
    frames = [];
  const makeFrames = () => {
    if (frames.length) return;
    const c = document.createElement('canvas'),
      cg = c.getContext('2d');
    c.width = WW;
    c.height = WH;
    for (let f = 0; f < 6; f++) {
      const im = cg.createImageData(WW, WH),
        d = im.data,
        ph = (f / 6) * Math.PI * 2;
      for (let y = 0; y < WH; y++)
        for (let x = 0; x < WW; x++) {
          const nx = (x / (WW - 1)) * 2 - 1,
            ny = (y / (WH - 1)) * 2 - 1,
            r = Math.hypot(nx, ny),
            fall = Math.max(0, 1 - r) ** 1.5,
            i = (y * WW + x) * 4;
          const wave = Math.sin(y * 0.32 + ph) * 0.8 + Math.sin(y * 0.09 - ph * 2) * 0.5,
            swirl = Math.sin(r * 9 - ph) * 0.35;
          d[i] = 128 + clamp((wave + swirl * nx) * 127 * fall, -128, 127);
          d[i + 1] = 128 + clamp(swirl * ny * 127 * fall, -128, 127);
          d[i + 2] = 128;
          d[i + 3] = Math.round(255 * Math.min(1, fall * 2.2));
        }
      cg.putImageData(im, 0, 0);
      frames.push(c.toDataURL());
    }
  };
  const map = $('warp-map'),
    wd = $('warp-d');
  let fi = 0;
  const draw = () => {
    if (!on) return;
    if (WARP) {
      map.setAttribute('href', frames[(fi = (fi + 1) % frames.length)]);
      map.setAttribute('x', px - WARP.left - WW / 2 + (Math.random() - 0.5) * 6);
      map.setAttribute('y', py - WARP.top - WH / 2);
      wd.setAttribute('scale', String(Math.min(WARP.w, WARP.h) * (0.035 + Math.random() * 0.02)));
    }
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() < 0.55 ? 0 : 160 + Math.random() * 95;
      d[i] = d[i + 1] = v;
      d[i + 2] = Math.min(255, v + 30);
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    setTimeout(() => requestAnimationFrame(draw), 60);
  };
  const rest = () => {
    if (PAUSED || reduce || coarse) return;
    makeFrames();
    on = true;
    document.documentElement.classList.add('idle');
    draw();
  };
  const active = (e) => {
    if (e?.clientX != null) ((px = e.clientX), (py = e.clientY));
    if (on) {
      on = false;
      document.documentElement.classList.remove('idle');
      wd.setAttribute('scale', '0');
      map.setAttribute('x', '-999');
    }
    clearTimeout(idle);
    idle = setTimeout(rest, 1800);
  };
  for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart'])
    addEventListener(ev, active, { passive: true, capture: true });
  addEventListener('pointerleave', () => clearTimeout(idle));
}

/* pause: the tube holds still (no rolling CV, no turning tape, no flicker, no warp, videos stop) */
function setPause(on) {
  PAUSED = on;
  document.documentElement.classList.toggle('paused', on);
  const b = $('pause');
  b.setAttribute('aria-pressed', on);
  b.setAttribute('aria-label', on ? 'Play the animation' : 'Pause the animation');
  b.querySelector('i').textContent = on ? '▶' : '❚❚';
  b.querySelector('span').textContent = on ? 'Play' : 'Pause';
  views.querySelectorAll('video').forEach((v) => (on ? v.pause() : v.play().catch(() => {})));
  try {
    localStorage.setItem('vdc-pause', on ? '1' : '');
  } catch {
    /* storage blocked */
  }
}
$('pause').onclick = () => setPause(!PAUSED);
try {
  if (localStorage.getItem('vdc-pause')) setPause(true);
} catch {
  /* storage blocked */
}

/* ── CONTACT: a form for a brief, plus every way to reach me ── */
function contact() {
  const tel = '+27 73 482 7221';
  views.innerHTML = `<section class="v contact">
    <div class="ct">
      <div class="ct-form">
        <p class="lbl">[Contact]</p>
        <h1 class="serif">Got a job, a project or a question? Tell me.</h1>
        <form id="cform" name="contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" novalidate>
          <input type="hidden" name="form-name" value="contact" />
          <p class="hp"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off" /></label></p>
          <label class="fld"><span class="lbl">[Name]</span><input name="name" required autocomplete="name" /></label>
          <label class="fld"><span class="lbl">[Email]</span><input name="email" type="email" required autocomplete="email" /></label>
          <fieldset class="fld"><legend class="lbl">[It's about]</legend>
            ${['A job', 'A project', 'Just a chat'].map((a, i) => `<label class="pick"><input type="radio" name="about" value="${a}" ${i ? '' : 'checked'} /><span>${a}</span></label>`).join('')}
          </fieldset>
          <label class="fld"><span class="lbl">[Message]</span><textarea name="message" rows="5" required></textarea></label>
          <button class="hl send" type="submit">Send[↗]</button>
          <p class="status mono" id="cstatus" role="status"></p>
        </form>
      </div>
      <div class="ct-info">
        <p class="lbl">[Email]</p>
        <p class="row"><a class="hl" href="mailto:${EMAIL}">${EMAIL}</a> <button class="hl" type="button" id="cp">[Copy]</button></p>
        <p class="lbl">[Cell]</p>
        <p class="row"><a class="hl" href="tel:${tel.replace(/\s/g, '')}">${tel}</a></p>
        <p class="lbl">[Socials]</p>
        ${LINKS.map(([n, u]) => `<p class="row"><a class="hl" href="${u}" target="_blank" rel="noopener">${esc(n)}[↗]</a></p>`).join('')}
        <p class="lbl">[Based in]</p>
        <p class="row">South Africa · SAST</p>
      </div>
    </div>
  </section>`;
  $('cp').onclick = () =>
    navigator.clipboard?.writeText(EMAIL).then(() => {
      $('cp').textContent = '[Copied]';
      setTimeout(() => $('cp') && ($('cp').textContent = '[Copy]'), 1600);
    });
  const form = $('cform'),
    status = $('cstatus');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].find((f) => !f.checkValidity());
    if (bad) {
      status.textContent = bad.name === 'email' ? 'That email address looks off.' : `Add your ${bad.name}, please.`;
      return bad.focus();
    }
    status.textContent = 'Sending…';
    form.querySelector('.send').disabled = true;
    try {
      const r = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      status.textContent = 'Sent. Thanks, I’ll get back to you.';
    } catch {
      status.innerHTML = `That didn’t send. Email me at <a href="mailto:${EMAIL}">${EMAIL}</a> instead.`;
    }
    form.querySelector('.send').disabled = false;
  };
}

/* ── WORK: a tape's project page ── */
function sections(it) {
  const doc = new DOMParser().parseFromString(`<div>${it.d || ''}</div>`, 'text/html').body.firstChild;
  const tools = [...doc.querySelectorAll('.tags span')].map((s) => plain(s.textContent));
  doc.querySelectorAll('.tags').forEach((x) => x.remove());
  const used = new Set([0]),
    out = [];
  let intro = '',
    cur = null;
  const media = (el) => {
    const m = el.className.match(/\b(fig|vid|ill)-(\d+)/);
    if (!m) return '';
    const n = +m[2];
    if (m[1] === 'vid') {
      const v = it.vid?.[n];
      return v
        ? `<figure class="m"><video src="${v.s}" poster="${v.p}" autoplay muted loop playsinline preload="metadata" aria-label="${esc(v.a)}"></video></figure>`
        : '';
    }
    const g = it.img?.[n];
    if (!g) return '';
    used.add(n);
    return m[1] === 'ill'
      ? `<img class="ill" src="${g.s}" alt="${esc(g.a)}" loading="lazy" />`
      : `<figure class="m"><img src="${g.s}" alt="${esc(g.a)}" loading="lazy" /></figure>`;
  };
  for (const el of doc.children) {
    if (el.tagName === 'H3') {
      cur = { head: plain(el.textContent), body: [] };
      out.push(cur);
      continue;
    }
    if (el.tagName === 'P' && !intro && !cur) {
      intro = brief(el.innerHTML);
      continue;
    }
    if (!cur) ((cur = { head: '', body: [] }), out.push(cur));
    if (el.tagName === 'P') {
      if (!cur.said) cur.body.push(`<p class="mono">${esc(brief(el.innerHTML))}</p>`); // one short paragraph a section
      cur.said = true;
    } else if (/\b(fig|vid|ill)-\d/.test(el.className)) cur.body.push(media(el));
    else {
      el.querySelectorAll('[class*="ill-"],[class*="fig-"],[class*="vid-"]').forEach((m) => {
        const h = media(m);
        m.outerHTML = h;
      });
      cur.body.push(`<div class="grid">${el.innerHTML}</div>`);
    }
  }
  const rest = (it.img || []).map((g, n) => ({ g, n })).filter((x) => !used.has(x.n));
  if (rest.length)
    out.push({
      head: '',
      body: rest.map((x) => `<figure class="m"><img src="${x.g.s}" alt="${esc(x.g.a)}" loading="lazy" /></figure>`),
    });
  return { intro, out, tools };
}

function work(t) {
  const it = t.it,
    { intro, out, tools } = sections(it),
    next = TAPES[(t.n + 1) % TAPES.length];
  const link = t.synth ? ['Play the synth', SYNTH] : it.links?.[0];
  const meta = [
    ['Client', [plain(it.t)]],
    ...(it.yr ? [['Year', [String(it.yr)]]] : []),
    ['Tape', [t.no]],
    ['Services', t.services],
    ...(it.tags?.length && !t.k.match(/mo/) ? [['Results', it.tags.map(plain)]] : []),
    ...(tools.length ? [['Tools', tools]] : []),
  ];
  let n = 0;
  views.innerHTML = `<article class="v work">
    <div class="meta">${meta
      .map(([h, v]) => `<dl><dt>[${h}]</dt>${v.map((x) => `<dd>${esc(x)}</dd>`).join('')}</dl>`)
      .join('')}</div>
    <h1 class="serif">${esc(t.head)}</h1>
    ${intro ? `<p class="mono lede">${esc(intro)}</p>` : ''}
    ${link ? `<a class="hl live" href="${link[1]}"${/^\//.test(link[1]) ? '' : ' target="_blank" rel="noopener"'}>${esc(link[0])}[↗]</a>` : ''}
    <figure class="m hero"><img src="${t.cover}" alt="${esc(it.img?.[0]?.a || plain(it.t))}" /></figure>
    ${out
      .map((s) => {
        const label = s.head ? `[${pad(++n)} · ${esc(s.head)}]` : '';
        return `<section class="sec">${label ? `<p class="lbl">${label}</p><h2 class="serif">${esc(s.head)}.</h2>` : ''}${s.body.join('')}</section>`;
      })
      .join('')}
    <a class="next" href="/work/${next.slug}"><p class="lbl">[Next tape]</p><p class="serif">${esc(plain(next.it.t))}</p></a>
  </article>`;
  views.querySelectorAll('video').forEach((v) => {
    v.muted = true;
    if (PAUSED) (v.removeAttribute('autoplay'), v.pause());
    else v.play().catch(() => {});
  });
}

/* ── PROFILE: the tape you can turn over, with the credits rolling behind it ── */
let profileArt = null;
async function profileTape() {
  if (profileArt) return profileArt;
  const name = 'Vickhal Roopram';
  const [front, rear] = await Promise.all([
    sleeve({ src: 'assets/img/vick.jpg', title: name, no: 'Since age 12', acc: ACC, big: 'VICK', seed: 'vick' }),
    back({
      name,
      seed: 'vick-back',
      blocks: [
        ['Starring', BRANDS.join(' · ').toUpperCase()],
        ['Honours', ACHIEVEMENTS.join(' · ').toUpperCase()],
      ],
      foot: `VICK DOES CREATIVE PRESENTS A VICKHAL ROOPRAM PRODUCTION · UX/UI, ILLUSTRATION AND MOTION · NOW AT ${(HISTORY[0]?.what || 'FLOODLIGHT STUDIOS').toUpperCase()} · RESEARCH LIKE A NERD. PLAY LIKE A KID. USE THE BOX. · © ${new Date().getFullYear()} VICKHAL ROOPRAM · ALL RIGHTS RESERVED`,
    }),
  ]);
  return (profileArt = { front: front.url, rear });
}
function drumBlock() {
  const list = (h, rows) => `<p class="lbl">[${h}]</p>${rows.map((r) => `<p class="row">${r}</p>`).join('')}`;
  return `<div class="blk">
    <p class="serif intro">I'm Vick, a UX/UI, illustration and motion designer from South Africa, making things since I was 12.</p>
    ${list(
      'Brands',
      BRANDS.map((b) => esc(b)),
    )}
    ${list(
      'Achievements',
      ACHIEVEMENTS.map((a) => esc(a)),
    )}
    ${list(
      'History',
      HISTORY.map((h) => `${esc(h.what)} <i>--</i> ${esc(h.when.replace(/now/i, 'present'))}`),
    )}
    ${list(
      'Socials',
      SOCIALS.map(
        ([n, u]) => `<a href="${u}"${u.startsWith('mailto') ? '' : ' target="_blank" rel="noopener"'}>${esc(n)}[↗]</a>`,
      ),
    )}
  </div>`;
}
/* Profile: the tape stands on the left; the CV rises past it, bending over the drum and stepping around the box */
function profile() {
  views.innerHTML = `<section class="v drum-v profile">
    <div class="drum" id="drum"><div class="roll" id="roll">${drumBlock().repeat(3)}</div></div>
    <div class="box-wrap" id="box-wrap"><div class="box" id="box" role="img" aria-label="A VHS tape of Vickhal Roopram. Drag to turn it over.">
      <i class="f front"></i><i class="f rear"></i><i class="f side l"><b>Vick · Home Video</b></i><i class="f side r"><b>Vick · Home Video</b></i><i class="f cap t"></i><i class="f cap b"></i>
    </div></div>
  </section>`;
  profileTape().then((a) => {
    const f = views.querySelector('.front'),
      r = views.querySelector('.rear');
    if (f) f.style.backgroundImage = `url(${a.front})`;
    if (r) r.style.backgroundImage = `url(${a.rear})`;
  });
  drum({ around: $('box-wrap') });
  spin();
}

/* the rolling drum: rows bend away over a cylinder as they leave the middle; scrolling loops forever */
let drumY = 0,
  drumV = 0;
function drum({ around } = {}) {
  const roll = $('roll'),
    first = roll?.firstElementChild;
  if (!roll) return;
  drumY = 0;
  drumV = reduce || PAUSED ? 0 : 0.35;
  const rows = [...roll.querySelectorAll('.intro, .lbl, .row')];
  const tops = () => rows.map((r) => r.offsetTop + r.offsetHeight / 2);
  let RH = rows.map((r) => r.offsetHeight),
    T = tops(),
    blockH = first.offsetHeight;
  const onWheel = (e) => {
    e.preventDefault();
    drumV += e.deltaY * 0.06;
  };
  views.addEventListener('wheel', onWheel, { passive: false });
  let ty = null;
  const ts = (e) => (ty = e.touches[0].clientY),
    tm = (e) => {
      if (ty == null) return;
      drumV += (ty - e.touches[0].clientY) * 0.25;
      ty = e.touches[0].clientY;
    };
  views.addEventListener('touchstart', ts, { passive: true });
  views.addEventListener('touchmove', tm, { passive: true });
  const ro = new ResizeObserver(
    () => ((T = tops()), (RH = rows.map((r) => r.offsetHeight)), (blockH = first.offsetHeight)),
  );
  ro.observe(roll);
  cleanups.push(() => {
    views.removeEventListener('wheel', onWheel);
    views.removeEventListener('touchstart', ts);
    views.removeEventListener('touchmove', tm);
    ro.disconnect();
  });
  loop(() => {
    const dr = $('drum'),
      H = dr.clientHeight,
      R = H * 0.62;
    /* the box the text steps around (Profile): its right edge and its band, in the drum's own coordinates */
    let bx = null;
    if (around) {
      const a = around.getBoundingClientRect(),
        d = dr.getBoundingClientRect(),
        pad = parseFloat(getComputedStyle(first).paddingLeft) || 0;
      bx = {
        push: a.right - d.left + Math.max(24, a.width * 0.18) - pad,
        mid: a.top + a.height / 2 - d.top - H / 2,
        half: a.height / 2 + 40,
      };
    }
    drumY += drumV;
    drumV = lerp(drumV, reduce || PAUSED ? 0 : 0.35, 0.04);
    drumY = mod(drumY, blockH);
    const off = blockH + drumY - H / 2;
    roll.style.transform = `translate3d(0, ${-off}px, 0)`;
    rows.forEach((r, i) => {
      const y = T[i] - off - H / 2,
        a = clamp(y / R, -1.45, 1.45);
      let x = 0;
      if (bx && bx.push > 0) {
        /* clear of the box for any row that overlaps its height, easing back over 90px above and below */
        const gap = Math.max(0, Math.abs(y - bx.mid) - RH[i] / 2 - bx.half),
          t = clamp(gap / 90, 0, 1);
        x = (bx.push * (1 + Math.cos(Math.PI * t))) / 2;
      }
      r.style.transform = `translate3d(${x}px, ${R * Math.sin(a) - y}px, ${R * (Math.cos(a) - 1)}px) rotateX(${(-a * 180) / Math.PI}deg)`;
      r.style.opacity = clamp(Math.cos(a) * 1.4, 0, 1).toFixed(3);
    });
    const p = mod(drumY / blockH, 1);
    setTicks(p);
  });
}

/* the Profile tape turns slowly, follows a drag, and settles facing you */
function spin() {
  const box = $('box');
  if (!box) return;
  let ry = -24,
    v = 0,
    target = null,
    dragX = null,
    t0 = performance.now();
  const down = (e) => {
    dragX = e.clientX;
    target = null;
    box.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (dragX == null) return;
    v = (e.clientX - dragX) * 0.5;
    ry += v;
    dragX = e.clientX;
  };
  const up = () => {
    if (dragX == null) return;
    dragX = null;
    target = Math.round(ry / 180) * 180; // settle on the front or the back
  };
  box.addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  cleanups.push(() => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
  });
  loop((now) => {
    if (dragX == null) {
      if (target != null) ry = lerp(ry, target, 0.08);
      else if (!reduce && !PAUSED) ry = -18 + Math.sin((now - t0) / 1800) * 22;
    }
    const tilt = reduce || PAUSED ? 0 : Math.sin((now - t0) / 2300) * 4;
    box.style.transform = `rotateX(${tilt}deg) rotateY(${ry}deg)`;
  });
}

/* ── one animation loop at a time per page ── */
let loops = [],
  cleanups = [];
function loop(fn) {
  loops.push(fn);
}
function stopLoops() {
  loops = [];
  cleanups.forEach((f) => f());
  cleanups = [];
}
(function frame(now) {
  for (const f of loops) f(now);
  requestAnimationFrame(frame);
})(performance.now());

/* ── the screen's furniture: the time in South Africa, the footer note, B&W, progress ticks, the bulge of the glass ── */
const clock = new Intl.DateTimeFormat('en-ZA', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Africa/Johannesburg',
});
$('yr').textContent = new Date().getFullYear();
const tick = () => ($('clock').textContent = `${clock.format(new Date())} SAST`);
tick();
setInterval(tick, 1000);

const bw = (on) => {
  document.documentElement.classList.toggle('bw', on);
  $('bw').setAttribute('aria-pressed', on);
  $('bw').querySelector('span').textContent = on ? '[On]' : '[Off]';
  try {
    localStorage.setItem('vdc-bw', on ? '1' : '');
  } catch {
    /* storage blocked: the switch just doesn't remember */
  }
};
$('bw').onclick = () => bw(!document.documentElement.classList.contains('bw'));
try {
  if (localStorage.getItem('vdc-bw')) bw(true);
} catch {
  /* storage blocked */
}

/* scroll progress, as a row of ticks along the bottom (pages that scroll) */
function ticks() {
  const el = $('ticks'),
    n = 60;
  el.innerHTML = '<i></i>'.repeat(n);
  setTicks(0);
}
function setTicks(p) {
  const el = $('ticks'),
    on = Math.round(p * el.children.length);
  [...el.children].forEach((t, i) => t.classList.toggle('on', i < on));
}
views.addEventListener('scroll', () => {
  if (S.route === 'work') setTicks(views.scrollTop / Math.max(1, views.scrollHeight - views.clientHeight));
});

/* the glass bulges like a fisheye: the middle stays sharp and true, the edges bend away (the side tapes with them).
   The bend is only drawn, so clicks and hovers are bent the same way to land on what you see (see unwarp below). */
let WARP = null;
const warpAt = (nx, ny) => {
  const r = Math.min(1.3, Math.hypot(nx, ny)),
    f = Math.pow(r, 1.7); // ~0 in the middle, strong at the edges
  return [clamp(nx * f * 112, -128, 127), clamp(ny * f * 112, -128, 127)];
};
/* where on the page a point on the glass really is: the same sum the displacement map does */
function unwarp(x, y) {
  if (!WARP) return [x, y];
  const [a, b] = warpAt(((x - WARP.left) / WARP.w) * 2 - 1, ((y - WARP.top) / WARP.h) * 2 - 1);
  return [x + (WARP.s * a) / 255, y + (WARP.s * b) / 255];
}
const HIT = 'a, button, .tape, .box, input, textarea';
const hitAt = (x, y) => {
  const [ux, uy] = unwarp(x, y);
  return document.elementFromPoint(ux, uy)?.closest(HIT) || null;
};
addEventListener(
  'click',
  (e) => {
    if (!WARP || !e.isTrusted || e.detail === 0) return; // keyboard "clicks" have no position
    const want = hitAt(e.clientX, e.clientY),
      got = e.target.closest?.(HIT) || null;
    if (want === got) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (want?.matches('input:not([type=radio]), textarea')) want.focus();
    else want?.click();
  },
  true,
);
/* hover follows the same bend: .hov marks what the pointer is over */
let hov = null;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const want = hitAt(e.clientX, e.clientY);
  if (want === hov) return;
  hov?.classList.remove('hov');
  want?.classList.add('hov');
  hov = want;
  $('picture').style.cursor = want ? 'pointer' : '';
});

function bulge() {
  const ok = !/^((?!chrome|android).)*safari/i.test(navigator.userAgent) && CSS.supports('filter', 'url(#bulge)');
  const pic = $('picture');
  if (!ok) return;
  const m = $('bulge-map'),
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  /* the map is painted at the picture's own size (a small map stretched by the browser comes out ragged) */
  const size = () => {
    const r = pic.getBoundingClientRect(),
      w = Math.max(2, Math.round(r.width)),
      h = Math.max(2, Math.round(r.height));
    c.width = w;
    c.height = h;
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const nx = (x / (w - 1)) * 2 - 1,
          ny = (y / (h - 1)) * 2 - 1,
          i = (y * w + x) * 4;
        const [a, b] = warpAt(nx, ny);
        id.data[i] = 128 + a;
        id.data[i + 1] = 128 + b;
        id.data[i + 2] = 128;
        id.data[i + 3] = 255;
      }
    g.putImageData(id, 0, 0);
    m.setAttribute('href', c.toDataURL());
    for (const el of [m, $('bulge')]) (el.setAttribute('width', r.width), el.setAttribute('height', r.height));
    const sc = Math.min(r.width, r.height) * 0.12;
    $('bulge-d').setAttribute('scale', String(sc));
    WARP = { left: r.left, top: r.top, w: r.width, h: r.height, s: sc };
  };
  size();
  let t;
  addEventListener('resize', () => (clearTimeout(t), (t = setTimeout(size, 150))));
  pic.classList.add('bulged');
}

/* ── start: paint the tapes while the loader counts, then show the page ── */
async function boot() {
  let done = 0;
  const total = TAPES.length + 1;
  const step = () => vcrTicks(Math.min(1, ++done / total));
  vcrTicks(0);
  $('osd').textContent = osdFor(location.pathname);
  snow();
  setTimeout(() => $('vcr').classList.contains('show') && phase('blue-on'), 350);
  const fonts = Promise.race([
    Promise.all([document.fonts.load('400 100px "Instrument Serif"'), document.fonts.load('500 20px "IBM Plex Mono"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});
  await fonts;
  step();
  bulge();
  route();
  await Promise.all(
    TAPES.map(async (t) => {
      const s = await sleeve({
        src: t.cover,
        title: plain(t.it.t),
        no: t.it.yr ? String(t.it.yr) : t.no,
        acc: t.it.acc,
        sticker: t.synth ? 'EXPERIMENTAL' : '',
        seed: t.slug,
      });
      t.art = s.url;
      paintTape(t);
      step();
    }),
  );
  vcrTicks(1);
  setTimeout(vcrOut, 500);
}
boot();

/**
 * Tape deck: the portfolio as a shelf of cassettes on an old screen.
 * Same content as the synth (src/content.js + /admin overrides via core/data.js), same project pages (molecules/cardhtml.js).
 * The cardboard synth is kept whole at synth.html and is one of the Experimental tapes.
 *
 * URL hash = state, so every tape can be linked:  #ux (a shelf)  ·  #ux/1 (a tape playing)  ·  #profile  ·  #contact
 * Keys: ← → browse · Enter plays · Esc stops · 1-5 shelves
 */
import { CH, MENU } from '../core/data.js';
import { cardHTML, EMAIL, ONE } from '../molecules/cardhtml.js';

const $ = (id) => document.getElementById(id);
const SYNTH = 'synth.html';
const SHELVES = ['ux', 'gd', 'mo', 'xp']; // project types, in shelf order
const LABEL = { all: 'All tapes', ux: 'UX/UI', gd: 'Design', mo: 'Motion & 3D', xp: 'Experimental' };
for (const p of MENU.projects || []) if (LABEL[p.key]) LABEL[p.key] = p.label; // names set in /admin win
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const isSynth = (k, it) => k === 'xp' && /synth/i.test(it.t);
const real = (it) => !/^open slot$/i.test(it.t || ''); // empty Experimental slots stay off the shelf
const cover = (k, it) =>
  it.img?.[0] || (isSynth(k, it) ? { s: 'assets/ui/og-image.jpg', a: 'The cardboard synth on the desk' } : null);
const plain = (s = '') =>
  String(s)
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pad = (n, l = 2) => String(n).padStart(l, '0');
const hms = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
};

/* every shelf as a list of { k, i, it }; "all" is every shelf once (a project filed twice shows once) */
const LISTS = { all: [] };
const seen = new Set();
for (const k of SHELVES) {
  LISTS[k] = (CH[k]?.items || []).map((it, i) => ({ k, i, it })).filter((x) => real(x.it));
  for (const x of LISTS[k]) if (!seen.has(x.it.t)) (seen.add(x.it.t), LISTS.all.push(x));
}
const TABS = ['all', ...SHELVES.filter((k) => LISTS[k].length)];

const S = { tab: 'all', cur: 0, open: null };
const list = () => LISTS[S.tab];

/* ── shelves (tabs) ── */
$('tabs').innerHTML = TABS.map(
  (t, n) =>
    `<button type="button" class="tab" data-tab="${t}" aria-keyshortcuts="${n + 1}"><span class="b">[</span>${esc(LABEL[t])}<sup>${pad(LISTS[t].length)}</sup><span class="b">]</span></button>`,
).join('');
$('tabs').onclick = (e) => {
  const b = e.target.closest('[data-tab]');
  if (b) setTab(b.dataset.tab);
};

/* ── the tapes ── */
function tapeHTML({ k, it }, n) {
  const c = cover(k, it);
  return `<div class="tape" role="option" data-n="${n}" aria-label="${esc(plain(it.t))}, ${esc(LABEL[k])}">
    <span class="shell" aria-hidden="true"><b>${esc(plain(it.t))}</b><i></i><i></i><span class="win"></span></span>
    <span class="box">
      <span class="jcard${c ? '' : ' kraft'}">
        ${c ? `<img src="${esc(c.s)}" alt="" loading="${n < 4 ? 'eager' : 'lazy'}" decoding="async" />` : `<span class="type" aria-hidden="true">${esc(plain(it.t))}</span>`}
        <span class="jtop"><span>VDC&#8209;${pad(n + 1, 3)}</span><span>${esc(LABEL[k])}</span></span>
        <span class="jtitle">${esc(plain(it.t))}</span>
        <span class="jfoot"><span>Side A</span><span>Dolby&nbsp;NR</span></span>
      </span>
      <span class="hinge"></span><span class="sheen"></span>
    </span>
  </div>`;
}

function buildRail() {
  $('rail').innerHTML = list().map(tapeHTML).join('');
  document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === S.tab));
  layout();
}

function layout() {
  const tapes = $('rail').children,
    w = tapes[0]?.offsetWidth || 260,
    gap = w * (innerWidth < 700 ? 0.92 : 1.12);
  for (const el of tapes) {
    const L = tapes.length;
    let o = +el.dataset.n - S.cur;
    if (L > 3) o = o > L / 2 ? o - L : o < -L / 2 ? o + L : o; // the shelf loops, so the first tape has neighbours both sides
    const a = Math.abs(o),
      far = a > 2;
    el.style.transform = `translate(-50%,-50%) translateX(${o * gap}px) translateZ(${-a * 170}px) rotateY(${o * -24}deg) rotateZ(${o * 2.5}deg)`;
    el.style.zIndex = 50 - a;
    el.style.opacity = far ? 0 : 1;
    el.style.visibility = far ? 'hidden' : '';
    el.classList.toggle('on', o === 0);
    el.setAttribute('aria-selected', o === 0);
  }
  const x = list()[S.cur];
  if (!x) return;
  $('c-t').textContent = plain(x.it.t);
  $('c-s').textContent = plain(x.it.sum || x.it.k || '');
  $('c-k').textContent = [LABEL[x.k], x.it.k && x.it.sum ? plain(x.it.k) : ''].filter(Boolean).join(' · ');
  $('count').textContent = `${pad(S.cur + 1)}/${pad(list().length)}`;
}

function go(n) {
  const L = list().length;
  if (!L) return;
  S.cur = ((n % L) + L) % L; // the shelf loops
  layout();
}

function setTab(t, keep) {
  if (!LISTS[t]) t = 'all';
  if (t !== S.tab || !keep) {
    S.tab = t;
    S.cur = 0;
    buildRail();
  }
  if (!S.open) history.replaceState(null, '', t === 'all' ? location.pathname : `#${t}`);
}

/* ── the player: a tape playing is its project page ── */
let playT0 = 0;
function play(view) {
  S.open = view;
  const p = $('player'),
    body = $('p-body');
  let title, html;
  if (view === 'profile') ((title = 'Profile'), (html = cardHTML(ONE, 0)));
  else if (view === 'contact') {
    const i = CH.cv.items.findIndex((x) => x.contact);
    ((title = 'Contact'), (html = cardHTML('cv', Math.max(0, i))));
  } else {
    const { k, i, it } = view;
    title = plain(it.t);
    html = cardHTML(k, i);
    if (isSynth(k, it))
      html =
        `<a class="play-synth" href="${SYNTH}"><span class="tri" aria-hidden="true"></span><span>Play the synth<small>The whole cardboard synth, the way it started</small></span></a>` +
        html;
  }
  if (innerWidth < 760) html = html.replace(/<br class="dbr">/g, ' '); // desktop line breaks, not for a phone's narrow column
  body.innerHTML = html;
  $('p-t').textContent = title;
  const proj = typeof view === 'object';
  $('p-prev').hidden = $('p-next').hidden = !proj;
  p.classList.toggle('doc', !proj);
  $('p-scroll').scrollTop = 0;
  p.hidden = false;
  document.documentElement.classList.add('playing');
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('in')));
  playT0 = performance.now();
  $('p-stop').focus({ preventScroll: true });
}
function stop() {
  const p = $('player');
  if (p.hidden) return;
  S.open = null;
  p.classList.remove('in');
  document.documentElement.classList.remove('playing');
  setTimeout(() => (p.hidden = !S.open), reduce ? 0 : 420);
  $('p-body')
    .querySelectorAll('video')
    .forEach((v) => v.pause());
  $('rail').focus({ preventScroll: true });
}
const openCur = () => {
  const x = list()[S.cur];
  if (x) location.hash = `${x.k}/${x.i}`;
};
const close = () => {
  location.hash = S.tab === 'all' ? '' : S.tab;
  if (!location.hash) (history.replaceState(null, '', location.pathname), route());
};

$('p-stop').onclick = close;
$('p-prev').onclick = () => (go(S.cur - 1), openCur());
$('p-next').onclick = () => (go(S.cur + 1), openCur());

/* copy the email (Contact), enlarge a picture */
$('p-body').addEventListener('click', (e) => {
  const cp = e.target.closest('#cp');
  if (cp) {
    navigator.clipboard?.writeText(EMAIL).then(() => {
      const s = cp.querySelector('span');
      if (s) ((s.textContent = 'Copied'), setTimeout(() => (s.textContent = 'Copy'), 1600));
    });
    return;
  }
  const pic = e.target.closest('.pic');
  if (pic) {
    $('lb-img').src = pic.dataset.src;
    $('lb-img').alt = pic.querySelector('img')?.alt || '';
    $('lb').hidden = false;
  }
});
$('lb').onclick = () => ($('lb').hidden = true);

/* ── routing: the hash says what's on screen ── */
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'profile' || h === 'contact') return play(h);
  const [k, i] = h.split('/');
  if (k && LISTS[k] && i === undefined) return (stop(), setTab(k, true));
  if (k && CH[k]?.items?.[+i]) {
    const L = LISTS[S.tab].findIndex((x) => x.k === k && x.i === +i);
    if (L < 0) setTab(LISTS[k] ? k : 'all', false);
    const n = list().findIndex((x) => x.k === k && x.i === +i);
    if (n >= 0) go(n);
    return play({ k, i: +i, it: CH[k].items[+i] });
  }
  stop();
}
addEventListener('hashchange', route);

/* ── input: keys, clicks, drags, wheel ── */
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('lb').hidden) return e.key === 'Escape' && ($('lb').hidden = true);
  if (S.open) {
    if (e.key === 'Escape') close();
    else if (typeof S.open === 'object' && e.key === 'ArrowRight' && !e.target.closest?.('input,textarea'))
      $('p-next').click();
    else if (typeof S.open === 'object' && e.key === 'ArrowLeft') $('p-prev').click();
    return;
  }
  if (e.key === 'ArrowRight') go(S.cur + 1);
  else if (e.key === 'ArrowLeft') go(S.cur - 1);
  else if (e.key === 'Enter' && !e.target.closest('a,button')) openCur();
  else if (/^[1-9]$/.test(e.key) && TABS[+e.key - 1]) setTab(TABS[+e.key - 1]);
  else return;
  e.preventDefault();
});

let drag = null;
$('deck').addEventListener('pointerdown', (e) => {
  if (e.target.closest('.nav,.caption')) return;
  drag = { x: e.clientX, y: e.clientY, moved: false };
});
addEventListener('pointerup', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  const t = e.target.closest?.('.tape');
  drag = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return go(S.cur + (dx < 0 ? 1 : -1));
  if (Math.abs(dx) < 8 && t) {
    const n = +t.dataset.n;
    n === S.cur ? openCur() : go(n);
  }
});
let wheelAcc = 0,
  wheelT = 0;
$('deck').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const now = performance.now();
    wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (now - wheelT > 320 && Math.abs(wheelAcc) > 50)
      (go(S.cur + Math.sign(wheelAcc)), (wheelAcc = 0), (wheelT = now));
  },
  { passive: false },
);
$('prev').onclick = () => go(S.cur - 1);
$('next').onclick = () => go(S.cur + 1);
$('home').onclick = () => {
  history.replaceState(null, '', location.pathname);
  stop();
  setTab('all');
};
addEventListener('resize', layout);

/* ── the screen: timecode, local time, black and white ── */
const t0 = performance.now(),
  clock = new Intl.DateTimeFormat('en-ZA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Africa/Johannesburg',
  });
$('yr').textContent = new Date().getFullYear();
setInterval(() => {
  if (document.hidden) return;
  const now = performance.now();
  $('tc').textContent = hms(now - t0);
  $('clock').textContent = clock.format(new Date());
  if (S.open) $('p-tc').textContent = hms(now - playT0);
}, 500);

const bw = (on) => {
  $('crt').classList.toggle('bw', on);
  $('bw').setAttribute('aria-pressed', on);
  $('bw').querySelector('span').textContent = on ? '[On]' : '[Off]';
  try {
    localStorage.setItem('vdc-bw', on ? '1' : '');
  } catch {
    /* private mode: the switch just doesn't remember */
  }
};
$('bw').onclick = () => bw(!$('crt').classList.contains('bw'));
try {
  if (localStorage.getItem('vdc-bw')) bw(true);
} catch {
  /* storage blocked: start in colour */
}
if (matchMedia('(pointer: coarse)').matches) $('hint').innerHTML = 'Swipe to browse · Tap the middle tape to play';

/* ── start: build, wait for the first covers (2 s at most), then lift the loader ── */
buildRail();
route();
const first = [...$('rail').querySelectorAll('img')].slice(0, 4);
let done = 0;
const tick = () => {
  const pc = Math.round((++done / (first.length || 1)) * 100);
  $('boot-n').textContent = Math.min(100, pc);
  $('boot-bar').style.width = `${Math.min(100, pc)}%`;
};
await Promise.race([
  Promise.all(
    first.map((im) => (im.complete ? (tick(), 0) : new Promise((r) => (im.onload = im.onerror = () => (tick(), r()))))),
  ),
  new Promise((r) => setTimeout(r, 2000)),
]);
$('boot-n').textContent = '100';
$('boot-bar').style.width = '100%';
setTimeout(() => $('boot').classList.add('gone'), reduce ? 0 : 250);
setTimeout(() => $('boot').remove(), 1200);

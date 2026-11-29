/**
 * Tape deck: the portfolio on an old screen. The home page is a row of VHS tapes (one per project); a tape opens into its
 * project page. Profile is a tape you can turn over, News Watch is the headlines. The cardboard synth (synth.html) is the last tape.
 * Content: src/content.js + /admin overrides (core/data.js). Routes: /  /profile  /news-watch  /work/<tape>  (netlify.toml rewrites).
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
/* News Watch: the awards first, then a headline for every tape (a new tape without one gets its title and summary) */
const NEWS = {
  'plug-our-potholes': 'Plug Our Potholes app lets neighbours report, vote on and fund their own road repairs',
  'fleet-receiving': 'Fleet Receiving tracks every touch point of a distribution centre offload',
  'a-journey-with-kal': 'A Journey With Kal shared by people around the world',
  'a-noobs-guide-to-building-a-pc': 'A Noob’s Guide to Building a PC teaches Grade 7s the parts of a computer',
  'imvelo-care': 'iMvelo Care gets an identity for its mobile spa and care for the elderly',
  'takkie-wash-squeaky-kleen': 'Takkie Wash and Squeaky Kleen rebranded for a new in-store partnership',
  'clover-festive-display': 'Clover’s festive Win-a-Car display lands in store: Way Better Shared',
  'pulse-hybrid-inverter': '',
  'saddler-repositioning': 'Saddler repositioned from white label to fashion accessory brand',
  'retro-grade': 'Retro Grade T-shirt range celebrates 50-plus years of gaming and esports',
  'jonsson-workwear-siyapusha': 'Siyapusha campaign strategy launches Jonsson’s The Kalahari’s footwear',
  'yoh-in-motion': '“Yoh!” animated frame by frame in comic halftone',
  'retro-grade-pixel-art': 'Experiment: Retro Grade characters placed pixel by pixel',
  'vr-17-portfolio-synth': 'Experiment: this portfolio as a playable 3D synth, built in cardboard',
};
const HEADLINES = [
  ...AWARDS.map((a) =>
    /loeries/i.test(a.what)
      ? 'Top 3 in Africa at the Loeries Student Portfolio Bootcamp'
      : /gold pack/i.test(a.what)
        ? 'Pulse Hybrid Inverter wins bronze at the SA Gold Pack Design Awards'
        : /parliament/i.test(a.what)
          ? 'Systems for SASSA and Home Affairs presented to the South African Parliament'
          : /prototype/i.test(a.what)
            ? 'A prototyped system reviewed for a government initiative'
            : `${a.what}: ${a.note}`,
  ),
  'A top 100 international entry at WorldStar Student',
  ...TAPES.map((t) =>
    t.slug in NEWS ? NEWS[t.slug] : `${plain(t.it.t)}: ${plain(t.it.sum || t.it.k || '').split(/[.:]/)[0]}`,
  ).filter(Boolean),
];

/* ── the picture: what's on screen ── */
const views = $('views');
const S = { route: null, pos: 0, target: 0, hover: false };

function linkTo(path, e) {
  if (e) e.preventDefault();
  if (path === location.pathname) return;
  cut(() => {
    history.pushState(null, '', path);
    route();
  });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || a.target || e.metaKey || e.ctrlKey || /\.html$|^\/portfolio/.test(a.getAttribute('href'))) return;
  linkTo(a.getAttribute('href'), e);
});
addEventListener('popstate', () => cut(route));

/* a channel change between pages: a flash of static */
function cut(then) {
  if (reduce || !S.route) return then();
  const c = $('cut');
  c.classList.remove('go');
  void c.offsetWidth;
  c.classList.add('go');
  setTimeout(then, 180);
}

function route() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  let r = 'home',
    t = null;
  if (p === '/profile') r = 'profile';
  else if (p === '/news-watch') r = 'news-watch';
  else if (p.startsWith('/work/')) ((t = tapeBy(p.slice(6))), (r = t ? 'work' : 'home'));
  S.route = r;
  document.documentElement.dataset.route = r;
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === r));
  document.title =
    (r === 'home' ? '' : r === 'work' ? plain(t.it.t) + ' · ' : r === 'profile' ? 'Profile · ' : 'News Watch · ') +
    'Vickhal Roopram · Home Video';
  views.scrollTop = 0;
  stopLoops();
  if (r === 'home') home();
  else if (r === 'work') work(t);
  else if (r === 'profile') profile();
  else news();
  ticks();
}

/* ── HOME: the row of tapes ── */
let shellURL = '';
function home() {
  shellURL ||= shell();
  views.innerHTML = `<section class="v home" aria-roledescription="carousel" aria-label="Projects">
    <p class="sr">Use the left and right arrow keys to move between tapes, and Enter to open the one in the middle.</p>
    <div class="rail" id="rail">${TAPES.map(
      (
        t,
      ) => `<a class="tape" href="/work/${t.slug}" draggable="false" data-n="${t.n}" aria-label="Open ${esc(plain(t.it.t))}, tape ${t.no}">
        <img class="shell" src="${shellURL}" alt="" draggable="false" />
        <span class="sleeve"><img alt="" draggable="false" data-tape="${t.n}" /></span>
      </a>`,
    ).join('')}</div>
    <div class="capt" id="cap" aria-live="polite"><p class="c-t"></p><p class="c-s"></p><p class="c-k"></p></div>
  </section>`;
  TAPES.forEach((t) => t.art && paintTape(t));
  S.target = Math.round(S.target);
  S.pos = S.target;
  loop(homeFrame);
  caption();
}
function paintTape(t) {
  views.querySelectorAll(`img[data-tape="${t.n}"]`).forEach((im) => (im.src = t.art));
}

function caption() {
  const t = TAPES[mod(Math.round(S.target), TAPES.length)],
    c = $('cap');
  if (!c || !t) return;
  c.children[0].textContent = plain(t.it.t);
  c.children[1].textContent = plain(t.it.sum || t.it.k || '');
  c.children[2].textContent = t.services.join(' • ');
}
const mod = (n, m) => ((n % m) + m) % m;

function homeFrame() {
  const rail = $('rail');
  if (!rail) return;
  S.pos = lerp(S.pos, S.target, reduce ? 1 : 0.11);
  if (Math.abs(S.pos - S.target) < 0.0005) S.pos = S.target;
  const vw = rail.clientWidth,
    vh = rail.clientHeight,
    L = TAPES.length;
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
  for (const el of rail.children) {
    let o = +el.dataset.n - S.pos;
    o = o - L * Math.round(o / L); // the row loops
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
function go(d) {
  S.target += d;
  caption();
}

/* home input: arrows, wheel, drag, click */
addEventListener('keydown', (e) => {
  if (S.route !== 'home' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
  else if (e.key === 'Enter') openMid();
  else return;
  e.preventDefault();
});
function openMid() {
  const t = TAPES[mod(Math.round(S.target), TAPES.length)];
  const el = $('rail')?.children[t.n];
  if (el) el.classList.add('out');
  setTimeout(() => linkTo(`/work/${t.slug}`), reduce ? 0 : 420);
}
let wheelAcc = 0,
  wheelT = 0;
views.addEventListener(
  'wheel',
  (e) => {
    if (S.route !== 'home') return;
    e.preventDefault();
    wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now();
    if (Math.abs(wheelAcc) > 40 && now - wheelT > 260) (go(Math.sign(wheelAcc)), (wheelAcc = 0), (wheelT = now));
  },
  { passive: false },
);
let drag = null;
views.addEventListener('pointerdown', (e) => {
  if (S.route !== 'home' || e.button) return;
  drag = { x: e.clientX, start: S.target, moved: 0 };
});
addEventListener('pointermove', (e) => {
  const c = $('cur');
  document.documentElement.classList.add('moved');
  c.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  if (!drag) return;
  const dx = e.clientX - drag.x,
    w = $('rail')?.style.getPropertyValue('--tw');
  drag.moved = Math.max(drag.moved, Math.abs(dx));
  S.target = drag.start - dx / (parseFloat(w) || 300);
});
addEventListener('pointercancel', () => (drag = null));
addEventListener('pointerup', () => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  S.target = Math.round(S.target);
  caption();
  if (moved > 6) {
    const block = (e) => (e.preventDefault(), e.stopPropagation());
    addEventListener('click', block, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', block, { capture: true }), 60);
  }
});
views.addEventListener('click', (e) => {
  const a = e.target.closest('.tape');
  if (!a || S.route !== 'home') return;
  e.preventDefault();
  e.stopPropagation();
  const n = +a.dataset.n,
    L = TAPES.length;
  let o = n - mod(Math.round(S.target), L);
  o = o - L * Math.round(o / L);
  if (o === 0) openMid();
  else go(o);
});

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
      intro = plain(el.innerHTML);
      continue;
    }
    if (!cur) ((cur = { head: '', body: [] }), out.push(cur));
    if (el.tagName === 'P') cur.body.push(`<p class="mono">${esc(plain(el.innerHTML))}</p>`);
    else if (/\b(fig|vid|ill)-\d/.test(el.className)) cur.body.push(media(el));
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
    <h1 class="serif">${esc(plain(it.sum || it.t))}</h1>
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
    v.play().catch(() => {});
  });
}

/* ── PROFILE: the tape you can turn over, with the credits rolling behind it ── */
let profileArt = null;
async function profileTape() {
  if (profileArt) return profileArt;
  const name = 'Vickhal Roopram';
  const [front, rear] = await Promise.all([
    sleeve({ src: 'assets/img/vick.jpg', title: name, no: 'Since age 12', acc: '#d71920', big: 'VICK', seed: 'vick' }),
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
  const col = (h, rows, side) =>
    `<div class="col ${side}"><p class="lbl">[${h}]</p>${rows.map((r) => `<p class="row">${r}</p>`).join('')}</div>`;
  const pair = (a, b) => `<div class="pair">${a}${b}</div>`;
  return `<div class="blk">
    <p class="serif intro">I'm Vick, a UX/UI, illustration and motion designer from South Africa, making things since I was 12.</p>
    ${pair(
      col(
        'Brands',
        BRANDS.map((b) => esc(b)),
        'l',
      ),
      col(
        'Achievements',
        ACHIEVEMENTS.map((a) => esc(a)),
        'r',
      ),
    )}
    ${pair(
      col(
        'History',
        HISTORY.map((h) => `${esc(h.what)} <i>--</i> ${esc(h.when.replace(/now/i, 'present'))}`),
        'l',
      ),
      col(
        'Socials',
        SOCIALS.map(
          ([n, u]) =>
            `<a href="${u}"${u.startsWith('mailto') ? '' : ' target="_blank" rel="noopener"'}>${esc(n)}[↗]</a>`,
        ),
        'r',
      ),
    )}
  </div>`;
}
function profile() {
  views.innerHTML = `<section class="v drum-v profile">
    <div class="drum" id="drum"><div class="roll" id="roll">${drumBlock().repeat(3)}</div></div>
    <div class="box-wrap"><div class="box" id="box" role="img" aria-label="A VHS tape of Vickhal Roopram. Drag to turn it over.">
      <i class="f front"></i><i class="f rear"></i><i class="f side l"><b>Vick · Home Video</b></i><i class="f side r"><b>Vick · Home Video</b></i><i class="f cap t"></i><i class="f cap b"></i>
    </div></div>
  </section>`;
  profileTape().then((a) => {
    const f = views.querySelector('.front'),
      r = views.querySelector('.rear');
    if (f) f.style.backgroundImage = `url(${a.front})`;
    if (r) r.style.backgroundImage = `url(${a.rear})`;
  });
  drum();
  spin();
}

/* ── NEWS WATCH: the headlines, rolling ── */
function news() {
  views.innerHTML = `<section class="v drum-v news">
    <h1 class="sr">News Watch</h1>
    <div class="drum" id="drum"><div class="roll" id="roll">${`<div class="blk">${HEADLINES.map((h) => `<p class="row hl-row">${esc(h)} •</p>`).join('')}</div>`.repeat(4)}</div></div>
  </section>`;
  drum();
}

/* the rolling drum: rows bend away over a cylinder as they leave the middle; scrolling loops forever */
let drumY = 0,
  drumV = 0;
function drum() {
  const roll = $('roll'),
    first = roll?.firstElementChild;
  if (!roll) return;
  drumY = 0;
  drumV = reduce ? 0 : 0.35;
  const rows = [...roll.querySelectorAll('.intro, .lbl, .row')];
  const tops = () => rows.map((r) => r.offsetTop + r.offsetHeight / 2);
  let T = tops(),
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
  const ro = new ResizeObserver(() => ((T = tops()), (blockH = first.offsetHeight)));
  ro.observe(roll);
  cleanups.push(() => {
    views.removeEventListener('wheel', onWheel);
    views.removeEventListener('touchstart', ts);
    views.removeEventListener('touchmove', tm);
    ro.disconnect();
  });
  loop(() => {
    const H = $('drum').clientHeight,
      R = H * 0.62;
    drumY += drumV;
    drumV = lerp(drumV, reduce ? 0 : 0.35, 0.04);
    drumY = mod(drumY, blockH);
    const off = blockH + drumY - H / 2;
    roll.style.transform = `translate3d(0, ${-off}px, 0)`;
    rows.forEach((r, i) => {
      const y = T[i] - off - H / 2,
        a = clamp(y / R, -1.45, 1.45);
      r.style.transform = `translate3d(0, ${R * Math.sin(a) - y}px, ${R * (Math.cos(a) - 1)}px) rotateX(${(-a * 180) / Math.PI}deg)`;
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
      else if (!reduce) ry = -18 + Math.sin((now - t0) / 1800) * 22;
    }
    const tilt = reduce ? 0 : Math.sin((now - t0) / 2300) * 4;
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

/* ── the screen's furniture: timecode, clock, source, B&W, progress ticks, the bulge of the glass ── */
const t0 = (() => {
  try {
    const s = +sessionStorage.getItem('vdc-t0');
    if (s) return s;
    sessionStorage.setItem('vdc-t0', String(Date.now()));
  } catch {
    /* no storage: the timecode starts now */
  }
  return Date.now();
})();
const clock = new Intl.DateTimeFormat('en-ZA', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Africa/Johannesburg',
});
$('yr').textContent = new Date().getFullYear();
function tick() {
  const s = Math.floor((Date.now() - t0) / 1000);
  $('tc').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  $('clock').textContent = clock.format(new Date());
}
tick();
setInterval(tick, 1000);

$('src').textContent = `Source: ${(() => {
  const u = navigator.userAgent;
  if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone/.test(u)) return 'iPhone';
  if (/Android/.test(u)) return 'Android';
  if (/Macintosh/.test(u)) {
    const w = Math.max(screen.width, screen.height);
    return w >= 1700 ? 'MacBook 16″' : w >= 1500 ? 'MacBook 14″' : w >= 1400 ? 'MacBook 13″' : 'Mac';
  }
  if (/Windows/.test(u)) return 'Windows PC';
  if (/CrOS/.test(u)) return 'Chromebook';
  return 'Screen';
})()}`;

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

/* the glass bulges: a displacement map pushes the picture out towards the edges, like a curved tube */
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
        id.data[i] = 128 + nx * (ny * ny * 0.7 + nx * nx * 0.3) * 127; // pull the picture in towards the edges: the middle swells
        id.data[i + 1] = 128 + ny * (nx * nx * 0.7 + ny * ny * 0.3) * 127;
        id.data[i + 2] = 128;
        id.data[i + 3] = 255;
      }
    g.putImageData(id, 0, 0);
    m.setAttribute('href', c.toDataURL());
    for (const el of [m, $('bulge')]) (el.setAttribute('width', r.width), el.setAttribute('height', r.height));
    $('bulge-d').setAttribute('scale', String(Math.min(r.width, r.height) * 0.06));
  };
  size();
  let t;
  addEventListener('resize', () => (clearTimeout(t), (t = setTimeout(size, 150))));
  pic.classList.add('bulged');
}

/* ── start: paint the tapes while the loader counts, then show the page ── */
async function boot() {
  const bt = $('boot-ticks'),
    N = 90;
  bt.innerHTML = '<i></i>'.repeat(N);
  let done = 0;
  const total = TAPES.length + 1;
  const step = () => {
    done++;
    const p = Math.min(1, done / total);
    $('boot-n').textContent = Math.round(p * 100);
    [...bt.children].forEach((t, i) => t.classList.toggle('on', i < p * N));
  };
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
  $('boot').classList.add('gone');
  setTimeout(() => $('boot').remove(), 900);
}
boot();

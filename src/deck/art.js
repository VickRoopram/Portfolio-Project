/**
 * Tape art, painted once on a canvas per tape: the VHS sleeve (front), the cassette that peeks out of it, and the back of the
 * Profile tape. Built from each project's own cover image; nothing here is copied from another site.
 */
const W = 600,
  H = 900;
export const SERIF = '"Instrument Serif", "Times New Roman", Times, serif';
export const MONO = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';

const img = (src) =>
  new Promise((r) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
const logo = img('assets/ui/logo-on-dark.svg');

/* a seeded random, so a tape's wear is the same on every visit */
function rng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/* the tape's colour: the project's accent if it has one, else the most vivid colour in its cover */
function accentOf(im, fallback = '#f3e8a6') {
  if (!im) return fallback;
  const c = document.createElement('canvas'),
    g = c.getContext('2d', { willReadFrequently: true });
  c.width = c.height = 24;
  g.drawImage(im, 0, 0, 24, 24);
  const d = g.getImageData(0, 0, 24, 24).data;
  let best = 0,
    hue = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255,
      gg = d[i + 1] / 255,
      b = d[i + 2] / 255,
      mx = Math.max(r, gg, b),
      mn = Math.min(r, gg, b),
      s = mx - mn;
    if (s * mx > best) {
      best = s * mx;
      hue = s === 0 ? 0 : mx === r ? ((gg - b) / s) % 6 : mx === gg ? (b - r) / s + 2 : (r - gg) / s + 4;
    }
  }
  if (best < 0.12) return fallback; // a grey cover gets the site's yellow
  return `hsl(${Math.round(((hue * 60) % 360) + 360) % 360} 78% 52%)`;
}

function cover(g, im, x, y, w, h) {
  if (!im) return;
  const s = Math.max(w / im.width, h / im.height),
    iw = im.width * s,
    ih = im.height * s;
  g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

/* a line of type stretched or squashed to fill a width exactly */
function fit(g, text, x, y, w, size, mode = 'fill') {
  g.font = `400 ${size}px ${SERIF}`;
  const m = g.measureText(text).width || 1;
  g.save();
  g.translate(x, y);
  g.scale(w / m, 1);
  if (mode === 'fill') g.fillText(text, 0, 0);
  else g.strokeText(text, 0, 0);
  g.restore();
}

/* worn card: chipped white edges, scratches, grain */
function wear(g, R, w = W, h = H) {
  g.save();
  g.fillStyle = 'rgba(232,228,218,.92)';
  for (let n = 0; n < 1500; n++) {
    const side = (R() * 4) | 0,
      depth = Math.pow(R(), 4) * 34,
      t = R();
    const x = side === 0 ? depth : side === 1 ? w - depth : t * w,
      y = side === 2 ? depth : side === 3 ? h - depth : t * h,
      s = 0.8 + R() * (depth < 5 ? 4.5 : 2);
    g.beginPath();
    g.ellipse(x, y, s, s * (0.4 + R()), R() * 3, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(240,236,226,.32)';
  for (let n = 0; n < 16; n++) {
    g.lineWidth = 0.6 + R() * 1.4;
    g.beginPath();
    const x = R() * w,
      y = R() * h;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (R() - 0.5) * 300, y + (R() - 0.5) * 300, x + (R() - 0.5) * 520, y + (R() - 0.5) * 520);
    g.stroke();
  }
  const id = g.getImageData(0, 0, w, h),
    d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (R() - 0.5) * 16;
    d[i] += v;
    d[i + 1] += v;
    d[i + 2] += v;
  }
  g.putImageData(id, 0, 0);
  g.restore();
}

function badge(g, x, y, acc) {
  g.save();
  g.strokeStyle = acc;
  g.fillStyle = acc;
  g.lineWidth = 3;
  g.strokeRect(x, y, 70, 38);
  g.font = `600 26px ${MONO}`;
  g.textBaseline = 'middle';
  g.fillText('VHS', x + 10, y + 21);
  g.restore();
}
async function mark(g, x, y, w, acc) {
  const L = await logo;
  if (!L) return;
  const t = document.createElement('canvas');
  t.width = w;
  t.height = Math.round((w * 101) / 290);
  const tg = t.getContext('2d');
  tg.drawImage(L, 0, 0, t.width, t.height);
  tg.globalCompositeOperation = 'source-in';
  tg.fillStyle = acc;
  tg.fillRect(0, 0, t.width, t.height);
  g.drawImage(t, x, y);
}

/* the tape's name: one word, the same typeface on every tape (Instrument Serif, capitals), never stretched or squashed.
   It's as big as it can be up to `max`, and shrinks evenly to fit the width */
function nameplate(g, text, x, y, w, max, color, align = 'left') {
  const t = String(text).toUpperCase();
  g.save();
  g.font = `400 ${max}px ${SERIF}`;
  const m = g.measureText(t).width || 1,
    size = Math.min(max, (max * w) / m);
  g.font = `400 ${size}px ${SERIF}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(t, align === 'center' ? x + w / 2 : x, y);
  g.restore();
}

/* a cover cropped into a box, with optional filter and a colour wash in the tape's colour */
function framed(g, im, x, y, w, h, { filter = 'none', wash = 0, acc, shade = 0 } = {}) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.filter = filter;
  cover(g, im, x, y, w, h);
  g.filter = 'none';
  if (wash) {
    g.globalCompositeOperation = 'color';
    g.globalAlpha = wash;
    g.fillStyle = acc;
    g.fillRect(x, y, w, h);
  }
  if (shade) {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 1;
    const sh = g.createLinearGradient(0, y, 0, y + h);
    sh.addColorStop(0, `rgba(40,34,30,${shade})`);
    sh.addColorStop(0.5, '#fff');
    sh.addColorStop(1, `rgba(30,26,22,${shade})`);
    g.fillStyle = sh;
    g.fillRect(x, y, w, h);
  }
  g.restore();
}

/* light grain only, for the clean tapes */
function grain(g, R, amt = 7) {
  const id = g.getImageData(0, 0, W, H),
    d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (R() - 0.5) * amt;
    d[i] += v;
    d[i + 1] += v;
    d[i + 2] += v;
  }
  g.putImageData(id, 0, 0);
}

/* a strip of masking tape */
function strip(g, x, y, w, h, a, R) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = 'rgba(226,214,178,.82)';
  g.beginPath();
  g.moveTo(-w / 2, -h / 2);
  for (let i = 0; i <= 6; i++) g.lineTo(-w / 2 + (w * i) / 6, -h / 2 + (R() - 0.5) * 3);
  for (let i = 0; i <= 5; i++) g.lineTo(w / 2 + (R() - 0.5) * 6, -h / 2 + (h * i) / 5);
  for (let i = 6; i >= 0; i--) g.lineTo(-w / 2 + (w * i) / 6, h / 2 + (R() - 0.5) * 3);
  for (let i = 5; i >= 0; i--) g.lineTo(-w / 2 + (R() - 0.5) * 6, -h / 2 + (h * i) / 5);
  g.fill();
  g.restore();
}

function label(g, text, x, y, color, align = 'left', size = 20, weight = 500) {
  g.save();
  g.font = `${weight} ${size}px ${MONO}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
  g.restore();
}

/* the looks a tape can have. Rough and clean take turns along the row, so no two neighbours look alike.
   Every look puts the name in the same place on the page's grid: a band near the foot */
export const LOOKS = ['worn', 'clean', 'rental', 'block', 'taped', 'stripe'];

const PAINT = {
  /* rough: the original dark card, the cover in a ruled frame, chipped edges */
  async worn(g, { im, name, no, acc, R }) {
    g.fillStyle = '#100e0d';
    g.fillRect(0, 0, W, H);
    await mark(g, 210, 34, 64, acc);
    g.fillStyle = acc;
    g.font = `400 34px ${SERIF}`;
    g.fillText('Home Video', 282, 62);
    g.fillRect(40, 88, W - 80, 2);
    framed(g, im, 62, 120, W - 124, 470, { filter: 'contrast(1.05) saturate(.85)', wash: 0.42, acc, shade: 1 });
    g.strokeStyle = acc;
    g.lineWidth = 3;
    g.strokeRect(48, 106, W - 96, 498);
    nameplate(g, name, 48, 768, W - 96, 190, acc);
    badge(g, 40, H - 76, acc);
    label(g, no, W / 2, H - 50, acc, 'center');
    await mark(g, W - 140, H - 78, 100, acc);
    wear(g, R);
  },
  /* clean: a cream card, the cover printed edge to edge, black type */
  async clean(g, { im, name, no, acc, R }) {
    g.fillStyle = '#efe9dc';
    g.fillRect(0, 0, W, H);
    framed(g, im, 0, 0, W, 560, { filter: 'contrast(1.04)' });
    g.fillStyle = acc;
    g.fillRect(40, 596, 34, 10);
    label(g, 'HOME VIDEO', 86, 607, '#151311', 'left', 18, 600);
    label(g, no, W - 40, 607, '#151311', 'right', 18);
    nameplate(g, name, 40, 768, W - 80, 190, '#151311');
    g.fillStyle = '#151311';
    g.fillRect(40, H - 92, W - 80, 2);
    label(g, 'VHS · PAL · HI-FI STEREO', 40, H - 50, '#151311', 'left', 16);
    await mark(g, W - 140, H - 76, 100, '#151311');
    grain(g, R, 6);
  },
  /* rough: a rental-shop box, faded, with a sticker and old tape marks */
  async rental(g, { im, name, no, acc, R }) {
    g.fillStyle = '#d9d2c3';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#16130f';
    g.fillRect(0, 0, W, 96);
    label(g, 'HOME VIDEO', 40, 60, '#efe9dc', 'left', 24, 600);
    label(g, no, W - 40, 60, acc, 'right', 22, 600);
    framed(g, im, 40, 120, W - 80, 470, { filter: 'grayscale(1) contrast(1.35) brightness(.95)', wash: 0.55, acc });
    g.fillStyle = acc;
    g.fillRect(40, 590, W - 80, 14);
    nameplate(g, name, 40, 768, W - 80, 190, '#16130f');
    label(g, 'VHS', 40, H - 46, '#16130f', 'left', 26, 600);
    await mark(g, W - 140, H - 78, 100, '#16130f');
    // the shop's sticker
    g.save();
    g.translate(150, 170);
    g.rotate(-0.22);
    g.fillStyle = '#e8562a';
    g.beginPath();
    g.ellipse(0, 0, 92, 54, 0, 0, 7);
    g.fill();
    g.fillStyle = '#fff6e6';
    g.font = `700 20px ${MONO}`;
    g.textAlign = 'center';
    g.fillText('BE KIND', 0, -4);
    g.fillText('REWIND', 0, 20);
    g.restore();
    // old tape marks and a fade
    g.fillStyle = 'rgba(190,170,120,.35)';
    g.fillRect(W - 150, -6, 130, 40);
    g.fillRect(-10, H - 230, 60, 120);
    g.fillStyle = 'rgba(255,248,230,.12)';
    g.fillRect(0, 0, W, H);
    wear(g, R);
  },
  /* clean: the whole box in the tape's colour, the cover in a round-cornered window */
  async block(g, { im, name, no, acc, R }) {
    g.fillStyle = acc;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.08)';
    g.fillRect(0, 0, W, H);
    label(g, 'HOME VIDEO', 40, 64, '#111', 'left', 18, 600);
    label(g, no, W - 40, 64, '#111', 'right', 18);
    g.save();
    g.beginPath();
    g.roundRect(40, 92, W - 80, 500, 26);
    g.clip();
    cover(g, im, 40, 92, W - 80, 500);
    g.restore();
    nameplate(g, name, 40, 768, W - 80, 190, '#111');
    g.strokeStyle = '#111';
    g.lineWidth = 2;
    g.strokeRect(18, 18, W - 36, H - 36);
    label(g, 'VHS · PAL', 40, H - 50, '#111', 'left', 16);
    await mark(g, W - 140, H - 76, 100, '#111');
    grain(g, R, 5);
  },
  /* rough: the cover printed over the whole box, a paper label taped across it */
  async taped(g, { im, name, no, acc, R }) {
    g.fillStyle = '#0d0c0b';
    g.fillRect(0, 0, W, H);
    g.save();
    g.filter = 'contrast(1.2) saturate(.7) brightness(.62)';
    cover(g, im, 0, 0, W, H);
    g.restore();
    // halftone dots, as if printed cheaply
    g.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < H; y += 9) for (let x = (y / 9) % 2 ? 4 : 0; x < W; x += 9) g.fillRect(x, y, 3, 3);
    label(g, 'HOME VIDEO', 40, 64, '#efe9dc', 'left', 20, 600);
    label(g, no, W - 40, 64, acc, 'right', 20, 600);
    // the label
    g.save();
    g.translate(W / 2, 700);
    g.rotate(-0.035);
    g.fillStyle = '#ece5d3';
    g.fillRect(-262, -110, 524, 170);
    g.fillStyle = acc;
    g.fillRect(-262, 46, 524, 14);
    nameplate(g, name, -238, 22, 476, 150, '#16130f');
    g.restore();
    strip(g, 70, 600, 120, 34, -0.6, R);
    strip(g, W - 70, 780, 120, 34, -0.5, R);
    badge(g, 40, H - 76, '#efe9dc');
    await mark(g, W - 140, H - 78, 100, '#efe9dc');
    wear(g, R);
  },
  /* clean: a dark box with stripes in the tape's colour, the cover in a square */
  async stripe(g, { im, name, no, acc, R }) {
    g.fillStyle = '#0f1115';
    g.fillRect(0, 0, W, H);
    label(g, 'HOME VIDEO', 40, 64, '#f2efe8', 'left', 18, 600);
    label(g, no, W - 40, 64, '#f2efe8', 'right', 18);
    framed(g, im, 40, 92, W - 80, 480, { filter: 'contrast(1.05)' });
    [0.95, 0.7, 0.45].forEach((a, i) => {
      g.globalAlpha = a;
      g.fillStyle = acc;
      g.fillRect(0, 594 + i * 16, W, 9);
    });
    g.globalAlpha = 1;
    nameplate(g, name, 40, 790, W - 80, 170, '#f2efe8');
    label(g, 'VHS · PAL · HI-FI STEREO', 40, H - 46, 'rgba(242,239,232,.7)', 'left', 15);
    await mark(g, W - 140, H - 74, 100, acc);
    grain(g, R, 6);
  },
};

/* the front of a tape's sleeve. `name` is the one word on the box; `look` is one of LOOKS */
export async function sleeve({ src, title, name, no, acc, sticker, seed, big, look = 'worn' }) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    R = rng(seed || title),
    im = await img(src);
  acc = acc || accentOf(im);

  if (big) {
    // a portrait tape (Profile): the photo fills the sleeve, a big name sits across it
    g.fillStyle = '#100e0d';
    g.fillRect(0, 0, W, H);
    await mark(g, 210, 34, 64, acc);
    g.fillStyle = acc;
    g.font = `400 34px ${SERIF}`;
    g.textAlign = 'left';
    g.fillText('Home Video', 282, 62);
    g.fillRect(40, 88, W - 80, 2);
    g.save();
    g.filter = 'grayscale(1) contrast(1.15) brightness(.82)';
    cover(g, im, 40, 98, W - 80, H - 200);
    g.restore();
    g.fillStyle = acc;
    g.globalAlpha = 0.9;
    fit(g, big, 52, 420, W - 104, 300);
    g.globalAlpha = 1;
    badge(g, 40, H - 76, acc);
    label(g, no, W / 2, H - 50, acc, 'center');
    await mark(g, W - 140, H - 78, 100, acc);
    wear(g, R);
  } else await (PAINT[look] || PAINT.worn)(g, { im, name: name || String(title).split(/\s+/)[0], no, acc, R });

  if (sticker) {
    g.save();
    g.translate(W - 150, 140);
    g.rotate(0.18);
    g.fillStyle = '#f2d13c';
    g.fillRect(-90, -24, 200, 48);
    g.fillStyle = '#111';
    g.font = `600 22px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(sticker, 10, 2);
    g.restore();
  }
  return { url: c.toDataURL('image/jpeg', 0.86), acc };
}

/* the top of the cassette that peeks out of the sleeve */
export function shell() {
  const c = document.createElement('canvas'),
    w = 600,
    h = 170;
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const rr = (x, y, ww, hh, r) => {
    g.beginPath();
    g.roundRect(x, y, ww, hh, r);
  };
  const body = g.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, '#3a3a3a');
  body.addColorStop(0.25, '#232323');
  body.addColorStop(1, '#121212');
  rr(0, 0, w, h + 20, 14);
  g.fillStyle = body;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)';
  g.lineWidth = 2;
  g.stroke();
  // ribbed grips each side
  g.fillStyle = 'rgba(0,0,0,.55)';
  for (let i = 0; i < 9; i++) {
    g.fillRect(40 + i * 12, 26, 5, 110);
    g.fillRect(w - 145 + i * 12, 26, 5, 110);
  }
  // the window
  rr(190, 18, 220, 96, 18);
  const win = g.createLinearGradient(0, 18, 0, 114);
  win.addColorStop(0, '#6b6b6b');
  win.addColorStop(0.5, '#3c3c3c');
  win.addColorStop(1, '#1d1d1d');
  g.fillStyle = win;
  g.fill();
  g.strokeStyle = '#0a0a0a';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.18)';
  rr(204, 26, 192, 22, 10);
  g.fill();
  // screws
  for (const x of [22, w - 22]) {
    g.beginPath();
    g.arc(x, 30, 9, 0, 7);
    g.fillStyle = '#0d0d0d';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.2)';
    g.stroke();
  }
  return c.toDataURL('image/png');
}

/* the back of the Profile tape: the credits */
export async function back({ name, blocks, foot, seed }) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    R = rng(seed);
  g.fillStyle = '#111';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#e9e4da';
  g.textAlign = 'center';
  g.font = `400 30px ${SERIF}`;
  g.fillText('Home Video', W / 2, 70);
  g.font = `italic 400 64px ${SERIF}`;
  g.fillText('Now Playing', W / 2, 150);
  g.font = `400 22px ${SERIF}`;
  g.fillText(name, W / 2, 186);
  let y = 250;
  const wrap = (text, size, lh, max = W - 120) => {
    g.font = `500 ${size}px ${MONO}`;
    let line = '';
    for (const w of text.split(' ')) {
      if (g.measureText(line + w).width > max && line) {
        g.fillText(line.trim(), W / 2, y);
        y += lh;
        line = '';
      }
      line += w + ' ';
    }
    if (line.trim()) (g.fillText(line.trim(), W / 2, y), (y += lh));
  };
  for (const [h, text] of blocks) {
    g.font = `400 34px ${SERIF}`;
    g.fillText(h, W / 2, y);
    y += 34;
    wrap(text, 15, 21);
    y += 26;
  }
  g.fillStyle = '#f3e8a6';
  g.fillRect(60, y, W - 120, 46);
  g.fillStyle = '#111';
  g.font = `600 17px ${MONO}`;
  g.fillText('OPEN TO A JOB, A PROJECT OR A CHAT', W / 2, y + 29);
  y += 86;
  g.fillStyle = 'rgba(233,228,218,.7)';
  wrap(foot, 11, 16, W - 100);
  // barcode and format marks
  g.fillStyle = '#e9e4da';
  for (let x = 60, n = 0; n < 46; n++) {
    const bw = 1 + ((R() * 4) | 0);
    if (n % 2 === 0) g.fillRect(x, H - 120, bw, 64);
    x += bw + 1;
  }
  g.font = `500 13px ${MONO}`;
  g.textAlign = 'left';
  g.fillText('COLOUR   HI-FI STEREO   PAL', 300, H - 70);
  wear(g, R);
  return c.toDataURL('image/jpeg', 0.86);
}

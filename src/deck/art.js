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

/* the front of a tape's sleeve */
export async function sleeve({ src, title, no, acc, sticker, seed, big }) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    R = rng(seed || title),
    im = await img(src);
  acc = acc || accentOf(im);
  g.fillStyle = '#100e0d';
  g.fillRect(0, 0, W, H);

  // header: the logo and the label line
  await mark(g, 210, 34, 64, acc);
  g.fillStyle = acc;
  g.font = `400 34px ${SERIF}`;
  g.textAlign = 'left';
  g.fillText('Home Video', 282, 62);
  g.fillRect(40, 88, W - 80, 2);

  if (big) {
    // a portrait tape (Profile): the photo fills the sleeve, a big name sits across it
    g.save();
    g.filter = 'grayscale(1) contrast(1.15) brightness(.82)';
    cover(g, im, 40, 98, W - 80, H - 200);
    g.restore();
    g.fillStyle = acc;
    g.globalAlpha = 0.9;
    fit(g, big, 52, 420, W - 104, 300);
    g.globalAlpha = 1;
  } else {
    // a project tape: the cover in a ruled frame, tinted to the tape's colour, then the title
    const fx = 62,
      fy = 120,
      fw = W - 124,
      fh = 430;
    g.save();
    g.beginPath();
    g.rect(fx, fy, fw, fh);
    g.clip();
    g.filter = 'contrast(1.05) saturate(.85)';
    cover(g, im, fx, fy, fw, fh);
    g.filter = 'none';
    g.globalCompositeOperation = 'color';
    g.globalAlpha = 0.42;
    g.fillStyle = acc;
    g.fillRect(fx, fy, fw, fh);
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 1;
    const sh = g.createLinearGradient(0, fy, 0, fy + fh);
    sh.addColorStop(0, 'rgba(60,50,45,1)');
    sh.addColorStop(0.5, '#fff');
    sh.addColorStop(1, 'rgba(40,34,30,1)');
    g.fillStyle = sh;
    g.fillRect(fx, fy, fw, fh);
    g.restore();
    g.strokeStyle = acc;
    g.lineWidth = 3;
    g.strokeRect(fx - 14, fy - 14, fw + 28, fh + 28);

    // title: up to three lines, filled, with the last line in outline
    const words = String(title).toUpperCase().replace(/[“”"]/g, '').split(/\s+/);
    const lines = [];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if (last && (last + ' ' + w).length <= 11) lines[lines.length - 1] = last + ' ' + w;
      else lines.push(w);
    }
    while (lines.length > 3) lines.splice(lines.length - 2, 2, lines[lines.length - 2] + ' ' + lines[lines.length - 1]);
    const lh = lines.length === 1 ? 150 : lines.length === 2 ? 116 : 84,
      top = 600 + (lines.length === 1 ? 150 : lines.length === 2 ? 106 : 74);
    g.fillStyle = acc;
    g.strokeStyle = acc;
    g.lineWidth = 2.2;
    lines.forEach((l, n) => {
      const outline = n === lines.length - 1 && lines.length > 1;
      fit(g, l, 48, top + n * lh * 0.94, W - 96, lh * 1.08, outline ? 'stroke' : 'fill');
    });
  }

  // foot: format badge, tape number, logo mark
  badge(g, 40, H - 76, acc);
  g.fillStyle = acc;
  g.font = `500 20px ${MONO}`;
  g.textAlign = 'center';
  g.fillText(no, W / 2, H - 50);
  g.textAlign = 'left';
  await mark(g, W - 140, H - 78, 100, acc);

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
  wear(g, R);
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

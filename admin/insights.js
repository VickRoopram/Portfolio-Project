/**
 * /admin → ⋯ → Messages and Visits (the site admin only; the Claude artifact admin can't reach them).
 *   Messages: what people sent through the Contact form (/api/inbox). Reply by email, mark read, delete.
 *   Visits:   anonymous counts from the tape deck (/api/stats): visits, pages, tapes opened and looked at, where clicks land.
 */
import { esc } from './app.js';

const when = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const top = (o = {}, n = 8) =>
  Object.entries(o)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);

/* ── Messages ── */
export async function messages(ui, api) {
  let list;
  try {
    list = (await api('/api/inbox')).messages;
  } catch (e) {
    return ui.toast(e.message);
  }
  const unread = list.filter((m) => !m.read).length;
  const body = list.length
    ? `<p class="ins-sub">${list.length} message${list.length === 1 ? '' : 's'}${unread ? `, ${unread} new` : ''}. Newest first.</p>
      <div class="ins-list">${list
        .map(
          (m) => `<article class="msg${m.read ? '' : ' new'}" data-k="${esc(m.key)}">
        <header><b>${esc(m.name)}</b><span class="pill">${esc(m.about)}</span><time>${esc(when(m.at))}</time></header>
        <a class="mail" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + m.about)}">${esc(m.email)}</a>
        <p class="txt">${esc(m.message)}</p>
        <div class="btns"><a class="btn sm primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + m.about)}">Reply</a>
          <button class="btn sm ghost" data-a="read">${m.read ? 'Mark unread' : 'Mark read'}</button>
          <button class="btn sm ghost" data-a="del">Delete</button></div>
      </article>`,
        )
        .join('')}</div>`
    : '<p>No messages yet. When someone sends the Contact form, it shows up here.</p>';
  await ui.ask('Messages', body, 'Done', {
    cancel: '',
    onOpen: (d) => {
      d.classList.add('wide');
      d.querySelector('.ins-list')?.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]'),
          card = e.target.closest('.msg');
        if (!b || !card) return;
        const key = card.dataset.k,
          m = list.find((x) => x.key === key);
        b.disabled = true;
        try {
          if (b.dataset.a === 'read') {
            m.read = !m.read;
            await api('/api/inbox', { method: 'PATCH', body: JSON.stringify({ key, read: m.read }) });
            card.classList.toggle('new', !m.read);
            b.textContent = m.read ? 'Mark unread' : 'Mark read';
          } else if (b.dataset.a === 'del') {
            if (b.textContent !== 'Delete for good?') {
              b.textContent = 'Delete for good?';
              b.classList.add('danger');
              return;
            }
            await api('/api/inbox', { method: 'DELETE', body: JSON.stringify({ key }) });
            card.remove();
          }
        } catch (err) {
          ui.toast(err.message);
        } finally {
          b.disabled = false;
        }
      });
    },
  });
}

/* ── Visits ── */
function heat(cells = {}) {
  const max = Math.max(1, ...Object.values(cells));
  let g = '';
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 10; x++) {
      const v = cells[`${x},${y}`] || 0;
      g += `<i style="--a:${(v / max).toFixed(2)}" title="${v} click${v === 1 ? '' : 's'}"></i>`;
    }
  return `<div class="heat" aria-label="Where clicks land on this page, as a 10 by 10 grid of the window">${g}</div>`;
}
const rows = (pairs, fmt = (v) => v) =>
  pairs.length
    ? `<table class="ins-t">${pairs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(fmt(v)))}</td></tr>`).join('')}</table>`
    : '<p class="ins-sub">Nothing yet.</p>';

export async function visits(ui, api, days = 30) {
  let s;
  try {
    s = await api(`/api/stats?days=${days}`);
  } catch (e) {
    return ui.toast(e.message);
  }
  const t = s.total,
    maxDay = Math.max(1, ...s.days.map((d) => d.visits));
  const pages = Object.keys(t.heat || {}).sort((a, b) => (t.views[b] || 0) - (t.views[a] || 0));
  const secs = top(t.secs, 8).map(([r, v]) => [r, `${Math.round(v / Math.max(1, t.views[r] || 1))} s a view`]);
  const body = `<p class="ins-sub">${esc(s.from)} to ${esc(s.to)} · <select class="select sm" id="vdays">${[
    7, 30, 90, 180,
  ]
    .map((n) => `<option value="${n}" ${n === days ? 'selected' : ''}>Last ${n} days</option>`)
    .join('')}</select></p>
    <div class="kpis"><div><b>${t.visits}</b><small>visits</small></div><div><b>${t.visits ? Math.round((t.touch / t.visits) * 100) : 0}%</b><small>on a phone or tablet</small></div><div><b>${Object.values(t.opens).reduce((a, b) => a + b, 0)}</b><small>tapes opened</small></div></div>
    <div class="bars" aria-label="Visits per day">${s.days.map((d) => `<i style="--h:${((d.visits / maxDay) * 100).toFixed(0)}%" title="${esc(d.day)}: ${d.visits}"></i>`).join('')}</div>
    <div class="ins-cols">
      <section><h4>Pages</h4>${rows(top(t.views))}</section>
      <section><h4>Tapes opened</h4>${rows(top(t.opens))}</section>
      <section><h4>Time on a page</h4>${rows(secs)}</section>
      <section><h4>Came from</h4>${rows(top(t.refs))}</section>
      <section><h4>Tapes looked at on Home, per visit</h4>${rows(top(t.far).map(([k, v]) => [`${k} tape${k === '1' ? '' : 's'}`, `${v} visit${v === 1 ? '' : 's'}`]))}</section>
      <section><h4>Where clicks land</h4>${
        pages.length
          ? `<select class="select sm" id="vheat">${pages.map((p) => `<option>${esc(p)}</option>`).join('')}</select><div id="vheatg">${heat(t.heat[pages[0]])}</div>`
          : '<p class="ins-sub">Nothing yet.</p>'
      }</section>
    </div>
    <p class="ins-sub">Anonymous: no cookies, IP addresses or names. Browsers that ask not to be tracked aren't counted.</p>`;
  await ui.ask('Visits', body, 'Done', {
    cancel: '',
    onOpen: (d) => {
      d.classList.add('wide');
      d.querySelector('#vheat')?.addEventListener('change', (e) => {
        d.querySelector('#vheatg').innerHTML = heat(t.heat[e.target.value]);
      });
      d.querySelector('#vdays').addEventListener('change', (e) => {
        d.close();
        d.remove();
        visits(ui, api, Number(e.target.value));
      });
    },
  });
}

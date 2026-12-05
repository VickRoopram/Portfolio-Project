/**
 * The Contact page: a short brief form (sent to /api/contact, read in /admin → Messages) and every other way to reach Vick.
 * Words: copy.js (CONTACT). Layout: deck.css (.contact).
 */
import { EMAIL, TEL, BASED, CONTACT as C } from './copy.js';

export function contactPage(views, { LINKS, esc }) {
  const $ = (id) => document.getElementById(id);
  const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
  views.innerHTML = `<section class="v contact">
    <div class="ct">
      <div class="ct-form">
        <p class="lbl">${C.label}</p>
        <h1 class="serif">${esc(C.heading)}</h1>
        <form id="cform" novalidate>
          <p class="hp"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off" /></label></p>
          <label class="fld"><span class="lbl">${esc(C.fields.name)}</span><input name="name" required maxlength="100" autocomplete="name" /></label>
          <label class="fld"><span class="lbl">${esc(C.fields.email)}</span><input name="email" type="email" required maxlength="254" autocomplete="email" /></label>
          <fieldset class="fld"><legend class="lbl">${esc(C.fields.about)}</legend>
            ${C.about.map((a, i) => `<label class="pick"><input type="radio" name="about" value="${esc(a)}" ${i ? '' : 'checked'} /><span>${esc(a)}</span></label>`).join('')}
          </fieldset>
          <label class="fld"><span class="lbl">${esc(C.fields.message)}</span><textarea name="message" rows="5" required maxlength="4000"></textarea></label>
          <button class="hl send" type="submit">${C.send}</button>
          <p class="status mono" id="cstatus" role="status"></p>
        </form>
      </div>
      <div class="ct-info">
        <p class="lbl">${C.info.email}</p>
        <p class="row"><a class="hl" href="mailto:${EMAIL}">${EMAIL}</a> <button class="hl" type="button" id="cp">${C.info.copy}</button></p>
        <p class="lbl">${C.info.cell}</p>
        <p class="row"><a class="hl" href="tel:${TEL.replace(/\s/g, '')}">${TEL}</a></p>
        <p class="lbl">${C.info.socials}</p>
        ${LINKS.map(([n, u]) => `<p class="row"><a class="hl" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}[↗]</a></p>`).join('')}
        <p class="lbl">${C.info.based}</p>
        <p class="row">${BASED}</p>
        <p class="note mono">${esc(C.privacy)}</p>
      </div>
    </div>
  </section>`;
  $('cp').onclick = () =>
    navigator.clipboard?.writeText(EMAIL).then(() => {
      $('cp').textContent = C.info.copied;
      setTimeout(() => $('cp') && ($('cp').textContent = C.info.copy), 1600);
    });
  const form = $('cform'),
    status = $('cstatus'),
    shown = performance.now();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].find((f) => !f.checkValidity());
    if (bad) {
      status.textContent = bad.name === 'email' ? C.badEmail : C.missing(bad.name);
      return bad.focus();
    }
    status.textContent = C.sending;
    form.querySelector('.send').disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...body, ms: Math.round(performance.now() - shown) }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.status === 400 && data.error) {
        status.textContent = data.error;
      } else {
        if (!r.ok) throw new Error(String(r.status));
        form.reset();
        status.textContent = C.sent;
      }
    } catch {
      status.innerHTML = esc(C.failed).replace('{email}', mail);
    }
    form.querySelector('.send').disabled = false;
  };
}

/* Small UI toolkit: safe HTML templates, formatting, toasts, dialogs. */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const val = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : v === null || v === undefined || v === false ? '' : esc(v));
/** Tagged template that HTML-escapes every interpolated value (XSS-safe by default). */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => { out += s + (i < vals.length ? val(vals[i]) : ''); });
  return new Raw(out);
}
export const render = (el, tpl) => { el.innerHTML = tpl instanceof Raw ? tpl.s : String(tpl); return el; };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const formData = (f) => Object.fromEntries(new FormData(f));
export const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

export const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-PK');
const toDate = (s) => new Date(String(s).includes('T') ? s : String(s).replace(' ', 'T') + 'Z');
export const fmtDate = (s) => toDate(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (s) => toDate(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const stars = (r) => html`<span class="stars" style="--pct:${(Number(r) / 5) * 100}%" role="img" aria-label="${r} out of 5 stars"></span>`;
export const badge = (s) => html`<span class="badge-s s-${s}">${cap(s)}</span>`;
export const emptyState = (emoji, title, text, action = '') => html`<div class="empty"><div class="e">${emoji}</div><h3>${title}</h3><p>${text}</p>${raw(action)}</div>`;
export const img = (src, alt, cls = '') => src ? html`<img class="${cls}" src="${src}" alt="${alt}" loading="lazy">` : html`<div class="${cls}" style="display:grid;place-items:center;font-size:2rem" aria-hidden="true">📦</div>`;

export function pager(page, pages) {
  if (pages <= 1) return html``;
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return html`<nav class="pager" aria-label="Pagination">
    <button data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Previous</button>
    ${nums.map((n) => (n === '…' ? html`<span class="muted">…</span>` : html`<button data-page="${n}" ${n === page ? 'aria-current=page' : ''}>${n}</button>`))}
    <button data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next</button></nav>`;
}

export function toast(message, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'ok' ? '' : type);
  t.textContent = message;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), type === 'err' ? 5500 : 3000);
}

/** Opens a <dialog>. Returns { el, close }. */
export function openModal(title, body, { wide = false, footer = '' } = {}) {
  const d = document.createElement('dialog');
  if (wide) d.className = 'wide';
  d.innerHTML = `<div class="dh"><h3>${esc(title)}</h3><button class="btn ghost sm" data-close aria-label="Close">✕</button></div><div class="db">${body instanceof Raw ? body.s : body}</div>${footer ? `<div class="df">${footer instanceof Raw ? footer.s : footer}</div>` : ''}`;
  document.body.append(d);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return { el: d, close: () => d.close() };
}

export function confirmDialog(message, { confirmText = 'Confirm', danger = false, title = 'Are you sure?' } = {}) {
  return new Promise((resolve) => {
    const m = openModal(title, html`<p>${message}</p>`, {
      footer: html`<button class="btn secondary" data-close>Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${confirmText}</button>`,
    });
    let ok = false;
    m.el.querySelector('[data-ok]').addEventListener('click', () => { ok = true; m.close(); });
    m.el.addEventListener('close', () => resolve(ok));
  });
}

export const setBusy = (btn, busy, text) => {
  if (!btn) return;
  if (busy) { btn.dataset.t = btn.textContent; btn.disabled = true; if (text) btn.textContent = text; }
  else { btn.disabled = false; btn.textContent = btn.dataset.t || btn.textContent; }
};

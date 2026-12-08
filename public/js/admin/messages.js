import { api } from '../api.js';
import { html, render, $$, fmtDateTime, pager, toast, confirmDialog, emptyState } from '../ui.js';
import { adminShell } from './shell.js';

export default async function messages({ view, title }) {
  title('Messages');
  const main = adminShell(view, '/admin/messages', 'Customer messages');
  let page = 1;
  await load();
  async function load() {
    const data = await api(`/admin/messages?page=${page}&limit=15`);
    render(main, data.items.length ? html`<p class="muted">${data.unread} unread of ${data.total}</p>${data.items.map((m) => html`<article class="panel" style="margin-bottom:.75rem;${m.is_read ? 'opacity:.75' : 'border-color:var(--brand)'}">
        <div class="row spread"><div><b>${m.subject || '(no subject)'}</b> ${m.is_read ? '' : html`<span class="badge-s s-confirmed">New</span>`}<div class="muted" style="font-size:.85rem">${m.name} · <a href="mailto:${m.email}">${m.email}</a> · ${fmtDateTime(m.created_at)}</div></div>
          <div class="row"><button class="btn sm secondary" data-read="${m.id}" data-to="${m.is_read ? 0 : 1}">${m.is_read ? 'Mark unread' : 'Mark read'}</button><button class="btn sm secondary danger" data-del="${m.id}">Delete</button></div></div>
        <p style="margin:.6rem 0 0;white-space:pre-wrap">${m.body}</p></article>`)}${pager(data.page, data.pages)}`
      : emptyState('✉️', 'No messages yet', 'Messages sent from the Contact page will appear here.'));
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { page = Number(b.dataset.page); load(); }));
    $$('[data-read]', main).forEach((b) => b.addEventListener('click', async () => { await api(`/admin/messages/${b.dataset.read}/read`, { method: 'PUT', body: { read: b.dataset.to === '1' } }); load(); }));
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('This message will be deleted.', { confirmText: 'Delete', danger: true, title: 'Delete message?' }))) return;
      await api(`/admin/messages/${b.dataset.del}`, { method: 'DELETE' }); toast('Message deleted'); load();
    }));
  }
}

import { api } from '../api.js';
import { html, render, $$, fmtDate, pager, emptyState } from '../ui.js';
import { adminShell } from './shell.js';

export default async function subscribers({ view, title }) {
  title('Subscribers');
  const main = adminShell(view, '/admin/subscribers', 'Newsletter subscribers', html`<a class="btn secondary" href="/api/admin/subscribers.csv" download>Export CSV</a>`);
  let page = 1;
  await load();
  async function load() {
    const data = await api(`/admin/subscribers?page=${page}&limit=30`);
    render(main, data.items.length ? html`<p class="muted">${data.total} subscribers</p><div class="table-wrap"><table><thead><tr><th>Email</th><th>Subscribed</th></tr></thead><tbody>${data.items.map((s) => html`<tr><td>${s.email}</td><td>${fmtDate(s.created_at)}</td></tr>`)}</tbody></table></div>${pager(data.page, data.pages)}`
      : emptyState('📬', 'No subscribers yet', 'People who sign up in the website footer will appear here.'));
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { page = Number(b.dataset.page); load(); }));
  }
}

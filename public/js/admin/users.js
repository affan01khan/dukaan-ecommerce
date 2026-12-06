import { api } from '../api.js';
import { html, render, $, $$, money, fmtDate, pager, debounce, toast, confirmDialog } from '../ui.js';
import { adminShell } from './shell.js';
import { state } from '../store.js';

export default async function users({ view, title }) {
  title('Users');
  const main = adminShell(view, '/admin/users', 'Users');
  const f = { q: '', page: 1 };
  await load();

  async function load() {
    const data = await api('/admin/users?' + new URLSearchParams({ ...f, limit: 15 }));
    render(main, html`<div class="toolbar-admin"><input type="search" id="q" placeholder="Search name or email" value="${f.q}" aria-label="Search users"><span class="muted">${data.total} users</span></div>
      <div class="table-wrap"><table><thead><tr><th>User</th><th>Role</th><th>Joined</th><th class="num">Orders</th><th class="num">Spent</th><th>Status</th><th></th></tr></thead><tbody>
      ${data.items.map((u) => html`<tr><td><b>${u.name}</b><div class="muted" style="font-size:.8rem">${u.email}</div></td><td><span class="badge-s ${u.role === 'admin' ? 's-processing' : ''}">${u.role}</span></td><td>${fmtDate(u.created_at)}</td>
        <td class="num">${u.order_count}</td><td class="num">${money(u.spent)}</td><td>${u.active ? html`<span class="badge-s s-delivered">Active</span>` : html`<span class="badge-s s-cancelled">Deactivated</span>`}</td>
        <td class="num">${u.id === state.user.id ? html`<span class="muted">You</span>` : html`<button class="btn sm secondary" data-role="${u.id}" data-to="${u.role === 'admin' ? 'customer' : 'admin'}">${u.role === 'admin' ? 'Make customer' : 'Make admin'}</button>
          <button class="btn sm secondary ${u.active ? 'danger' : ''}" data-active="${u.id}" data-to="${u.active ? 0 : 1}">${u.active ? 'Deactivate' : 'Reactivate'}</button>`}</td></tr>`)}</tbody></table></div>${pager(data.page, data.pages)}`);
    $('#q', main).addEventListener('input', debounce((e) => { f.q = e.target.value; f.page = 1; load(); }, 400));
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { f.page = Number(b.dataset.page); load(); }));
    const patch = async (id, body, ask) => {
      if (ask && !(await confirmDialog(ask, { confirmText: 'Confirm' }))) return;
      try { await api(`/admin/users/${id}`, { method: 'PUT', body }); toast('User updated'); load(); } catch (e) { toast(e.message, 'err'); }
    };
    $$('[data-role]', main).forEach((b) => b.addEventListener('click', () => patch(b.dataset.role, { role: b.dataset.to }, `Change this user's role to ${b.dataset.to}?`)));
    $$('[data-active]', main).forEach((b) => b.addEventListener('click', () => patch(b.dataset.active, { active: b.dataset.to === '1' }, b.dataset.to === '0' ? 'This user will be signed out and unable to log in.' : null)));
  }
}

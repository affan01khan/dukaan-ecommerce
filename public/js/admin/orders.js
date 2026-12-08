import { api } from '../api.js';
import { html, render, $, $$, money, fmtDate, badge, pager, debounce, emptyState, openModal, toast, cap } from '../ui.js';
import { adminShell } from './shell.js';
import { orderBody } from '../pages/order.js';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default async function orders({ view, query, title }) {
  title('Orders');
  const main = adminShell(view, '/admin/orders', 'Orders', html`<a class="btn secondary" href="/api/admin/reports/sales.csv" download>Export CSV</a>`);
  const f = { q: '', status: STATUSES.includes(query.status) ? query.status : '', page: 1 };
  await load();
  if (query.open) openOrder(Number(query.open));

  async function load() {
    const data = await api('/admin/orders?' + new URLSearchParams({ ...f, limit: 15 }));
    render(main, html`<div class="toolbar-admin"><input type="search" id="q" placeholder="Search order no., name or email" value="${f.q}" aria-label="Search orders">
      <select id="st" aria-label="Status"><option value="">All statuses</option>${STATUSES.map((s) => html`<option value="${s}" ${f.status === s ? 'selected' : ''}>${cap(s)}</option>`)}</select><span class="muted">${data.total} orders</span></div>
      ${data.items.length ? html`<div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Status</th><th class="num">Total</th><th></th></tr></thead><tbody>
      ${data.items.map((o) => html`<tr><td><b>${o.order_no}</b></td><td>${o.customer}<div class="muted" style="font-size:.8rem">${o.email}</div></td><td>${fmtDate(o.created_at)}</td>
        <td>${o.payment_method === 'cod' ? 'COD' : 'Online'} ${badge(o.payment_status)}</td><td>${badge(o.status)}</td><td class="num">${money(o.total)}</td><td class="num"><button class="btn sm secondary" data-open="${o.id}">Manage</button></td></tr>`)}</tbody></table></div>${pager(data.page, data.pages)}`
        : emptyState('🧾', 'No orders found', 'Orders will appear here as customers place them.')}`);
    $('#q', main).addEventListener('input', debounce((e) => { f.q = e.target.value; f.page = 1; load(); }, 400));
    $('#st', main).addEventListener('change', (e) => { f.status = e.target.value; f.page = 1; load(); });
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { f.page = Number(b.dataset.page); load(); }));
    $$('[data-open]', main).forEach((b) => b.addEventListener('click', () => openOrder(Number(b.dataset.open))));
  }

  async function openOrder(id) {
    const { order: o } = await api(`/admin/orders/${id}`);
    const m = openModal(`Order ${o.order_no}`, html`
      <p><b>${o.customer_name}</b> <span class="muted">${o.customer_email}</span> ${badge(o.status)}</p>
      ${o.allowed_next.length ? html`<form id="sf" class="panel" style="margin-bottom:1rem"><h3>Update status</h3><div class="grid2"><div class="field"><label for="ns">New status</label><select id="ns" name="status">${o.allowed_next.map((s) => html`<option value="${s}">${cap(s)}</option>`)}</select></div>
        <div class="field"><label for="nt">Note for the timeline</label><input id="nt" name="note" maxlength="200" placeholder="Optional"></div></div><p class="form-error" role="alert"></p><button class="btn">Update order</button></form>`
        : html`<p class="muted">This order is ${o.status} and can no longer change.</p>`}
      ${orderBody(o)}`, { wide: true });
    $('#sf', m.el)?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      try { await api(`/admin/orders/${id}/status`, { method: 'PUT', body: d }); m.close(); toast(`Order marked ${d.status}`); load(); }
      catch (err) { $('.form-error', m.el).textContent = err.message; }
    });
  }
}

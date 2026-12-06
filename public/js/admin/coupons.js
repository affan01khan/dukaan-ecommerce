import { api } from '../api.js';
import { html, render, $, $$, money, fmtDate, formData, toast, confirmDialog, openModal, emptyState } from '../ui.js';
import { adminShell } from './shell.js';

export default async function coupons({ view, title }) {
  title('Coupons');
  const main = adminShell(view, '/admin/coupons', 'Coupons', html`<button class="btn" id="new">Add coupon</button>`);
  $('#new', view).addEventListener('click', () => edit());
  await load();

  async function load() {
    const { coupons } = await api('/admin/coupons');
    render(main, coupons.length ? html`<div class="table-wrap"><table><thead><tr><th>Code</th><th>Discount</th><th class="num">Min order</th><th>Used</th><th>Expires</th><th>Status</th><th></th></tr></thead><tbody>
      ${coupons.map((c) => html`<tr><td><b>${c.code}</b></td><td>${c.type === 'percent' ? `${c.value}%` : money(c.value)}</td><td class="num">${money(c.min_order)}</td><td>${c.used_count}${c.max_uses ? ` / ${c.max_uses}` : ''}</td>
        <td>${c.expires_at ? fmtDate(c.expires_at) : 'Never'}</td><td>${c.active ? html`<span class="badge-s s-delivered">Active</span>` : html`<span class="badge-s">Off</span>`}</td>
        <td class="num"><button class="btn sm secondary" data-edit="${c.id}">Edit</button> <button class="btn sm secondary danger" data-del="${c.id}">Delete</button></td></tr>`)}</tbody></table></div>`
      : emptyState('🏷️', 'No coupons', 'Create a coupon to run a promotion.'));
    $$('[data-edit]', main).forEach((b) => b.addEventListener('click', () => edit(coupons.find((c) => c.id === Number(b.dataset.edit)))));
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('Customers will no longer be able to use this code.', { confirmText: 'Delete', danger: true, title: 'Delete coupon?' }))) return;
      await api(`/admin/coupons/${b.dataset.del}`, { method: 'DELETE' }); toast('Coupon deleted'); load();
    }));
  }

  function edit(c = null) {
    const m = openModal(c ? 'Edit coupon' : 'New coupon', html`<form id="cf" novalidate>
      <div class="grid2"><div class="field"><label>Code</label><input name="code" value="${c?.code || ''}" maxlength="20" style="text-transform:uppercase" required></div>
        <div class="field"><label>Type</label><select name="type"><option value="percent" ${c?.type !== 'fixed' ? 'selected' : ''}>Percent off</option><option value="fixed" ${c?.type === 'fixed' ? 'selected' : ''}>Fixed amount (Rs)</option></select></div></div>
      <div class="grid3"><div class="field"><label>Value</label><input name="value" type="number" min="1" value="${c?.value ?? ''}" required></div>
        <div class="field"><label>Minimum order (Rs)</label><input name="min_order" type="number" min="0" value="${c?.min_order ?? 0}"></div>
        <div class="field"><label>Max uses</label><input name="max_uses" type="number" min="1" value="${c?.max_uses ?? ''}" placeholder="Unlimited"></div></div>
      <div class="grid2"><div class="field"><label>Expiry date</label><input name="expires_at" type="date" value="${c?.expires_at || ''}"></div>
        <div class="field"><label>&nbsp;</label><div class="check"><input type="checkbox" id="ac" name="active" ${!c || c.active ? 'checked' : ''}><label for="ac">Active</label></div></div></div>
      <p class="form-error" role="alert"></p><button class="btn">${c ? 'Save changes' : 'Create coupon'}</button></form>`);
    $('#cf', m.el).addEventListener('submit', async (e) => {
      e.preventDefault(); const d = formData(e.target); d.active = !!d.active;
      try { await api(c ? `/admin/coupons/${c.id}` : '/admin/coupons', { method: c ? 'PUT' : 'POST', body: d }); m.close(); toast('Coupon saved'); load(); }
      catch (err) { $('.form-error', m.el).textContent = err.message; }
    });
  }
}

import { api } from '../api.js';
import { html, render, $, $$, formData, toast, confirmDialog, openModal } from '../ui.js';
import { adminShell } from './shell.js';

export default async function categories({ view, title }) {
  title('Categories');
  const main = adminShell(view, '/admin/categories', 'Categories', html`<button class="btn" id="new">Add category</button>`);
  $('#new', view).addEventListener('click', () => edit());
  await load();

  async function load() {
    const { categories } = await api('/admin/categories');
    render(main, html`<div class="table-wrap"><table><thead><tr><th></th><th>Name</th><th>Description</th><th class="num">Products</th><th></th></tr></thead><tbody>
      ${categories.map((c) => html`<tr><td style="font-size:1.5rem">${c.icon}</td><td><b>${c.name}</b><div class="muted" style="font-size:.8rem">/${c.slug}</div></td><td>${c.description}</td><td class="num">${c.product_count}</td>
      <td class="num"><button class="btn sm secondary" data-edit="${c.id}">Edit</button> <button class="btn sm secondary danger" data-del="${c.id}">Delete</button></td></tr>`)}</tbody></table></div>`);
    $$('[data-edit]', main).forEach((b) => b.addEventListener('click', () => edit(categories.find((c) => c.id === Number(b.dataset.edit)))));
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('Categories that still contain products cannot be deleted.', { confirmText: 'Delete', danger: true, title: 'Delete this category?' }))) return;
      try { await api(`/admin/categories/${b.dataset.del}`, { method: 'DELETE' }); toast('Category deleted'); load(); } catch (e) { toast(e.message, 'err'); }
    }));
  }

  function edit(c = null) {
    const m = openModal(c ? 'Edit category' : 'New category', html`<form id="cf" novalidate>
      <div class="grid2"><div class="field"><label>Name</label><input name="name" value="${c?.name || ''}" required></div><div class="field"><label>Icon (emoji)</label><input name="icon" value="${c?.icon || '🛍️'}" maxlength="8"></div></div>
      <div class="field"><label>Description</label><textarea name="description" style="min-height:4rem">${c?.description || ''}</textarea></div>
      <p class="form-error" role="alert"></p><button class="btn">${c ? 'Save changes' : 'Create category'}</button></form>`);
    $('#cf', m.el).addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api(c ? `/admin/categories/${c.id}` : '/admin/categories', { method: c ? 'PUT' : 'POST', body: formData(e.target) }); m.close(); toast('Category saved'); load(); }
      catch (err) { $('.form-error', m.el).textContent = err.message; }
    });
  }
}

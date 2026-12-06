import { api } from '../api.js';
import { html, render, $, $$, money, img, formData, toast, confirmDialog, openModal, pager, debounce, emptyState, setBusy } from '../ui.js';
import { adminShell } from './shell.js';
import { state } from '../store.js';

export default async function products({ view, query, title }) {
  title('Products');
  const main = adminShell(view, '/admin/products', 'Products', html`<button class="btn" id="new">Add product</button>`);
  const { categories } = await api('/admin/categories');
  const f = { q: query.q || '', category: query.category || '', status: query.status || '', page: 1 };

  $('#new', view).addEventListener('click', () => edit());
  await load();

  async function load() {
    const p = new URLSearchParams({ ...f, limit: 12 });
    const data = await api('/admin/products?' + p);
    render(main, html`
      <div class="toolbar-admin"><input type="search" id="q" placeholder="Search name or SKU" value="${f.q}" aria-label="Search products">
        <select id="cat" aria-label="Category"><option value="">All categories</option>${categories.map((c) => html`<option value="${c.id}" ${String(c.id) === String(f.category) ? 'selected' : ''}>${c.name}</option>`)}</select>
        <select id="st" aria-label="Status"><option value="">All</option><option value="low" ${f.status === 'low' ? 'selected' : ''}>Low or no stock</option><option value="inactive" ${f.status === 'inactive' ? 'selected' : ''}>Hidden</option></select>
        <span class="muted">${data.total} products</span></div>
      ${data.items.length ? html`<div class="table-wrap"><table><thead><tr><th></th><th>Product</th><th>Category</th><th class="num">Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>
        ${data.items.map((p) => html`<tr><td>${img(p.image, p.name)}</td><td><b>${p.name}</b><div class="muted" style="font-size:.8rem">${p.sku}</div></td><td>${p.category_name}</td>
          <td class="num">${money(p.price)}</td><td><input class="inline-stock" type="number" min="0" value="${p.stock}" data-stock="${p.id}" aria-label="Stock for ${p.name}"></td>
          <td>${p.active ? html`<span class="badge-s s-delivered">Live</span>` : html`<span class="badge-s">Hidden</span>`} ${p.featured ? html`<span class="badge-s s-confirmed">Featured</span>` : ''}</td>
          <td class="num"><button class="btn sm secondary" data-edit="${p.id}">Edit</button> <button class="btn sm secondary danger" data-del="${p.id}">Delete</button></td></tr>`)}</tbody></table></div>${pager(data.page, data.pages)}`
        : emptyState('📦', 'No products match', 'Change the filters or add a new product.')}`);

    $('#q', main).addEventListener('input', debounce((e) => { f.q = e.target.value; f.page = 1; load(); }, 400));
    $('#cat', main).addEventListener('change', (e) => { f.category = e.target.value; f.page = 1; load(); });
    $('#st', main).addEventListener('change', (e) => { f.status = e.target.value; f.page = 1; load(); });
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { f.page = Number(b.dataset.page); load(); }));
    $$('[data-stock]', main).forEach((i) => i.addEventListener('change', async () => {
      try { await api(`/admin/products/${i.dataset.stock}/stock`, { method: 'PATCH', body: { stock: i.value } }); toast('Stock updated'); } catch (e) { toast(e.message, 'err'); }
    }));
    $$('[data-edit]', main).forEach((b) => b.addEventListener('click', () => edit(data.items.find((p) => p.id === Number(b.dataset.edit)))));
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('Products that already appear in orders are hidden instead of deleted, so order history stays intact.', { confirmText: 'Delete', danger: true, title: 'Delete this product?' }))) return;
      try { const r = await api(`/admin/products/${b.dataset.del}`, { method: 'DELETE' }); toast(r.archived ? 'Product hidden (it has order history)' : 'Product deleted'); load(); } catch (e) { toast(e.message, 'err'); }
    }));
  }

  function edit(p = null) {
    const m = openModal(p ? 'Edit product' : 'New product', html`<form id="pf" novalidate>
      <div class="field"><label>Name</label><input name="name" value="${p?.name || ''}" required></div>
      <div class="grid2"><div class="field"><label>Category</label><select name="category_id">${categories.map((c) => html`<option value="${c.id}" ${p?.category_id === c.id ? 'selected' : ''}>${c.name}</option>`)}</select></div>
        <div class="field"><label>SKU</label><input name="sku" value="${p?.sku || ''}"></div></div>
      <div class="grid3"><div class="field"><label>Price (Rs)</label><input name="price" type="number" min="0" value="${p?.price ?? ''}" required></div>
        <div class="field"><label>Compare-at price</label><input name="compare_price" type="number" min="0" value="${p?.compare_price ?? ''}"><div class="hint">Shows a sale badge</div></div>
        <div class="field"><label>Stock</label><input name="stock" type="number" min="0" value="${p?.stock ?? 0}" required></div></div>
      <div class="field"><label>Description</label><textarea name="description">${p?.description || ''}</textarea></div>
      <div class="field"><label>Image</label><div class="row">${p?.image ? html`<img id="prev" src="${p.image}" alt="" style="width:64px;height:64px;border-radius:8px;object-fit:cover">` : html`<img id="prev" alt="" class="hidden" style="width:64px;height:64px;border-radius:8px;object-fit:cover">`}
        <input type="file" id="file" accept="image/png,image/jpeg,image/webp,image/gif" style="flex:1"></div><input type="hidden" name="image" value="${p?.image || ''}"><div class="hint">PNG, JPG, WEBP or GIF, up to 2 MB.</div></div>
      <div class="row"><div class="check"><input type="checkbox" id="ft" name="featured" ${p?.featured ? 'checked' : ''}><label for="ft">Featured on home page</label></div>
        <div class="check"><input type="checkbox" id="ac" name="active" ${!p || p.active ? 'checked' : ''}><label for="ac">Visible in store</label></div></div>
      <p class="form-error" role="alert"></p><button class="btn">${p ? 'Save changes' : 'Create product'}</button></form>`, { wide: true });
    const form = $('#pf', m.el);
    $('#file', m.el).addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const fd = new FormData(); fd.append('image', file);
      try { const r = await api('/admin/upload', { method: 'POST', form: fd }); form.elements.image.value = r.path; const pv = $('#prev', m.el); pv.src = r.path; pv.classList.remove('hidden'); toast('Image uploaded'); }
      catch (err) { toast(err.message, 'err'); e.target.value = ''; }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const b = e.submitter; setBusy(b, true, 'Saving…');
      const d = formData(form); d.featured = !!d.featured; d.active = !!d.active;
      try { await api(p ? `/admin/products/${p.id}` : '/admin/products', { method: p ? 'PUT' : 'POST', body: d }); m.close(); toast(p ? 'Product updated' : 'Product created'); load(); }
      catch (err) { $('.form-error', m.el).textContent = err.message; setBusy(b, false); }
    });
  }
}

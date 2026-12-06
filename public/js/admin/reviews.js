import { api } from '../api.js';
import { html, render, $$, fmtDate, stars, pager, toast, confirmDialog, emptyState } from '../ui.js';
import { adminShell } from './shell.js';

export default async function reviews({ view, title }) {
  title('Reviews');
  const main = adminShell(view, '/admin/reviews', 'Review moderation');
  let page = 1;
  await load();

  async function load() {
    const data = await api(`/admin/reviews?page=${page}&limit=15`);
    render(main, data.items.length ? html`<div class="table-wrap"><table><thead><tr><th>Product</th><th>Rating</th><th>Review</th><th>By</th><th>Date</th><th></th></tr></thead><tbody>
      ${data.items.map((r) => html`<tr><td>${r.product_name}</td><td>${stars(r.rating)}</td><td><b>${r.title}</b><div class="muted">${r.body}</div></td><td>${r.user_name}</td><td>${fmtDate(r.created_at)}</td>
        <td class="num"><button class="btn sm secondary danger" data-del="${r.id}">Remove</button></td></tr>`)}</tbody></table></div>${pager(data.page, data.pages)}` : emptyState('⭐', 'No reviews yet', 'Customer reviews will show up here.'));
    $$('[data-page]', main).forEach((b) => b.addEventListener('click', () => { page = Number(b.dataset.page); load(); }));
    $$('[data-del]', main).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDialog('The review will be removed from the product page.', { confirmText: 'Remove', danger: true, title: 'Remove review?' }))) return;
      await api(`/admin/reviews/${b.dataset.del}`, { method: 'DELETE' }); toast('Review removed'); load();
    }));
  }
}

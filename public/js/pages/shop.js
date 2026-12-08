import { api } from '../api.js';
import { html, raw, render, $, $$, debounce, emptyState, pager } from '../ui.js';
import { productGrid, skeletonGrid } from '../components.js';
import { go, qs } from '../app.js';

const SORTS = [['newest', 'Newest'], ['discount', 'Biggest discount'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['rating', 'Top rated'], ['name', 'Name A to Z']];

export default async function shop({ view, query, title }) {
  title('Shop');
  const q = { q: query.q || '', category: query.category || '', min: query.min || '', max: query.max || '', sort: query.sort || 'newest', in_stock: query.in_stock || '', featured: query.featured || '', deals: query.deals || '', page: query.page || '1' };
  const nav = (patch) => go('/shop' + qs({ ...q, page: '1', ...patch }));

  const { categories } = await api('/categories');
  render(view, html`<div class="container">
    <div class="page-head"><h1 id="heading">Shop</h1><p class="muted" id="count" aria-live="polite">&nbsp;</p></div>
    <div class="shop">
      <details class="filters panel" ${innerWidth > 980 ? raw('open') : ''}>
        <summary class="fsum">Filters</summary>
        <h3>Category</h3>
        <button class="opt ${q.category ? '' : 'on'}" data-cat="">All products</button>
        ${categories.map((c) => html`<button class="opt ${q.category === c.slug ? 'on' : ''}" data-cat="${c.slug}"><span>${c.icon} ${c.name}</span><span class="muted">${c.product_count}</span></button>`)}
        <h3>Price (Rs)</h3>
        <form id="price" class="row" style="flex-wrap:nowrap"><input name="min" type="number" min="0" placeholder="Min" value="${q.min}" aria-label="Minimum price"><input name="max" type="number" min="0" placeholder="Max" value="${q.max}" aria-label="Maximum price"><button class="btn sm secondary">Go</button></form>
        <h3>Availability</h3>
        <div class="check"><input type="checkbox" id="instock" ${q.in_stock ? 'checked' : ''}><label for="instock">In stock only</label></div>
        <div class="check" style="margin-top:.5rem"><input type="checkbox" id="featured" ${q.featured ? 'checked' : ''}><label for="featured">Featured only</label></div>
        <p style="margin-top:1.25rem"><a href="#/shop">Clear all filters</a></p>
      </details>
      <section>
        <div class="toolbar">
          <input type="search" id="q" placeholder="Search in results" value="${q.q}" aria-label="Search" style="max-width:300px">
          <label class="row" style="margin:0">Sort by <select id="sort">${SORTS.map(([v, l]) => html`<option value="${v}" ${q.sort === v ? 'selected' : ''}>${l}</option>`)}</select></label>
        </div>
        <div id="chips" class="chips" style="margin-bottom:1rem"></div>
        <div id="results">${skeletonGrid(6)}</div>
      </section>
    </div>
  </div>`);

  $$('[data-cat]', view).forEach((b) => b.addEventListener('click', () => nav({ category: b.dataset.cat })));
  $('#price', view).addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); nav({ min: f.get('min'), max: f.get('max') }); });
  $('#instock', view).addEventListener('change', (e) => nav({ in_stock: e.target.checked ? '1' : '' }));
  $('#featured', view).addEventListener('change', (e) => nav({ featured: e.target.checked ? '1' : '' }));
  $('#sort', view).addEventListener('change', (e) => nav({ sort: e.target.value }));
  $('#q', view).addEventListener('input', debounce((e) => nav({ q: e.target.value.trim() }), 450));
  if (q.q) { const el = $('#q', view); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }

  const data = await api('/products' + qs({ ...q, limit: 12 }));
  const cat = categories.find((c) => c.slug === q.category);
  const chips = [[q.q && `Search: ${q.q}`, { q: '' }], [cat && cat.name, { category: '' }], [q.min && `From Rs ${q.min}`, { min: '' }], [q.max && `Up to Rs ${q.max}`, { max: '' }], [q.in_stock && 'In stock', { in_stock: '' }], [q.featured && 'Featured', { featured: '' }], [q.deals && 'On sale', { deals: '' }]].filter(([t]) => t);
  render($('#chips', view), html`${chips.map(([t, patch], i) => html`<button class="chip on" data-chip="${i}" aria-label="Remove filter ${t}">${t} ✕</button>`)}`);
  $$('[data-chip]', view).forEach((b) => b.addEventListener('click', () => nav(chips[Number(b.dataset.chip)][1])));
  $('#heading', view).textContent = q.q ? `Results for “${q.q}”` : cat ? cat.name : q.deals ? 'Deals' : q.featured ? 'Featured products' : 'All products';
  $('#count', view).textContent = data.total ? `Showing ${(data.page - 1) * data.limit + 1} to ${Math.min(data.page * data.limit, data.total)} of ${data.total} product${data.total === 1 ? '' : 's'}` : '0 products';
  render($('#results', view), data.products.length
    ? html`${productGrid(data.products)}${pager(data.page, data.pages)}`
    : emptyState('🔍', 'No products found', 'Try a different search or clear some filters.', '<a class="btn" href="#/shop">Show all products</a>'));
  $$('[data-page]', view).forEach((b) => b.addEventListener('click', () => go('/shop' + qs({ ...q, page: b.dataset.page }))));
}

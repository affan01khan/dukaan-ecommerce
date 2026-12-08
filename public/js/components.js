import { html, img, stars, money } from './ui.js';
import { state } from './store.js';

export function productCard(p) {
  const wished = state.wishlist.has(p.id);
  const off = p.compare_price && p.compare_price > p.price ? Math.round((1 - p.price / p.compare_price) * 100) : 0;
  const out = p.stock < 1;
  return html`<article class="product">
    <a class="media" href="#/product/${p.slug}" aria-label="${p.name}">
      ${img(p.image, p.name)}
      ${out ? html`<span class="badge out">Sold out</span>` : off ? html`<span class="badge">-${off}%</span>` : ''}
    </a>
    <button class="wish" data-wish="${p.id}" aria-pressed="${wished}" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist: ${p.name}" title="Wishlist">${wished ? '♥' : '♡'}</button>
    <div class="info">
      <a class="cat" href="#/shop?category=${p.category_slug}">${p.category_name}</a>
      <h3><a href="#/product/${p.slug}">${p.name}</a></h3>
      <div class="rate">${p.review_count ? html`${stars(p.rating)} <span>${p.rating} (${p.review_count})</span>` : html`<span>No reviews yet</span>`}</div>
      <div class="price-row">
        <span class="tag">${money(p.price)}</span>
        ${off ? html`<span class="was">${money(p.compare_price)}</span>` : ''}
        <button class="btn sm" data-add="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to cart'}</button>
      </div>
    </div>
  </article>`;
}

export const productGrid = (list) => html`<div class="products">${list.map(productCard)}</div>`;
export const skeletonGrid = (n = 8) => html`<div class="products">${Array.from({ length: n }, () => html`<div class="skeleton"></div>`)}</div>`;

export const qtyStepper = (id, qty, max) => html`<div class="qty" data-qty="${id}">
  <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
  <input type="number" min="1" max="${max}" value="${qty}" aria-label="Quantity">
  <button type="button" data-step="1" aria-label="Increase quantity">+</button></div>`;

/* Recently viewed products are remembered in this browser only. */
const RV = 'dukaan_recent';
export const recentIds = () => { try { return JSON.parse(localStorage.getItem(RV)) || []; } catch { return []; } };
export function rememberViewed(id) {
  try { localStorage.setItem(RV, JSON.stringify([id, ...recentIds().filter((x) => x !== id)].slice(0, 8))); } catch { /* storage unavailable */ }
}

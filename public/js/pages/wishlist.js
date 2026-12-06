import { api } from '../api.js';
import { html, render, emptyState } from '../ui.js';
import { productGrid } from '../components.js';

export default async function wishlist({ view, title }) {
  title('Wishlist');
  const { products } = await api('/me/wishlist');
  render(view, html`<div class="container"><div class="page-head"><h1>Your wishlist</h1></div>
    ${products.length ? productGrid(products) : emptyState('♡', 'Nothing saved yet', 'Tap the heart on any product to save it for later.', '<a class="btn" href="#/shop">Browse products</a>')}</div>`);
}

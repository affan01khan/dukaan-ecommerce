import { api } from '../api.js';
import { html, render, money } from '../ui.js';
import { productGrid, skeletonGrid, recentIds } from '../components.js';
import { state } from '../store.js';
import { go, qs } from '../app.js';

export default async function home({ view, title }) {
  title('Online store');
  render(view, html`<div class="container"><div class="hero"><div></div><div></div></div>${skeletonGrid(4)}</div>`);
  const rids = recentIds();
  const [{ categories: all }, featured, newest, deals, recent] = await Promise.all([
    api('/categories'), api('/products?featured=1&limit=8'), api('/products?sort=newest&limit=4'), api('/products?deals=1&sort=discount&in_stock=1&limit=4'),
    rids.length ? api('/products?ids=' + rids.join(',')) : Promise.resolve({ products: [] }),
  ]);

  const categories = [...all].sort((a, b) => b.product_count - a.product_count || a.name.localeCompare(b.name));
  render(view, html`<div class="container">
    <section class="hero">
      <div>
        <h1>Everything you need, delivered to your door.</h1>
        <p class="lead">Electronics, fashion, home and more from one store. Pay with Cash on Delivery and track every order from the moment you place it.</p>
        <form id="hero-search" role="search"><input type="search" name="q" placeholder="Try “earbuds”, “kurta” or “notebook”" aria-label="Search products"><button class="btn lg">Search</button></form>
        <div class="chips" aria-label="Popular categories">${categories.slice(0, 5).map((c) => html`<a class="chip" href="#/shop?category=${c.slug}">${c.icon} ${c.name}</a>`)}</div>
      </div>
      <div class="mosaic" aria-label="Shop by category">
        ${categories.slice(0, 6).map((c) => html`<a class="tile" href="#/shop?category=${c.slug}" style="background-image:linear-gradient(180deg,rgba(8,16,28,0) 35%,rgba(8,16,28,.78)),url('${c.image || ''}')"><b>${c.name}</b><span>${c.product_count} products</span></a>`)}
      </div>
    </section>

    <section class="trust" aria-label="Why shop with us">
      <div><span class="e">💵</span><div><b>Cash on Delivery</b><span class="muted">Pay when your order arrives, or use card in test mode.</span></div></div>
      <div><span class="e">🚚</span><div><b>Free delivery over ${money(state.config.freeShippingOver)}</b><span class="muted">Otherwise a flat ${money(state.config.shippingFee)} anywhere in Pakistan.</span></div></div>
      <div><span class="e">📦</span><div><b>Track every order</b><span class="muted">See each step from confirmed to delivered.</span></div></div>
    </section>

    <section class="promo">
      <div><h2>Your first order, 10% off</h2><p>Enter <b>WELCOME10</b> in your cart. Delivery is free on orders over ${money(state.config.freeShippingOver)}.</p></div>
      <a class="btn lg" href="#/shop">Start shopping</a>
    </section>

    <div class="section-head"><h2>Biggest discounts</h2><a href="#/shop?deals=1&sort=discount">See all deals</a></div>
    ${productGrid(deals.products)}

    <div class="section-head"><h2>Featured picks</h2><a href="#/shop?featured=1">See all featured</a></div>
    ${productGrid(featured.products)}

    <div class="section-head"><h2>New arrivals</h2><a href="#/shop?sort=newest">See all new</a></div>
    ${productGrid(newest.products)}

    ${recent.products.length ? html`<div class="section-head"><h2>Recently viewed</h2></div>${productGrid(rids.map((id) => recent.products.find((p) => p.id === id)).filter(Boolean).slice(0, 4))}` : ''}
  </div>`);

  view.querySelector('#hero-search').addEventListener('submit', (e) => {
    e.preventDefault();
    go('/shop' + qs({ q: new FormData(e.target).get('q').trim() }));
  });
}

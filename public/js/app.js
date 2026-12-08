import { html, raw, render, $, $$, toast, esc } from './ui.js';
import { api } from './api.js';
import { state, init, subscribe, addToCart, toggleWishlist, signOut, isAdmin } from './store.js';

const view = () => $('#view');

/* ---------- route table (hash router): [pattern, loader, guard] ---------- */
const R = [
  [/^\/$/, () => import('./pages/home.js')],
  [/^\/shop$/, () => import('./pages/shop.js')],
  [/^\/product\/([^/]+)$/, () => import('./pages/product.js')],
  [/^\/cart$/, () => import('./pages/cart.js')],
  [/^\/checkout$/, () => import('./pages/checkout.js'), 'auth'],
  [/^\/orders$/, () => import('./pages/orders.js'), 'auth'],
  [/^\/orders\/(\d+)$/, () => import('./pages/order.js'), 'auth'],
  [/^\/account$/, () => import('./pages/account.js'), 'auth'],
  [/^\/wishlist$/, () => import('./pages/wishlist.js'), 'auth'],
  [/^\/(about|contact|faq|shipping|privacy|terms)$/, () => import('./pages/info.js')],
  [/^\/login$/, () => import('./pages/auth.js')],
  [/^\/register$/, () => import('./pages/auth.js')],
  [/^\/admin$/, () => import('./admin/dashboard.js'), 'admin'],
  [/^\/admin\/products$/, () => import('./admin/products.js'), 'admin'],
  [/^\/admin\/categories$/, () => import('./admin/categories.js'), 'admin'],
  [/^\/admin\/orders$/, () => import('./admin/orders.js'), 'admin'],
  [/^\/admin\/users$/, () => import('./admin/users.js'), 'admin'],
  [/^\/admin\/coupons$/, () => import('./admin/coupons.js'), 'admin'],
  [/^\/admin\/reviews$/, () => import('./admin/reviews.js'), 'admin'],
  [/^\/admin\/messages$/, () => import('./admin/messages.js'), 'admin'],
  [/^\/admin\/subscribers$/, () => import('./admin/subscribers.js'), 'admin'],
];

export const go = (path) => { location.hash = '#' + path; };
export const qs = (obj) => { const p = new URLSearchParams(); Object.entries(obj).forEach(([k, v]) => v !== '' && v != null && p.set(k, v)); const s = p.toString(); return s ? '?' + s : ''; };
const parse = () => { const raw = location.hash.slice(1) || '/'; const [path, q = ''] = raw.split('?'); return { path: path.replace(/(.)\/$/, '$1'), query: Object.fromEntries(new URLSearchParams(q)) }; };

let navToken = 0;
async function route() {
  const token = ++navToken;
  const { path, query } = parse();
  const hit = R.map(([re, load, guard]) => [re.exec(path), load, guard]).find(([m]) => m);
  $$('dialog').forEach((d) => d.close());
  if (hit && hit[2] === 'auth' && !state.user) return go('/login' + qs({ next: location.hash.slice(1) }));
  if (hit && hit[2] === 'admin' && !isAdmin()) return state.user ? (toast('Admin access required', 'err'), go('/')) : go('/login' + qs({ next: location.hash.slice(1) }));

  const v = view();
  v.innerHTML = '<div class="loading">Loading…</div>';
  window.scrollTo(0, 0);
  document.title = 'Dukaan | Online store';
  setActiveNav(path);
  try {
    if (!hit) { v.innerHTML = notFound(); return; }
    const mod = await hit[1]();
    if (token !== navToken) return; // a newer navigation started
    v.innerHTML = '';
    await mod.default({ view: v, params: hit[0].slice(1), query, path, title: (t) => { document.title = `${t} | Dukaan`; } });
  } catch (e) {
    if (token !== navToken) return;
    console.error(e);
    v.innerHTML = e.status === 404
      ? notFound(e.message)
      : `<div class="container empty"><div class="e">⚠️</div><h3>Something went wrong</h3><p>${esc(e.message)}</p><button class="btn" id="retry">Try again</button></div>`;
    $('#retry')?.addEventListener('click', route);
  }
}
const notFound = (msg = 'The page you are looking for does not exist.') =>
  `<div class="container empty"><div class="e">🧭</div><h3>Nothing here</h3><p>${esc(msg)}</p><a class="btn" href="#/shop">Browse products</a></div>`;

/* ---------- shell ---------- */
const icon = {
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20.5" r="1.3"/><circle cx="17" cy="20.5" r="1.3"/></svg>',
  heart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/></svg>',
  user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
};

function shell() {
  $('#app').innerHTML = `
  <div class="strip">Free delivery on orders over Rs ${state.config.freeShippingOver.toLocaleString('en-PK')}. Cash on Delivery available everywhere in Pakistan.</div>
  <header class="header"><div class="container">
    <a class="logo" href="#/" aria-label="Dukaan home">dukaan<i></i></a>
    <form class="search" role="search" id="search-form">${icon.search}<input type="search" name="q" placeholder="Search products" aria-label="Search products" autocomplete="off"></form>
    <nav class="nav" id="nav" aria-label="Main"></nav>
  </div></header>
  <main id="view" tabindex="-1"></main>
  <footer class="footer"><div class="container">
    <div class="cols">
      <div><a class="logo" href="#/">dukaan<i></i></a><p class="muted" style="margin-top:.6rem;max-width:30ch">Quality everyday products, delivered across Pakistan with Cash on Delivery.</p>
        <form id="news" class="news"><label for="nl" class="sr">Email for offers</label><input id="nl" type="email" name="email" placeholder="Your email for offers" required><button class="btn sm">Subscribe</button></form><p class="news-msg muted" role="status"></p></div>
      <div><h4>Shop</h4><ul><li><a href="#/shop">All products</a></li><li><a href="#/shop?deals=1&sort=discount">Deals</a></li><li><a href="#/shop?featured=1">Featured</a></li><li><a href="#/shop?sort=price_asc">Lowest price</a></li></ul></div>
      <div><h4>Account</h4><ul><li><a href="#/account">My profile</a></li><li><a href="#/orders">Track orders</a></li><li><a href="#/wishlist">Wishlist</a></li></ul></div>
      <div><h4>Help</h4><ul><li><a href="#/faq">FAQ</a></li><li><a href="#/shipping">Shipping and returns</a></li><li><a href="#/contact">Contact us</a></li><li><a href="#/about">About us</a></li></ul></div>
    </div>
    <div class="fine row spread"><span>© ${new Date().getFullYear()} Dukaan. All rights reserved.</span><span><a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a></span></div>
  </div></footer>`;
  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    go('/shop' + qs({ q: new FormData(e.target).get('q').trim() }));
  });
  $('#news').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('.news-msg');
    try { await api('/newsletter', { method: 'POST', body: { email: new FormData(e.target).get('email') } }); e.target.reset(); msg.textContent = 'Thank you for subscribing.'; }
    catch (err) { msg.textContent = err.message; }
  });
  renderNav();
}

function renderNav() {
  const nav = $('#nav');
  if (!nav) return;
  const u = state.user;
  const here = parse().path;
  render(nav, html`
    <a href="#/shop" class="${here === '/shop' ? 'active' : ''}"><span class="label">Shop</span></a>
    <a href="#/wishlist" aria-label="Wishlist">${raw(icon.heart)}${state.wishlist.size ? html`<span class="count">${state.wishlist.size}</span>` : ''}</a>
    <a href="#/cart" aria-label="Cart, ${state.cart.count} items">${raw(icon.cart)}${state.cart.count ? html`<span class="count">${state.cart.count}</span>` : ''}</a>
    <button class="link" data-theme-toggle aria-label="Toggle dark mode" title="Toggle dark mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>
    ${u ? html`<div class="menu" id="user-menu">
        <button class="link" data-menu aria-haspopup="true" aria-expanded="false">${raw(icon.user)}<span class="label">${u.name.split(' ')[0]}</span></button>
        <div class="menu-list" role="menu">
          <div class="who">${u.email}</div>
          ${u.role === 'admin' ? html`<a href="#/admin" role="menuitem">Admin dashboard</a>` : ''}
          <a href="#/account" role="menuitem">My profile</a><a href="#/orders" role="menuitem">My orders</a><a href="#/wishlist" role="menuitem">Wishlist</a>
          <button data-logout role="menuitem">Sign out</button>
        </div></div>`
      : html`<a href="#/login" class="btn sm">Sign in</a>`}`);
}
function setActiveNav() { renderNav(); }

/* ---------- global event delegation ---------- */
document.addEventListener('click', async (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    e.preventDefault();
    add.disabled = true;
    try { await addToCart(Number(add.dataset.add), Number(add.dataset.qty || 1)); toast('Added to your cart'); }
    catch (err) { toast(err.message, 'err'); }
    add.disabled = false;
    return;
  }
  const wish = e.target.closest('[data-wish]');
  if (wish) {
    e.preventDefault();
    if (!state.user) { toast('Sign in to save items to your wishlist', 'warn'); return go('/login' + qs({ next: location.hash.slice(1) })); }
    try {
      const on = await toggleWishlist(Number(wish.dataset.wish));
      $$(`[data-wish="${wish.dataset.wish}"]`).forEach((b) => { b.setAttribute('aria-pressed', on); b.textContent = on ? '♥' : '♡'; });
      toast(on ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) { toast(err.message, 'err'); }
    return;
  }
  if (e.target.closest('[data-logout]')) {
    await signOut(); toast('You have been signed out'); go('/');
    return;
  }
  if (e.target.closest('[data-theme-toggle]')) {
    const dark = (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('dukaan_theme', next); } catch { /* ignore */ }
    return;
  }
  const menu = e.target.closest('[data-menu]');
  $$('.menu.open').forEach((m) => { if (!menu || m !== menu.parentElement) m.classList.remove('open'); });
  if (menu) { const m = menu.parentElement; m.classList.toggle('open'); menu.setAttribute('aria-expanded', m.classList.contains('open')); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.menu.open').forEach((m) => m.classList.remove('open')); });

window.addEventListener('dukaan:unauth', () => {
  if (state.user) { state.user = null; renderNav(); toast('Your session expired. Please sign in again.', 'warn'); go('/login'); }
});
window.addEventListener('hashchange', route);
subscribe(renderNav);

(async function boot() {
  try {
    await init();
    shell();
    await route();
  } catch (e) {
    $('#app').innerHTML = `<div class="container empty"><div class="e">🔌</div><h3>Cannot load the store</h3><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Reload</button></div>`;
  }
})();

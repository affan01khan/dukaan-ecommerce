import { api } from '../api.js';
import { html, raw, render, $, $$, money, fmtDate, stars, img, toast, formData, setBusy, confirmDialog } from '../ui.js';
import { productCard, rememberViewed } from '../components.js';
import { state, addToCart } from '../store.js';
import { go, qs } from '../app.js';

export default async function product({ view, params, title }) {
  const { product: p, related, breakdown } = await api(`/products/${params[0]}`);
  title(p.name);
  rememberViewed(p.id);
  const off = p.compare_price > p.price ? Math.round((1 - p.price / p.compare_price) * 100) : 0;
  const stock = p.stock < 1 ? ['out', 'Out of stock'] : p.stock <= state.config.lowStock ? ['low', `Only ${p.stock} left`] : ['ok', 'In stock'];
  const wished = state.wishlist.has(p.id);
  const totalReviews = Object.values(breakdown).reduce((a, b) => a + b, 0);

  render(view, html`<div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a> / <a href="#/shop?category=${p.category_slug}">${p.category_name}</a> / ${p.name}</nav>
    <div class="pdp">
      <div class="hero-img">${img(p.image, p.name)}</div>
      <div>
        <a href="#/shop?category=${p.category_slug}" class="muted">${p.category_name}</a>
        <h1 style="font-size:2.1rem;margin-top:.2rem">${p.name}</h1>
        <div class="rate">${p.review_count ? html`${stars(p.rating)} <a href="#reviews" id="to-reviews">${p.rating} from ${p.review_count} review${p.review_count > 1 ? 's' : ''}</a>` : 'No reviews yet'}</div>
        <div class="big-price"><b>${money(p.price)}</b>${off ? html`<span class="was">${money(p.compare_price)}</span><span class="off">Save ${off}%</span>` : ''}</div>
        <p class="stock ${stock[0]}">${stock[1]}${p.sku ? html` <span class="muted" style="font-weight:400">· SKU ${p.sku}</span>` : ''}</p>
        <p style="max-width:60ch">${p.description}</p>
        ${p.stock > 0 ? html`<div class="row" style="margin:1.5rem 0 1rem">
          <div class="qty" id="qty"><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><input type="number" id="qty-input" min="1" max="${p.stock}" value="1" aria-label="Quantity"><button type="button" data-step="1" aria-label="Increase quantity">+</button></div>
          <button class="btn lg" id="add">Add to cart</button>
          <button class="btn lg secondary" id="buy">Buy now</button>
          <button class="btn lg secondary" data-wish="${p.id}" aria-pressed="${wished}" style="width:3.4rem;padding:.85rem 0" aria-label="Toggle wishlist">${wished ? '♥' : '♡'}</button>
        </div>` : html`<div class="row" style="margin:1.5rem 0"><button class="btn lg" disabled>Sold out</button><button class="btn lg secondary" data-wish="${p.id}" aria-pressed="${wished}" style="width:3.4rem;padding:.85rem 0">${wished ? '♥' : '♡'}</button></div>`}
        <div class="perks"><div><b>Delivery</b><span>3 to 5 working days. Free over ${money(state.config.freeShippingOver)}, otherwise ${money(state.config.shippingFee)}.</span></div>
          <div><b>Payment</b><span>Cash on Delivery${state.config.online_payment ? ' or pay online' : ''}.</span></div>
          <div><b>Cancel</b><span>Any time before it ships.</span></div></div>
        <div class="row" style="margin-top:1rem"><span class="muted">Share</span><a class="btn sm secondary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(p.name + ' ' + location.href)}">WhatsApp</a><button class="btn sm secondary" id="copy-link">Copy link</button></div>
      </div>
    </div>

    <section class="reviews" id="reviews" aria-labelledby="rv-h">
      <div>
        <h2 id="rv-h">Customer reviews</h2>
        ${totalReviews ? html`<div class="row"><b style="font:700 2.4rem var(--display)">${p.rating}</b><div>${stars(p.rating)}<div class="muted">${totalReviews} rating${totalReviews > 1 ? 's' : ''}</div></div></div>
          <div class="bars">${[5, 4, 3, 2, 1].map((n) => html`<div class="bar"><span>${n}★</span><div class="track"><div class="fill" style="width:${(breakdown[n] / totalReviews) * 100}%"></div></div><span>${breakdown[n]}</span></div>`)}</div>` : html`<p class="muted">Be the first to review this product.</p>`}
        <div id="review-form-wrap" style="margin-top:1.25rem"></div>
      </div>
      <div id="review-list" aria-live="polite"><p class="muted">Loading reviews…</p></div>
    </section>

    ${related.length ? html`<div class="section-head"><h2>You may also like</h2></div><div class="products">${related.map(productCard)}</div>` : ''}
  </div>`);

  /* quantity + purchase */
  const input = $('#qty-input', view);
  if (input) {
    const clamp = () => { input.value = Math.min(p.stock, Math.max(1, parseInt(input.value, 10) || 1)); return Number(input.value); };
    $$('#qty [data-step]', view).forEach((b) => b.addEventListener('click', () => { input.value = Number(input.value) + Number(b.dataset.step); clamp(); }));
    input.addEventListener('change', clamp);
    $('#add', view).addEventListener('click', async (e) => { setBusy(e.target, true); try { await addToCart(p.id, clamp()); toast('Added to your cart'); } catch (err) { toast(err.message, 'err'); } setBusy(e.target, false); });
    $('#buy', view).addEventListener('click', async (e) => { setBusy(e.target, true); try { await addToCart(p.id, clamp()); go('/checkout'); } catch (err) { toast(err.message, 'err'); setBusy(e.target, false); } });
  }
  $('#copy-link', view)?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch { toast('Copy the address from your browser bar', 'warn'); } });
  $('#to-reviews', view)?.addEventListener('click', (e) => { e.preventDefault(); $('#reviews', view).scrollIntoView({ behavior: 'smooth' }); });

  /* reviews */
  async function loadReviews() {
    const { reviews } = await api(`/products/${p.id}/reviews`);
    const mine = reviews.find((r) => r.user_id === state.user?.id);
    render($('#review-list', view), reviews.length
      ? html`${reviews.map((r) => html`<article class="review"><div class="row spread"><div class="row">${stars(r.rating)}<b>${r.title || ''}</b></div><span class="muted">${fmtDate(r.created_at)}</span></div>
          <div class="muted" style="font-size:.85rem">${r.user_name} ${r.verified ? html`<span class="verified">Verified purchase</span>` : ''}</div>${r.body ? html`<p style="margin:.4rem 0 0">${r.body}</p>` : ''}</article>`)}`
      : html`<p class="muted">No reviews yet.</p>`);
    const wrap = $('#review-form-wrap', view);
    if (!state.user) return render(wrap, html`<a class="btn secondary" href="#/login${qs({ next: location.hash.slice(1) })}">Sign in to write a review</a>`);
    render(wrap, html`<h3>${mine ? 'Edit your review' : 'Write a review'}</h3>
      <form id="rf"><div class="field"><label>Your rating</label><div class="star-input">${[5, 4, 3, 2, 1].map((n) => html`<input type="radio" name="rating" id="st${n}" value="${n}" ${mine?.rating === n ? 'checked' : ''} required><label for="st${n}" title="${n} stars" aria-label="${n} stars">★</label>`)}</div></div>
      <div class="field"><label for="rt">Title</label><input id="rt" name="title" maxlength="100" value="${mine?.title || ''}"></div>
      <div class="field"><label for="rb">Review</label><textarea id="rb" name="body" maxlength="1500">${mine?.body || ''}</textarea></div>
      <p class="form-error" role="alert"></p>
      <div class="row"><button class="btn">${mine ? 'Update review' : 'Post review'}</button>${mine ? html`<button type="button" class="btn secondary danger" id="rdel">Delete</button>` : ''}</div></form>`);
    $('#rf', view).addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.submitter; setBusy(btn, true, 'Saving…');
      try { await api(`/products/${p.id}/reviews`, { method: 'POST', body: formData(e.target) }); toast('Thanks for your review'); location.reload(); }
      catch (err) { $('.form-error', view).textContent = err.message; setBusy(btn, false); }
    });
    $('#rdel', view)?.addEventListener('click', async () => {
      if (!(await confirmDialog('Delete your review?', { confirmText: 'Delete', danger: true }))) return;
      await api(`/products/${p.id}/reviews/mine`, { method: 'DELETE' }); toast('Review deleted'); location.reload();
    });
  }
  loadReviews();
}

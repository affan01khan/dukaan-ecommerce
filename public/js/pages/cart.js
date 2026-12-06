import { html, render, $, $$, money, img, emptyState, toast } from '../ui.js';
import { state, refreshCart, setQty, removeItem, setCoupon } from '../store.js';
import { qtyStepper } from '../components.js';
import { go, qs } from '../app.js';

export function summary(c, { showCoupon = true } = {}) {
  const left = Math.max(0, state.config.freeShippingOver - (c.subtotal - c.discount));
  return html`<div class="sum">
    <div><span>Subtotal (${c.count} item${c.count === 1 ? '' : 's'})</span><span>${money(c.subtotal)}</span></div>
    ${c.discount ? html`<div class="save"><span>Coupon ${c.coupon}</span><span>-${money(c.discount)}</span></div>` : ''}
    <div><span>Delivery</span><span>${c.shipping ? money(c.shipping) : 'Free'}</span></div>
    <div class="total"><span>Total</span><span>${money(c.total)}</span></div></div>
    ${c.subtotal > 0 ? html`<p class="muted" style="font-size:.85rem;margin:.75rem 0 0">${left > 0 ? `Add ${money(left)} more for free delivery.` : 'You have free delivery.'}</p>
      <div class="free-bar"><span style="width:${Math.min(100, ((c.subtotal - c.discount) / state.config.freeShippingOver) * 100)}%"></span></div>` : ''}`;
}

export default async function cart({ view, title }) {
  title('Your cart');
  await refreshCart();
  draw();

  function draw() {
    const c = state.cart;
    if (!c.items.length) {
      return render(view, html`<div class="container">${emptyState('🛒', 'Your cart is empty', 'Add something you like and it will show up here.', '<a class="btn" href="#/shop">Start shopping</a>')}</div>`);
    }
    render(view, html`<div class="container"><div class="page-head"><h1>Your cart</h1></div>
      <div class="two-col">
        <section class="panel" aria-label="Cart items">
          ${c.items.map((i) => html`<div class="line">
            <a href="#/product/${i.slug}">${img(i.image, i.name)}</a>
            <div><a class="name" href="#/product/${i.slug}">${i.name}</a>
              <div class="muted">${money(i.price)} each${i.stock <= 5 ? html` · <span style="color:#b45309">Only ${i.stock} left</span>` : ''}</div>
              <div class="ctrl">${qtyStepper(i.product_id, i.qty, i.stock)}<button class="btn ghost sm" data-remove="${i.product_id}">Remove</button></div></div>
            <div class="right"><b>${money(i.line_total)}</b></div></div>`)}
        </section>
        <aside class="panel sticky" aria-label="Order summary"><h2>Order summary</h2>
          <form class="coupon" id="coupon"><input name="code" placeholder="Coupon code" value="${state.coupon}" aria-label="Coupon code"><button class="btn secondary">Apply</button></form>
          ${c.coupon_error ? html`<p class="form-error">${c.coupon_error}</p>` : c.coupon ? html`<p class="save" style="color:var(--ok);font-weight:600;margin:-.5rem 0 .75rem">Coupon ${c.coupon} applied <button class="btn ghost sm" id="rm-coupon">Remove</button></p>` : html`<p class="muted" style="font-size:.82rem;margin:-.5rem 0 .75rem">Try WELCOME10 for 10% off.</p>`}
          ${summary(c)}
          <a class="btn lg block" href="#/checkout" id="checkout" style="margin-top:.75rem">Checkout</a>
          <a class="btn ghost block" href="#/shop" style="margin-top:.5rem">Continue shopping</a>
        </aside></div></div>`);
    bind();
  }

  function bind() {
    $$('[data-qty]', view).forEach((box) => {
      const id = Number(box.dataset.qty);
      const input = $('input', box);
      const apply = async (n) => { try { await setQty(id, n); } catch (e) { toast(e.message, 'err'); await refreshCart(); } draw(); };
      $$('[data-step]', box).forEach((b) => b.addEventListener('click', () => apply(Number(input.value) + Number(b.dataset.step))));
      input.addEventListener('change', () => apply(Math.max(1, parseInt(input.value, 10) || 1)));
    });
    $$('[data-remove]', view).forEach((b) => b.addEventListener('click', async () => { await removeItem(Number(b.dataset.remove)); toast('Item removed'); draw(); }));
    $('#coupon', view).addEventListener('submit', async (e) => {
      e.preventDefault();
      await setCoupon(new FormData(e.target).get('code'));
      if (state.cart.coupon) toast(`Coupon ${state.cart.coupon} applied`);
      draw();
    });
    $('#rm-coupon', view)?.addEventListener('click', async () => { await setCoupon(''); draw(); });
    $('#checkout', view).addEventListener('click', (e) => {
      if (!state.user) { e.preventDefault(); toast('Sign in to complete your order. Your cart will be kept.', 'warn'); go('/login' + qs({ next: '/checkout' })); }
    });
  }
}

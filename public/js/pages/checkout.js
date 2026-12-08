import { api } from '../api.js';
import { html, raw, render, $, $$, money, img, toast, formData, setBusy } from '../ui.js';
import { state, refreshCart, setCoupon } from '../store.js';
import { summary } from './cart.js';
import { go } from '../app.js';

export default async function checkout({ view, title }) {
  title('Checkout');
  await refreshCart();
  if (!state.cart.items.length) { toast('Your cart is empty', 'warn'); return go('/cart'); }
  const { addresses } = await api('/me/addresses');
  const c = state.cart;
  const def = addresses.find((a) => a.is_default) || addresses[0];
  const prov = state.config.provinces;

  render(view, html`<div class="container"><div class="page-head"><h1>Checkout</h1></div>
  <ol class="progress" aria-label="Checkout progress"><li class="done">Cart</li><li class="now">Details and payment</li><li>Confirmation</li></ol>
  <form id="co" class="two-col" novalidate>
    <div class="stack">
      <section class="panel"><h2>Delivery address</h2>
        ${addresses.length ? html`${addresses.map((a) => html`<label class="choice"><input type="radio" name="addr" value="${a.id}" ${a === def ? 'checked' : ''}><span><b>${a.label}</b> · ${a.full_name}<small>${a.line1}, ${a.city}, ${a.province} ${a.postal_code} · ${a.phone}</small></span></label>`)}
          <label class="choice"><input type="radio" name="addr" value="new"><span><b>Use a new address</b></span></label>` : html`<input type="hidden" name="addr" value="new">`}
        <div id="new-addr" class="${addresses.length ? 'hidden' : ''}" style="margin-top:1rem">
          <div class="grid2"><div class="field"><label for="a-name">Full name</label><input id="a-name" name="full_name" autocomplete="name" value="${state.user.name}"></div>
            <div class="field"><label for="a-phone">Phone</label><input id="a-phone" name="phone" type="tel" autocomplete="tel" placeholder="03XX-XXXXXXX" value="${state.user.phone || ''}"></div></div>
          <div class="field"><label for="a-line">Street address</label><input id="a-line" name="line1" autocomplete="street-address" placeholder="House, street, area"></div>
          <div class="grid3"><div class="field"><label for="a-city">City</label><input id="a-city" name="city" autocomplete="address-level2"></div>
            <div class="field"><label for="a-prov">Province</label><select id="a-prov" name="province">${prov.map((p) => html`<option>${p}</option>`)}</select></div>
            <div class="field"><label for="a-zip">Postal code</label><input id="a-zip" name="postal_code" autocomplete="postal-code"></div></div>
          <div class="check"><input type="checkbox" id="save" name="save_address" checked><label for="save">Save this address for next time</label></div>
        </div>
      </section>
      <section class="panel"><h2>Payment</h2>
        <label class="choice"><input type="radio" name="pay" value="cod" checked><span><b>Cash on Delivery</b><small>Pay in cash when your order arrives.</small></span></label>
        ${state.config.online_payment ? html`<label class="choice"><input type="radio" name="pay" value="card"><span><b>${state.config.online_payment}</b><small>You will be taken to the secure payment page and brought back here. We never see or store your card details.</small></span></label>` : ''}
      </section>
      <section class="panel"><h2>Order notes <span class="muted" style="font-weight:400;font-size:.9rem">(optional)</span></h2><textarea name="notes" maxlength="300" placeholder="Delivery instructions, landmark, preferred time…" aria-label="Order notes"></textarea></section>
    </div>
    <aside class="panel sticky"><h2>Your order</h2>
      ${c.items.map((i) => html`<div class="row" style="flex-wrap:nowrap;margin-bottom:.6rem">${img(i.image, i.name, 'thumb')}<div style="flex:1;font-size:.9rem"><b>${i.name}</b><div class="muted">Qty ${i.qty}</div></div><b>${money(i.line_total)}</b></div>`)}
      <hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">
      ${summary(c)}
      ${c.coupon_error ? html`<p class="form-error">${c.coupon_error}</p>` : ''}
      <p class="form-error" id="err" role="alert"></p>
      <button class="btn lg block" id="place">Place order · ${money(c.total)}</button>
      <p class="muted center" style="font-size:.8rem;margin-top:.75rem">By placing your order you agree to our store policies.</p>
    </aside>
  </form></div>`);
  view.querySelectorAll('.thumb').forEach((t) => { t.style.cssText = 'width:48px;height:48px;border-radius:6px;object-fit:cover'; });

  const form = $('#co', view);
  const toggle = () => {
    const a = form.elements.addr?.value ?? form.querySelector('[name=addr]').value;
    $('#new-addr', view).classList.toggle('hidden', a !== 'new');
  };
  form.addEventListener('change', toggle);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = formData(form);
    const body = { payment_method: f.pay, notes: f.notes, coupon: state.cart.coupon || undefined };
    if (f.addr !== 'new') body.address_id = Number(f.addr);
    else { body.address = { label: 'Home', full_name: f.full_name, phone: f.phone, line1: f.line1, city: f.city, province: f.province, postal_code: f.postal_code }; body.save_address = !!f.save_address; }
    const btn = $('#place', view); setBusy(btn, true, 'Placing order…'); $('#err', view).textContent = '';
    try {
      const { order, payment_url } = await api('/orders', { method: 'POST', body });
      await setCoupon('');
      await refreshCart();
      if (payment_url) { toast('Order created. Taking you to the payment page…'); location.href = payment_url; return; }
      toast('Order placed. Thank you!');
      go(`/orders/${order.id}?placed=1`);
    } catch (err) {
      $('#err', view).textContent = err.message;
      setBusy(btn, false);
      if (err.status === 409) refreshCart();
    }
  });
}

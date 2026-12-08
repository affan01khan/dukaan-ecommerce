import { api } from '../api.js';
import { html, render, $, money, fmtDate, fmtDateTime, img, badge, toast, confirmDialog, cap } from '../ui.js';
import { go } from '../app.js';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function orderBody(o) {
  const idx = STEPS.indexOf(o.status);
  return html`
    ${o.status !== 'cancelled' ? html`<div class="steps" aria-label="Order progress">${STEPS.map((s, i) => html`<div class="${i <= idx ? 'done' : ''}">${cap(s)}</div>`)}</div>` : ''}
    <div class="two-col">
      <div class="stack">
        <section class="panel"><h2>Items</h2>
          ${o.items.map((i) => html`<div class="line">${img(i.image, i.name)}<div><b>${i.name}</b><div class="muted">${money(i.price)} × ${i.qty}</div></div><div class="right"><b>${money(i.price * i.qty)}</b></div></div>`)}
        </section>
        <section class="panel"><h2>Tracking</h2>
          <ol class="timeline">${[...o.events].reverse().map((e) => html`<li class="${e.status === 'cancelled' ? 'cancelled' : ''}"><b>${cap(e.status)}</b> <span class="muted">${fmtDateTime(e.created_at)}</span><div class="muted">${e.note}</div></li>`)}</ol>
        </section>
      </div>
      <aside class="stack">
        <section class="panel sum"><h3>Payment</h3>
          <div><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
          ${o.discount ? html`<div class="save"><span>Coupon ${o.coupon_code}</span><span>-${money(o.discount)}</span></div>` : ''}
          <div><span>Delivery</span><span>${o.shipping ? money(o.shipping) : 'Free'}</span></div>
          <div class="total"><span>Total</span><span>${money(o.total)}</span></div>
          <div style="margin-top:.6rem"><span>${o.payment_method === 'cod' ? 'Cash on Delivery' : `Card ${o.payment_ref}`}</span>${badge(o.payment_status)}</div>
        </section>
        <section class="panel"><h3>Delivery address</h3><p style="margin:0">${o.ship_name}<br>${o.ship_line1}<br>${o.ship_city}, ${o.ship_province} ${o.ship_postal}<br>${o.ship_phone}</p>
          ${o.notes ? html`<p class="muted" style="margin:.75rem 0 0">Note: ${o.notes}</p>` : ''}</section>
      </aside>
    </div>`;
}

export default async function order({ view, params, query, title }) {
  const { order: o } = await api(`/orders/${params[0]}`);
  title(`Order ${o.order_no}`);
  render(view, html`<div class="container">
    ${query.paid === '1' ? html`<div class="panel" style="margin-top:1.5rem;border-color:var(--ok)"><h2 style="margin:0 0 .25rem">Payment received</h2><p class="muted" style="margin:0">Thank you. Your payment for <b>${o.order_no}</b> was successful.</p></div>` : ''}
    ${query.paid === '0' ? html`<div class="panel" style="margin-top:1.5rem;border-color:var(--danger)"><h2 style="margin:0 0 .25rem">Payment not completed</h2><p class="muted" style="margin:0">Your order is saved but unpaid. You can try again below.</p></div>` : ''}
    ${query.placed ? html`<div class="panel" style="margin-top:1.5rem;border-color:var(--ok)"><h2 style="margin:0 0 .25rem">Thank you, your order is placed</h2><p class="muted" style="margin:0">We sent it to the store team. Keep your order number handy: <b>${o.order_no}</b>.</p></div>` : ''}
    <div class="page-head row spread"><div><h1>Order ${o.order_no} ${badge(o.status)}</h1><p class="muted">Placed on ${fmtDate(o.created_at)}</p></div>
      <div class="row no-print">${o.payment_method === 'card' && o.payment_status === 'unpaid' && o.status !== 'cancelled' ? html`<button class="btn" id="paynow">Pay now ${money(o.total)}</button>` : ''}<button class="btn secondary" id="print">Print invoice</button>${['pending', 'confirmed'].includes(o.status) ? html`<button class="btn secondary danger" id="cancel">Cancel order</button>` : ''}</div></div>
    ${orderBody(o)}
    <p class="no-print" style="margin-top:1.5rem"><a href="#/orders">Back to all orders</a></p></div>`);
  $('#paynow', view)?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { const { payment_url } = await api(`/orders/${o.id}/pay`, { method: 'POST' }); location.href = payment_url; }
    catch (err) { toast(err.message, 'err'); e.target.disabled = false; }
  });
  $('#print', view).addEventListener('click', () => window.print());
  $('#cancel', view)?.addEventListener('click', async () => {
    if (!(await confirmDialog('The items will go back into stock and this cannot be undone.', { confirmText: 'Cancel order', danger: true, title: 'Cancel this order?' }))) return;
    try { await api(`/orders/${o.id}/cancel`, { method: 'POST' }); toast('Order cancelled'); location.reload(); }
    catch (e) { toast(e.message, 'err'); }
  });
}

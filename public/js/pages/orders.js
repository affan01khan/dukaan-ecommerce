import { api } from '../api.js';
import { html, render, money, fmtDate, img, badge, emptyState } from '../ui.js';

export default async function orders({ view, title }) {
  title('My orders');
  const { orders } = await api('/orders');
  render(view, html`<div class="container"><div class="page-head"><h1>My orders</h1><p class="muted">Select an order to see delivery progress.</p></div>
    ${orders.length ? orders.map((o) => html`<a class="order-card" href="#/orders/${o.id}">${img(o.image, o.first_item)}
      <div><b>${o.order_no}</b> ${badge(o.status)}<div class="muted">${fmtDate(o.created_at)} · ${o.item_count} item${o.item_count > 1 ? 's' : ''} · ${o.first_item}${o.item_count > 1 ? ' and more' : ''}</div></div>
      <div class="right"><b>${money(o.total)}</b><div class="muted" style="font-size:.85rem">${o.payment_method === 'cod' ? 'Cash on Delivery' : 'Paid online'}</div></div></a>`)
      : emptyState('📦', 'No orders yet', 'When you place an order it will appear here.', '<a class="btn" href="#/shop">Start shopping</a>')}
  </div>`);
}

import { api } from '../api.js';
import { html, raw, render, money, fmtDate, badge, img, cap } from '../ui.js';
import { adminShell } from './shell.js';
import { state } from '../store.js';

function chart(series) {
  const w = 640, h = 200, pad = 28, max = Math.max(1, ...series.map((s) => s.revenue));
  const bw = (w - pad * 2) / series.length;
  return html`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Revenue for the last 14 days">
    <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="currentColor" opacity=".2"/>
    ${series.map((s, i) => {
      const bh = (s.revenue / max) * (h - pad * 2 - 6);
      const x = pad + i * bw + 4;
      return html`<g><rect class="b" x="${x}" y="${h - pad - bh}" width="${bw - 8}" height="${Math.max(bh, 1)}" rx="3"><title>${fmtDate(s.date)}: ${money(s.revenue)} from ${s.orders} order${s.orders === 1 ? '' : 's'}</title></rect>
        ${i % 2 === 0 ? html`<text x="${x + (bw - 8) / 2}" y="${h - 8}" text-anchor="middle">${new Date(s.date).getDate()}</text>` : ''}</g>`;
    })}
    <text x="${pad}" y="12">Peak ${money(max)}</text></svg>`;
}

export default async function dashboard({ view, title }) {
  title('Admin dashboard');
  const main = adminShell(view, '/admin', 'Dashboard', html`<a class="btn secondary" href="/api/admin/reports/sales.csv" download>Export sales CSV</a>`);
  const s = await api('/admin/stats');
  render(main, html`
    <div class="kpis">
      <div class="kpi"><span>Revenue</span><b>${money(s.revenue)}</b></div>
      <div class="kpi"><span>Orders</span><b>${s.orders}</b></div>
      <div class="kpi"><span>Average order</span><b>${money(s.avg_order)}</b></div>
      <div class="kpi"><span>Customers</span><b>${s.customers}</b></div>
      <div class="kpi"><span>Live products</span><b>${s.products}</b></div>
    </div>
    <div class="dash-grid">
      <section class="panel"><h3>Revenue, last 14 days</h3>${chart(s.series)}</section>
      <section class="panel"><h3>Orders by status</h3><ul class="mini">${Object.entries(s.by_status).map(([k, n]) => html`<li><a href="#/admin/orders?status=${k}">${badge(k)}</a><b>${n}</b></li>`)}</ul></section>
    </div>
    <div class="dash-grid even">
      <section class="panel"><h3>Needs restocking</h3>${s.low_stock.length ? html`<ul class="mini">${s.low_stock.map((p) => html`<li><span>${p.name}</span><b style="color:${p.stock === 0 ? 'var(--danger)' : '#b45309'}">${p.stock === 0 ? 'Sold out' : p.stock + ' left'}</b></li>`)}</ul><a href="#/admin/products?status=low">Manage stock</a>` : html`<p class="muted">All products are well stocked.</p>`}</section>
      <section class="panel"><h3>Best sellers</h3>${s.top_products.length ? html`<ul class="mini">${s.top_products.map((p) => html`<li><span>${p.name}</span><span><b>${p.sold}</b> sold · ${money(p.revenue)}</span></li>`)}</ul>` : html`<p class="muted">No sales yet.</p>`}</section>
    </div>
    <section class="panel"><div class="row spread"><h3>Recent orders</h3><a href="#/admin/orders">View all</a></div>
      <div class="table-wrap" style="border:0"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th class="num">Total</th></tr></thead>
      <tbody>${s.recent_orders.map((o) => html`<tr><td><a href="#/admin/orders?open=${o.id}">${o.order_no}</a></td><td>${o.customer}</td><td>${fmtDate(o.created_at)}</td><td>${badge(o.status)}</td><td class="num">${money(o.total)}</td></tr>`)}</tbody></table></div></section>`);
}

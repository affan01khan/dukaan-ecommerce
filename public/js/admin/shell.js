import { html, render, $ } from '../ui.js';

const LINKS = [['/admin', 'Dashboard', '📊'], ['/admin/orders', 'Orders', '🧾'], ['/admin/products', 'Products', '📦'], ['/admin/categories', 'Categories', '🗂️'], ['/admin/users', 'Users', '👥'], ['/admin/coupons', 'Coupons', '🏷️'], ['/admin/reviews', 'Reviews', '⭐'], ['/admin/messages', 'Messages', '✉️'], ['/admin/subscribers', 'Subscribers', '📬']];

/** Renders the admin layout and returns the main content element. */
export function adminShell(view, active, heading, actions = '') {
  render(view, html`<div class="container admin">
    <nav class="side" aria-label="Admin">${LINKS.map(([h, l, e]) => html`<a href="#${h}" class="${h === active ? 'on' : ''}" ${h === active ? 'aria-current=page' : ''}><span aria-hidden="true">${e}</span>${l}</a>`)}</nav>
    <section><div class="row spread" style="margin-bottom:1rem"><h1 style="font-size:1.7rem;margin:0">${heading}</h1><div class="row">${actions}</div></div><div id="admin-main"><div class="loading">Loading…</div></div></section></div>`);
  return $('#admin-main', view);
}

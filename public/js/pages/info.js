import { api } from '../api.js';
import { html, raw, render, $, formData, setBusy, toast, money } from '../ui.js';
import { state } from '../store.js';

/* Edit the text below to match your real business before launching. */
const faqs = () => [
  ['How long does delivery take?', 'Most orders arrive in 3 to 5 working days. Remote areas can take a little longer.'],
  ['How much is delivery?', `A flat ${money(state.config.shippingFee)} per order. Orders over ${money(state.config.freeShippingOver)} are delivered free.`],
  ['Can I pay when the order arrives?', 'Yes. Cash on Delivery is available all over Pakistan. You can also pay online at checkout when it is switched on.'],
  ['Can I change or cancel my order?', 'You can cancel any order yourself from My orders until it is shipped. The items go back into stock and any online payment is marked refunded.'],
  ['How do I track my order?', 'Sign in and open My orders. Each order shows its progress from pending to delivered with the date of every step.'],
  ['Is my payment information safe?', 'Online payments are made on the payment provider\u2019s secure page. We never see or store your card details.'],
  ['I forgot my password. What do I do?', 'Use the Contact page to message us from the email on your account and we will help you get back in.'],
  ['Do you offer coupons?', 'Yes. Enter a code in your cart. Subscribe to our newsletter in the footer to hear about offers first.'],
];

const pagesDef = {
  '/about': () => ({
    title: 'About Dukaan',
    body: html`<p>Dukaan is an online store for everyday essentials: electronics, watches, shoes, clothing, bags, books, home and beauty products, all in one place.</p>
      <p>We keep things simple. Clear prices in rupees, honest stock levels, Cash on Delivery across Pakistan, and an order page that shows you exactly where your parcel is.</p>
      <h2>What we stand for</h2>
      <ul><li><b>Clear pricing.</b> The price you see is the price you pay, plus a flat delivery fee that disappears on larger orders.</li>
        <li><b>Easy ordering.</b> Browse, add to cart and check out in a few minutes, with or without an account.</li>
        <li><b>Real support.</b> Questions go to a real inbox. See the <a href="#/contact">Contact</a> page.</li></ul>`,
  }),
  '/shipping': () => ({
    title: 'Shipping and returns',
    body: html`<h2>Delivery</h2>
      <ul><li>Delivery across Pakistan, usually in 3 to 5 working days.</li><li>Flat fee of ${money(state.config.shippingFee)}. Free for orders over ${money(state.config.freeShippingOver)} (after any coupon).</li><li>You will see the status of every order in <a href="#/orders">My orders</a>.</li></ul>
      <h2>Payment</h2><p>Pay in cash when your order arrives, or online at checkout when it is available.</p>
      <h2>Cancellations</h2><p>You can cancel an order from My orders until it has shipped. Stock is restored and online payments are marked refunded.</p>
      <h2>Returns</h2><p>If something arrives damaged or is not what you ordered, <a href="#/contact">contact us</a> within 7 days of delivery with your order number and a photo, and we will arrange a replacement or refund.</p>`,
  }),
  '/privacy': () => ({
    title: 'Privacy policy',
    body: html`<p class="muted">Last updated December 2026.</p>
      <h2>What we collect</h2><p>Your name, email, phone number and delivery addresses when you create an account or place an order, plus your order history and the reviews you write.</p>
      <h2>How we use it</h2><p>To process and deliver your orders, show your order history, answer your messages and, if you subscribed, send you offers. We do not sell your personal information.</p>
      <h2>Payments</h2><p>Online payments are handled by our payment provider on their own page. We do not receive or store your card details.</p>
      <h2>Your choices</h2><p>You can edit your details in My account. To delete your account or unsubscribe, <a href="#/contact">contact us</a>.</p>
      <h2>Cookies</h2><p>We use one secure cookie to keep you signed in, and your browser stores your cart and recently viewed items on your own device.</p>`,
  }),
  '/terms': () => ({
    title: 'Terms of service',
    body: html`<p class="muted">Last updated December 2026.</p>
      <h2>Orders</h2><p>An order is confirmed once we accept it. We may cancel an order if an item is unavailable or a price was listed in error, and we will tell you and refund any payment.</p>
      <h2>Prices and stock</h2><p>Prices are in Pakistani rupees and can change without notice. Stock shown is live, but an item can sell out while you check out.</p>
      <h2>Your account</h2><p>Keep your password private. You are responsible for activity on your account.</p>
      <h2>Reviews</h2><p>Reviews must be honest and respectful. We may remove reviews that are abusive or unrelated to the product.</p>
      <h2>Liability</h2><p>We do our best to deliver exactly what you ordered. Our liability is limited to the value of the order.</p>`,
  }),
};

export default async function info({ view, path, title }) {
  if (path === '/faq') {
    title('FAQ');
    return render(view, html`<div class="container info"><div class="page-head"><h1>Frequently asked questions</h1></div>
      <div class="stack">${faqs().map(([q, a]) => html`<details class="faq"><summary>${q}</summary><p>${a}</p></details>`)}</div>
      <p style="margin-top:2rem">Still need help? <a href="#/contact">Send us a message</a>.</p></div>`);
  }
  if (path === '/contact') {
    title('Contact us');
    render(view, html`<div class="container info"><div class="page-head"><h1>Contact us</h1><p class="muted">Questions about an order, a product or anything else? Send us a message and we will reply by email.</p></div>
      <form class="panel" id="cf" novalidate style="max-width:640px">
        <div class="grid2"><div class="field"><label for="n">Your name</label><input id="n" name="name" autocomplete="name" value="${state.user?.name || ''}"></div>
          <div class="field"><label for="e">Email</label><input id="e" name="email" type="email" autocomplete="email" value="${state.user?.email || ''}"></div></div>
        <div class="field"><label for="s">Subject</label><input id="s" name="subject" maxlength="120" placeholder="e.g. Question about order DK-261206-1234"></div>
        <div class="field"><label for="b">Message</label><textarea id="b" name="body" maxlength="2000" required></textarea></div>
        <p class="form-error" role="alert"></p><button class="btn lg">Send message</button></form></div>`);
    $('#cf', view).addEventListener('submit', async (e) => {
      e.preventDefault(); const btn = e.submitter; setBusy(btn, true, 'Sending…');
      try { await api('/contact', { method: 'POST', body: formData(e.target) }); e.target.reset(); $('.form-error', view).textContent = ''; toast('Thank you. Your message was sent.'); }
      catch (err) { $('.form-error', view).textContent = err.message; }
      setBusy(btn, false);
    });
    return;
  }
  const page = pagesDef[path]();
  title(page.title);
  render(view, html`<div class="container info"><div class="page-head"><h1>${page.title}</h1></div><article class="panel prose">${page.body}</article></div>`);
}

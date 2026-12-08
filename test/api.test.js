// Run with: npm test   (uses a temporary database, your real data is never touched)
const os = require('os');
const path = require('path');
const fs = require('fs');
process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'Test-Admin-123';
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dukaan-')), 'test.db');

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server/app');

let server, base;
test.before(async () => {
  await require('../server/seed').runSeed();
  await new Promise((r) => { server = createApp().listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); });
});
test.after(() => server.close());

/** tiny HTTP client that keeps a cookie jar per "browser" */
function client() {
  let cookie = '';
  return async (method, url, body) => {
    const res = await fetch(base + url, {
      method,
      headers: { ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), 'X-Requested-With': 'dukaan', cookie },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  };
}
const byName = async (c, name) => (await c('GET', '/api/products?limit=48&q=' + encodeURIComponent(name))).data.products.find((p) => p.name === name);
const ADDR = { full_name: 'Test User', phone: '0300-1234567', line1: 'House 1, Street 2, DHA', city: 'Lahore', province: 'Punjab', postal_code: '54000' };
const login = async (email, password) => { const c = client(); const r = await c('POST', '/api/auth/login', { email, password }); assert.equal(r.status, 200); return c; };

test('auth: register, validation, login, me, logout', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/auth/register', { name: 'A', email: 'bad', password: '123' })).status, 422);
  const r = await c('POST', '/api/auth/register', { name: 'New Person', email: 'new@test.pk', password: 'Secret123' });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, 'customer');
  assert.equal(r.data.user.password_hash, undefined);
  assert.equal((await c('GET', '/api/auth/me')).data.user.email, 'new@test.pk');
  assert.equal((await client()('POST', '/api/auth/register', { name: 'Dup', email: 'NEW@test.pk', password: 'Secret123' })).status, 409);
  await c('POST', '/api/auth/logout');
  assert.equal((await c('GET', '/api/auth/me')).data.user, null);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'new@test.pk', password: 'wrong' })).status, 401);
});

test('security: state-changing requests need the custom header', async () => {
  const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 403);
});

test('catalog: list, search, filter, sort, paginate, detail', async () => {
  const c = client();
  const all = (await c('GET', '/api/products?limit=48')).data;
  assert.ok(all.total >= 450 && all.products.length === 48, 'large catalogue');
  assert.ok((await c('GET', '/api/products?q=kettle')).data.total >= 1);
  assert.ok((await c('GET', '/api/products?q=100%25')).data.total === 0, 'LIKE wildcards are escaped');
  const cat = (await c('GET', '/api/products?category=electronics')).data;
  assert.ok(cat.total >= 5 && cat.products.every((p) => p.category_slug === 'electronics'));
  const asc = (await c('GET', '/api/products?sort=price_asc&limit=48')).data.products.map((p) => p.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.ok((await c('GET', '/api/products?min=5000&max=8000')).data.products.every((p) => p.price >= 5000 && p.price <= 8000));
  const p2 = (await c('GET', '/api/products?limit=10&page=3')).data;
  assert.equal(p2.products.length, 10); assert.equal(p2.pages, Math.ceil(p2.total / 10));
  const d = (await c('GET', '/api/products/non-stick-karahi-32-cm')).data;
  assert.equal(d.product.name, 'Non-stick Karahi 32 cm'); assert.ok(d.related.length > 0);
  assert.equal((await c('GET', '/api/products/does-not-exist')).status, 404);
  const cats = (await c('GET', '/api/categories')).data.categories;
  assert.equal(cats.length, 12);
  for (const n of ['Electronics', 'Accessories', 'Watches', 'Shoes', 'Books', 'Shirts', 'Jackets']) assert.ok(cats.find((x) => x.name === n).product_count >= 50, n + ' has 50+ products');
});

test('cart: guests are prompted, users add/update/remove with stock limits', async () => {
  assert.equal((await client()('GET', '/api/cart')).status, 401);
  const c = await login('customer@dukaan.pk', 'Customer@123');
  const lamp = await byName(c, 'Table Lamp with Wooden Base'); // stock 4
  assert.equal((await c('POST', '/api/cart', { product_id: lamp.id, qty: 2 })).status, 201);
  const over = await c('POST', '/api/cart', { product_id: lamp.id, qty: 3 });
  assert.equal(over.status, 409); assert.match(over.data.error, /Only 4/);
  assert.equal((await c('PUT', `/api/cart/${lamp.id}`, { qty: 4 })).data.count, 4);
  assert.equal((await c('PUT', `/api/cart/${lamp.id}`, { qty: 9 })).status, 409);
  const oos = await byName(c, 'Insulated Steel Bottle 1 L');
  assert.equal((await c('POST', '/api/cart', { product_id: oos.id, qty: 1 })).status, 409);
  assert.equal((await c('DELETE', `/api/cart/${lamp.id}`)).data.count, 0);
  // guest preview + merge
  const prev = await client()('POST', '/api/cart/preview', { items: [{ product_id: lamp.id, qty: 99 }], coupon: 'WELCOME10' });
  assert.equal(prev.data.items[0].qty, 4); assert.equal(prev.data.items[0].adjusted, true); assert.equal(prev.data.coupon, 'WELCOME10');
  const merged = await c('POST', '/api/cart/merge', { items: [{ product_id: lamp.id, qty: 2 }] });
  assert.equal(merged.data.count, 2);
  await c('DELETE', '/api/cart');
});

test('coupons: percent, fixed minimum, invalid', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/coupons/validate', { code: 'welcome10', subtotal: 2000 })).data.discount, 200);
  assert.equal((await c('POST', '/api/coupons/validate', { code: 'FLAT500', subtotal: 1000 })).status, 422);
  assert.equal((await c('POST', '/api/coupons/validate', { code: 'FLAT500', subtotal: 6000 })).data.discount, 500);
  assert.equal((await c('POST', '/api/coupons/validate', { code: 'NOPE', subtotal: 6000 })).status, 422);
});

test('checkout (COD): totals, stock decrement, cart cleared, cancel restores stock', async () => {
  const c = await login('customer@dukaan.pk', 'Customer@123');
  const prod = await byName(c, '20,000 mAh Power Bank'); // 3499
  const before = prod.stock;
  await c('POST', '/api/cart', { product_id: prod.id, qty: 2 });
  assert.equal((await c('POST', '/api/orders', { payment_method: 'cod' })).status, 422, 'address required');
  const r = await c('POST', '/api/orders', { payment_method: 'cod', address: ADDR, coupon: 'WELCOME10', notes: 'Ring the bell' });
  assert.equal(r.status, 201);
  const o = r.data.order;
  assert.equal(o.subtotal, 6998); assert.equal(o.discount, 700); assert.equal(o.shipping, 0); assert.equal(o.total, 6298);
  assert.equal(o.status, 'pending'); assert.equal(o.payment_status, 'unpaid'); assert.equal(o.events.length, 1);
  assert.equal((await c('GET', '/api/cart')).data.count, 0);
  assert.equal((await c('GET', `/api/products/${prod.id}`)).data.product.stock, before - 2);
  assert.equal((await c('POST', '/api/orders', { payment_method: 'cod', address: ADDR })).status, 409, 'empty cart');
  const cancelled = await c('POST', `/api/orders/${o.id}/cancel`);
  assert.equal(cancelled.data.order.status, 'cancelled');
  assert.equal((await c('GET', `/api/products/${prod.id}`)).data.product.stock, before);
  assert.equal((await c('POST', `/api/orders/${o.id}/cancel`)).status, 409);
});

test('online payment: hosted checkout, demo gateway page, signed webhook, retry, cancel', async () => {
  const c = await login('customer@dukaan.pk', 'Customer@123');
  const cfg = (await c('GET', '/api/config')).data;
  assert.ok(cfg.online_payment, 'online payment is advertised when enabled');
  const prod = await byName(c, 'Hardcover Dotted Notebook');
  await c('POST', '/api/cart', { product_id: prod.id, qty: 1 });
  const placed = await c('POST', '/api/orders', { payment_method: 'card', address: ADDR });
  assert.equal(placed.status, 201);
  const o = placed.data.order;
  assert.equal(o.payment_status, 'unpaid'); assert.equal(o.status, 'pending');
  assert.match(placed.data.payment_url, new RegExp('/pay/mock/' + o.order_no + '$'));
  // the hosted gateway page renders
  const page = await fetch(placed.data.payment_url.replace(/^https?:\/\/[^/]+/, base));
  assert.equal(page.status, 200); assert.match(await page.text(), /Demo payment gateway/);
  // a forged webhook is rejected, a correctly signed one marks the order paid (and a repeat is harmless)
  const body = JSON.stringify({ order_no: o.order_no, status: 'paid', reference: 'REF-123' });
  const hook = (sig) => fetch(base + '/api/payments/webhook/mock', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-signature': sig }, body });
  assert.equal((await hook('bad')).status, 401);
  const sig = require('crypto').createHmac('sha256', require('../server/config').paymentWebhookSecret).update(body).digest('hex');
  assert.equal((await hook(sig)).status, 200);
  assert.equal((await hook(sig)).status, 200);
  const paid = (await c('GET', `/api/orders/${o.id}`)).data.order;
  assert.equal(paid.payment_status, 'paid'); assert.equal(paid.payment_ref, 'REF-123');
  assert.equal(paid.events.filter((e) => /Payment received/.test(e.note)).length, 1, 'idempotent');
  assert.equal((await c('POST', `/api/orders/${o.id}/pay`)).status, 409, 'already paid');
  // failing then retrying through the demo page's form
  await c('POST', '/api/cart', { product_id: prod.id, qty: 1 });
  const o2 = (await c('POST', '/api/orders', { payment_method: 'card', address: ADDR })).data.order;
  const form = (result) => fetch(base + `/pay/mock/${o2.order_no}`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'result=' + result });
  assert.match((await form('failed')).headers.get('location'), /paid=0$/);
  assert.equal((await c('GET', `/api/orders/${o2.id}`)).data.order.payment_status, 'unpaid');
  assert.equal((await c('POST', `/api/orders/${o2.id}/pay`)).status, 200, 'can retry');
  assert.match((await form('paid')).headers.get('location'), /paid=1$/);
  assert.equal((await c('GET', `/api/orders/${o2.id}`)).data.order.payment_status, 'paid');
  // cancelling a paid online order refunds it
  const cancelled = (await c('POST', `/api/orders/${o2.id}/cancel`)).data.order;
  assert.equal(cancelled.payment_status, 'refunded');
  // COD orders never get a payment url
  await c('POST', '/api/cart', { product_id: prod.id, qty: 1 });
  assert.equal((await c('POST', '/api/orders', { payment_method: 'cod', address: ADDR })).data.payment_url, undefined);
});

test('contact form, newsletter, deals filter, sitemap and admin inbox', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/contact', { name: 'A', email: 'bad', body: 'short' })).status, 422);
  assert.equal((await c('POST', '/api/contact', { name: 'Visitor', email: 'v@test.pk', subject: 'Question', body: 'Do you deliver to Quetta?' })).status, 201);
  assert.equal((await c('POST', '/api/newsletter', { email: 'fan@test.pk' })).status, 201);
  assert.equal((await c('POST', '/api/newsletter', { email: 'FAN@test.pk' })).status, 201, 'duplicates are fine');
  const deals = (await c('GET', '/api/products?deals=1&sort=discount&limit=48')).data.products;
  assert.ok(deals.length > 20 && deals.every((p) => p.compare_price > p.price));
  const pct = (p) => (p.compare_price - p.price) / p.compare_price;
  assert.ok(pct(deals[0]) >= pct(deals[deals.length - 1]), 'biggest discount first');
  const ids = (await c('GET', '/api/products?ids=3,1,2')).data.products.map((p) => p.id).sort();
  assert.deepEqual(ids, [1, 2, 3]);
  assert.match((await (await fetch(base + '/sitemap.xml')).text()), /<urlset/);
  assert.match((await (await fetch(base + '/robots.txt')).text()), /Sitemap:/);
  assert.equal((await client()('GET', '/api/admin/messages')).status, 401);
  const a = await login('admin@test.local', 'Test-Admin-123');
  const msgs = (await a('GET', '/api/admin/messages')).data;
  assert.equal(msgs.items[0].subject, 'Question'); assert.equal(msgs.unread, 1);
  await a('PUT', `/api/admin/messages/${msgs.items[0].id}/read`, {});
  assert.equal((await a('GET', '/api/admin/messages')).data.unread, 0);
  assert.equal((await a('GET', '/api/admin/subscribers')).data.total, 1);
  assert.match((await a('GET', '/api/admin/subscribers.csv')).data, /fan@test.pk/);
  await a('DELETE', `/api/admin/messages/${msgs.items[0].id}`);
  assert.equal((await a('GET', '/api/admin/messages')).data.total, 0);
});

test('orders are private to their owner', async () => {
  const a = await login('customer@dukaan.pk', 'Customer@123');
  const mine = (await a('GET', '/api/orders')).data.orders;
  assert.ok(mine.length > 0);
  const other = await login('bilal@example.com', 'Customer@123');
  assert.equal((await other('GET', `/api/orders/${mine[0].id}`)).status, 404);
});

test('reviews: create, update (one per user), verified flag, delete', async () => {
  const c = await login('hira@example.com', 'Customer@123');
  const p = await byName(c, 'Non-slip Yoga Mat 6 mm');
  assert.equal((await c('POST', `/api/products/${p.id}/reviews`, { rating: 9 })).status, 422);
  assert.equal((await c('POST', `/api/products/${p.id}/reviews`, { rating: 5, title: 'Great', body: 'Love it' })).status, 201);
  await c('POST', `/api/products/${p.id}/reviews`, { rating: 4, title: 'Edited', body: 'ok' });
  const list = (await c('GET', `/api/products/${p.id}/reviews`)).data.reviews.filter((r) => r.user_name === 'Hira Fatima');
  assert.equal(list.length, 1); assert.equal(list[0].rating, 4);
  await c('DELETE', `/api/products/${p.id}/reviews/mine`);
  assert.equal((await c('GET', `/api/products/${p.id}/reviews`)).data.reviews.filter((r) => r.user_name === 'Hira Fatima').length, 0);
});

test('wishlist and addresses', async () => {
  const c = await login('sana@example.com', 'Customer@123');
  const p = (await c('GET', '/api/products')).data.products[0];
  await c('POST', `/api/me/wishlist/${p.id}`); await c('POST', `/api/me/wishlist/${p.id}`);
  assert.deepEqual((await c('GET', '/api/me/wishlist')).data.ids, [p.id]);
  await c('DELETE', `/api/me/wishlist/${p.id}`);
  assert.equal((await c('GET', '/api/me/wishlist')).data.ids.length, 0);
  const a = await c('POST', '/api/me/addresses', ADDR);
  assert.equal(a.data.address.is_default, 1);
  assert.equal((await c('POST', '/api/me/addresses', { ...ADDR, province: 'Narnia' })).status, 422);
  await c('DELETE', `/api/me/addresses/${a.data.address.id}`);
  assert.equal((await c('GET', '/api/me/addresses')).data.addresses.length, 0);
});

test('admin: customers are blocked, admins can use the dashboard', async () => {
  assert.equal((await (await login('customer@dukaan.pk', 'Customer@123'))('GET', '/api/admin/stats')).status, 403);
  assert.equal((await client()('GET', '/api/admin/stats')).status, 401);
  const a = await login('admin@test.local', 'Test-Admin-123');
  const s = (await a('GET', '/api/admin/stats')).data;
  assert.ok(s.revenue > 0 && s.series.length === 14 && s.low_stock.length > 0 && s.top_products.length > 0);
});

test('admin: category + product CRUD, archive instead of delete when sold', async () => {
  const a = await login('admin@test.local', 'Test-Admin-123');
  const cat = (await a('POST', '/api/admin/categories', { name: 'Toys & Games', icon: '🧸' })).data.category;
  assert.equal(cat.slug, 'toys-games');
  assert.equal((await a('POST', '/api/admin/categories', { name: 'toys & games' })).status, 409);
  const bad = await a('POST', '/api/admin/products', { name: 'Robot', category_id: cat.id, price: 'abc', stock: 5 });
  assert.equal(bad.status, 422);
  const p = (await a('POST', '/api/admin/products', { name: 'Toy Robot', category_id: cat.id, price: 1500, compare_price: 1800, stock: 10, featured: true, description: 'Fun' })).data.product;
  assert.equal(p.slug, 'toy-robot');
  assert.equal((await a('POST', '/api/admin/products', { name: 'Toy Robot', category_id: cat.id, price: 1, stock: 1 })).data.product.slug, 'toy-robot-2');
  assert.equal((await a('PUT', `/api/admin/products/${p.id}`, { ...p, price: 1400, stock: 7 })).data.product.price, 1400);
  assert.equal((await a('PATCH', `/api/admin/products/${p.id}/stock`, { stock: 3 })).data.stock, 3);
  assert.equal((await a('DELETE', `/api/admin/categories/${cat.id}`)).status, 409, 'category has products');
  assert.equal((await a('DELETE', `/api/admin/products/${p.id}`)).data.archived, false);
  const sold = (await a('GET', '/api/admin/orders')).data.items[0];
  const item = (await a('GET', `/api/admin/orders/${sold.id}`)).data.order.items[0];
  assert.equal((await a('DELETE', `/api/admin/products/${item.product_id}`)).data.archived, true);
  assert.equal((await client()('GET', `/api/products/${item.product_id}`)).status, 404);
});

test('admin: order status flow is enforced and COD becomes paid on delivery', async () => {
  const c = await login('customer@dukaan.pk', 'Customer@123');
  const p = await byName(c, 'SPF 50 Sunscreen Gel');
  await c('POST', '/api/cart', { product_id: p.id, qty: 1 });
  const o = (await c('POST', '/api/orders', { payment_method: 'cod', address: ADDR })).data.order;
  const a = await login('admin@test.local', 'Test-Admin-123');
  assert.equal((await a('PUT', `/api/admin/orders/${o.id}/status`, { status: 'delivered' })).status, 409);
  for (const s of ['confirmed', 'processing', 'shipped']) assert.equal((await a('PUT', `/api/admin/orders/${o.id}/status`, { status: s })).status, 200);
  assert.equal((await c('POST', `/api/orders/${o.id}/cancel`)).status, 409, 'customer cannot cancel once shipped');
  const done = (await a('PUT', `/api/admin/orders/${o.id}/status`, { status: 'delivered', note: 'Handed over' })).data.order;
  assert.equal(done.payment_status, 'paid'); assert.equal(done.events.length, 5);
  assert.equal((await a('PUT', `/api/admin/orders/${o.id}/status`, { status: 'cancelled' })).status, 409);
});

test('admin: users, coupons, reviews, csv report', async () => {
  const a = await login('admin@test.local', 'Test-Admin-123');
  const users = (await a('GET', '/api/admin/users?q=bilal')).data;
  assert.equal(users.total, 1);
  assert.equal((await a('PUT', `/api/admin/users/${users.items[0].id}`, { active: false })).status, 200);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'bilal@example.com', password: 'Customer@123' })).status, 403);
  const me = (await a('GET', '/api/auth/me')).data.user;
  assert.equal((await a('PUT', `/api/admin/users/${me.id}`, { role: 'customer' })).status, 409, 'cannot demote self');
  const cp = (await a('POST', '/api/admin/coupons', { code: 'save15', type: 'percent', value: 15, min_order: 1000 })).data.coupon;
  assert.equal(cp.code, 'SAVE15');
  assert.equal((await a('POST', '/api/admin/coupons', { code: 'SAVE15', type: 'percent', value: 5 })).status, 409);
  assert.equal((await a('POST', '/api/admin/coupons', { code: 'BIG', type: 'percent', value: 150 })).status, 422);
  assert.equal((await a('DELETE', `/api/admin/coupons/${cp.id}`)).status, 200);
  const rv = (await a('GET', '/api/admin/reviews')).data;
  assert.ok(rv.total > 0); assert.equal((await a('DELETE', `/api/admin/reviews/${rv.items[0].id}`)).status, 200);
  const csv = await a('GET', '/api/admin/reports/sales.csv');
  assert.equal(csv.status, 200); assert.match(csv.data, /^Order,Date,Customer/);
});

test('admin image upload is stored in the database and served back', async () => {
  const a = await login('admin@test.local', 'Test-Admin-123');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const fd = new FormData(); fd.append('image', new Blob([png], { type: 'image/png' }), 'photo.png');
  const up = await a('POST', '/api/admin/upload', fd);
  assert.equal(up.status, 201); assert.match(up.data.path, /^\/uploads\/[0-9a-f]+\.png$/);
  const img = await fetch(base + up.data.path);
  assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), png);
  const bad = new FormData(); bad.append('image', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'x.svg');
  assert.equal((await a('POST', '/api/admin/upload', bad)).status, 422, 'svg is refused');
  assert.equal((await fetch(base + '/uploads/nope.png')).status, 404);
});

test('static frontend is served', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<div id="app"/);
});

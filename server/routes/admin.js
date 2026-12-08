const router = require('express').Router();
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../db');
const config = require('../config');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { STATUSES, getOrder, setStatus } = require('../lib/orders');
const { requireAdmin } = require('../middleware/auth');
const { PRODUCT_SELECT } = require('./catalog');

router.use(requireAdmin);

const page = (req, def = 20) => ({
  page: Math.max(1, parseInt(req.query.page, 10) || 1),
  limit: Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || def)),
});
const paged = (rows, total, p) => ({ items: rows, total, page: p.page, pages: Math.max(1, Math.ceil(total / p.limit)) });

/* ---------------- dashboard ---------------- */
router.get('/stats', async (_req, res) => {
  const one = async (sql, ...a) => (await db.prepare(sql).get(...a));
  const revenue = (await one("SELECT COALESCE(SUM(total),0) n FROM orders WHERE status != 'cancelled'")).n;
  const ordersCount = (await one('SELECT COUNT(*) n FROM orders')).n;
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const r of (await db.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all())) byStatus[r.status] = r.n;

  const daily = (await db
    .prepare("SELECT date(created_at) d, SUM(total) revenue, COUNT(*) orders FROM orders WHERE status != 'cancelled' AND date(created_at) >= date('now','-13 days') GROUP BY d")
    .all());
  const map = new Map(daily.map((r) => [r.d, r]));
  const series = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    series.push({ date: d, revenue: map.get(d)?.revenue || 0, orders: map.get(d)?.orders || 0 });
  }
  res.json({
    revenue,
    orders: ordersCount,
    avg_order: ordersCount ? Math.round(revenue / Math.max(1, ordersCount - byStatus.cancelled)) : 0,
    customers: (await one("SELECT COUNT(*) n FROM users WHERE role = 'customer'")).n,
    products: (await one('SELECT COUNT(*) n FROM products WHERE active = 1')).n,
    by_status: byStatus,
    series,
    low_stock: (await db.prepare('SELECT id, name, stock, image FROM products WHERE active = 1 AND stock <= ? ORDER BY stock, name LIMIT 8').all(config.lowStock)),
    top_products: (await db
      .prepare(
        `SELECT oi.name, SUM(oi.qty) sold, SUM(oi.qty * oi.price) revenue FROM order_items oi
         JOIN orders o ON o.id = oi.order_id WHERE o.status != 'cancelled' GROUP BY oi.name ORDER BY sold DESC LIMIT 5`
      )
      .all()),
    recent_orders: (await db
      .prepare('SELECT o.id, o.order_no, o.status, o.total, o.created_at, u.name customer FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC LIMIT 6')
      .all()),
  });
});

/* ---------------- sales report (CSV) ---------------- */
const csvCell = (x) => {
  let s = x === null || x === undefined ? '' : String(x);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
router.get('/reports/sales.csv', async (req, res) => {
  const from = /^\d{4}-\d{2}-\d{2}$/.test(req.query.from || '') ? req.query.from : '1970-01-01';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(req.query.to || '') ? req.query.to : '9999-12-31';
  const rows = (await db
    .prepare(
      `SELECT o.order_no, o.created_at, u.name, u.email, o.status, o.payment_method, o.payment_status, o.subtotal, o.discount, o.shipping, o.total, o.coupon_code
       FROM orders o JOIN users u ON u.id = o.user_id WHERE date(o.created_at) BETWEEN ? AND ? ORDER BY o.id`
    )
    .all(from, to));
  const head = ['Order', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Payment status', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Coupon'];
  const csv = [head, ...rows.map((r) => Object.values(r))].map((r) => r.map(csvCell).join(',')).join('\n');
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="sales-report.csv"' }).send(csv);
});

/* ---------------- image upload ---------------- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype) && /\.(png|jpe?g|webp|gif)$/i.test(file.originalname)
      ? cb(null, true)
      : cb(new HttpError(422, 'Only PNG, JPG, WEBP or GIF images up to 2 MB are allowed')),
});
router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(422, 'Choose an image to upload');
  const name = crypto.randomBytes(12).toString('hex') + path.extname(req.file.originalname).toLowerCase();
  await db.prepare('INSERT INTO uploads (name, mime, data) VALUES (?, ?, ?)').run(name, req.file.mimetype, req.file.buffer);
  res.status(201).json({ path: `/uploads/${name}` });
});

/* ---------------- categories ---------------- */
function categoryFields(b) {
  const name = v.str(b.name, 'Name', { min: 2, max: 60 });
  return { name, slug: v.slugify(name), description: v.str(b.description, 'Description', { optional: true, max: 300 }), icon: v.str(b.icon || '🛍️', 'Icon', { max: 8 }) };
}
router.get('/categories', async (_req, res) => {
  res.json({ categories: (await db.prepare('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) product_count FROM categories c ORDER BY c.name').all()) });
});
router.post('/categories', async (req, res) => {
  const c = categoryFields(req.body);
  if ((await db.prepare('SELECT 1 FROM categories WHERE name = ? OR slug = ?').get(c.name, c.slug))) throw new HttpError(409, 'A category with this name already exists');
  const id = (await db.prepare('INSERT INTO categories (name, slug, description, icon) VALUES (?,?,?,?)').run(c.name, c.slug, c.description, c.icon)).lastInsertRowid;
  res.status(201).json({ category: (await db.prepare('SELECT * FROM categories WHERE id = ?').get(id)) });
});
router.put('/categories/:id', async (req, res) => {
  const c = categoryFields(req.body);
  if ((await db.prepare('SELECT 1 FROM categories WHERE (name = ? OR slug = ?) AND id != ?').get(c.name, c.slug, req.params.id))) throw new HttpError(409, 'A category with this name already exists');
  const r = (await db.prepare('UPDATE categories SET name=?, slug=?, description=?, icon=? WHERE id=?').run(c.name, c.slug, c.description, c.icon, req.params.id));
  if (!r.changes) throw new HttpError(404, 'Category not found');
  res.json({ category: (await db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id)) });
});
router.delete('/categories/:id', async (req, res) => {
  const n = (await db.prepare('SELECT COUNT(*) n FROM products WHERE category_id = ?').get(req.params.id)).n;
  if (n) throw new HttpError(409, `This category still has ${n} product${n > 1 ? 's' : ''}. Move or delete them first.`);
  (await db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id));
  res.json({ ok: true });
});

/* ---------------- products ---------------- */
async function productFields(b) {
  const price = v.int(b.price, 'Price', { min: 0, max: 100000000 });
  const compare = b.compare_price === '' || b.compare_price === null || b.compare_price === undefined ? null : v.int(b.compare_price, 'Compare-at price', { min: 0, max: 100000000 });
  if (compare !== null && compare <= price) throw new HttpError(422, 'Compare-at price must be higher than the price');
  const categoryId = v.int(b.category_id, 'Category', { min: 1 });
  if (!(await db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId))) throw new HttpError(422, 'Choose a valid category');
  const image = String(b.image || '');
  if (image && !/^\/(uploads|img\/products)\/[\w.-]+$/.test(image)) throw new HttpError(422, 'Invalid image path');
  return {
    name: v.str(b.name, 'Name', { min: 2, max: 120 }),
    sku: v.str(b.sku, 'SKU', { optional: true, max: 40 }),
    description: v.str(b.description, 'Description', { optional: true, max: 4000 }),
    price, compare_price: compare, category_id: categoryId,
    stock: v.int(b.stock, 'Stock', { min: 0, max: 1000000 }),
    image, featured: v.bool(b.featured), active: b.active === undefined ? 1 : v.bool(b.active),
  };
}
async function uniqueSlug(name, exceptId = 0) {
  const base = v.slugify(name);
  let slug = base, i = 2;
  while ((await db.prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(slug, exceptId))) slug = `${base}-${i++}`;
  return slug;
}
router.get('/products', async (req, res) => {
  const p = page(req);
  const where = [], params = [];
  if (req.query.q) { where.push("(p.name LIKE ? ESCAPE '\\' OR p.sku LIKE ? ESCAPE '\\')"); const l = `%${v.likeEscape(req.query.q)}%`; params.push(l, l); }
  if (req.query.category) { where.push('p.category_id = ?'); params.push(Number(req.query.category)); }
  if (req.query.status === 'low') { where.push('p.stock <= ?'); params.push(config.lowStock); }
  if (req.query.status === 'inactive') where.push('p.active = 0');
  const W = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = (await db.prepare(`SELECT COUNT(*) n FROM products p${W}`).get(...params)).n;
  const rows = (await db.prepare(`${PRODUCT_SELECT}${W} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...params, p.limit, (p.page - 1) * p.limit));
  res.json(paged(rows, total, p));
});
router.post('/products', async (req, res) => {
  const f = await productFields(req.body);
  const id = (await db
    .prepare('INSERT INTO products (category_id, name, slug, sku, description, price, compare_price, stock, image, featured, active) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(f.category_id, f.name, await uniqueSlug(f.name), f.sku, f.description, f.price, f.compare_price, f.stock, f.image, f.featured, f.active)).lastInsertRowid;
  res.status(201).json({ product: (await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id)) });
});
router.put('/products/:id', async (req, res) => {
  const cur = (await db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
  if (!cur) throw new HttpError(404, 'Product not found');
  const f = await productFields(req.body);
  (await db.prepare('UPDATE products SET category_id=?, name=?, slug=?, sku=?, description=?, price=?, compare_price=?, stock=?, image=?, featured=?, active=? WHERE id=?')
    .run(f.category_id, f.name, f.name === cur.name ? cur.slug : await uniqueSlug(f.name, cur.id), f.sku, f.description, f.price, f.compare_price, f.stock, f.image, f.featured, f.active, cur.id));
  res.json({ product: (await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(cur.id)) });
});
router.patch('/products/:id/stock', async (req, res) => {
  const stock = v.int(req.body.stock, 'Stock', { min: 0, max: 1000000 });
  const r = (await db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(stock, req.params.id));
  if (!r.changes) throw new HttpError(404, 'Product not found');
  res.json({ ok: true, stock });
});
router.delete('/products/:id', async (req, res) => {
  const used = (await db.prepare('SELECT 1 FROM order_items WHERE product_id = ?').get(req.params.id));
  if (used) {
    // keep order history intact: hide the product instead of deleting it
    (await db.prepare('UPDATE products SET active = 0, featured = 0 WHERE id = ?').run(req.params.id));
    return res.json({ ok: true, archived: true });
  }
  for (const t of ['cart_items', 'wishlist', 'reviews']) await db.prepare(`DELETE FROM ${t} WHERE product_id = ?`).run(req.params.id);
  await db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ ok: true, archived: false });
});

/* ---------------- orders ---------------- */
router.get('/orders', async (req, res) => {
  const p = page(req);
  const where = [], params = [];
  if (STATUSES.includes(req.query.status)) { where.push('o.status = ?'); params.push(req.query.status); }
  if (req.query.q) { where.push("(o.order_no LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')"); const l = `%${v.likeEscape(req.query.q)}%`; params.push(l, l, l); }
  const W = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = (await db.prepare(`SELECT COUNT(*) n FROM orders o JOIN users u ON u.id = o.user_id${W}`).get(...params)).n;
  const rows = (await db
    .prepare(`SELECT o.id, o.order_no, o.status, o.total, o.payment_method, o.payment_status, o.created_at, u.name customer, u.email FROM orders o JOIN users u ON u.id = o.user_id${W} ORDER BY o.id DESC LIMIT ? OFFSET ?`)
    .all(...params, p.limit, (p.page - 1) * p.limit));
  res.json(paged(rows, total, p));
});
router.get('/orders/:id', async (req, res) => {
  const o = await getOrder(Number(req.params.id));
  if (!o) throw new HttpError(404, 'Order not found');
  res.json({ order: o });
});
router.put('/orders/:id/status', async (req, res) => {
  const status = v.oneOf(req.body.status, 'Status', STATUSES);
  await setStatus(Number(req.params.id), status, v.str(req.body.note, 'Note', { optional: true, max: 200 }) || `Status changed to ${status}`);
  res.json({ order: await getOrder(Number(req.params.id)) });
});

/* ---------------- users ---------------- */
router.get('/users', async (req, res) => {
  const p = page(req);
  const params = [];
  let W = '';
  if (req.query.q) { W = " WHERE (u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')"; const l = `%${v.likeEscape(req.query.q)}%`; params.push(l, l); }
  const total = (await db.prepare(`SELECT COUNT(*) n FROM users u${W}`).get(...params)).n;
  const rows = (await db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.active, u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) order_count,
        (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled') spent
       FROM users u${W} ORDER BY u.id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, p.limit, (p.page - 1) * p.limit));
  res.json(paged(rows, total, p));
});
router.put('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  const u = (await db.prepare('SELECT * FROM users WHERE id = ?').get(id));
  if (!u) throw new HttpError(404, 'User not found');
  const role = v.oneOf(req.body.role ?? u.role, 'Role', ['customer', 'admin']);
  const active = req.body.active === undefined ? u.active : v.bool(req.body.active);
  if (id === req.user.id && (role !== 'admin' || !active)) throw new HttpError(409, 'You cannot remove your own admin access or deactivate yourself');
  (await db.prepare('UPDATE users SET role = ?, active = ? WHERE id = ?').run(role, active, id));
  res.json({ ok: true });
});

/* ---------------- coupons ---------------- */
function couponFields(b) {
  const type = v.oneOf(b.type, 'Type', ['percent', 'fixed']);
  const value = v.int(b.value, 'Value', { min: 1, max: type === 'percent' ? 100 : 10000000 });
  const exp = b.expires_at ? String(b.expires_at) : null;
  if (exp && isNaN(new Date(exp))) throw new HttpError(422, 'Enter a valid expiry date');
  return {
    code: v.str(b.code, 'Code', { min: 3, max: 20 }).toUpperCase().replace(/\s+/g, ''),
    type, value,
    min_order: v.int(b.min_order || 0, 'Minimum order', { min: 0 }),
    max_uses: b.max_uses === '' || b.max_uses == null ? null : v.int(b.max_uses, 'Max uses', { min: 1 }),
    expires_at: exp, active: b.active === undefined ? 1 : v.bool(b.active),
  };
}
router.get('/coupons', async (_req, res) => res.json({ coupons: (await db.prepare('SELECT * FROM coupons ORDER BY id DESC').all()) }));
router.post('/coupons', async (req, res) => {
  const c = couponFields(req.body);
  if ((await db.prepare('SELECT 1 FROM coupons WHERE code = ?').get(c.code))) throw new HttpError(409, 'This coupon code already exists');
  const id = (await db.prepare('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at,active) VALUES (?,?,?,?,?,?,?)').run(c.code, c.type, c.value, c.min_order, c.max_uses, c.expires_at, c.active)).lastInsertRowid;
  res.status(201).json({ coupon: (await db.prepare('SELECT * FROM coupons WHERE id = ?').get(id)) });
});
router.put('/coupons/:id', async (req, res) => {
  const c = couponFields(req.body);
  if ((await db.prepare('SELECT 1 FROM coupons WHERE code = ? AND id != ?').get(c.code, req.params.id))) throw new HttpError(409, 'This coupon code already exists');
  const r = (await db.prepare('UPDATE coupons SET code=?, type=?, value=?, min_order=?, max_uses=?, expires_at=?, active=? WHERE id=?').run(c.code, c.type, c.value, c.min_order, c.max_uses, c.expires_at, c.active, req.params.id));
  if (!r.changes) throw new HttpError(404, 'Coupon not found');
  res.json({ coupon: (await db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id)) });
});
router.delete('/coupons/:id', async (req, res) => {
  (await db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id));
  res.json({ ok: true });
});

/* ---------------- reviews moderation ---------------- */
router.get('/reviews', async (req, res) => {
  const p = page(req);
  const total = (await db.prepare('SELECT COUNT(*) n FROM reviews').get()).n;
  const rows = (await db
    .prepare('SELECT r.*, u.name user_name, pr.name product_name FROM reviews r JOIN users u ON u.id = r.user_id JOIN products pr ON pr.id = r.product_id ORDER BY r.id DESC LIMIT ? OFFSET ?')
    .all(p.limit, (p.page - 1) * p.limit));
  res.json(paged(rows, total, p));
});
router.delete('/reviews/:id', async (req, res) => {
  (await db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id));
  res.json({ ok: true });
});

/* ---------------- contact messages + newsletter ---------------- */
router.get('/messages', async (req, res) => {
  const p = page(req);
  const total = (await db.prepare('SELECT COUNT(*) n FROM messages').get()).n;
  const unread = (await db.prepare('SELECT COUNT(*) n FROM messages WHERE is_read = 0').get()).n;
  const rows = (await db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT ? OFFSET ?').all(p.limit, (p.page - 1) * p.limit));
  res.json({ ...paged(rows, total, p), unread });
});
router.put('/messages/:id/read', async (req, res) => {
  (await db.prepare('UPDATE messages SET is_read = ? WHERE id = ?').run(v.bool(req.body.read ?? true), req.params.id));
  res.json({ ok: true });
});
router.delete('/messages/:id', async (req, res) => {
  (await db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id));
  res.json({ ok: true });
});
router.get('/subscribers', async (req, res) => {
  const p = page(req, 30);
  const total = (await db.prepare('SELECT COUNT(*) n FROM subscribers').get()).n;
  res.json(paged((await db.prepare('SELECT * FROM subscribers ORDER BY id DESC LIMIT ? OFFSET ?').all(p.limit, (p.page - 1) * p.limit)), total, p));
});
router.get('/subscribers.csv', async (_req, res) => {
  const rows = (await db.prepare('SELECT email, created_at FROM subscribers ORDER BY id').all());
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="subscribers.csv"' })
    .send(['Email,Subscribed', ...rows.map((r) => [r.email, r.created_at].map(csvCell).join(','))].join('\n'));
});

module.exports = router;

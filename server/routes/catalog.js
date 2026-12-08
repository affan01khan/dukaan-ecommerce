const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug,
    COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id), 0) AS rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count
  FROM products p JOIN categories c ON c.id = p.category_id`;

const SORTS = {
  newest: 'p.id DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  rating: 'rating DESC, review_count DESC',
  name: 'p.name COLLATE NOCASE ASC',
  discount: 'CASE WHEN p.compare_price > p.price THEN (p.compare_price - p.price) * 1.0 / p.compare_price ELSE 0 END DESC, p.id DESC',
};

router.get('/categories', async (_req, res) => {
  res.json({
    categories: (await db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) AS product_count,
          (SELECT p.image FROM products p WHERE p.category_id = c.id AND p.active = 1 ORDER BY p.featured DESC, p.id LIMIT 1) AS image
         FROM categories c ORDER BY c.name`
      )
      .all()),
  });
});

router.get('/products', async (req, res) => {
  const { q, category, min, max, sort = 'newest', featured, in_stock } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const where = ['p.active = 1'];
  const params = [];
  if (q && String(q).trim()) {
    const like = `%${v.likeEscape(String(q).trim())}%`;
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }
  if (category) { where.push('c.slug = ?'); params.push(String(category)); }
  if (min !== undefined && min !== '' && !isNaN(min)) { where.push('p.price >= ?'); params.push(Number(min)); }
  if (max !== undefined && max !== '' && !isNaN(max)) { where.push('p.price <= ?'); params.push(Number(max)); }
  if (featured === '1') where.push('p.featured = 1');
  if (in_stock === '1') where.push('p.stock > 0');
  if (req.query.deals === '1') where.push('p.compare_price > p.price');
  if (req.query.ids) {
    const ids = String(req.query.ids).split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 24);
    where.push(`p.id IN (${ids.length ? ids.map(() => '?').join(',') : 'NULL'})`);
    params.push(...ids);
  }
  const W = ' WHERE ' + where.join(' AND ');
  const total = (await db.prepare(`SELECT COUNT(*) n FROM products p JOIN categories c ON c.id = p.category_id${W}`).get(...params)).n;
  const products = (await db
    .prepare(`${PRODUCT_SELECT}${W} ORDER BY ${SORTS[sort] || SORTS.newest} LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit));
  res.json({ products, total, page, pages: Math.max(1, Math.ceil(total / limit)), limit });
});

router.get('/products/:ref', async (req, res) => {
  const ref = req.params.ref;
  const col = /^\d+$/.test(ref) ? 'p.id' : 'p.slug';
  const product = (await db.prepare(`${PRODUCT_SELECT} WHERE ${col} = ? AND p.active = 1`).get(ref));
  if (!product) throw new HttpError(404, 'Product not found');
  const related = (await db
    .prepare(`${PRODUCT_SELECT} WHERE p.category_id = ? AND p.id != ? AND p.active = 1 ORDER BY p.featured DESC, p.id DESC LIMIT 4`)
    .all(product.category_id, product.id));
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of (await db.prepare('SELECT rating, COUNT(*) n FROM reviews WHERE product_id = ? GROUP BY rating').all(product.id))) {
    breakdown[r.rating] = r.n;
  }
  res.json({ product, related, breakdown });
});

router.get('/products/:id/reviews', async (req, res) => {
  const reviews = (await db
    .prepare(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at, u.name AS user_name, r.user_id,
        EXISTS (SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id
                WHERE o.user_id = r.user_id AND oi.product_id = r.product_id AND o.status = 'delivered') AS verified
       FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ? ORDER BY r.id DESC LIMIT 50`
    )
    .all(req.params.id));
  res.json({ reviews });
});

router.post('/products/:id/reviews', requireAuth, async (req, res) => {
  const product = (await db.prepare('SELECT id FROM products WHERE id = ? AND active = 1').get(req.params.id));
  if (!product) throw new HttpError(404, 'Product not found');
  const rating = v.int(req.body.rating, 'Rating', { min: 1, max: 5 });
  const title = v.str(req.body.title, 'Title', { optional: true, max: 100 });
  const body = v.str(req.body.body, 'Review', { optional: true, max: 1500 });
  (await db.prepare(
    `INSERT INTO reviews (product_id, user_id, rating, title, body) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (product_id, user_id) DO UPDATE SET rating = excluded.rating, title = excluded.title, body = excluded.body`
  ).run(product.id, req.user.id, rating, title, body));
  res.status(201).json({ ok: true });
});

router.delete('/products/:id/reviews/mine', requireAuth, async (req, res) => {
  (await db.prepare('DELETE FROM reviews WHERE product_id = ? AND user_id = ?').run(req.params.id, req.user.id));
  res.json({ ok: true });
});

module.exports = { router, PRODUCT_SELECT };

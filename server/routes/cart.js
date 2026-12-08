const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { quote } = require('../lib/pricing');
const { requireAuth } = require('../middleware/auth');

/** Turns [{product_id, qty}] into priced lines, clamping to live stock and dropping unavailable products. */
async function buildCart(rows, couponCode) {
  const items = [];
  for (const r of rows) {
    const p = (await db.prepare('SELECT id, name, slug, price, compare_price, image, stock FROM products WHERE id = ? AND active = 1').get(r.product_id));
    if (!p || p.stock < 1) continue;
    const qty = Math.min(Math.max(1, Math.floor(r.qty)), p.stock);
    items.push({
      product_id: p.id, name: p.name, slug: p.slug, price: p.price, compare_price: p.compare_price,
      image: p.image, stock: p.stock, qty, adjusted: qty !== r.qty, line_total: qty * p.price,
    });
  }
  const subtotal = items.reduce((s, i) => s + i.line_total, 0);
  return { items, count: items.reduce((s, i) => s + i.qty, 0), ...(await quote(subtotal, couponCode)) };
}

const userRows = async (uid) => (await db.prepare('SELECT product_id, qty FROM cart_items WHERE user_id = ? ORDER BY rowid').all(uid));

/** Guest carts live in the browser; this prices them with live stock and coupons. */
router.post('/preview', async (req, res) => {
  const list = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
  const rows = list
    .map((i) => ({ product_id: Number(i.product_id), qty: Number(i.qty) }))
    .filter((i) => Number.isInteger(i.product_id) && Number.isInteger(i.qty) && i.qty > 0);
  res.json(await buildCart(rows, req.body.coupon));
});

router.use(requireAuth);

router.get('/', async (req, res) => {
  const cart = await buildCart(await userRows(req.user.id), req.query.coupon);
  // keep stored quantities in line with stock
  for (const i of cart.items) {
    if (i.adjusted) (await db.prepare('UPDATE cart_items SET qty = ? WHERE user_id = ? AND product_id = ?').run(i.qty, req.user.id, i.product_id));
  }
  res.json(cart);
});

router.post('/', async (req, res) => {
  const pid = v.int(req.body.product_id, 'Product', { min: 1 });
  const qty = v.int(req.body.qty ?? 1, 'Quantity', { min: 1, max: 99 });
  const p = (await db.prepare('SELECT id, name, stock FROM products WHERE id = ? AND active = 1').get(pid));
  if (!p) throw new HttpError(404, 'Product not found');
  const have = (await db.prepare('SELECT qty FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, pid))?.qty || 0;
  if (have + qty > p.stock) {
    throw new HttpError(409, p.stock === 0 ? `${p.name} is out of stock` : `Only ${p.stock} of ${p.name} in stock (you already have ${have} in your cart)`);
  }
  (await db.prepare(
    `INSERT INTO cart_items (user_id, product_id, qty) VALUES (?, ?, ?)
     ON CONFLICT (user_id, product_id) DO UPDATE SET qty = qty + excluded.qty`
  ).run(req.user.id, pid, qty));
  res.status(201).json(await buildCart(await userRows(req.user.id)));
});

router.put('/:productId', async (req, res) => {
  const pid = Number(req.params.productId);
  const qty = v.int(req.body.qty, 'Quantity', { min: 0, max: 99 });
  if (qty === 0) {
    (await db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, pid));
  } else {
    const p = (await db.prepare('SELECT stock FROM products WHERE id = ? AND active = 1').get(pid));
    if (!p) throw new HttpError(404, 'Product not found');
    if (qty > p.stock) throw new HttpError(409, `Only ${p.stock} in stock`);
    (await db.prepare('UPDATE cart_items SET qty = ? WHERE user_id = ? AND product_id = ?').run(qty, req.user.id, pid));
  }
  res.json(await buildCart(await userRows(req.user.id)));
});

router.delete('/:productId', async (req, res) => {
  (await db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, Number(req.params.productId)));
  res.json(await buildCart(await userRows(req.user.id)));
});

router.delete('/', async (req, res) => {
  (await db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id));
  res.json(await buildCart([]));
});

/** Merges a guest cart (from localStorage) into the signed-in user's cart after login. */
router.post('/merge', async (req, res) => {
  const list = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
  const tx = db.transaction(async () => {
    for (const i of list) {
      const pid = Number(i.product_id);
      const qty = Number(i.qty);
      if (!Number.isInteger(pid) || !Number.isInteger(qty) || qty < 1) continue;
      const p = (await db.prepare('SELECT stock FROM products WHERE id = ? AND active = 1').get(pid));
      if (!p || p.stock < 1) continue;
      const have = (await db.prepare('SELECT qty FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, pid))?.qty || 0;
      const next = Math.min(have + qty, p.stock, 99);
      (await db.prepare(
        `INSERT INTO cart_items (user_id, product_id, qty) VALUES (?, ?, ?)
         ON CONFLICT (user_id, product_id) DO UPDATE SET qty = excluded.qty`
      ).run(req.user.id, pid, next));
    }
  });
  await tx();
  res.json(await buildCart(await userRows(req.user.id)));
});

module.exports = router;

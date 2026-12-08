const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { checkCoupon, quote } = require('../lib/pricing');
const { getOrder, setStatus } = require('../lib/orders');
const payments = require('../payments');
const { requireAuth } = require('../middleware/auth');
const { addressFields } = require('./account');

router.use(requireAuth);

const newOrderNo = () => {
  const d = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `DK-${d}-${Math.floor(1000 + Math.random() * 9000)}`;
};

router.post('/', async (req, res) => {
  const uid = req.user.id;
  const method = v.oneOf(req.body.payment_method, 'Payment method', ['cod', 'card']);

  let addr;
  if (req.body.address_id) {
    const a = (await db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(req.body.address_id, uid));
    if (!a) throw new HttpError(422, 'Choose a delivery address');
    addr = a;
  } else {
    addr = addressFields(req.body.address || {});
    if (req.body.save_address) {
      const first = !(await db.prepare('SELECT 1 FROM addresses WHERE user_id = ?').get(uid));
      (await db.prepare('INSERT INTO addresses (user_id, label, full_name, phone, line1, city, province, postal_code, is_default) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(uid, addr.label, addr.full_name, addr.phone, addr.line1, addr.city, addr.province, addr.postal_code, first ? 1 : 0));
    }
  }
  const notes = v.str(req.body.notes, 'Notes', { optional: true, max: 300 });
  if (method === 'card' && !payments.active()) throw new HttpError(422, 'Online payment is not available right now. Please choose Cash on Delivery.');

  const place = db.transaction(async () => {
    const lines = (await db.prepare('SELECT product_id, qty FROM cart_items WHERE user_id = ? ORDER BY rowid').all(uid));
    if (!lines.length) throw new HttpError(409, 'Your cart is empty');
    let subtotal = 0;
    const items = [];
    for (const l of lines) {
      const p = (await db.prepare('SELECT * FROM products WHERE id = ?').get(l.product_id));
      if (!p || !p.active) throw new HttpError(409, 'An item in your cart is no longer available. Please review your cart.');
      // guarded decrement: fails (changes = 0) if another order took the stock first
      const r = (await db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?').run(l.qty, p.id, l.qty));
      if (r.changes === 0) throw new HttpError(409, `Sorry, only ${p.stock} of ${p.name} left in stock. Please update your cart.`);
      subtotal += p.price * l.qty;
      items.push({ p, qty: l.qty });
    }

    let discount = 0;
    let couponCode = null;
    if (req.body.coupon) {
      const c = await checkCoupon(req.body.coupon, subtotal);
      discount = c.discount;
      couponCode = c.coupon.code;
      (await db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(c.coupon.id));
    }
    const q = await quote(subtotal, couponCode);
    const orderNo = newOrderNo();
    const id = (await db
      .prepare(
        `INSERT INTO orders (order_no, user_id, subtotal, discount, shipping, total, coupon_code, payment_method, payment_status, payment_ref,
           ship_name, ship_phone, ship_line1, ship_city, ship_province, ship_postal, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(orderNo, uid, subtotal, discount, q.shipping, q.total, couponCode, method, 'unpaid', '',
        addr.full_name, addr.phone, addr.line1, addr.city, addr.province, addr.postal_code || '', notes)).lastInsertRowid;
    for (const { p, qty } of items) {
      (await db.prepare('INSERT INTO order_items (order_id, product_id, name, image, price, qty) VALUES (?,?,?,?,?,?)').run(id, p.id, p.name, p.image, p.price, qty));
    }
    (await db.prepare('INSERT INTO order_events (order_id, status, note) VALUES (?,?,?)').run(id, 'pending', 'Order placed'));
    (await db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(uid));
    return id;
  });

  const order = await getOrder(await place());
  const payment_url = method === 'card' ? payments.startPayment(order).url : undefined;
  res.status(201).json({ order, payment_url });
});

router.get('/', async (req, res) => {
  const orders = (await db
    .prepare(
      `SELECT o.id, o.order_no, o.status, o.total, o.payment_method, o.payment_status, o.created_at,
        (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS item_count,
        (SELECT image FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS image,
        (SELECT name FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS first_item
       FROM orders o WHERE o.user_id = ? ORDER BY o.id DESC`
    )
    .all(req.user.id));
  res.json({ orders });
});

router.get('/:id', async (req, res) => {
  const o = await getOrder(Number(req.params.id));
  if (!o || (o.user_id !== req.user.id && req.user.role !== 'admin')) throw new HttpError(404, 'Order not found');
  res.json({ order: o });
});

/** Lets the customer retry paying for an online order that is still unpaid. */
router.post('/:id/pay', async (req, res) => {
  const o = await getOrder(Number(req.params.id));
  if (!o || o.user_id !== req.user.id) throw new HttpError(404, 'Order not found');
  if (o.payment_method !== 'card' || o.payment_status !== 'unpaid' || o.status === 'cancelled') throw new HttpError(409, 'This order does not need a payment');
  if (!payments.active()) throw new HttpError(422, 'Online payment is not available right now.');
  res.json({ payment_url: payments.startPayment(o).url });
});

router.post('/:id/cancel', async (req, res) => {
  const o = await getOrder(Number(req.params.id));
  if (!o || o.user_id !== req.user.id) throw new HttpError(404, 'Order not found');
  if (!['pending', 'confirmed'].includes(o.status)) throw new HttpError(409, 'This order can no longer be cancelled because it is already being prepared or shipped');
  await setStatus(o.id, 'cancelled', 'Cancelled by customer');
  res.json({ order: await getOrder(o.id) });
});

module.exports = router;

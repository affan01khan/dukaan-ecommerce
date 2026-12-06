const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { checkCoupon, quote } = require('../lib/pricing');
const { getOrder, setStatus } = require('../lib/orders');
const { requireAuth } = require('../middleware/auth');
const { addressFields } = require('./account');

router.use(requireAuth);

const luhn = (num) => {
  let sum = 0;
  [...num].reverse().forEach((d, i) => {
    let n = Number(d);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  });
  return sum % 10 === 0;
};

/** Demo payment gateway (TEST MODE). Nothing is charged and the card number is never stored; only the last 4 digits. */
function chargeTestCard(card = {}) {
  const number = String(card.number || '').replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(number) || !luhn(number)) throw new HttpError(422, 'Card number is not valid');
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(String(card.expiry || '').trim());
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) throw new HttpError(422, 'Expiry must be in MM/YY format');
  const exp = new Date(2000 + Number(m[2]), Number(m[1]), 1); // first day of the month after expiry
  if (exp <= new Date()) throw new HttpError(422, 'This card has expired');
  if (!/^\d{3,4}$/.test(String(card.cvv || ''))) throw new HttpError(422, 'CVV must be 3 or 4 digits');
  v.str(card.name, 'Name on card', { min: 2, max: 80 });
  if (number === '4000000000000002') throw new HttpError(402, 'Your card was declined. Try another card or choose Cash on Delivery.');
  return `TEST-****${number.slice(-4)}`;
}

const newOrderNo = () => {
  const d = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `DK-${d}-${Math.floor(1000 + Math.random() * 9000)}`;
};

router.post('/', (req, res) => {
  const uid = req.user.id;
  const method = v.oneOf(req.body.payment_method, 'Payment method', ['cod', 'card']);

  let addr;
  if (req.body.address_id) {
    const a = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(req.body.address_id, uid);
    if (!a) throw new HttpError(422, 'Choose a delivery address');
    addr = a;
  } else {
    addr = addressFields(req.body.address || {});
    if (req.body.save_address) {
      const first = !db.prepare('SELECT 1 FROM addresses WHERE user_id = ?').get(uid);
      db.prepare('INSERT INTO addresses (user_id, label, full_name, phone, line1, city, province, postal_code, is_default) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(uid, addr.label, addr.full_name, addr.phone, addr.line1, addr.city, addr.province, addr.postal_code, first ? 1 : 0);
    }
  }
  const notes = v.str(req.body.notes, 'Notes', { optional: true, max: 300 });
  const paymentRef = method === 'card' ? chargeTestCard(req.body.card) : '';

  const place = db.transaction(() => {
    const lines = db.prepare('SELECT product_id, qty FROM cart_items WHERE user_id = ? ORDER BY rowid').all(uid);
    if (!lines.length) throw new HttpError(409, 'Your cart is empty');
    let subtotal = 0;
    const items = lines.map((l) => {
      const p = db.prepare('SELECT * FROM products WHERE id = ?').get(l.product_id);
      if (!p || !p.active) throw new HttpError(409, 'An item in your cart is no longer available. Please review your cart.');
      // guarded decrement: fails (changes = 0) if another order took the stock first
      const r = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?').run(l.qty, p.id, l.qty);
      if (r.changes === 0) throw new HttpError(409, `Sorry, only ${p.stock} of ${p.name} left in stock. Please update your cart.`);
      subtotal += p.price * l.qty;
      return { p, qty: l.qty };
    });

    let discount = 0;
    let couponCode = null;
    if (req.body.coupon) {
      const c = checkCoupon(req.body.coupon, subtotal);
      discount = c.discount;
      couponCode = c.coupon.code;
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(c.coupon.id);
    }
    const q = quote(subtotal, couponCode);
    const orderNo = newOrderNo();
    const id = db
      .prepare(
        `INSERT INTO orders (order_no, user_id, subtotal, discount, shipping, total, coupon_code, payment_method, payment_status, payment_ref,
           ship_name, ship_phone, ship_line1, ship_city, ship_province, ship_postal, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(orderNo, uid, subtotal, discount, q.shipping, q.total, couponCode, method, method === 'card' ? 'paid' : 'unpaid', paymentRef,
        addr.full_name, addr.phone, addr.line1, addr.city, addr.province, addr.postal_code || '', notes).lastInsertRowid;
    for (const { p, qty } of items) {
      db.prepare('INSERT INTO order_items (order_id, product_id, name, image, price, qty) VALUES (?,?,?,?,?,?)').run(id, p.id, p.name, p.image, p.price, qty);
    }
    db.prepare('INSERT INTO order_events (order_id, status, note) VALUES (?,?,?)').run(id, 'pending', 'Order placed');
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(uid);
    return id;
  });

  res.status(201).json({ order: getOrder(place()) });
});

router.get('/', (req, res) => {
  const orders = db
    .prepare(
      `SELECT o.id, o.order_no, o.status, o.total, o.payment_method, o.payment_status, o.created_at,
        (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS item_count,
        (SELECT image FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS image,
        (SELECT name FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS first_item
       FROM orders o WHERE o.user_id = ? ORDER BY o.id DESC`
    )
    .all(req.user.id);
  res.json({ orders });
});

router.get('/:id', (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o || (o.user_id !== req.user.id && req.user.role !== 'admin')) throw new HttpError(404, 'Order not found');
  res.json({ order: o });
});

router.post('/:id/cancel', (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o || o.user_id !== req.user.id) throw new HttpError(404, 'Order not found');
  if (!['pending', 'confirmed'].includes(o.status)) throw new HttpError(409, 'This order can no longer be cancelled because it is already being prepared or shipped');
  setStatus(o.id, 'cancelled', 'Cancelled by customer');
  res.json({ order: getOrder(o.id) });
});

module.exports = router;

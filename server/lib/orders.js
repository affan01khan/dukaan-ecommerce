const db = require('../db');
const { HttpError } = require('./errors');

const FLOW = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};
const STATUSES = Object.keys(FLOW);

async function getOrder(id) {
  const o = (await db
    .prepare(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`
    )
    .get(id));
  if (!o) return null;
  o.items = (await db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id));
  o.events = (await db.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY id').all(id));
  o.allowed_next = FLOW[o.status];
  return o;
}

/** Moves an order to a new status, enforcing the allowed flow. Restocks on cancellation. */
const setStatus = db.transaction(async (orderId, status, note = '') => {
  const o = (await db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId));
  if (!o) throw new HttpError(404, 'Order not found');
  if (!FLOW[o.status].includes(status)) {
    throw new HttpError(409, `Cannot move an order from ${o.status} to ${status}`);
  }
  let paymentStatus = o.payment_status;
  if (status === 'delivered' && o.payment_method === 'cod') paymentStatus = 'paid';
  if (status === 'cancelled') {
    for (const it of (await db.prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?').all(orderId))) {
      if (it.product_id) (await db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(it.qty, it.product_id));
    }
    if (o.coupon_code) (await db.prepare('UPDATE coupons SET used_count = MAX(used_count - 1, 0) WHERE code = ?').run(o.coupon_code));
    if (o.payment_status === 'paid') paymentStatus = 'refunded';
  }
  (await db.prepare('UPDATE orders SET status = ?, payment_status = ? WHERE id = ?').run(status, paymentStatus, orderId));
  (await db.prepare('INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)').run(orderId, status, note));
});

/** Records a successful online payment. Safe to call twice (gateways may retry webhooks). */
const markPaid = db.transaction(async (orderId, reference) => {
  const o = (await db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId));
  if (!o) throw new HttpError(404, 'Order not found');
  if (o.payment_status === 'paid') return false; // already recorded
  if (o.status === 'cancelled') throw new HttpError(409, 'This order was cancelled. Payment needs a manual refund.');
  (await db.prepare("UPDATE orders SET payment_status = 'paid', payment_ref = ? WHERE id = ?").run(String(reference || '').slice(0, 80), orderId));
  (await db.prepare('INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)').run(orderId, o.status, `Payment received (${reference})`));
  return true;
});

module.exports = { FLOW, STATUSES, getOrder, setStatus, markPaid };

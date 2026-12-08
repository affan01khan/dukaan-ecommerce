const db = require('../db');
const config = require('../config');
const { HttpError } = require('./errors');

const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-PK');

/** Validates a coupon against a subtotal. Throws HttpError(422) with a user-friendly message. */
async function checkCoupon(code, subtotal) {
  const c = (await db.prepare('SELECT * FROM coupons WHERE code = ?').get(String(code || '').trim()));
  if (!c || !c.active) throw new HttpError(422, 'That coupon code is not valid');
  if (c.expires_at && new Date(c.expires_at) < new Date()) throw new HttpError(422, 'That coupon has expired');
  if (c.max_uses && c.used_count >= c.max_uses) throw new HttpError(422, 'That coupon has been fully redeemed');
  if (subtotal < c.min_order) throw new HttpError(422, `Spend at least ${rs(c.min_order)} to use this coupon`);
  let discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  discount = Math.min(discount, subtotal);
  return { coupon: c, discount };
}

/** Returns subtotal/discount/shipping/total. A bad coupon never throws here; it is reported as coupon_error. */
async function quote(subtotal, couponCode) {
  let discount = 0;
  let coupon = null;
  let coupon_error = null;
  if (couponCode && subtotal > 0) {
    try {
      const r = await checkCoupon(couponCode, subtotal);
      discount = r.discount;
      coupon = r.coupon.code;
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      coupon_error = e.message;
    }
  }
  const after = subtotal - discount;
  const shipping = subtotal === 0 || after >= config.freeShippingOver ? 0 : config.shippingFee;
  return { subtotal, discount, shipping, total: after + shipping, coupon, coupon_error };
}

module.exports = { checkCoupon, quote, rs };

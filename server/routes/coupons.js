const router = require('express').Router();
const { checkCoupon } = require('../lib/pricing');

/** Public coupon check used by the cart (does not consume the coupon). */
router.post('/validate', (req, res) => {
  const subtotal = Math.max(0, Number(req.body.subtotal) || 0);
  const { coupon, discount } = checkCoupon(req.body.code, subtotal);
  res.json({ code: coupon.code, type: coupon.type, value: coupon.value, discount });
});

module.exports = router;

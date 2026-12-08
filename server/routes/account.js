const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');
const { PRODUCT_SELECT } = require('./catalog');

router.use(requireAuth);

/* ---------- wishlist ---------- */
router.get('/wishlist', async (req, res) => {
  const products = (await db
    .prepare(`${PRODUCT_SELECT} JOIN wishlist w ON w.product_id = p.id WHERE w.user_id = ? AND p.active = 1 ORDER BY w.created_at DESC`)
    .all(req.user.id));
  res.json({ products, ids: products.map((p) => p.id) });
});
router.post('/wishlist/:productId', async (req, res) => {
  const p = (await db.prepare('SELECT id FROM products WHERE id = ? AND active = 1').get(req.params.productId));
  if (!p) throw new HttpError(404, 'Product not found');
  (await db.prepare('INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.user.id, p.id));
  res.status(201).json({ ok: true });
});
router.delete('/wishlist/:productId', async (req, res) => {
  (await db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId));
  res.json({ ok: true });
});

/* ---------- addresses ---------- */
const PROVINCES = ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Kashmir'];
function addressFields(b) {
  return {
    label: v.str(b.label || 'Home', 'Label', { max: 30 }),
    full_name: v.str(b.full_name, 'Full name', { min: 2, max: 80 }),
    phone: v.phone(b.phone),
    line1: v.str(b.line1, 'Street address', { min: 5, max: 200 }),
    city: v.str(b.city, 'City', { max: 60 }),
    province: v.oneOf(b.province, 'Province', PROVINCES),
    postal_code: v.str(b.postal_code, 'Postal code', { optional: true, max: 10 }),
  };
}
router.get('/addresses', async (req, res) => {
  res.json({
    addresses: (await db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id)),
    provinces: PROVINCES,
  });
});
router.post('/addresses', async (req, res) => {
  const a = addressFields(req.body);
  const first = !(await db.prepare('SELECT 1 FROM addresses WHERE user_id = ?').get(req.user.id));
  const makeDefault = first || v.bool(req.body.is_default);
  const tx = db.transaction(async () => {
    if (makeDefault) (await db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id));
    return (await db
      .prepare('INSERT INTO addresses (user_id, label, full_name, phone, line1, city, province, postal_code, is_default) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(req.user.id, a.label, a.full_name, a.phone, a.line1, a.city, a.province, a.postal_code, makeDefault ? 1 : 0)).lastInsertRowid;
  });
  res.status(201).json({ address: (await db.prepare('SELECT * FROM addresses WHERE id = ?').get(await tx())) });
});
router.put('/addresses/:id', async (req, res) => {
  const row = (await db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id));
  if (!row) throw new HttpError(404, 'Address not found');
  const a = addressFields(req.body);
  const makeDefault = v.bool(req.body.is_default);
  await db.transaction(async () => {
    if (makeDefault) (await db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id));
    (await db.prepare('UPDATE addresses SET label=?, full_name=?, phone=?, line1=?, city=?, province=?, postal_code=?, is_default=? WHERE id=?')
      .run(a.label, a.full_name, a.phone, a.line1, a.city, a.province, a.postal_code, makeDefault ? 1 : row.is_default, row.id));
  })();
  res.json({ address: (await db.prepare('SELECT * FROM addresses WHERE id = ?').get(row.id)) });
});
router.delete('/addresses/:id', async (req, res) => {
  (await db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id));
  res.json({ ok: true });
});

module.exports = router;
module.exports.PROVINCES = PROVINCES;
module.exports.addressFields = addressFields;

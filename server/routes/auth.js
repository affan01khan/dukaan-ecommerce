const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const v = require('../lib/validate');
const { HttpError } = require('../lib/errors');
const { publicUser, issueToken, requireAuth } = require('../middleware/auth');

router.post('/register', (req, res) => {
  const name = v.str(req.body.name, 'Name', { min: 2, max: 80 });
  const email = v.email(req.body.email);
  const password = v.password(req.body.password);
  const phone = v.phone(req.body.phone, { optional: true });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new HttpError(409, 'An account with this email already exists');
  }
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, phone) VALUES (?, ?, ?, ?)')
    .run(name, email, bcrypt.hashSync(password, 10), phone);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  issueToken(res, user);
  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const email = v.email(req.body.email);
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const ok = user && bcrypt.compareSync(String(req.body.password || ''), user.password_hash);
  if (!ok) throw new HttpError(401, 'Incorrect email or password');
  if (!user.active) throw new HttpError(403, 'This account has been deactivated. Contact support.');
  issueToken(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

router.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/profile', requireAuth, (req, res) => {
  const name = v.str(req.body.name, 'Name', { min: 2, max: 80 });
  const email = v.email(req.body.email);
  const phone = v.phone(req.body.phone, { optional: true });
  const clash = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.user.id);
  if (clash) throw new HttpError(409, 'Another account already uses this email');
  db.prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?').run(name, email, phone, req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
});

router.put('/password', requireAuth, (req, res) => {
  if (!bcrypt.compareSync(String(req.body.current_password || ''), req.user.password_hash)) {
    throw new HttpError(422, 'Current password is incorrect');
  }
  const next = v.password(req.body.new_password);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next, 10), req.user.id);
  res.json({ ok: true });
});

module.exports = router;

const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config');
const { HttpError } = require('../lib/errors');

const publicUser = (u) => u && { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, created_at: u.created_at };

function issueToken(res, user) {
  const token = jwt.sign({ uid: user.id }, config.jwtSecret, { expiresIn: `${config.tokenDays}d` });
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: config.tokenDays * 86400 * 1000,
  });
}

/** Reads the session cookie and attaches req.user (or null). */
async function attachUser(req, _res, next) {
  req.user = null;
  const token = req.cookies && req.cookies.token;
  if (token) {
    try {
      const { uid } = jwt.verify(token, config.jwtSecret);
      const u = (await db.prepare('SELECT * FROM users WHERE id = ? AND active = 1').get(uid));
      if (u) req.user = u;
    } catch (_) {
      /* invalid or expired token: treat as signed out */
    }
  }
  next();
}

const requireAuth = (req, _res, next) => (req.user ? next() : next(new HttpError(401, 'Please sign in to continue')));
const requireAdmin = (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Please sign in to continue'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Admin access required'));
  next();
};

module.exports = { publicUser, issueToken, attachUser, requireAuth, requireAdmin };

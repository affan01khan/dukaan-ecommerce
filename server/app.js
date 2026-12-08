require('express-async-errors'); // lets async route handlers throw errors that reach the error handler
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { HttpError } = require('./lib/errors');
const db = require('./db');
const { attachUser } = require('./middleware/auth');
const { PROVINCES } = require('./routes/account');
const payments = require('./payments');
const paymentRoutes = require('./routes/payments');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.isProd) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: config.isProd ? [] : null,
        },
      },
    })
  );
  app.use(express.json({ limit: '100kb', verify: (req, _res, buf) => { req.rawBody = buf; } })); // rawBody is needed to verify webhook signatures
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(cookieParser());

  // Simple CSRF defence on top of SameSite cookies: every state-changing call must carry our custom header
  app.use('/api', (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('x-requested-with') !== 'dukaan' && !req.path.startsWith('/payments/webhook')) {
      return next(new HttpError(403, 'Blocked request (missing X-Requested-With header)'));
    }
    next();
  });
  app.use(async (_req, _res, next) => { await db.ready; next(); }); // tables exist before any request is served
  app.use('/api', attachUser);

  if (!config.isTest) {
    app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } }));
    app.use('/api/auth/register', rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many sign-ups from this network. Try again later.' } }));
  }

  app.get('/api/config', (_req, res) =>
    res.json({ online_payment: payments.active() ? payments.active().label : null, currency: config.currency, freeShippingOver: config.freeShippingOver, shippingFee: config.shippingFee, lowStock: config.lowStock, provinces: PROVINCES })
  );
  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  /** Product images uploaded by admins are stored in the database (serverless hosts have no writable disk). */
  app.get('/uploads/:name', async (req, res) => {
    const row = await db.prepare('SELECT mime, data FROM uploads WHERE name = ?').get(req.params.name);
    if (!row) throw new HttpError(404, 'Image not found');
    res.set({ 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }).send(Buffer.from(row.data));
  });
  app.use('/pay', paymentRoutes.pages);
  app.use('/api/payments', paymentRoutes.webhook);
  app.use(require('./routes/public').robotsAndSitemapOnly);
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api', require('./routes/public'));
  app.use('/api', require('./routes/catalog').router);
  app.use('/api/cart', require('./routes/cart'));
  app.use('/api/me', require('./routes/account'));
  app.use('/api/coupons', require('./routes/coupons'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'API endpoint not found')));

  app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'], maxAge: config.isProd ? '1h' : 0 }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new HttpError(400, 'Malformed JSON body');
    if (err.code === 'LIMIT_FILE_SIZE') err = new HttpError(422, 'Image is larger than 2 MB');
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : err.message });
  });
  return app;
}

module.exports = { createApp };

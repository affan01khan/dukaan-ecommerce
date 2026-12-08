const path = require('path');
require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';
const secret = process.env.JWT_SECRET || (isProd ? null : 'dev-only-secret-change-me');
if (!secret) throw new Error('JWT_SECRET must be set when NODE_ENV=production');

module.exports = {
  isProd,
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 3000,
  jwtSecret: secret,
  tokenDays: 7,
  currency: 'PKR',
  freeShippingOver: 5000,
  shippingFee: 250,
  lowStock: 5,
  publicUrl: (process.env.PUBLIC_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : `http://localhost:${Number(process.env.PORT) || 3000}`)).replace(/\/$/, ''),
  paymentProvider: process.env.PAYMENT_PROVIDER || 'mock',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || (isProd ? '' : 'dev-webhook-secret'),
  // The demo gateway lets anyone mark an order paid, so it is OFF in production unless you explicitly allow it for a demo.
  demoPayments: (process.env.PAYMENT_PROVIDER || 'mock') === 'mock' && (!isProd || process.env.ALLOW_DEMO_PAYMENTS === '1'),
  uploadDir: path.join(__dirname, '..', 'public', 'uploads'),
};

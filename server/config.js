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
  uploadDir: path.join(__dirname, '..', 'public', 'uploads'),
};

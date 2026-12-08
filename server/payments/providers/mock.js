/* Demo gateway for development and presentations. It behaves like a hosted checkout page
   (redirect out, redirect back, signed webhook) but moves no money. */
const crypto = require('crypto');
const config = require('../../config');
const { HttpError } = require('../../lib/errors');

module.exports = {
  name: 'mock',
  label: 'Pay online (demo gateway, no real money)',
  enabled: () => config.demoPayments,
  createSession: (order) => ({ url: `${config.publicUrl}/pay/mock/${order.order_no}` }),
  /** Verifies the HMAC-SHA256 signature header and returns { order_no, status, reference }. */
  verifyWebhook(rawBody, headers) {
    const expected = crypto.createHmac('sha256', config.paymentWebhookSecret).update(rawBody || '').digest('hex');
    const given = String(headers['x-signature'] || '');
    const ok = given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
    if (!ok) throw new HttpError(401, 'Invalid webhook signature');
    const evt = JSON.parse(rawBody.toString());
    return { order_no: String(evt.order_no || ''), status: evt.status === 'paid' ? 'paid' : 'failed', reference: String(evt.reference || '') };
  },
};

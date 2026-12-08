const config = require('../config');
const { HttpError } = require('../lib/errors');

const providers = { mock: require('./providers/mock') };

const provider = (name = config.paymentProvider) => providers[name] || null;
/** The enabled provider, or null when online payment is switched off. */
const active = () => {
  const p = provider();
  return p && p.enabled() ? p : null;
};
function startPayment(order) {
  const p = active();
  if (!p) throw new HttpError(422, 'Online payment is not available right now.');
  return p.createSession(order);
}

module.exports = { provider, active, startPayment };

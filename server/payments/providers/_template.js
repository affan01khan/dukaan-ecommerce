/* TEMPLATE for a real gateway (Safepay, PayFast, JazzCash, Easypaisa, ...).
   1. Copy this file to providers/<name>.js and register it in ../index.js.
   2. Read the provider's CURRENT official developer docs and fill in the three functions.
   3. Set PAYMENT_PROVIDER=<name> plus the provider's keys in your environment variables.
   Rules that hold for every hosted-checkout gateway:
   - Never put card data through this server; the customer pays on the gateway's page.
   - Trust only the signed webhook (or a server-to-server status check) to mark an order paid, never the browser redirect.
   - Compute the amount on the server from the order, never from the client. */
module.exports = {
  name: 'template',
  label: 'Pay online',
  enabled: () => false, // return true when the provider's keys are configured
  createSession(order) { // must return { url } where the customer is redirected to pay
    throw new Error('Not implemented');
  },
  verifyWebhook(rawBody, headers) { // verify the signature, then return { order_no, status: 'paid' | 'failed', reference }
    throw new Error('Not implemented');
  },
};

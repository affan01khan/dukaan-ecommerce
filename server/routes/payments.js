const router = require('express').Router();
const db = require('../db');
const config = require('../config');
const payments = require('../payments');
const { HttpError } = require('../lib/errors');
const { markPaid } = require('../lib/orders');
const { esc } = require('../lib/html');

/* ---- Demo gateway page (looks like a hosted checkout page) ---- */
const mockOrder = async (orderNo) => {
  if (!config.demoPayments) throw new HttpError(404, 'Not found');
  const o = (await db.prepare('SELECT * FROM orders WHERE order_no = ?').get(String(orderNo)));
  if (!o || o.payment_method !== 'card') throw new HttpError(404, 'Order not found');
  return o;
};

router.get('/mock/:orderNo', async (req, res) => {
  const o = await mockOrder(req.params.orderNo);
  const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-PK');
  res.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demo payment</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef1f5;font:16px system-ui,sans-serif;color:#0e1b2c}
.c{background:#fff;border-radius:16px;padding:2rem;width:min(420px,92vw);box-shadow:0 10px 40px rgba(14,27,44,.12)}
h1{font-size:1.3rem;margin:0 0 .25rem}.m{color:#5b6778;margin:0 0 1.25rem}.amt{font-size:2rem;font-weight:700;margin:.5rem 0 1.25rem}
.t{background:#fff6dc;border:1px solid #f2d27a;border-radius:10px;padding:.7rem .9rem;font-size:.9rem;margin-bottom:1.25rem}
button{width:100%;padding:.85rem;border-radius:10px;border:0;font:600 1rem system-ui;cursor:pointer;margin-bottom:.6rem}
.pay{background:#0b7a70;color:#fff}.fail{background:#fff;color:#c93a3a;border:1.5px solid #c93a3a}.back{background:none;color:#5b6778}</style></head><body><form class="c" method="post">
<h1>Demo payment gateway</h1><p class="m">Order ${esc(o.order_no)}</p><div class="amt">${rs(o.total)}</div>
<div class="t"><b>Test mode.</b> This is a simulated gateway. No real money moves and no card details are collected.</div>
${o.payment_status === 'paid' ? '<p><b>This order is already paid.</b></p>' : '<button class="pay" name="result" value="paid">Pay ' + rs(o.total) + '</button><button class="fail" name="result" value="failed">Simulate a failed payment</button>'}
<button class="back" name="result" value="back">Back to the store</button></form></body></html>`);
});

router.post('/mock/:orderNo', async (req, res) => {
  const o = await mockOrder(req.params.orderNo);
  const back = `${config.publicUrl}/#/orders/${o.id}`;
  const result = req.body.result;
  if (result === 'paid') {
    await markPaid(o.id, `DEMO-${require('crypto').randomBytes(5).toString('hex').toUpperCase()}`);
    return res.redirect(`${back}?paid=1`);
  }
  res.redirect(result === 'failed' ? `${back}?paid=0` : back);
});

module.exports = { pages: router, webhook: webhookRouter() };

/* ---- Signed webhook: the only thing allowed to mark an order paid for a real gateway ---- */
function webhookRouter() {
  const r = require('express').Router();
  r.post('/webhook/:provider', async (req, res) => {
    const p = payments.provider(req.params.provider);
    if (!p || !p.enabled() || !p.verifyWebhook) throw new HttpError(404, 'Unknown payment provider');
    const evt = p.verifyWebhook(req.rawBody, req.headers); // throws 401 on a bad signature
    const o = (await db.prepare('SELECT id FROM orders WHERE order_no = ?').get(evt.order_no));
    if (!o) throw new HttpError(404, 'Order not found');
    if (evt.status === 'paid') await markPaid(o.id, evt.reference);
    res.json({ ok: true });
  });
  return r;
}

const router = require('express').Router();
const db = require('../db');
const v = require('../lib/validate');
const config = require('../config');

/** Contact form: saved in the database and shown to admins in Admin > Messages. */
router.post('/contact', async (req, res) => {
  const name = v.str(req.body.name, 'Name', { min: 2, max: 80 });
  const email = v.email(req.body.email);
  const subject = v.str(req.body.subject, 'Subject', { optional: true, max: 120 });
  const body = v.str(req.body.body, 'Message', { min: 10, max: 2000 });
  (await db.prepare('INSERT INTO messages (name, email, subject, body) VALUES (?, ?, ?, ?)').run(name, email, subject, body));
  res.status(201).json({ ok: true });
});

router.post('/newsletter', async (req, res) => {
  const email = v.email(req.body.email);
  (await db.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').run(email));
  res.status(201).json({ ok: true }); // same answer whether or not it already existed
});

const seo = require('express').Router();
/** robots.txt and sitemap.xml for search engines. */
const pages = ['', '#/shop', '#/about', '#/contact', '#/faq', '#/shipping'];
seo.get('/robots.txt', async (_req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${config.publicUrl}/sitemap.xml\n`));
seo.get('/sitemap.xml', async (_req, res) => {
  const cats = (await db.prepare('SELECT slug FROM categories ORDER BY name').all()).map((c) => `#/shop?category=${c.slug}`);
  const urls = [...pages, ...cats].map((p) => `<url><loc>${config.publicUrl}/${p.replace(/&/g, '&amp;')}</loc></url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});

module.exports = router;
module.exports.robotsAndSitemapOnly = seo;

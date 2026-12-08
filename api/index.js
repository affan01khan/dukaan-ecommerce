/* Vercel serverless entry point: every /api, /pay, /uploads, /robots.txt and /sitemap.xml request lands here (see vercel.json).
   Static files in public/ are served by Vercel itself. */
const { createApp } = require('../server/app');
module.exports = createApp();

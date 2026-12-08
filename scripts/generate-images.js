/* Creates AI product photos and attaches them to your products.

   npm run images                          all products that have no photo yet (can be stopped with Ctrl+C and resumed)
   npm run images -- --category=watches    one category only (use the category slug)
   npm run images -- --only=leather        products whose name contains this word
   npm run images -- --limit=20            stop after 20 new photos
   npm run images -- --force               redo photos that already exist

   Needs internet. Uses the free Pollinations image service (no account or key).
   Photos are saved as public/img/products/<slug>.jpg and `npm run seed` keeps using them.
   Stop the web server first so the database is not busy. */
const fs = require('fs');
const path = require('path');
require('../server/config');
const db = require('../server/db');

const DIR = path.join(__dirname, '..', 'public', 'img', 'products');
const arg = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) || '').split('=')[1];
const force = process.argv.includes('--force');
const onlyCategory = (arg('category') || '').toLowerCase();
const only = (arg('only') || '').toLowerCase();
const limit = Number(arg('limit')) || Infinity;
const CONCURRENCY = 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const STYLE = 'photorealistic professional e-commerce product photo, soft studio lighting, seamless light neutral background, sharp focus, high detail, no text, no logo, no watermark';
const SCENE = {
  books: (p) => `A paperback book with a minimalist illustrated cover (${p.description.split('.')[0].toLowerCase()}), lying on a light wooden desk, ${STYLE}`,
  shoes: (p) => `A single pair of ${p.name}, side view, ${STYLE}`,
  watches: (p) => `A close-up of a ${p.name} wristwatch, centred, ${STYLE}`,
  shirts: (p) => `A ${p.name} neatly displayed on an invisible mannequin, front view, ${STYLE}`,
  jackets: (p) => `A ${p.name} displayed on an invisible mannequin, front view, ${STYLE}`,
};
const promptFor = (p) => (SCENE[p.category_slug] || ((x) => `${x.name}. ${x.description.split('.')[0]}. Single product centred, ${STYLE}`))(p);

async function download(prompt, seed) {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=700&height=700&nologo=true&model=flux&seed=${seed}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.startsWith('image/')) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 5000) return buf;
      }
      console.log(`   attempt ${attempt}: server answered ${res.status}`);
    } catch (e) {
      console.log(`   attempt ${attempt}: ${e.message}`);
    }
    await sleep(6000 * attempt);
  }
  return null;
}

(async () => {
  await db.ready;
  fs.mkdirSync(DIR, { recursive: true });
  const all = await db.prepare(`SELECT p.id, p.name, p.slug, p.description, c.slug AS category_slug FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id`).all();
  const wanted = all.filter((p) => (!onlyCategory || p.category_slug === onlyCategory) && (!only || p.name.toLowerCase().includes(only)));
  const setImage = db.prepare('UPDATE products SET image = ? WHERE id = ?');
  const queue = [];
  for (const p of wanted) {
    const file = path.join(DIR, `${p.slug}.jpg`);
    if (fs.existsSync(file) && !force) await setImage.run(`/img/products/${p.slug}.jpg`, p.id); // already have it: just make sure it is linked
    else queue.push(p);
  }
  const todo = queue.slice(0, limit === Infinity ? queue.length : limit);
  console.log(`${wanted.length} product(s) selected, ${todo.length} photo(s) to create.${todo.length > 20 ? ' This can take a while. You can stop with Ctrl+C and run it again later to continue.' : ''}\n`);

  let done = 0, failed = 0, next = 0;
  async function worker() {
    while (next < todo.length) {
      const p = todo[next++];
      const buf = await download(promptFor(p), 1000 + p.id);
      if (!buf) { failed++; console.log(`x  ${p.name} (skipped, kept the old picture)`); continue; }
      fs.writeFileSync(path.join(DIR, `${p.slug}.jpg`), buf);
      await setImage.run(`/img/products/${p.slug}.jpg`, p.id);
      done++;
      console.log(`ok [${done + failed}/${todo.length}] ${p.name}`);
      await sleep(1500);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`\nFinished: ${done} new photo(s), ${failed} failed.${failed ? ' Run the same command again to retry the failed ones.' : ''} Refresh the website to see them.`);
})();

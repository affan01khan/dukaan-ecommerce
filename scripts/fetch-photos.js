/* Downloads REAL stock photos from Pexels (free licence, no attribution required) and attaches them to your products.

   1. Get a free API key at https://www.pexels.com/api/  (no card needed)
   2. Put it in your .env file:   PEXELS_API_KEY=your-key-here
   3. Run:   npm run photos                       (all products without a photo)
             npm run photos -- --category=watches
             npm run photos -- --limit=30
             npm run photos -- --force            (replace existing photos)

   Pexels allows about 200 searches per hour on the free plan, so ~490 products take a few hours.
   The script stops politely when the limit is reached; just run it again later and it continues.
   Stock photos show the product TYPE (a bomber jacket, a watch...), not your exact item, so check them
   and replace any that do not fit from Admin > Products. Stop the web server first. */
const fs = require('fs');
const path = require('path');
require('../server/config');
const db = require('../server/db');

const KEY = process.env.PEXELS_API_KEY;
if (!KEY) { console.log('Missing PEXELS_API_KEY. Get a free key at https://www.pexels.com/api/ and add it to your .env file.'); process.exit(1); }

const DIR = path.join(__dirname, '..', 'public', 'img', 'products');
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=')[1];
const force = process.argv.includes('--force');
const onlyCategory = (arg('category') || '').toLowerCase();
const limit = Number(arg('limit')) || Infinity;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAUSE_MS = 19000; // keeps us under ~190 searches per hour

const CATEGORY_TERMS = { books: 'book', stationery: 'stationery', 'home-kitchen': 'kitchen', 'beauty-care': 'cosmetics', 'sports-outdoors': 'sports equipment' };
function queries(p) {
  const m = /^(.*?)\s*\((.*)\)\s*$/.exec(p.name);
  const base = (m ? m[1] : p.name).replace(/\d[\d,.]*\s*(mah|gb|tb|mm|cm|inch|l|ml|kg|w|pcs|pack|-pack)?/gi, '').replace(/[^\w\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
  const colour = m && /^[A-Za-z -]+$/.test(m[2]) && !/^(small|large|classic|onyx|pastel|dark|paperback)$/i.test(m[2]) ? m[2].split('/')[0] : '';
  const list = [];
  if (colour) list.push(`${colour} ${base}`);
  list.push(base);
  list.push(CATEGORY_TERMS[p.category_slug] || p.category_name.toLowerCase());
  return [...new Set(list)];
}

async function search(q) {
  let res;
  try {
    res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=5&orientation=square`, { headers: { Authorization: KEY }, signal: AbortSignal.timeout(30000) });
  } catch (e) {
    console.log(`Cannot reach Pexels (${e.message}). Check your internet connection and run the command again.`);
    process.exit(1);
  }
  if (res.status === 429) return { limited: true };
  if (res.status === 401) { console.log('Pexels rejected your key (401). Check PEXELS_API_KEY.'); process.exit(1); }
  if (!res.ok) return { photos: [] };
  return res.json();
}

(async () => {
  await db.ready;
  fs.mkdirSync(DIR, { recursive: true });
  const rows = (await db.prepare('SELECT p.id, p.name, p.slug, c.slug AS category_slug, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id').all())
    .filter((p) => !onlyCategory || p.category_slug === onlyCategory);
  const setImage = db.prepare('UPDATE products SET image = ? WHERE id = ?');
  const todo = [];
  for (const p of rows) {
    if (fs.existsSync(path.join(DIR, `${p.slug}.jpg`)) && !force) await setImage.run(`/img/products/${p.slug}.jpg`, p.id);
    else todo.push(p);
  }
  const list = todo.slice(0, limit === Infinity ? todo.length : limit);
  console.log(`${list.length} photo(s) to fetch. Press Ctrl+C any time; run again later to continue.\n`);
  let ok = 0, miss = 0;
  for (const [i, p] of list.entries()) {
    let photo = null;
    for (const q of queries(p)) {
      const r = await search(q);
      if (r.limited) { console.log(`\nPexels rate limit reached. ${ok} saved. Run the command again in about an hour to continue.`); process.exit(0); }
      photo = (r.photos || [])[0];
      await sleep(PAUSE_MS);
      if (photo) break;
    }
    if (!photo) { miss++; console.log(`x  ${p.name} (no photo found, kept the placeholder)`); continue; }
    let img;
    try { img = await fetch(photo.src.large, { signal: AbortSignal.timeout(60000) }); } catch { img = null; }
    if (!img || !img.ok) { miss++; console.log(`x  ${p.name} (download failed)`); continue; }
    fs.writeFileSync(path.join(DIR, `${p.slug}.jpg`), Buffer.from(await img.arrayBuffer()));
    await setImage.run(`/img/products/${p.slug}.jpg`, p.id);
    ok++;
    console.log(`ok [${i + 1}/${list.length}] ${p.name}  (photo by ${photo.photographer} on Pexels)`);
  }
  console.log(`\nFinished: ${ok} saved, ${miss} without a match.`);
})();

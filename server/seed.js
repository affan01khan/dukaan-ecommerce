/* Fills the database with demo data: admin + customer accounts, categories, products, coupons, reviews and sample orders.
   Usage: npm run seed   (this RESETS all data) */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const config = require('./config');
const db = require('./db');
const v = require('./lib/validate');
const { slugify } = v;

const IMG_DIR = path.join(__dirname, '..', 'public', 'img', 'products');

const { CATEGORIES, PRODUCTS } = require('./catalog');

const GRADIENT = Object.fromEntries(CATEGORIES.map((c) => [c[0], c[3]]));
const CAT_ICON = Object.fromEntries(CATEGORIES.map((c) => [c[0], c[1]]));

const COLORS = {
  'pearl white': '#f3efe6', 'midnight blue': '#1a2550', 'light blue': '#a9cdf0', 'sky blue': '#8ec5f0', 'rose gold': '#d9a08f', 'light wash': '#8fb0d8', 'dark wash': '#2c4a73',
  'gold-tone': '#d4af37', black: '#1c1f24', white: '#f4f4f4', brown: '#7b4a2d', tan: '#c9a27a', navy: '#1b2a49', grey: '#8a8f98', blue: '#2f6fd0', red: '#c43b3b',
  green: '#2f8f5b', olive: '#6b7a3a', maroon: '#7a1f2b', silver: '#c3c8d0', gold: '#d4af37', pink: '#ec7fa9', beige: '#d9c7a3', lavender: '#b9a6e8', charcoal: '#3b4048',
  cream: '#efe6cf', khaki: '#b8a77a', teal: '#1f8a8a', orange: '#e8872b', yellow: '#f2c230', burgundy: '#6d1a2d', mustard: '#d7a81e', emerald: '#1f8f63', sage: '#9fb59a',
  titanium: '#9aa3ad', nude: '#e0b8a0', camel: '#c19a6b', rose: '#e58fa3', sand: '#d8c29d', pastel: '#f3c9dd', ivory: '#f5efdc', brass: '#b5893b', onyx: '#2a2a2e',
};
const colorOf = (v) => {
  const low = (v || '').toLowerCase();
  const key = Object.keys(COLORS).sort((x, y) => y.length - x.length).find((k) => low.includes(k));
  return key ? COLORS[key] : null;
};
const xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(text, max = 17) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

/** Clean placeholder card used until real photos exist: category tint, a swatch in the product's real colour, and its name. */
function makeSvg({ name, cat, icon, palette: [light, mid], seed }) {
  const m = /^(.*?)\s*\((.*)\)\s*$/.exec(name);
  const base = m ? m[1] : name;
  const variant = m ? m[2] : '';
  const swatch = colorOf(variant);
  const lines = wrap(base);
  const cy = 230;
  const text = lines.map((l, i) => `<text x="300" y="${420 + i * 44}" text-anchor="middle" font-size="36" font-weight="700" fill="#17202e" font-family="'Segoe UI',Arial,sans-serif">${xml(l)}</text>`).join('');
  const labelY = 420 + lines.length * 44 + 14;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
<defs>
<radialGradient id="bg" cx="50%" cy="30%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></radialGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#10202f" flood-opacity=".28"/></filter>
</defs>
<rect width="600" height="600" fill="url(#bg)"/>
<circle cx="${100 + (seed % 4) * 120}" cy="${80 + (seed % 3) * 30}" r="150" fill="#fff" opacity=".35"/>
<g filter="url(#sh)">
  <circle cx="300" cy="${cy}" r="124" fill="#fff"/>
  <circle cx="300" cy="${cy}" r="108" fill="${swatch || mid}" ${swatch === '#f4f4f4' || swatch === '#f3efe6' || swatch === '#f5efdc' ? 'stroke="#d5d8de" stroke-width="2"' : ''}/>
  ${swatch ? '' : `<text x="300" y="${cy + 34}" text-anchor="middle" font-size="96" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${icon}</text>`}
</g>
${text}
${variant ? `<text x="300" y="${labelY}" text-anchor="middle" font-size="26" fill="#4b5a6b" font-family="'Segoe UI',Arial,sans-serif">${xml(variant)}</text>` : ''}
<text x="30" y="46" font-size="22" font-weight="600" fill="#4b5a6b" font-family="'Segoe UI',Arial,sans-serif">${xml(cat)}</text>
</svg>`;
}

/** Admin login comes from ADMIN_EMAIL / ADMIN_PASSWORD (never hard-coded in the repository). */
function adminCredentials(prod) {
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let generated = false;
  if (!email || !password) {
    if (prod) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before starting in production.');
    email = email || 'admin@dukaan.local';
    password = password || crypto.randomBytes(9).toString('base64url') + 'a1'; // random, shown once in the console
    generated = true;
  }
  return { email: v.email(email), password: v.password(password), generated };
}

async function runSeed() {
  // Seeding a hosted (Turso) database or production never creates demo accounts with known passwords.
  const prod = config.isProd || db.isRemote || process.argv.includes('--production');
  const demo = !prod || process.env.SEED_DEMO === '1';
  const admin = adminCredentials(prod);
  fs.mkdirSync(IMG_DIR, { recursive: true });
  await db.ready;

  const S = []; // every statement is queued, then sent in a few batches (fast, also over the network)
  const add = (sql, ...args) => S.push([sql, ...args]);
  for (const t of ['messages', 'subscribers', 'reviews', 'order_events', 'order_items', 'orders', 'wishlist', 'cart_items', 'addresses', 'coupons', 'products', 'categories', 'users']) add(`DELETE FROM ${t}`);

  const hash = (p) => bcrypt.hashSync(p, 10);
  const day = (n, h = 12) => new Date(Date.now() - n * 86400000 + (h - 12) * 3600000).toISOString().slice(0, 19).replace('T', ' ');
  const userSql = 'INSERT INTO users (id,name,email,password_hash,phone,role,created_at) VALUES (?,?,?,?,?,?,?)';

  add(userSql, 1, 'Store Admin', admin.email, hash(admin.password), '', 'admin', day(40));
  const customers = [];
  if (demo) {
    customers.push({ id: 2, name: 'Ayesha Khan', email: 'customer@dukaan.pk', phone: '0321-1234567', joined: day(30) });
    [['Bilal Ahmed', 'bilal@example.com'], ['Sana Malik', 'sana@example.com'], ['Usman Tariq', 'usman@example.com'], ['Hira Fatima', 'hira@example.com']]
      .forEach(([name, email], i) => customers.push({ id: 3 + i, name, email, phone: `030${i}-5550100`, joined: day(25 - i * 3) }));
    for (const c of customers) add(userSql, c.id, c.name, c.email, hash('Customer@123'), c.phone, 'customer', c.joined);
  }

  const catId = {};
  CATEGORIES.forEach(([name, icon, desc], i) => {
    catId[name] = i + 1;
    add('INSERT INTO categories (id,name,slug,description,icon) VALUES (?,?,?,?,?)', i + 1, name, slugify(name), desc, icon);
  });

  const prods = [];
  PRODUCTS.forEach(([cat, name, emoji, price, cmp, stock, featured, desc], i) => {
    const slug = slugify(name);
    fs.writeFileSync(path.join(IMG_DIR, `${slug}.svg`), makeSvg({ name, cat, icon: emoji, palette: GRADIENT[cat], seed: i }));
    const hasPhoto = fs.existsSync(path.join(IMG_DIR, `${slug}.jpg`)); // made by "npm run photos" or "npm run images"
    const image = `/img/products/${slug}.${hasPhoto ? 'jpg' : 'svg'}`;
    prods.push({ id: i + 1, name, price, image });
    add('INSERT INTO products (id,category_id,name,slug,sku,description,price,compare_price,stock,image,featured,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      i + 1, catId[cat], name, slug, `DK-${1000 + i}`, desc, price, cmp, stock, image, featured, day(Math.max(0, 60 - Math.floor((i * 60) / PRODUCTS.length))));
  });

  add('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at) VALUES (?,?,?,?,?,?)', 'WELCOME10', 'percent', 10, 0, null, null);
  add('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at) VALUES (?,?,?,?,?,?)', 'FLAT500', 'fixed', 500, 5000, 200, null);
  add('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at) VALUES (?,?,?,?,?,?)', 'EID25', 'percent', 25, 10000, 50, new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10));

  if (demo) {
    // sample orders over the last two weeks so the dashboard has something to show
    const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'pending', 'delivered', 'cancelled', 'delivered', 'shipped', 'pending'];
    const cities = [['Lahore', 'Punjab'], ['Karachi', 'Sindh'], ['Islamabad', 'Islamabad Capital Territory'], ['Peshawar', 'Khyber Pakhtunkhwa'], ['Faisalabad', 'Punjab']];
    const plusHours = (t, h) => new Date(new Date(t.replace(' ', 'T') + 'Z').getTime() + h * 3600000).toISOString().slice(0, 19).replace('T', ' ');
    const flow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    statuses.forEach((st, i) => {
      const oid = i + 1;
      const u = customers[i % customers.length];
      const [city, prov] = cities[i % cities.length];
      const lines = [prods[(i * 3) % prods.length], prods[(i * 3 + 7) % prods.length]].map((p, k) => ({ p, qty: 1 + ((i + k) % 2) }));
      const subtotal = lines.reduce((sum, l) => sum + l.p.price * l.qty, 0);
      const discount = i % 4 === 0 ? Math.round(subtotal * 0.1) : 0;
      const shipping = subtotal - discount >= 5000 ? 0 : 250;
      const method = i % 3 === 0 ? 'card' : 'cod';
      const created = day(13 - Math.floor((i * 13) / statuses.length), 9 + (i % 8));
      const pay = st === 'cancelled' ? (method === 'card' ? 'refunded' : 'unpaid') : method === 'card' || st === 'delivered' ? 'paid' : 'unpaid';
      add(`INSERT INTO orders (id,order_no,user_id,status,subtotal,discount,shipping,total,coupon_code,payment_method,payment_status,ship_name,ship_phone,ship_line1,ship_city,ship_province,ship_postal,created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      oid, `DK-${created.slice(2, 10).replace(/-/g, '')}-${1100 + i}`, u.id, st, subtotal, discount, shipping, subtotal - discount + shipping,
      discount ? 'WELCOME10' : null, method, pay, u.name, u.phone, `House ${10 + i}, Street ${i + 2}, Block ${'ABCDE'[i % 5]}`, city, prov, '54000', created);
      for (const l of lines) add('INSERT INTO order_items (order_id,product_id,name,image,price,qty) VALUES (?,?,?,?,?,?)', oid, l.p.id, l.p.name, l.p.image, l.p.price, l.qty);
      const upTo = st === 'cancelled' ? ['pending', 'cancelled'] : flow.slice(0, flow.indexOf(st) + 1);
      upTo.forEach((s2, k) => add('INSERT INTO order_events (order_id,status,note,created_at) VALUES (?,?,?,?)', oid, s2,
        s2 === 'pending' ? 'Order placed' : s2 === 'cancelled' ? 'Cancelled by customer' : `Status changed to ${s2}`, plusHours(created, k)));
    });

    const reviewText = [
      [5, 'Worth every rupee', 'Arrived in two days and exactly as described. Quality is better than I expected for the price.'],
      [4, 'Very good', 'Solid build and good value. Packaging could be a little better but the product itself is great.'],
      [5, 'Highly recommend', 'Bought this as a gift and it was a hit. Will order again.'],
      [3, 'Decent', 'Does the job. Not amazing but fair for the price.'],
      [4, 'Happy with it', 'Looks good and works well. Delivery to Lahore was quick.'],
    ];
    prods.forEach((p, i) => {
      if (i % 2 === 1) return; // about half of the products have reviews
      for (let k = 0; k < 1 + (i % 3); k++) {
        const [rating, title, body] = reviewText[(i + k) % reviewText.length];
        add('INSERT OR IGNORE INTO reviews (product_id,user_id,rating,title,body,created_at) VALUES (?,?,?,?,?,?)', p.id, customers[(i + k) % customers.length].id, rating, title, body, day(10 - k));
      }
    });
  }

  for (let i = 0; i < S.length; i += 250) await db.batch(S.slice(i, i + 250));
  return { products: prods.length, admin };
}

function announceAdmin(a) {
  console.log(`\n  Admin login: ${a.email}${a.generated ? `  /  ${a.password}   (generated, shown once. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to choose your own)` : '  (password from ADMIN_PASSWORD)'}\n`);
}

module.exports = { runSeed, announceAdmin };

if (require.main === module) {
  runSeed()
    .then((r) => { console.log(`Seeded ${r.products} products${db.isRemote ? ' into the hosted database' : ''}.`); announceAdmin(r.admin); process.exit(0); })
    .catch((e) => {
      console.error('Seeding failed:', e.message);
      if (db.isRemote) console.error('Check TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, and that you are online.');
      process.exit(1);
    });
}

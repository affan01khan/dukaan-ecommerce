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

function makeSvg(emoji, [light, mid], seed) {
  const tilt = ((seed % 5) - 2) * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
<defs>
<radialGradient id="bg" cx="50%" cy="36%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></radialGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
<filter id="blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="13"/></filter>
<filter id="ds" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="16" stdDeviation="13" flood-color="#10202f" flood-opacity=".3"/></filter>
</defs>
<rect width="600" height="600" fill="url(#bg)"/>
<rect y="420" width="600" height="180" fill="url(#floor)"/>
<line x1="0" y1="420" x2="600" y2="420" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>
<ellipse cx="300" cy="455" rx="140" ry="17" fill="#0b1a28" opacity=".35" filter="url(#blur)"/>
<g transform="rotate(${tilt} 300 330)" filter="url(#ds)"><text x="300" y="400" font-size="270" text-anchor="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${emoji}</text></g>
</svg>`;
}

/** Admin login comes from ADMIN_EMAIL / ADMIN_PASSWORD (never hard-coded in the repository). */
function adminCredentials() {
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let generated = false;
  if (!email || !password) {
    if (config.isProd) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before starting in production.');
    email = email || 'admin@dukaan.local';
    password = password || crypto.randomBytes(9).toString('base64url') + 'a1'; // random, shown once in the console
    generated = true;
  }
  return { email: v.email(email), password: v.password(password), generated };
}

function runSeed() {
  const demo = !config.isProd || process.env.SEED_DEMO === '1'; // production gets the catalogue + admin only
  const admin = adminCredentials();
  fs.mkdirSync(IMG_DIR, { recursive: true });
  db.pragma('foreign_keys = OFF');
  for (const t of ['reviews', 'order_events', 'order_items', 'orders', 'wishlist', 'cart_items', 'addresses', 'coupons', 'products', 'categories', 'users']) {
    db.prepare(`DELETE FROM ${t}`).run();
  }
  db.prepare("DELETE FROM sqlite_sequence").run();
  db.pragma('foreign_keys = ON');

  const hash = (p) => bcrypt.hashSync(p, 10);
  const addUser = db.prepare('INSERT INTO users (name,email,password_hash,phone,role,created_at) VALUES (?,?,?,?,?,?)');
  const day = (n, h = 12) => new Date(Date.now() - n * 86400000 + (h - 12) * 3600000).toISOString().slice(0, 19).replace('T', ' ');

  addUser.run('Store Admin', admin.email, hash(admin.password), '', 'admin', day(40));
  if (demo) {
    addUser.run('Ayesha Khan', 'customer@dukaan.pk', hash('Customer@123'), '0321-1234567', 'customer', day(30));
    const others = [['Bilal Ahmed', 'bilal@example.com'], ['Sana Malik', 'sana@example.com'], ['Usman Tariq', 'usman@example.com'], ['Hira Fatima', 'hira@example.com']];
    others.forEach(([n, e], i) => addUser.run(n, e, hash('Customer@123'), `030${i}-5550100`, 'customer', day(25 - i * 3)));
  }

  const addCat = db.prepare('INSERT INTO categories (name,slug,description,icon) VALUES (?,?,?,?)');
  const catId = {};
  for (const [name, icon, desc] of CATEGORIES) catId[name] = addCat.run(name, slugify(name), desc, icon).lastInsertRowid;

  const addProd = db.prepare('INSERT INTO products (category_id,name,slug,sku,description,price,compare_price,stock,image,featured,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  const prodIds = [];
  PRODUCTS.forEach(([cat, name, emoji, price, cmp, stock, featured, desc], i) => {
    const slug = slugify(name);
    fs.writeFileSync(path.join(IMG_DIR, `${slug}.svg`), makeSvg(emoji, GRADIENT[cat], i));
    const hasPhoto = fs.existsSync(path.join(IMG_DIR, `${slug}.jpg`)); // created by "npm run images"
    prodIds.push(addProd.run(catId[cat], name, slug, `DK-${String(1000 + i)}`, desc, price, cmp, stock, `/img/products/${slug}.${hasPhoto ? 'jpg' : 'svg'}`, featured, day(Math.max(0, 60 - Math.floor((i * 60) / PRODUCTS.length)))).lastInsertRowid);
  });

  const addCoupon = db.prepare('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at) VALUES (?,?,?,?,?,?)');
  addCoupon.run('WELCOME10', 'percent', 10, 0, null, null);
  addCoupon.run('FLAT500', 'fixed', 500, 5000, 200, null);
  addCoupon.run('EID25', 'percent', 25, 10000, 50, new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10));

  if (demo) {
  // sample orders spread over the last two weeks so the dashboard has something to show
  const customers = db.prepare("SELECT * FROM users WHERE role='customer'").all();
  const addOrder = db.prepare(`INSERT INTO orders (order_no,user_id,status,subtotal,discount,shipping,total,coupon_code,payment_method,payment_status,ship_name,ship_phone,ship_line1,ship_city,ship_province,ship_postal,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const addItem = db.prepare('INSERT INTO order_items (order_id,product_id,name,image,price,qty) VALUES (?,?,?,?,?,?)');
  const addEvt = db.prepare('INSERT INTO order_events (order_id,status,note,created_at) VALUES (?,?,?,?)');
  const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'pending', 'delivered', 'cancelled', 'delivered', 'shipped', 'pending'];
  const cities = [['Lahore', 'Punjab'], ['Karachi', 'Sindh'], ['Islamabad', 'Islamabad Capital Territory'], ['Peshawar', 'Khyber Pakhtunkhwa'], ['Faisalabad', 'Punjab']];
  statuses.forEach((st, i) => {
    const u = customers[i % customers.length];
    const [city, prov] = cities[i % cities.length];
    const picks = [prodIds[(i * 3) % prodIds.length], prodIds[(i * 3 + 7) % prodIds.length]];
    const lines = picks.map((pid, k) => ({ p: db.prepare('SELECT * FROM products WHERE id=?').get(pid), qty: 1 + ((i + k) % 2) }));
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const discount = i % 4 === 0 ? Math.round(subtotal * 0.1) : 0;
    const shipping = subtotal - discount >= 5000 ? 0 : 250;
    const method = i % 3 === 0 ? 'card' : 'cod';
    const created = day(13 - Math.floor((i * 13) / statuses.length), 9 + (i % 8));
    const pay = st === 'cancelled' ? (method === 'card' ? 'refunded' : 'unpaid') : method === 'card' || st === 'delivered' ? 'paid' : 'unpaid';
    const oid = addOrder.run(`DK-${created.slice(2, 10).replace(/-/g, '')}-${1100 + i}`, u.id, st, subtotal, discount, shipping, subtotal - discount + shipping,
      discount ? 'WELCOME10' : null, method, pay, `${u.name}`, u.phone, `House ${10 + i}, Street ${i + 2}, Block ${'ABCDE'[i % 5]}`, city, prov, '54000', created).lastInsertRowid;
    lines.forEach((l) => addItem.run(oid, l.p.id, l.p.name, l.p.image, l.p.price, l.qty));
    const flow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const upTo = st === 'cancelled' ? ['pending', 'cancelled'] : flow.slice(0, flow.indexOf(st) + 1);
    upTo.forEach((s, k) => addEvt.run(oid, s, s === 'pending' ? 'Order placed' : s === 'cancelled' ? 'Cancelled by customer' : `Status changed to ${s}`, created.replace(/\d{2}:/, (m) => String(Math.min(23, Number(m.slice(0, 2)) + k)).padStart(2, '0') + ':')));
  });

  const addReview = db.prepare('INSERT OR IGNORE INTO reviews (product_id,user_id,rating,title,body,created_at) VALUES (?,?,?,?,?,?)');
  const reviewText = [
    [5, 'Worth every rupee', 'Arrived in two days and exactly as described. Quality is better than I expected for the price.'],
    [4, 'Very good', 'Solid build and good value. Packaging could be a little better but the product itself is great.'],
    [5, 'Highly recommend', 'Bought this as a gift and it was a hit. Will order again.'],
    [3, 'Decent', 'Does the job. Not amazing but fair for the price.'],
    [4, 'Happy with it', 'Looks good and works well. Delivery to Lahore was quick.'],
  ];
  prodIds.forEach((pid, i) => {
    if (i % 2 === 1) return; // about half of the products have reviews
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) {
      const [rating, title, body] = reviewText[(i + k) % reviewText.length];
      addReview.run(pid, customers[(i + k) % customers.length].id, rating, title, body, day(10 - k));
    }
  });

  }

  return { products: prodIds.length, admin };
}

function announceAdmin(a) {
  console.log(`\n  Admin login: ${a.email}${a.generated ? `  /  ${a.password}   (generated, shown once. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to choose your own)` : '  (password from ADMIN_PASSWORD)'}\n`);
}

module.exports = { runSeed, announceAdmin };

if (require.main === module) {
  const r = runSeed();
  console.log(`Seeded ${r.products} products.`);
  announceAdmin(r.admin);
}

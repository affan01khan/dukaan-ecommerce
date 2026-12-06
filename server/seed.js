/* Fills the database with demo data: admin + customer accounts, categories, products, coupons, reviews and sample orders.
   Usage: npm run seed   (this RESETS all data) */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { slugify } = require('./lib/validate');

const IMG_DIR = path.join(__dirname, '..', 'public', 'img', 'products');

const CATEGORIES = [
  ['Electronics', '📱', 'Phones, audio, wearables and everyday gadgets.', ['#0f766e', '#134e4a']],
  ['Fashion', '👕', 'Clothing, shoes and accessories for every season.', ['#7c3aed', '#4c1d95']],
  ['Home & Kitchen', '🏠', 'Cookware, decor and small appliances.', ['#c2410c', '#7c2d12']],
  ['Beauty & Care', '🧴', 'Skincare, fragrance and grooming.', ['#be185d', '#831843']],
  ['Books & Stationery', '📚', 'Books, notebooks and desk essentials.', ['#1d4ed8', '#1e3a8a']],
  ['Sports & Outdoors', '⚽', 'Gear for training, cricket and the outdoors.', ['#15803d', '#14532d']],
];

// [category, name, emoji, price, compare_price, stock, featured, description]
const PRODUCTS = [
  ['Electronics', 'Wireless Earbuds Pro', '🎧', 7499, 9999, 40, 1, 'Active noise cancellation, 28-hour battery with the charging case and touch controls. Sweat resistant for the gym.'],
  ['Electronics', 'Smart Watch Active 2', '⌚', 12999, 15999, 25, 1, 'AMOLED display, heart-rate and sleep tracking, GPS and a 7-day battery. Works with Android and iOS.'],
  ['Electronics', 'Portable Bluetooth Speaker', '🔊', 4999, null, 60, 0, 'Waterproof (IP67) speaker with 12 hours of playtime and deep bass. Pairs two speakers for stereo sound.'],
  ['Electronics', '20,000 mAh Power Bank', '🔋', 3499, 4299, 80, 0, 'Fast-charging power bank with two USB ports and USB-C. Charges a phone about five times.'],
  ['Electronics', 'Mechanical Keyboard K87', '⌨️', 8999, null, 18, 1, 'Tenkeyless mechanical keyboard with hot-swappable switches and white backlight.'],
  ['Fashion', 'Classic Cotton Kurta', '👕', 3299, 3999, 55, 1, 'Breathable pure-cotton kurta with a tailored fit. Soft after the first wash and easy to iron.'],
  ['Fashion', 'Leather Peshawari Chappal', '👞', 4599, null, 30, 0, 'Hand-stitched genuine leather chappal with a cushioned insole. Built to last years.'],
  ['Fashion', 'Everyday Canvas Backpack', '🎒', 2799, 3499, 45, 0, 'Water-resistant 24-litre backpack with a padded laptop sleeve (fits 15.6 inch) and hidden anti-theft pocket.'],
  ['Fashion', 'Polarised Aviator Sunglasses', '🕶️', 1999, null, 70, 0, 'Lightweight metal frame with UV400 polarised lenses. Includes a hard case and cleaning cloth.'],
  ['Fashion', 'Wool Blend Shawl', '🧣', 3899, 4799, 22, 1, 'Soft wool-blend shawl with a woven border. Warm without being heavy.'],
  ['Home & Kitchen', 'Non-stick Karahi 32 cm', '🍳', 3299, 3999, 35, 1, 'Heavy-gauge non-stick karahi with a stay-cool handle and glass lid. Works on gas and induction.'],
  ['Home & Kitchen', 'Electric Kettle 1.8 L', '☕', 2599, null, 48, 0, 'Stainless steel kettle with auto shut-off and boil-dry protection. Boils a full jug in under four minutes.'],
  ['Home & Kitchen', 'Ceramic Dinner Set (24 pcs)', '🍽️', 8499, 10499, 12, 0, 'Service for six: plates, bowls and side plates in a matte glaze. Dishwasher and microwave safe.'],
  ['Home & Kitchen', 'Table Lamp with Wooden Base', '💡', 2199, null, 4, 0, 'Warm-light lamp with a linen shade and solid wood base. Bulb included.'],
  ['Home & Kitchen', 'Cotton Bedsheet Set (King)', '🛏️', 4299, 5299, 28, 0, '300-thread-count cotton: one fitted-flat sheet and two pillow covers. Does not fade or pill.'],
  ['Beauty & Care', 'Vitamin C Face Serum', '🧴', 1899, 2399, 65, 1, '15% vitamin C serum that brightens dull skin and fades marks. Fragrance free, 30 ml.'],
  ['Beauty & Care', 'Oud Eau de Parfum 50 ml', '🌹', 5999, null, 20, 1, 'Warm oud and amber with a hint of rose. Long-lasting, concentrated 18% oil.'],
  ['Beauty & Care', 'Beard Grooming Kit', '🪒', 2499, 2999, 38, 0, 'Beard oil, balm, wooden comb and scissors in a gift box.'],
  ['Beauty & Care', 'SPF 50 Sunscreen Gel', '☀️', 1299, null, 90, 0, 'Lightweight, non-greasy SPF 50 PA++++ for daily use. No white cast on any skin tone.'],
  ['Books & Stationery', 'Hardcover Dotted Notebook', '📓', 899, null, 120, 0, 'A5 hardcover notebook with 160 gsm paper that handles fountain pens. Lays flat.'],
  ['Books & Stationery', 'Fountain Pen Gift Set', '🖋️', 2699, 3299, 33, 1, 'Brushed metal fountain pen with a fine nib, five ink cartridges and a converter.'],
  ['Books & Stationery', 'Atomic Habits (Paperback)', '📖', 1699, null, 75, 0, 'James Clear on building good habits and breaking bad ones, one small change at a time.'],
  ['Sports & Outdoors', 'English Willow Cricket Bat', '🏏', 14999, 17999, 10, 1, 'Grade 2 English willow with a thick edge profile and cane handle. Knocked-in and ready to play.'],
  ['Sports & Outdoors', 'Non-slip Yoga Mat 6 mm', '🧘', 2199, 2799, 52, 0, 'Dense, eco-friendly TPE mat with alignment lines and a carry strap.'],
  ['Sports & Outdoors', 'Insulated Steel Bottle 1 L', '🥤', 1799, null, 0, 0, 'Keeps drinks cold for 24 hours or hot for 12. Leak-proof lid, BPA free. (Back in stock soon.)'],
];

const GRADIENT = Object.fromEntries(CATEGORIES.map((c) => [c[0], c[3]]));

function makeSvg(emoji, [c1, c2], seed) {
  const r = 60 + (seed * 37) % 60;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#g)"/>
<circle cx="${480 - (seed % 5) * 20}" cy="${110 + (seed % 4) * 15}" r="${r + 80}" fill="#fff" opacity=".08"/>
<circle cx="${90 + (seed % 3) * 25}" cy="520" r="${r + 40}" fill="#fff" opacity=".07"/>
<ellipse cx="300" cy="470" rx="150" ry="22" fill="#000" opacity=".22"/>
<text x="300" y="360" font-size="240" text-anchor="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${emoji}</text>
</svg>`;
}

function runSeed() {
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

  addUser.run('Store Admin', 'admin@dukaan.pk', hash('Admin@123'), '0300-0000000', 'admin', day(40));
  addUser.run('Ayesha Khan', 'customer@dukaan.pk', hash('Customer@123'), '0321-1234567', 'customer', day(30));
  const others = [['Bilal Ahmed', 'bilal@example.com'], ['Sana Malik', 'sana@example.com'], ['Usman Tariq', 'usman@example.com'], ['Hira Fatima', 'hira@example.com']];
  others.forEach(([n, e], i) => addUser.run(n, e, hash('Customer@123'), `030${i}-5550100`, 'customer', day(25 - i * 3)));

  const addCat = db.prepare('INSERT INTO categories (name,slug,description,icon) VALUES (?,?,?,?)');
  const catId = {};
  for (const [name, icon, desc] of CATEGORIES) catId[name] = addCat.run(name, slugify(name), desc, icon).lastInsertRowid;

  const addProd = db.prepare('INSERT INTO products (category_id,name,slug,sku,description,price,compare_price,stock,image,featured,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  const prodIds = [];
  PRODUCTS.forEach(([cat, name, emoji, price, cmp, stock, featured, desc], i) => {
    const slug = slugify(name);
    fs.writeFileSync(path.join(IMG_DIR, `${slug}.svg`), makeSvg(emoji, GRADIENT[cat], i));
    prodIds.push(addProd.run(catId[cat], name, slug, `DK-${String(1000 + i)}`, desc, price, cmp, stock, `/img/products/${slug}.svg`, featured, day(30 - i)).lastInsertRowid);
  });

  const addCoupon = db.prepare('INSERT INTO coupons (code,type,value,min_order,max_uses,expires_at) VALUES (?,?,?,?,?,?)');
  addCoupon.run('WELCOME10', 'percent', 10, 0, null, null);
  addCoupon.run('FLAT500', 'fixed', 500, 5000, 200, null);
  addCoupon.run('EID25', 'percent', 25, 10000, 50, new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10));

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
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) {
      const [rating, title, body] = reviewText[(i + k) % reviewText.length];
      addReview.run(pid, customers[(i + k) % customers.length].id, rating, title, body, day(10 - k));
    }
  });

  return { products: prodIds.length };
}

module.exports = { runSeed };

if (require.main === module) {
  const r = runSeed();
  console.log(`Seeded ${r.products} products.\n\n  Admin:    admin@dukaan.pk    / Admin@123\n  Customer: customer@dukaan.pk / Customer@123\n  Coupons:  WELCOME10, FLAT500, EID25\n`);
}

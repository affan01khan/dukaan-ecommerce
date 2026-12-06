/* Product catalogue used by the seed script: 12 categories, ~490 products.
   Brand names are fictional on purpose. Prices are in PKR. */

const CATEGORIES = [
  ['Electronics', '📱', 'Audio, power, computing, smart home and phones.', ['#e3f3f0', '#a9d6cf']],
  ['Watches', '⌚', 'Dress, sports, smart and automatic watches.', ['#e8ecf5', '#b7c2dd']],
  ['Shoes', '👟', 'Sneakers, formal shoes, boots and traditional footwear.', ['#fbeee6', '#f0c5a8']],
  ['Shirts', '👔', 'Formal, casual, polo, kurta and everyday shirts.', ['#e6f0fa', '#b3cde9']],
  ['Jackets', '🧥', 'Bombers, leather, puffers, coats and blazers.', ['#ece9f2', '#c4bcd8']],
  ['Accessories', '🕶️', 'Wallets, belts, sunglasses, caps, scarves and jewellery.', ['#fdf3dc', '#f0d58f']],
  ['Bags', '🎒', 'Backpacks, totes, suitcases and everyday carry.', ['#f6ece3', '#dbbf9f']],
  ['Books', '📚', 'Fiction, thrillers, business, technology and more.', ['#e9eefb', '#b8c6ea']],
  ['Stationery', '✏️', 'Notebooks, pens, art supplies and desk essentials.', ['#eef1e6', '#c9d6a8']],
  ['Home & Kitchen', '🏠', 'Cookware, appliances, bedding and decor.', ['#fdece0', '#f3c6a4']],
  ['Beauty & Care', '🧴', 'Skincare, makeup, hair, grooming and fragrance.', ['#fde6f0', '#f4b5d0']],
  ['Sports & Outdoors', '⚽', 'Cricket, football, fitness and camping gear.', ['#e4f4e8', '#aedcba']],
];

// [category, name, emoji, price, compare_price, stock, featured, description]
const PRODUCTS = [
  ['Electronics', 'Wireless Earbuds Pro', '🎧', 7499, 9999, 40, 1, 'Active noise cancellation, 28-hour battery with the charging case and touch controls. Sweat resistant for the gym.'],
  ['Watches', 'Smart Watch Active 2', '⌚', 12999, 15999, 25, 1, 'AMOLED display, heart-rate and sleep tracking, GPS and a 7-day battery. Works with Android and iOS.'],
  ['Electronics', 'Portable Bluetooth Speaker', '🔊', 4999, null, 60, 0, 'Waterproof (IP67) speaker with 12 hours of playtime and deep bass. Pairs two speakers for stereo sound.'],
  ['Electronics', '20,000 mAh Power Bank', '🔋', 3499, 4299, 80, 0, 'Fast-charging power bank with two USB ports and USB-C. Charges a phone about five times.'],
  ['Electronics', 'Mechanical Keyboard K87', '⌨️', 8999, null, 18, 1, 'Tenkeyless mechanical keyboard with hot-swappable switches and white backlight.'],
  ['Shirts', 'Classic Cotton Kurta', '👕', 3299, 3999, 55, 1, 'Breathable pure-cotton kurta with a tailored fit. Soft after the first wash and easy to iron.'],
  ['Shoes', 'Leather Peshawari Chappal', '👞', 4599, null, 30, 0, 'Hand-stitched genuine leather chappal with a cushioned insole. Built to last years.'],
  ['Bags', 'Everyday Canvas Backpack', '🎒', 2799, 3499, 45, 0, 'Water-resistant 24-litre backpack with a padded laptop sleeve (fits 15.6 inch) and hidden anti-theft pocket.'],
  ['Accessories', 'Polarised Aviator Sunglasses', '🕶️', 1999, null, 70, 0, 'Lightweight metal frame with UV400 polarised lenses. Includes a hard case and cleaning cloth.'],
  ['Accessories', 'Wool Blend Shawl', '🧣', 3899, 4799, 22, 1, 'Soft wool-blend shawl with a woven border. Warm without being heavy.'],
  ['Home & Kitchen', 'Non-stick Karahi 32 cm', '🍳', 3299, 3999, 35, 1, 'Heavy-gauge non-stick karahi with a stay-cool handle and glass lid. Works on gas and induction.'],
  ['Home & Kitchen', 'Electric Kettle 1.8 L', '☕', 2599, null, 48, 0, 'Stainless steel kettle with auto shut-off and boil-dry protection. Boils a full jug in under four minutes.'],
  ['Home & Kitchen', 'Ceramic Dinner Set (24 pcs)', '🍽️', 8499, 10499, 12, 0, 'Service for six: plates, bowls and side plates in a matte glaze. Dishwasher and microwave safe.'],
  ['Home & Kitchen', 'Table Lamp with Wooden Base', '💡', 2199, null, 4, 0, 'Warm-light lamp with a linen shade and solid wood base. Bulb included.'],
  ['Home & Kitchen', 'Cotton Bedsheet Set (King)', '🛏️', 4299, 5299, 28, 0, '300-thread-count cotton: one fitted-flat sheet and two pillow covers. Does not fade or pill.'],
  ['Beauty & Care', 'Vitamin C Face Serum', '🧴', 1899, 2399, 65, 1, '15% vitamin C serum that brightens dull skin and fades marks. Fragrance free, 30 ml.'],
  ['Beauty & Care', 'Oud Eau de Parfum 50 ml', '🌹', 5999, null, 20, 1, 'Warm oud and amber with a hint of rose. Long-lasting, concentrated 18% oil.'],
  ['Beauty & Care', 'Beard Grooming Kit', '🪒', 2499, 2999, 38, 0, 'Beard oil, balm, wooden comb and scissors in a gift box.'],
  ['Beauty & Care', 'SPF 50 Sunscreen Gel', '☀️', 1299, null, 90, 0, 'Lightweight, non-greasy SPF 50 PA++++ for daily use. No white cast on any skin tone.'],
  ['Stationery', 'Hardcover Dotted Notebook', '📓', 899, null, 120, 0, 'A5 hardcover notebook with 160 gsm paper that handles fountain pens. Lays flat.'],
  ['Stationery', 'Fountain Pen Gift Set', '🖋️', 2699, 3299, 33, 1, 'Brushed metal fountain pen with a fine nib, five ink cartridges and a converter.'],
  ['Books', 'Atomic Habits (Paperback)', '📖', 1699, null, 75, 0, 'James Clear on building good habits and breaking bad ones, one small change at a time.'],
  ['Sports & Outdoors', 'English Willow Cricket Bat', '🏏', 14999, 17999, 10, 1, 'Grade 2 English willow with a thick edge profile and cane handle. Knocked-in and ready to play.'],
  ['Sports & Outdoors', 'Non-slip Yoga Mat 6 mm', '🧘', 2199, 2799, 52, 0, 'Dense, eco-friendly TPE mat with alignment lines and a carry strap.'],
  ['Sports & Outdoors', 'Insulated Steel Bottle 1 L', '🥤', 1799, null, 0, 0, 'Keeps drinks cold for 24 hours or hot for 12. Leak-proof lid, BPA free. (Back in stock soon.)'],
];

/* ---------- generators (deterministic, so every reset gives the same shop) ---------- */
let n = 0;
const priceFor = (base, vi) => Math.round(((base + 1) * (1 + (vi % 3) * 0.05)) / 100) * 100 - 1;
function add(cat, name, emoji, price, desc) {
  n++;
  const compare = n % 3 === 0 ? Math.round(((price + 1) * 1.2) / 100) * 100 - 1 : null;
  const stock = n % 41 === 0 ? 0 : n % 17 === 0 ? 2 + (n % 4) : 12 + ((n * 7) % 70);
  PRODUCTS.push([cat, name, emoji, price, compare, stock, n % 15 === 0 ? 1 : 0, desc]);
}
/** groups: [stem, basePrice, description, [variants], emoji?] */
function variants(cat, defaultEmoji, groups) {
  for (const [stem, base, desc, vs, emoji] of groups) {
    vs.forEach((v, vi) => add(cat, v ? `${stem} (${v})` : stem, emoji || defaultEmoji, priceFor(base, vi), v ? `${desc} Colour: ${v}.` : desc));
  }
}

/* Electronics: [emoji, name, price, description] */
for (const [e, name, price, desc] of [
  ['🎧', 'Wireless Earbuds Lite', 3999, 'Bluetooth 5.3 earbuds with 24-hour battery, clear calls and a pocket-size case.'],
  ['🎧', 'Noise Cancelling Headphones NC700', 18999, 'Over-ear headphones with hybrid noise cancelling, 40-hour battery and fast charge.'],
  ['🎧', 'Over-Ear Studio Headphones', 9499, 'Wired and wireless studio-tuned headphones with soft memory-foam cushions.'],
  ['🎧', 'Gaming Headset 7.1 Surround', 6499, 'Surround sound, detachable noise-cancelling mic and breathable ear cushions.'],
  ['🎧', 'Neckband Bluetooth Earphones', 2499, 'Magnetic neckband earphones with 30-hour battery and sweat resistance.'],
  ['🎧', 'Wired In-Ear Earphones with Mic', 899, 'Tangle-free cable, in-line mic and balanced sound with extra ear tips.'],
  ['🔊', 'Mini Bluetooth Speaker', 2999, 'Pocket speaker with 10 hours of playtime and a built-in carabiner.'],
  ['🔊', 'Soundbar 2.1 with Subwoofer', 17999, '120 W soundbar with wireless subwoofer, HDMI ARC and Bluetooth.'],
  ['🔊', 'Party Speaker 60W with LED Lights', 14999, 'Powerful party speaker with light show, karaoke mic input and 15-hour battery.'],
  ['🔋', '10,000 mAh Slim Power Bank', 2299, 'Slim, light power bank with USB-C and 18 W fast charging.'],
  ['🔋', '30,000 mAh Fast Charge Power Bank', 5299, 'Large-capacity power bank with 45 W output that can also charge a laptop.'],
  ['🔌', '65W GaN Wall Charger', 3499, 'Compact GaN charger with two USB-C ports and one USB-A for laptop, phone and tablet.'],
  ['🔌', '20W USB-C Fast Charger', 1499, 'Fast wall charger for modern phones, with overheat protection.'],
  ['🔌', 'Wireless Charging Pad 15W', 1999, 'Qi wireless charging pad with a non-slip surface and LED indicator.'],
  ['🔌', 'USB-C to USB-C Braided Cable 2 m', 799, 'Durable nylon-braided 100 W cable for fast charging and data.'],
  ['🔌', 'Micro-USB Charging Cable 1 m', 399, 'Reliable micro-USB cable for older phones, speakers and power banks.'],
  ['📱', 'Magnetic Car Phone Holder', 1299, 'Dashboard magnetic mount that holds any phone steady on rough roads.'],
  ['🖱️', 'Wireless Mouse Silent Click', 1499, '2.4 GHz wireless mouse with silent buttons and a 12-month battery.'],
  ['🖱️', 'Ergonomic Vertical Mouse', 3299, 'Vertical grip that reduces wrist strain, with adjustable DPI.'],
  ['🖱️', 'Gaming Mouse RGB 12,000 DPI', 3799, 'Lightweight gaming mouse with programmable buttons and RGB lighting.'],
  ['⌨️', 'Compact Wireless Keyboard', 2499, 'Slim multi-device keyboard that pairs with three devices over Bluetooth.'],
  ['⌨️', 'RGB Gaming Keyboard', 5499, 'Full-size gaming keyboard with per-key RGB and anti-ghosting keys.'],
  ['📷', '1080p Webcam with Microphone', 4299, 'Full HD webcam with auto light correction and a privacy shutter.'],
  ['📷', '4K Webcam Autofocus', 11999, 'Sharp 4K video with fast autofocus and dual noise-reducing microphones.'],
  ['🖥️', '24-inch Full HD Monitor', 29999, 'IPS panel, 75 Hz refresh, thin bezels and HDMI input.'],
  ['🖥️', '27-inch QHD Monitor 75 Hz', 47999, 'Sharp 2560 x 1440 display with accurate colour and an adjustable stand.'],
  ['🖥️', '32-inch 4K Monitor', 79999, '4K UHD monitor with HDR support and USB-C connectivity.'],
  ['💻', 'Laptop Stand Aluminium Adjustable', 3999, 'Foldable aluminium stand with six height levels and good airflow.'],
  ['💻', 'USB-C Hub 7-in-1', 4999, 'HDMI 4K, SD and microSD readers, two USB-A and PD charging in one hub.'],
  ['💾', '1 TB Portable SSD', 17999, 'Pocket-size SSD with speeds up to 1,000 MB/s and a shock-resistant shell.'],
  ['💾', '128 GB USB 3.0 Flash Drive', 2299, 'Fast USB 3.0 flash drive with a retractable metal connector.'],
  ['💾', '256 GB microSD Card', 3499, 'High-speed A2 microSD card for phones, cameras and drones.'],
  ['📡', 'Wi-Fi 6 Dual-Band Router', 8999, 'AX1800 router with four antennas and parental controls.'],
  ['📡', 'Mesh Wi-Fi System (2-Pack)', 21999, 'Whole-home mesh coverage up to 4,500 sq ft with easy app setup.'],
  ['💡', 'Smart LED Bulb Wi-Fi RGB', 1299, 'Millions of colours, voice control and scheduling from your phone.'],
  ['🔌', 'Smart Plug with Energy Monitor', 1799, 'Control any appliance remotely and track how much power it uses.'],
  ['📹', 'Indoor Security Camera 2K', 5999, '2K indoor camera with night vision, two-way audio and motion alerts.'],
  ['📹', 'Outdoor Security Camera Solar', 12999, 'Weatherproof wireless camera with a solar panel and colour night vision.'],
  ['🔔', 'Video Doorbell Wi-Fi', 14999, 'See and talk to visitors from your phone, with motion detection.'],
  ['📱', '10-inch Android Tablet 64 GB', 36999, '10-inch HD display, 4 GB RAM, dual speakers and all-day battery.'],
  ['📱', '11-inch Tablet Pro 256 GB', 94999, 'High-refresh 11-inch display, powerful processor and stylus support.'],
  ['📱', 'Smartphone Nova 5 (128 GB)', 54999, '6.6-inch AMOLED screen, 50 MP camera and 5,000 mAh battery with fast charging.'],
  ['📱', 'Smartphone Nova 5 Pro (256 GB)', 89999, 'Flagship-class camera, 120 Hz display and 256 GB storage in a metal frame.'],
  ['📱', 'Budget Smartphone Spark 2 (64 GB)', 24999, 'Big 6.5-inch screen, dual cameras and a two-day battery for everyday use.'],
  ['📖', 'E-Reader 6-inch Glare-Free', 19999, 'Paper-like display, adjustable warm light and weeks of battery life.'],
  ['📽️', 'Portable Projector Full HD', 32999, 'Pocket-size 1080p projector with built-in speaker and wireless casting.'],
  ['🎥', 'Action Camera 4K Waterproof', 15999, '4K video, image stabilisation and a waterproof case rated to 30 m.'],
]) add('Electronics', name, e, price, desc);

/* Watches */
variants('Watches', '⌚', [
  ['Classic Leather Dress Watch', 6999, 'Slim stainless-steel case, sapphire-style glass and a genuine leather strap.', ['Black', 'Brown', 'Tan', 'Navy']],
  ['Chronograph Steel Watch', 14999, 'Three working sub-dials, 100 m water resistance and a solid steel bracelet.', ['Silver', 'Black', 'Gold-tone', 'Blue Dial']],
  ['Minimalist Mesh Strap Watch', 5999, 'Ultra-thin 7 mm case with a clean dial and an adjustable mesh strap.', ['Silver', 'Rose Gold', 'Black', 'Gold-tone']],
  ['Automatic Skeleton Watch', 24999, 'Self-winding movement visible through the dial, with an exhibition case back.', ['Silver', 'Black', 'Gold-tone']],
  ['Digital Sports Watch', 2999, 'Shock-resistant digital watch with stopwatch, alarm, backlight and 50 m water resistance.', ['Black', 'Red', 'Blue', 'Green']],
  ['Diver Watch 200 m', 17999, 'Unidirectional bezel, luminous markers and 200 m water resistance.', ['Black', 'Blue', 'Green']],
  ['Smart Watch Fit 3', 9999, 'Heart rate, SpO2, sleep tracking and 100 sport modes with a 10-day battery.', ['Black', 'Silver', 'Pink', 'Midnight Blue']],
  ['Smart Watch Ultra', 24999, 'Titanium-style case, bright 1.9-inch display, dual-band GPS and 14-day battery.', ['Titanium', 'Black', 'Orange']],
  ['Kids Smart Watch with GPS', 5499, 'GPS tracking, calling, SOS button and a safe-zone alert for parents.', ['Blue', 'Pink']],
  ["Women's Bracelet Watch", 8999, 'Elegant bracelet watch with a small dial and a secure fold-over clasp.', ['Rose Gold', 'Silver', 'Gold-tone', 'Pearl White']],
  ['Field Watch Canvas Strap', 4999, 'Rugged field watch with a readable dial and a durable canvas strap.', ['Olive', 'Khaki', 'Black']],
  ['Pilot Watch Leather Strap', 11999, 'Large readable dial in classic aviator style with a stitched leather strap.', ['Black', 'Brown', 'Green Dial']],
  ['Couple Watch Set', 12999, 'Matching his-and-hers watches in a gift box.', ['Silver', 'Gold-tone']],
  ['Vintage Pocket Watch', 3999, 'Mechanical-style pocket watch with a chain and a classic engraved case.', ['Brass', 'Silver']],
  ['Slim Fitness Band', 3499, 'Step, sleep and heart-rate tracking with a 14-day battery.', ['Black', 'Blue', 'Pink', 'Grey']],
]);

/* Shoes */
variants('Shoes', '👟', [
  ['Running Shoes Air-Mesh', 6499, 'Breathable mesh upper with a cushioned midsole for road running.', ['Black/White', 'Blue', 'Grey', 'Red']],
  ['Casual Canvas Sneakers', 3499, 'Lightweight canvas sneakers with a vulcanised rubber sole.', ['White', 'Black', 'Navy', 'Olive']],
  ['Leather Oxford Formal Shoes', 8999, 'Full-grain leather lace-up shoes with a leather lining.', ['Black', 'Brown', 'Tan'], '👞'],
  ['Leather Loafers', 7499, 'Slip-on loafers in soft leather with a flexible sole.', ['Black', 'Brown', 'Tan'], '👞'],
  ['Suede Chelsea Boots', 11999, 'Pull-on suede boots with elastic side panels and a stacked heel.', ['Brown', 'Black', 'Sand'], '🥾'],
  ['Waterproof Hiking Boots', 12999, 'Grippy rubber outsole, ankle support and a waterproof membrane.', ['Brown', 'Olive', 'Black'], '🥾'],
  ['Cushioned Slip-On Sandals', 1999, 'Soft footbed sandals that are light and easy to wear all day.', ['Black', 'Brown', 'Navy'], '🩴'],
  ['Kolhapuri Leather Sandals', 2999, 'Traditional hand-crafted leather sandals with a sturdy sole.', ['Tan', 'Black', 'Brown'], '👡'],
  ['Embroidered Khussa Shoes', 3999, 'Traditional khussa with fine embroidery and a cushioned insole.', ['Gold', 'Maroon', 'Black'], '👡'],
  ["Women's Block Heels", 5999, 'Comfortable 7 cm block heels with a padded footbed.', ['Black', 'Nude', 'Red'], '👠'],
  ["Women's Ballet Flats", 3299, 'Soft, flexible flats with a rounded toe and a cushioned sole.', ['Black', 'Beige', 'Pink'], '🥿'],
  ["Women's Wedge Sandals", 4499, 'Ankle-strap wedges that add height without the strain.', ['Tan', 'Black'], '👡'],
  ['Football Boots Firm Ground', 7999, 'Studded boots with a snug fit for firm natural grass.', ['Black/Gold', 'Blue', 'Red']],
  ['Basketball High-Top Sneakers', 8999, 'High-top support with a grippy sole and cushioned heel.', ['White', 'Black', 'Red']],
  ['Kids Light-Up Sneakers', 2799, 'Easy hook-and-loop sneakers that light up with every step.', ['Pink', 'Blue', 'Black']],
  ['Gym Training Shoes', 5999, 'Stable flat sole for lifting and a breathable knit upper.', ['Black', 'Grey', 'Blue']],
]);

/* Shirts */
variants('Shirts', '👔', [
  ['Oxford Button-Down Shirt', 3299, 'Soft cotton Oxford weave with a button-down collar and a relaxed fit.', ['White', 'Sky Blue', 'Pink', 'Navy', 'Grey']],
  ['Slim-Fit Formal Shirt', 3799, 'Wrinkle-resistant cotton blend with a crisp collar for the office.', ['White', 'Light Blue', 'Black', 'Lavender', 'Charcoal']],
  ['Linen Summer Shirt', 3999, 'Cool, breathable linen that is perfect for hot weather.', ['White', 'Beige', 'Sage', 'Sky Blue']],
  ['Flannel Check Shirt', 3499, 'Brushed cotton flannel in a classic check, warm and soft.', ['Red', 'Green', 'Blue', 'Grey']],
  ['Casual Polo Shirt', 2299, 'Pique cotton polo with a ribbed collar and two-button placket.', ['Navy', 'White', 'Black', 'Maroon'], '👕'],
  ['Mandarin Collar Shirt', 3199, 'Clean band-collar shirt that works dressed up or down.', ['White', 'Black', 'Olive', 'Navy']],
  ['Denim Shirt', 4299, 'Lightweight washed denim with pearl snap buttons.', ['Light Wash', 'Dark Wash', 'Black']],
  ['Printed Casual Shirt', 2999, 'Short-sleeve casual shirt with an all-over print.', ['Floral Blue', 'Geometric Green', 'Tropical Black', 'Paisley Maroon']],
  ['Striped Business Shirt', 3599, 'Fine vertical stripes in a smooth non-iron cotton.', ['Blue', 'Grey', 'Green', 'Burgundy']],
  ['Graphic Cotton T-Shirt', 1499, 'Soft combed-cotton tee with a minimal graphic print.', ['White', 'Black', 'Grey', 'Navy'], '👕'],
  ['Henley Long-Sleeve Shirt', 2799, 'Three-button henley in a soft cotton jersey.', ['Charcoal', 'Navy', 'Olive', 'Cream'], '👕'],
  ['Embroidered Kurta', 4999, 'Cotton kurta with tonal embroidery at the collar and cuffs.', ['White', 'Black', 'Teal', 'Maroon'], '👕'],
]);

/* Jackets */
variants('Jackets', '🧥', [
  ['Bomber Jacket', 7999, 'Classic bomber with ribbed cuffs and a zip front, lightly padded.', ['Olive', 'Black', 'Navy', 'Maroon']],
  ['Leather Biker Jacket', 24999, 'Genuine leather jacket with an asymmetric zip and quilted shoulders.', ['Black', 'Brown', 'Tan']],
  ['Denim Jacket', 6499, 'Rigid cotton denim jacket with chest pockets and a regular fit.', ['Light Wash', 'Dark Wash', 'Black']],
  ['Puffer Jacket', 11999, 'Lightweight insulated puffer that packs down small and keeps you warm.', ['Black', 'Navy', 'Olive', 'Red']],
  ['Hooded Windbreaker', 5499, 'Water-repellent shell with an adjustable hood, ideal for mild weather.', ['Black', 'Blue', 'Green', 'Yellow']],
  ['Fleece Zip Jacket', 4999, 'Soft polar fleece with a full zip and side pockets.', ['Grey', 'Navy', 'Black', 'Burgundy']],
  ['Wool Blend Overcoat', 19999, 'Long tailored overcoat in a warm wool blend with a satin lining.', ['Charcoal', 'Camel', 'Navy']],
  ['Classic Trench Coat', 15999, 'Double-breasted trench with a belt and storm flap.', ['Beige', 'Black', 'Olive']],
  ['Varsity Jacket', 8499, 'Wool-blend body with contrast sleeves and a ribbed collar.', ['Navy/White', 'Black/Red', 'Green/White']],
  ['Quilted Winter Jacket', 9999, 'Diamond-quilted jacket with a stand collar and zip pockets.', ['Black', 'Olive', 'Navy', 'Maroon']],
  ['Waterproof Rain Jacket', 6999, 'Fully taped seams, a packable hood and breathable fabric.', ['Yellow', 'Navy', 'Black', 'Green']],
  ['Slim-Fit Blazer', 14999, 'Half-lined blazer with notch lapels for work and occasions.', ['Charcoal', 'Navy', 'Black', 'Grey Check']],
  ['Sherpa-Lined Hoodie Jacket', 7499, 'Zip hoodie with a cosy sherpa lining for cold evenings.', ['Brown', 'Grey', 'Black']],
  ["Women's Long Puffer Coat", 15999, 'Knee-length puffer with a hood and a wind-blocking collar.', ['Black', 'Cream', 'Rose', 'Navy']],
]);

/* Accessories */
variants('Accessories', '👛', [
  ['Leather Bifold Wallet', 2499, 'Genuine leather wallet with RFID protection, six card slots and a coin pocket.', ['Black', 'Brown', 'Tan']],
  ['Slim Card Holder', 1299, 'Minimal leather card holder that fits in any pocket.', ['Black', 'Brown', 'Navy'], '💳'],
  ['Leather Belt', 1999, 'Full-grain leather belt with a brushed metal buckle.', ['Black', 'Brown', 'Tan'], '🪢'],
  ['Reversible Formal Belt', 2299, 'Two-in-one belt that flips from black to brown.', ['']],
  ['Wayfarer Polarised Sunglasses', 2499, 'Classic wayfarer shape with UV400 polarised lenses.', ['Black', 'Tortoise', 'Blue'], '🕶️'],
  ['Round Metal Sunglasses', 2299, 'Retro round metal frame with tinted lenses.', ['Gold', 'Silver', 'Black'], '🕶️'],
  ['Cotton Baseball Cap', 1299, 'Adjustable strap-back cap in soft washed cotton.', ['Black', 'Navy', 'Khaki', 'White'], '🧢'],
  ['Wool Beanie', 999, 'Warm ribbed knit beanie that stretches to fit.', ['Grey', 'Black', 'Mustard', 'Maroon'], '🧢'],
  ['Wool Scarf', 1999, 'Soft, long wool-blend scarf with a fringed edge.', ['Charcoal', 'Camel', 'Red', 'Navy'], '🧣'],
  ['Touchscreen Leather Gloves', 2799, 'Warm lined leather gloves with touchscreen fingertips.', ['Black', 'Brown'], '🧤'],
  ['Silk Tie', 1799, 'Handmade-style woven silk tie with a clean finish.', ['Navy', 'Burgundy', 'Charcoal', 'Emerald'], '👔'],
  ['Pocket Square Set (3 pcs)', 1499, 'Three cotton-silk pocket squares in complementary patterns.', ['']],
  ['Silver Cufflinks', 2999, 'Polished stainless-steel cufflinks in a presentation box.', ['Classic', 'Onyx'], '💎'],
  ['Stainless Steel Bracelet', 2499, 'Link bracelet with a secure clasp that will not tarnish.', ['Silver', 'Black', 'Gold-tone'], '📿'],
  ['Freshwater Pearl Necklace', 5999, 'Strand of freshwater pearls with a sterling-silver clasp.', ['Ivory', 'Pink'], '📿'],
  ['Gold-tone Hoop Earrings', 2299, 'Lightweight hoops with a hinged closure for all-day comfort.', ['Small', 'Large'], '💍'],
  ['Sterling Silver Ring Set', 3499, 'Set of five stackable sterling-silver rings.', [''], '💍'],
  ['Silk Hair Scrunchie Set', 799, 'Gentle silk scrunchies that do not tug or break hair.', ['Pastel', 'Dark'], '🎀'],
  ['Memory Foam Travel Neck Pillow', 1499, 'Supportive memory-foam pillow with a washable cover.', ['']],
]);

/* Bags */
variants('Bags', '🎒', [
  ['Laptop Backpack', 4499, 'Water-resistant backpack with a padded 15.6-inch laptop compartment and USB port.', ['Black', 'Grey', 'Navy', 'Olive']],
  ['Leather Messenger Bag', 12999, 'Full-grain leather messenger with a padded laptop sleeve.', ['Brown', 'Black', 'Tan'], '💼'],
  ["Women's Leather Tote", 9999, 'Roomy structured tote with an inner zip pocket and a detachable strap.', ['Black', 'Tan', 'Burgundy', 'Cream'], '👜'],
  ['Crossbody Sling Bag', 2799, 'Compact sling with quick-access pockets and an adjustable strap.', ['Black', 'Olive', 'Navy'], '👝'],
  ['Duffel Gym Bag', 3999, 'Spacious duffel with a separate shoe compartment and shoulder strap.', ['Black', 'Grey', 'Blue'], '🧳'],
  ['Travel Trolley Suitcase 24-inch', 14999, 'Hard-shell suitcase with spinner wheels and a TSA-style lock.', ['Black', 'Silver', 'Navy'], '🧳'],
  ['Cabin Carry-On Suitcase 20-inch', 11999, 'Lightweight cabin-size suitcase that fits in the overhead locker.', ['Black', 'Teal'], '🧳'],
  ['School Backpack', 2999, 'Comfortable padded backpack with roomy compartments.', ['Blue', 'Red', 'Green']],
  ['Evening Clutch Bag', 3499, 'Elegant clutch with a detachable chain strap.', ['Gold', 'Black'], '👛'],
  ['Waist Belt Bag', 1799, 'Hands-free waist bag with a zip pocket and adjustable belt.', ['Black', 'Khaki'], '👝'],
]);

/* Books (fictional titles and authors) */
const AUTHORS = ['Nadia Rehman', 'Omar Siddiqui', 'Farah Qureshi', 'Imran Haider', 'Sana Mirza', 'Tariq Aslam', 'Ayesha Nawaz', 'Kamran Javed', 'Maryam Hussain', 'Bilal Chaudhry', 'Hina Akhtar', 'Zeeshan Malik'];
const BLURB = {
  Novel: 'A moving novel about family, memory and the places that shape us.',
  Thriller: 'A fast, twisting thriller that keeps you reading late into the night.',
  Mystery: 'A clever mystery full of clues, red herrings and a satisfying reveal.',
  'Science Fiction': 'A big-idea science fiction story about humanity at the edge of the unknown.',
  Fantasy: 'An epic fantasy of magic, loyalty and war in a richly drawn world.',
  'Self-Help': 'Practical, honest advice with simple exercises you can start today.',
  Business: 'Clear, no-nonsense lessons for owners, managers and ambitious beginners.',
  Technology: 'A hands-on guide with examples, exercises and projects to build.',
  History: 'A readable, well-researched account of the people and events that made the region.',
  Biography: 'An inspiring life story told with warmth and detail.',
  Children: 'A beautifully illustrated story for young readers, ages 4 to 8.',
  Cooking: 'Tested recipes, clear steps and tips that make home cooking easy.',
};
let bi = 0;
for (const [title, genre, base] of [
  ['The Last Monsoon', 'Novel', 1299], ['Salt Roads of Multan', 'Novel', 1399], ['Letters from Anarkali', 'Novel', 1199], ['A House by the Ravi', 'Novel', 1299],
  ["The Cartographer's Daughter", 'Novel', 1499], ['Midnight in Karachi Port', 'Novel', 1399], ['The Weight of Rain', 'Novel', 1199],
  ['Dead Drop at Dawn', 'Thriller', 1399], ['The Quiet Informant', 'Thriller', 1299], ['Cold Harbour', 'Thriller', 1499], ['Seven Hours to Islamabad', 'Thriller', 1399],
  ['The Clockmaker of Lahore', 'Mystery', 1299], ['A Study in Saffron', 'Mystery', 1199], ['The Tea Estate Murders', 'Mystery', 1399], ['Vanishing at Fort Road', 'Mystery', 1299],
  ['Orbit of Ashes', 'Science Fiction', 1599], ['The Thirteenth Colony', 'Science Fiction', 1499], ['Echoes of Kepler-9', 'Science Fiction', 1599], ['The Memory Engine', 'Science Fiction', 1399],
  ['The Ember Crown', 'Fantasy', 1699], ['Throne of Tides', 'Fantasy', 1599], ['The Last Dragon Scribe', 'Fantasy', 1499], ['Wolves of the Silver Pass', 'Fantasy', 1699],
  ['Small Steps, Big Habits', 'Self-Help', 1299], ['The Calm Mind Method', 'Self-Help', 1199], ['Focus Hours', 'Self-Help', 1399], ['Think Like a Founder', 'Self-Help', 1499], ['Money Made Simple', 'Self-Help', 1299], ['The Confident Speaker', 'Self-Help', 1199],
  ['Startup Playbook for Pakistan', 'Business', 1799], ['Pricing Without Fear', 'Business', 1599], ['The Lean Shopkeeper', 'Business', 1499], ['Leading Small Teams', 'Business', 1599],
  ['Learn JavaScript in 30 Days', 'Technology', 2299], ['Python for Everyone: A Practical Guide', 'Technology', 2499], ['Databases Made Easy', 'Technology', 2199], ['Web Design Fundamentals', 'Technology', 1999], ['Machine Learning from Scratch', 'Technology', 2799], ['Readable Code', 'Technology', 2299],
  ['The Indus Through Time', 'History', 1899], ['Empires of the Subcontinent', 'History', 1999], ["A People's History of Lahore", 'History', 1799],
  ['Notes of a Cricketer', 'Biography', 1599], ['The Engineer Who Built Bridges', 'Biography', 1499],
  ["The Little Camel's Big Journey", 'Children', 999], ['Zara and the Moonlit Garden', 'Children', 999],
  ["The Home Cook's Karahi Handbook", 'Cooking', 1899], ['Biryani, Pulao and Everything Rice', 'Cooking', 1799], ['Baking Basics at Home', 'Cooking', 1699],
]) {
  const author = AUTHORS[bi % AUTHORS.length];
  const pages = 160 + ((bi * 53) % 320);
  add('Books', title, '📖', base, `${BLURB[genre]} ${genre} by ${author}. Paperback, ${pages} pages.`);
  bi++;
}

/* Stationery */
for (const [e, name, price, desc] of [
  ['📓', 'A5 Spiral Notebook (Pack of 3)', 1299, 'Three ruled notebooks with 80 sheets each and a sturdy cover.'],
  ['📔', 'Premium Leather Journal', 2999, 'Refillable leather-bound journal with 200 cream pages.'],
  ['🗒️', 'Sticky Notes Assorted (12 pads)', 699, 'Twelve pads in bright colours with strong adhesive.'],
  ['🖊️', 'Gel Pens Set (12 colours)', 899, 'Smooth-writing gel pens in twelve vibrant colours.'],
  ['🖊️', 'Ballpoint Pens (Box of 50)', 1299, 'Everyday blue ballpoints that write smoothly without smudging.'],
  ['✏️', 'Mechanical Pencil Set', 799, '0.5 mm pencils with refills and erasers in a hard case.'],
  ['🖍️', 'Pastel Highlighters (6 pcs)', 599, 'Soft pastel highlighters that do not bleed through paper.'],
  ['🖍️', 'Permanent Markers (Pack of 8)', 699, 'Quick-drying markers with a bold tip for any surface.'],
  ['🗂️', 'Wooden Desk Organiser', 2499, 'Multi-compartment organiser for pens, phone and notes.'],
  ['📎', 'Heavy Duty Stapler', 899, 'Staples up to 40 sheets and includes 1,000 staples.'],
  ['📎', 'Paper Clips and Binder Clips Set', 499, 'Assorted metal clips in a handy storage tin.'],
  ['🧑‍🏫', 'Whiteboard 60 x 90 cm', 3999, 'Magnetic whiteboard with an aluminium frame and marker tray.'],
  ['📅', '2027 Weekly Planner', 1599, 'Hardcover planner with weekly spreads, goals and habit trackers.'],
  ['🎨', 'Watercolour Paint Set (24 colours)', 1999, 'Vivid pan colours with a brush and a mixing palette.'],
  ['🎨', 'Sketchbook A4 (100 pages)', 1299, 'Heavyweight acid-free paper that takes pencil, ink and light wash.'],
  ['🧮', 'Scientific Calculator', 2499, '240 functions with a two-line display, ideal for school and college.'],
  ['🖌️', 'Art Brush Set (15 pcs)', 1299, 'Assorted brushes for watercolour, acrylic and oil.'],
  ['📐', 'Geometry Box Set', 599, 'Compass, protractor, set squares and ruler in a metal case.'],
]) add('Stationery', name, e, price, desc);

/* Home & Kitchen */
for (const [e, name, price, desc] of [
  ['🍳', 'Stainless Steel Cookware Set (7 pcs)', 12999, 'Tri-ply base pots and pans with glass lids, induction compatible.'],
  ['🍲', 'Pressure Cooker 5 L', 5499, 'Aluminium pressure cooker with a safety valve and a gasket release system.'],
  ['🍳', 'Non-stick Frying Pan 28 cm', 2299, 'Durable non-stick coating with a cool-touch handle.'],
  ['🍳', 'Cast Iron Skillet 26 cm', 3999, 'Pre-seasoned skillet that holds heat evenly and lasts for decades.'],
  ['🔪', "Chef's Knife 8-inch", 2999, 'High-carbon stainless blade with a comfortable full-tang handle.'],
  ['🔪', 'Knife Block Set (6 pcs)', 6999, 'Six sharp knives with a wooden block, shears and sharpener.'],
  ['🪵', 'Bamboo Cutting Board Set', 1799, 'Three sizes of sturdy bamboo boards with juice grooves.'],
  ['🥣', 'Electric Hand Blender', 3499, '600 W stick blender with a chopping bowl and a whisk attachment.'],
  ['🥤', 'Countertop Blender 1.5 L', 7999, '1,000 W blender for smoothies, soups and sauces with a glass jug.'],
  ['🍟', 'Air Fryer 5 L', 15999, 'Cook crispy food with little oil, digital controls and eight presets.'],
  ['📟', 'Microwave Oven 25 L', 24999, 'Digital microwave with grill and auto-cook menus.'],
  ['🍞', 'Toaster 2-Slice', 3299, 'Six browning levels with defrost and reheat settings.'],
  ['🍚', 'Rice Cooker 1.8 L', 5499, 'Non-stick bowl that cooks and keeps rice warm automatically.'],
  ['☕', 'Drip Coffee Maker 12-cup', 8999, 'Programmable coffee maker with a reusable filter and a glass carafe.'],
  ['☕', 'French Press 1 L', 2499, 'Borosilicate glass with a stainless filter, makes rich coffee in minutes.'],
  ['🥡', 'Glass Food Storage Set (10 pcs)', 3299, 'Airtight lids, oven and freezer safe, stackable.'],
  ['🍱', 'Insulated Lunch Box', 1999, 'Keeps food fresh for hours, with a leak-proof inner container.'],
  ['🧂', 'Spice Rack with 12 Jars', 2799, 'Rotating rack with twelve labelled jars.'],
  ['🛁', 'Cotton Bath Towel Set (4 pcs)', 3999, 'Soft, absorbent 500 gsm cotton towels that dry quickly.'],
  ['🛏️', 'Memory Foam Pillow', 2999, 'Contoured pillow with a cooling cover that supports neck and head.'],
  ['🛏️', 'Quilted Comforter (King)', 8999, 'Lightweight but warm microfibre comforter with a soft cotton cover.'],
  ['🪟', 'Blackout Curtains (Pair)', 4299, 'Thermal blackout curtains that block light and reduce noise.'],
  ['🌀', 'Table Fan 16-inch', 5999, 'Quiet oscillating fan with three speeds and a tilt adjustment.'],
  ['🕰️', 'Minimal Wall Clock 30 cm', 1999, 'Silent sweep movement with a clean modern face.'],
  ['🕯️', 'Scented Candle Set (3 pcs)', 1799, 'Hand-poured soy candles in vanilla, sandalwood and jasmine.'],
]) add('Home & Kitchen', name, e, price, desc);

/* Beauty & Care */
for (const [e, name, price, desc] of [
  ['🧴', 'Hydrating Face Moisturiser 50 ml', 1499, 'Lightweight daily moisturiser with hyaluronic acid and ceramides.'],
  ['🧼', 'Gentle Foaming Face Wash 150 ml', 899, 'Removes dirt and oil without drying, suitable for sensitive skin.'],
  ['🧴', 'Niacinamide 10% Serum', 1699, 'Helps reduce pores and oiliness for clearer-looking skin.'],
  ['🧴', 'Hyaluronic Acid Serum', 1799, 'Deeply hydrating serum for plump, smooth skin.'],
  ['🌙', 'Retinol Night Cream', 2299, 'Gentle retinol cream that supports smoother skin overnight.'],
  ['🧖', 'Clay Detox Face Mask', 1199, 'Purifying clay mask that clears pores in ten minutes.'],
  ['🧖', 'Sheet Mask Set (10 pcs)', 1499, 'Ten hydrating sheet masks with assorted botanical extracts.'],
  ['💄', 'Lip Balm SPF 15 (3-Pack)', 799, 'Moisturising balm with sun protection in three flavours.'],
  ['💄', 'Matte Liquid Lipstick', 1299, 'Long-wearing, lightweight matte colour that does not feather.'],
  ['👁️', 'Waterproof Mascara', 1199, 'Volumising mascara that stays put all day without clumping.'],
  ['✏️', 'Eyeliner Pencil Set', 999, 'Set of five smooth, smudge-proof eyeliner pencils.'],
  ['💄', 'Matte Foundation 30 ml', 2199, 'Buildable medium-to-full coverage with a natural matte finish.'],
  ['🖌️', 'Makeup Brush Set (12 pcs)', 2499, 'Soft synthetic brushes for face and eyes in a travel case.'],
  ['💆', 'Argan Hair Oil 100 ml', 1399, 'Smooths frizz and adds shine without weighing hair down.'],
  ['🧴', 'Anti-Dandruff Shampoo 400 ml', 999, 'Gentle daily shampoo that controls flakes and soothes the scalp.'],
  ['🧴', 'Keratin Conditioner 300 ml', 1099, 'Repairs damage and leaves hair soft and manageable.'],
  ['💨', 'Hair Dryer 2000W', 4499, 'Ionic dryer with three heat settings and a concentrator nozzle.'],
  ['💇', 'Ceramic Hair Straightener', 3999, 'Fast-heating ceramic plates with adjustable temperature.'],
  ['🪒', 'Cordless Beard Trimmer', 3499, 'Precision trimmer with 20 length settings and a 90-minute battery.'],
  ['🪒', 'Rotary Electric Shaver', 5999, 'Washable shaver with floating heads for a close, comfortable shave.'],
  ['🧴', 'Aftershave Balm 100 ml', 1299, 'Soothes irritation and moisturises after shaving.'],
  ['🧴', 'Shea Body Lotion 400 ml', 1199, 'Rich, fast-absorbing lotion for soft skin all day.'],
  ['🧴', 'Deodorant Spray (2-Pack)', 1099, 'Long-lasting freshness with a light, clean scent.'],
  ['🌿', "Men's Cologne Fresh 100 ml", 4499, 'Fresh citrus and cedar with a clean, woody dry-down.'],
  ['🌸', "Women's Eau de Parfum Floral 50 ml", 5499, 'Jasmine, peony and white musk in an elegant glass bottle.'],
  ['💅', 'Manicure Set (12 pcs)', 1299, 'Stainless steel clippers, files and tools in a travel case.'],
]) add('Beauty & Care', name, e, price, desc);

/* Sports & Outdoors */
for (const [e, name, price, desc] of [
  ['🏏', 'Cricket Ball Leather (Pack of 3)', 2999, 'Four-piece leather balls with a hand-stitched seam.'],
  ['🧤', 'Cricket Batting Gloves', 3499, 'Protective gloves with high-density foam and a comfortable palm.'],
  ['🪖', 'Cricket Helmet', 5999, 'Steel grille helmet with adjustable fit and ventilation.'],
  ['🏏', 'Cricket Pads Pair', 4999, 'Lightweight batting pads with a soft inner lining.'],
  ['🏏', 'Tennis-Ball Cricket Bat', 1999, 'Light poplar-wood bat designed for tape-ball and tennis-ball games.'],
  ['⚽', 'Football Size 5 Match Ball', 3299, 'Machine-stitched match ball with a durable PU cover.'],
  ['⚽', 'Football Shin Guards', 1299, 'Impact-absorbing guards with soft ankle protection.'],
  ['🏸', 'Badminton Racket Pair with Shuttles', 3999, 'Two graphite-frame rackets, shuttlecocks and a carry bag.'],
  ['🏓', 'Table Tennis Set', 3299, 'Two paddles, three balls and a portable net.'],
  ['🏀', 'Basketball Size 7', 3499, 'Durable outdoor basketball with deep channels for grip.'],
  ['🏐', 'Official Volleyball', 2999, 'Soft-touch volleyball for indoor and beach play.'],
  ['🏋️', 'Adjustable Dumbbells 20 kg Set', 11999, 'Adjustable weights with a secure collar system and a storage case.'],
  ['🏋️', 'Kettlebell 12 kg', 4499, 'Cast iron kettlebell with a smooth wide handle.'],
  ['🎽', 'Resistance Bands Set (5 pcs)', 1599, 'Five levels of resistance with handles and a door anchor.'],
  ['🪢', 'Speed Jump Rope', 799, 'Adjustable cable rope with ball-bearing handles.'],
  ['💪', 'Doorway Pull-Up Bar', 2999, 'No-screw bar that holds up to 150 kg.'],
  ['🧱', 'Foam Roller', 1999, 'High-density roller to ease muscle tension after workouts.'],
  ['🧤', 'Gym Gloves', 1299, 'Padded palms and wrist support for lifting.'],
  ['🧘', 'Thick Exercise Mat 10 mm', 2999, 'Extra-cushioned mat for floor exercises and stretching.'],
  ['🏃', 'Folding Motorised Treadmill', 89999, 'Compact folding treadmill with 12 programs and a heart-rate sensor.'],
  ['🚴', 'Spin Exercise Bike', 54999, 'Heavy flywheel, adjustable resistance and a quiet belt drive.'],
  ['⛺', 'Camping Tent 4-Person', 14999, 'Waterproof, easy-pitch tent with two doors and a rain fly.'],
  ['🛌', 'Sleeping Bag (-5°C)', 5999, 'Warm mummy bag with a compression sack for easy carrying.'],
  ['🎒', 'Hiking Backpack 50 L', 8999, 'Ventilated back panel, rain cover and plenty of pockets.'],
  ['🚴', 'Cycling Helmet', 3999, 'Lightweight ventilated helmet with an adjustable fit dial.'],
  ['🏊', 'Swimming Goggles', 1299, 'Anti-fog, UV-protected goggles with a comfortable silicone seal.'],
  ['🥾', 'Trekking Poles Pair', 3999, 'Collapsible aluminium poles with cork grips.'],
]) add('Sports & Outdoors', name, e, price, desc);

module.exports = { CATEGORIES, PRODUCTS };

# Dukaan: E-Commerce Website

A complete, responsive online store built for the Lahore Garrison University project proposal **"E-Commerce Website"** (Affan Ahmed, Roll No. 059; supervisors Sir M. Hamza and Sir Umer Farooq).

Customers can register, browse, search, filter, add to cart, check out and track orders. Admins manage products, categories, stock, orders, users, coupons and reviews from a dashboard.

![Home](docs/screenshots/home.png)

| Shop | Product |
|---|---|
| ![Shop](docs/screenshots/shop.png) | ![Product](docs/screenshots/product.png) |

| Admin dashboard | Admin orders |
|---|---|
| ![Dashboard](docs/screenshots/admin-dashboard.png) | ![Orders](docs/screenshots/admin-orders.png) |

## Features

**Customer**
- Registration, login, profile editing, password change, saved delivery addresses
- Catalogue of about 490 products in 12 categories (Electronics, Watches, Shoes, Shirts, Jackets, Accessories, Bags, Books, Stationery, Home & Kitchen, Beauty & Care, Sports & Outdoors) with images, prices, sale badges and stock status
- Search, category filter, price range, in-stock filter, 5 sort options, pagination
- Cart that works as a guest and merges into your account on sign-in; quantity update, remove, stock limits
- Coupon codes and a free-delivery progress bar
- Checkout with Cash on Delivery or a **test-mode** card payment (the proposal's online payment extension)
- Order history, status timeline, cancel before shipping, printable invoice
- Product reviews and star ratings with a "verified purchase" badge, wishlist
- Dark mode, mobile/tablet/desktop layouts, keyboard and screen-reader friendly

**Admin**
- Secure admin login with role-based access
- Dashboard: revenue, orders, customers, 14-day sales chart, orders by status, low-stock alerts, best sellers
- Product CRUD with image upload and inline stock editing; category CRUD
- Order management with an enforced status flow (cancelling restores stock)
- User management (promote, deactivate), coupon management, review moderation
- Sales report export (CSV)

## Tech stack
| Layer | Choice |
|---|---|
| Editor and VCS | Visual Studio Code, Git and GitHub (CI with GitHub Actions) |
| Front end | HTML, CSS, JavaScript (ES modules, no build step) |
| Back end | Node.js and Express |
| Database | SQLite (`better-sqlite3`), one file, no setup |
| Security | bcrypt, JWT in httpOnly cookies, Helmet CSP, rate limiting, prepared statements |

## Run it (VS Code)
Requires **Node.js 18 or newer** ([nodejs.org](https://nodejs.org)).

```bash
git clone https://github.com/<your-username>/dukaan-ecommerce.git
cd dukaan-ecommerce
code .
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm start
```
Open <http://localhost:3000>. On first start the database is filled with demo data. In VS Code you can also press **F5** (Run Dukaan) or use **Terminal > Run Task**.

Set your own admin login in `.env` (`ADMIN_EMAIL` and `ADMIN_PASSWORD`), then open `/#/admin`. If you leave them out in development, a random admin password is generated and printed once in the terminal. In development a demo customer `customer@dukaan.pk` / `Customer@123` is also created; in production no demo accounts exist.

Coupons: `WELCOME10` (10% off), `FLAT500` (Rs 500 off over Rs 5,000), `EID25` (25% off over Rs 10,000).
Test card: `4242 4242 4242 4242` with any future expiry and any CVV. `4000 0000 0000 0002` is declined.

| Command | What it does |
|---|---|
| `npm start` | Start the server |
| `npm run dev` | Start with auto-restart on file changes |
| `npm run seed` | Reset the database to the demo data |
| `npm run images` | Create AI product photos (needs internet, see below) |
| `npm test` | Run the 15 API tests on a temporary database |

## Project structure
```
server/            Express API (routes, middleware, lib, db.js, seed.js)
public/            Front end (index.html, css/, js/pages, js/admin)
test/              Automated API tests
docs/              Proposal, architecture, ER diagram, use cases, API reference
.github/workflows  CI that runs the tests on every push
.vscode/           Debug and task configuration
```
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md).

## Publishing to GitHub
Create an empty repository on github.com (no README), then:
```bash
git remote add origin https://github.com/<your-username>/dukaan-ecommerce.git
git branch -M main
git push -u origin main
```
You can also use the **Source Control** panel in VS Code. Keep committing in small steps with clear messages such as `feat:`, `fix:` and `docs:`.

## Deployment (optional)
This is a Node server, so GitHub Pages cannot host it. Use **Render** or **Railway**: build command `npm install`, start command `npm start`, and set these environment variables: `NODE_ENV=production`, a long random `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. In production the first start loads the product catalogue and creates only your admin account (no demo customers or orders). Attach a persistent disk and point `DB_PATH` at it so data survives restarts.

## Real product photos
Products start with studio-style illustrations. To replace them with AI-generated photos, stop the server, then run this on a computer with internet:
```bash
npm run images                          # every product without a photo (about 490, expect 1 to 3 hours)
npm run images -- --category=watches    # one category at a time (slug names: electronics, watches, shoes, shirts, jackets, accessories, bags, books, stationery, home-kitchen, beauty-care, sports-outdoors)
npm run images -- --limit=20            # stop after 20 new photos
npm run images -- --force               # redo photos that already exist
```
You can stop with `Ctrl+C` at any time and run the command again later; finished photos are kept. Photos are saved in `public/img/products/` (about 60 to 100 KB each, roughly 40 MB in total). After they are generated, commit them (`git add -A`, `git commit`, `git push`) so a deployed site shows them too. The script uses the free Pollinations service. If it is busy it retries and keeps the old picture for any failure. `npm run seed` keeps using existing photos. You can also upload your own photo for any product in **Admin > Products**.

## Notes and limitations
- Card payment is a **demo gateway**. Nothing is charged and only the last 4 digits are stored. Integrate a real provider (for example Stripe, JazzCash or Easypaisa) before going live.
- AI photos can look imperfect (hands, text, small details). Check them and replace any you do not like from the admin panel.
- Live courier tracking and mobile apps are out of scope, as stated in the proposal.

## Future work
Email notifications, password reset by email, courier API integration, multiple images per product, PostgreSQL for larger deployments.

## License
MIT

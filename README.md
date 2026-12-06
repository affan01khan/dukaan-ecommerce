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
- Product catalogue with images, prices, sale badges and stock status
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

| Role | Email | Password |
|---|---|---|
| Admin (open `/#/admin`) | admin@dukaan.pk | Admin@123 |
| Customer | customer@dukaan.pk | Customer@123 |

Coupons: `WELCOME10` (10% off), `FLAT500` (Rs 500 off over Rs 5,000), `EID25` (25% off over Rs 10,000).
Test card: `4242 4242 4242 4242` with any future expiry and any CVV. `4000 0000 0000 0002` is declined.

| Command | What it does |
|---|---|
| `npm start` | Start the server |
| `npm run dev` | Start with auto-restart on file changes |
| `npm run seed` | Reset the database to the demo data |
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
This is a Node server, so GitHub Pages cannot host it. Use **Render** or **Railway**: build command `npm install`, start command `npm start`, and set `NODE_ENV=production` and a long random `JWT_SECRET`. Attach a persistent disk and point `DB_PATH` at it so data survives restarts.

## Notes and limitations
- Card payment is a **demo gateway**. Nothing is charged and only the last 4 digits are stored. Integrate a real provider (for example Stripe, JazzCash or Easypaisa) before going live.
- Product images are generated illustrations. Admins can upload real photos from the product form.
- Live courier tracking and mobile apps are out of scope, as stated in the proposal.

## Future work
Email notifications, password reset by email, courier API integration, multiple images per product, PostgreSQL for larger deployments.

## License
MIT

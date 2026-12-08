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
- Checkout with Cash on Delivery or **online payment through a hosted payment page** (demo gateway included; real gateway adapters plug in, see below)
- Order history, status timeline, cancel before shipping, printable invoice
- Product reviews and star ratings with a "verified purchase" badge, wishlist
- Deals page, recently viewed items, active-filter chips, delivery info and share buttons on product pages
- About, Contact, FAQ, Shipping and returns, Privacy and Terms pages; newsletter sign-up
- Dark mode, mobile/tablet/desktop layouts, keyboard and screen-reader friendly

**Admin**
- Secure admin login with role-based access
- Dashboard: revenue, orders, customers, 14-day sales chart, orders by status, low-stock alerts, best sellers
- Product CRUD with image upload and inline stock editing; category CRUD
- Order management with an enforced status flow (cancelling restores stock)
- User management (promote, deactivate), coupon management, review moderation
- Customer messages inbox and newsletter subscriber list (CSV export)
- Sales report export (CSV)

## Tech stack
| Layer | Choice |
|---|---|
| Editor and VCS | Visual Studio Code, Git and GitHub (CI with GitHub Actions) |
| Front end | HTML, CSS, JavaScript (ES modules, no build step) |
| Back end | Node.js and Express |
| Database | SQLite through `@libsql/client`: a local file for development, Turso (hosted SQLite) for Vercel |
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
Online payment: at checkout choose **Pay online**. You are sent to the demo gateway page, where you can pay or simulate a failure, and then return to your order. No real money is involved.

| Command | What it does |
|---|---|
| `npm start` | Start the server |
| `npm run dev` | Start with auto-restart on file changes |
| `npm run seed` | Reset the database to the demo data |
| `npm run images` | Create AI product photos (needs internet, see below) |
| `npm run photos` | Download real stock photos from Pexels (free key, see below) |
| `npm test` | Run the API tests on a temporary database |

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

## Deploy to Vercel with a free Turso database
Vercel cannot keep a database file, so the hosted version stores data in **Turso** (hosted SQLite). Locally nothing changes: without Turso settings the app keeps using `data/dukaan.db`.

**1. Create the database (turso.tech).** Sign up (GitHub login works), create a database, and copy two things: its URL (starts with `libsql://`) and a database auth token. Button names on the site may differ slightly from this description.

**2. Fill the hosted database once, from your computer.** In a PowerShell terminal inside the project, set the two values for this terminal only, seed, then remove them so your local site keeps using the local file:
```powershell
$env:TURSO_DATABASE_URL="libsql://your-db.turso.io"
$env:TURSO_AUTH_TOKEN="your-token"
npm run seed
Remove-Item Env:TURSO_DATABASE_URL, Env:TURSO_AUTH_TOKEN
```
Your `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` become the admin login. Seeding a hosted database never creates demo customers.

**3. Deploy (vercel.com).** Sign in with GitHub, choose **Add New > Project**, import `dukaan-ecommerce`, leave the Framework Preset as **Other** and the build settings empty. Add these Environment Variables, then **Deploy**:

| Key | Value |
|---|---|
| `TURSO_DATABASE_URL` | your `libsql://` URL |
| `TURSO_AUTH_TOKEN` | your token |
| `JWT_SECRET` | a long random text |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the same admin login you seeded |
| `ALLOW_DEMO_PAYMENTS` | `1` only if you want the demo payment gateway on a demo site |

Orders, accounts and admin changes now persist in Turso, and admin image uploads are stored in the database. To change code later, `git push` and Vercel redeploys. To change products permanently, edit `server/catalog.js` and re-run the seed step (this resets orders and accounts, so only do it before real use).

Notes: Vercel's free Hobby plan is meant for personal, non-commercial use, and both Vercel and Turso have usage limits, so check their current plans before running a real shop. A real payment gateway also needs `PUBLIC_URL` and `PAYMENT_WEBHOOK_SECRET`.

### Other hosts
Any host that runs Node (Render, Railway, a VPS) works with `npm start`. Set `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Without Turso, the SQLite file needs a persistent disk (`DB_PATH`).

## Online payments
Payments use the standard **hosted checkout** design: the customer is redirected to the payment provider's page, pays there, and a **signed webhook** tells the server the order is paid. Card details never touch this server.

- `PAYMENT_PROVIDER=mock` (default) is a **demo gateway** for development and presentations. It is automatically **disabled in production** so nobody can mark orders paid on a live site. For a public demo only, set `ALLOW_DEMO_PAYMENTS=1`.
- **Stripe does not accept businesses registered in Pakistan.** Use a local gateway such as Safepay, PayFast, JazzCash or Easypaisa. This needs a merchant account with that provider.
- To add a real gateway: copy `server/payments/providers/_template.js`, implement `createSession` and `verifyWebhook` from the provider's current official documentation, register it in `server/payments/index.js`, then set `PAYMENT_PROVIDER`, the provider's keys, `PUBLIC_URL` and `PAYMENT_WEBHOOK_SECRET`. The webhook URL to give the provider is `https://your-site/api/payments/webhook/<provider>`. A real gateway must be able to reach that address, so it needs a public site.
- Cash on Delivery keeps working without any provider.

## Product photos
Products start with clean placeholder cards. Three ways to get real pictures:

1. **Real stock photos (recommended).** Get a free key at pexels.com/api, add `PEXELS_API_KEY=...` to `.env`, stop the server and run `npm run photos` (or `npm run photos -- --category=watches`). It handles Pexels' hourly limit and continues when you run it again. Stock photos show the product type, not your exact item.
2. **Your own photos.** Upload one per product in **Admin > Products**, or save `public/img/products/<product-slug>.jpg` and run `npm run seed`.
3. **AI-generated photos.** `npm run images` uses a free third-party service that may refuse or throttle requests; results can look odd.

After adding photos, commit and push them so a deployed site shows them too.

## Notes and limitations
- The online payment gateway included is a **demo**. A real Pakistani gateway adapter is needed before taking real payments.
- The About, FAQ, Shipping, Privacy and Terms texts are templates in `public/js/pages/info.js`. Edit them to match your real business and have a professional review the legal pages before launch.
- Live courier tracking and mobile apps are out of scope, as stated in the proposal.

## Future work
Email notifications, password reset by email, courier API integration, multiple images per product, PostgreSQL for larger deployments.

## License
MIT

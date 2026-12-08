# Architecture

## Overview
```mermaid
flowchart LR
  B[Browser<br>HTML + CSS + vanilla JS SPA] -- JSON over HTTP, httpOnly cookie --> E[Express API]
  E --> M[Middleware: helmet, rate limit, CSRF header, auth]
  M --> R[Routes: auth, catalog, cart, account, orders, admin]
  R --> L[lib: pricing, orders, validate]
  L --> D[(SQLite file locally or Turso hosted)]
```

## Modules (from the proposal)
| Module | Server | Client |
|---|---|---|
| User | `routes/auth.js`, `routes/account.js` | `pages/auth.js`, `pages/account.js` |
| Product | `routes/catalog.js` | `pages/shop.js`, `pages/product.js` |
| Cart | `routes/cart.js`, `lib/pricing.js` | `pages/cart.js`, `store.js` |
| Order | `routes/orders.js`, `lib/orders.js` | `pages/checkout.js`, `pages/orders.js`, `pages/order.js` |
| Admin | `routes/admin.js` | `admin/*.js` |
| Database | `db.js`, `seed.js` | n/a |

## ER diagram
```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  USERS ||--o{ ADDRESSES : saves
  USERS ||--o{ REVIEWS : writes
  USERS ||--o{ CART_ITEMS : has
  USERS ||--o{ WISHLIST : saves
  CATEGORIES ||--o{ PRODUCTS : contains
  PRODUCTS ||--o{ REVIEWS : receives
  PRODUCTS ||--o{ CART_ITEMS : in
  PRODUCTS ||--o{ WISHLIST : in
  PRODUCTS ||--o{ ORDER_ITEMS : sold_as
  ORDERS ||--|{ ORDER_ITEMS : contains
  ORDERS ||--|{ ORDER_EVENTS : tracks
  COUPONS ||--o{ ORDERS : discounts
  USERS { int id PK  text email UK  text role  int active }
  PRODUCTS { int id PK  int category_id FK  int price  int stock  int active }
  ORDERS { int id PK  text order_no UK  text status  int total  text payment_method }
```

## Use cases
```mermaid
flowchart LR
  C((Customer)) --- A1[Register / sign in]
  C --- A2[Browse, search, filter, sort]
  C --- A3[Manage cart + coupon]
  C --- A4[Checkout COD or online payment]
  C --- A5[Track / cancel orders]
  C --- A6[Reviews + wishlist + addresses]
  AD((Admin)) --- B1[Dashboard + sales CSV]
  AD --- B2[Products, categories, stock]
  AD --- B3[Update order status]
  AD --- B4[Users, coupons, reviews]
```

## Order lifecycle
`pending -> confirmed -> processing -> shipped -> delivered`; an order can be `cancelled` until it ships. Cancelling restores stock, releases the coupon use and refunds card payments. Cash on Delivery orders become `paid` on delivery.

## Online payment flow
```mermaid
sequenceDiagram
  participant C as Customer browser
  participant S as Dukaan server
  participant G as Payment gateway
  C->>S: POST /api/orders (payment_method card)
  S-->>C: order (unpaid) + payment_url
  C->>G: redirected to hosted payment page
  G-->>C: redirect back to /#/orders/:id
  G->>S: signed webhook (paid)
  S->>S: verify signature, mark order paid (idempotent)
```
The browser redirect is never trusted; only the signed webhook marks an order paid.

## Security decisions
- Passwords hashed with bcrypt; sessions are JWTs in `httpOnly`, `SameSite=Lax` cookies.
- State-changing API calls require an `X-Requested-With` header (CSRF defence in depth).
- All SQL uses prepared statements. The client renders through an auto-escaping `html` template tag (XSS).
- Prices and totals are always computed on the server from the database, never trusted from the browser.
- Stock is decremented with a guarded `UPDATE ... WHERE stock >= qty` inside a transaction (no overselling).
- Helmet + Content-Security-Policy, login/register rate limits, image upload type and size limits, CSV formula-injection guard.
- Online payment uses a hosted gateway page and a signed webhook, so card data never reaches the server. The demo gateway is disabled in production.

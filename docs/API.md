# API reference
All routes are under `/api`. Send JSON. Non-GET requests need header `X-Requested-With: dukaan`. Errors look like `{ "error": "message" }`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /auth/register, /auth/login, /auth/logout | - | Account session |
| GET | /auth/me | - | Current user or null |
| PUT | /auth/profile, /auth/password | user | Edit profile / change password |
| GET | /categories | - | Categories with product counts |
| GET | /products | - | `q, category, min, max, sort, in_stock, featured, page, limit` |
| GET | /products/:idOrSlug | - | Detail + related + rating breakdown |
| GET/POST/DELETE | /products/:id/reviews | user to write | Reviews (one per user, edit by posting again) |
| POST | /cart/preview | - | Price a guest cart |
| GET/POST/PUT/DELETE | /cart, /cart/:productId | user | Server cart |
| POST | /cart/merge | user | Merge guest cart after login |
| POST | /coupons/validate | - | Check a coupon |
| GET/POST/DELETE | /me/wishlist(/:productId) | user | Wishlist |
| GET/POST/PUT/DELETE | /me/addresses(/:id) | user | Address book |
| POST | /contact, /newsletter | - | Contact form and newsletter sign-up |
| POST | /payments/webhook/:provider | signature | Gateway tells us an order is paid (HMAC-verified) |
| POST | /orders/:id/pay | user | New payment link for an unpaid online order |
| GET/PUT/DELETE | /admin/messages, /admin/subscribers(.csv) | admin | Inbox and subscribers |
| POST | /orders | user | Checkout (`payment_method` cod or card (card = online payment; response includes `payment_url` to redirect to)) |
| GET | /orders, /orders/:id | user | Own orders |
| POST | /orders/:id/cancel | user | Cancel while pending or confirmed |
| GET | /admin/stats | admin | Dashboard numbers |
| CRUD | /admin/products, /admin/categories, /admin/coupons | admin | Catalogue management |
| PATCH | /admin/products/:id/stock | admin | Quick stock edit |
| POST | /admin/upload | admin | Product image upload |
| GET | /admin/orders, /admin/orders/:id | admin | Order management |
| PUT | /admin/orders/:id/status | admin | Move order along its lifecycle |
| GET/PUT | /admin/users | admin | Roles and deactivation |
| GET/DELETE | /admin/reviews | admin | Moderation |
| GET | /admin/reports/sales.csv | admin | `from` and `to` as YYYY-MM-DD |

# Choosedae

Online ordering for Choosedae, a soft-serve shop at Cadena de Amor, Quezon City. Customers browse the menu, build a custom sundae, and order for delivery or pickup. Staff manage orders, products, stock, promo codes, customers and messages from an admin dashboard.

| Layer    | Stack |
|----------|-------|
| Frontend | React 18 + TypeScript, Vite, Tailwind CSS, Zustand, Chart.js |
| Backend  | Flask (Python 3.12), Flask-JWT-Extended |
| Database | MongoDB |

![Choosedae home page](docs/screenshots/01-home.jpg)

## Screenshots

### Customer

| Menu | Build a sundae |
|------|----------------|
| ![Menu with categories, search and sort](docs/screenshots/02-menu.jpg) | ![Four-step sundae builder with live pricing](docs/screenshots/03-build-a-sundae.jpg) |
| **Checkout** | **Receipt** |
| ![Checkout with delivery or pickup, payment and promo code](docs/screenshots/04-checkout.jpg) | ![Printable receipt with status tracker](docs/screenshots/05-receipt.jpg) |
| **Order history** | **Signed-in home** |
| ![Order history with cancel and order again](docs/screenshots/06-order-history.jpg) | ![Signed-in home with latest order and promo codes](docs/screenshots/07-customer-home.jpg) |

### Admin

| Overview | Orders |
|----------|--------|
| ![Admin overview with revenue, status and best sellers](docs/screenshots/08-admin-overview.jpg) | ![Admin order details](docs/screenshots/09-admin-orders.jpg) |
| **Products** | |
| ![Admin product management](docs/screenshots/10-admin-products.jpg) | |

<sub>Screenshots use demo data (a "Demo Customer" account and sample orders).</sub>

## Run it locally (Windows)

Prerequisites: Node 18+, Python 3.12 (`py -3.12`), MongoDB running on `localhost:27017`.

```powershell
npm install                 # frontend dependencies
npm run setup:api           # creates backend\.venv and installs Python deps
copy backend\.env.example backend\.env   # then set JWT_SECRET_KEY to a long random string

npm run start-api           # API on http://localhost:5000 (seeds the menu on first start)
npm run dev                 # site on http://localhost:5173
```

Default admin (change it in `backend/.env` before first start): `admin@choosedae.com` / `admin123`.

Password-reset emails: leave `SMTP_*` empty in development and the 6-digit code is printed in the API console. Set `SMTP_USER` / `SMTP_PASSWORD` (e.g. a Gmail app password) to send real email.

## Checks

```powershell
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run build       # typecheck + production build
npm run test:api    # 38 end-to-end API checks against the running API (cleans up after itself)
```

## What's in it

**Customers:** menu with search, category and sort; four-step sundae builder priced live; cart with stock-aware quantities; checkout for delivery or pickup with saved address, payment method and promo codes; receipts with a status tracker; order history with cancel (while pending) and order-again; profile and password; help messages with replies from the shop.

**Admin (`/admin`):** overview (revenue, orders, average order, best sellers, low stock); orders (advance status, cancel, details); products (add/edit with photo, feature on home page); inventory (stock adjustments); promotions (create, pause, expire, usage count); customers (suspend, make admin, send reset code, email, delete); messages (reply, resolve).

Prices, delivery fees (₱50, free from ₱1,000), discounts and stock are all enforced by the API, not the browser.

## Project layout

```
backend/
  app.py               Flask app: config, indexes, blueprints
  seed.py              Idempotent menu / options / promo / admin seed (prices from the shop's menu boards)
  *_routes.py          auth, users, products, cart, orders, customize, feedback, promotions
  mailer.py            SMTP email (console fallback in development)
  tests/smoke_test.py  End-to-end API test
  uploads/products/    Product photos served at /uploads/...
src/
  components/          layout (navbar, footer, auth shell), ui (button, input, modal), shop (product card, status badge)
  pages/               Landing, About, Auth, Dashboard (customer), Admin, receipt
  stores/              Zustand stores (cart, orders, products, customize)
  utils/api.ts         Axios client, error handling, image URLs
```

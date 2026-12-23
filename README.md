# react-node-shop – Fruit Platter Ordering System

[![CI](https://github.com/dassi-git/react-node-shop/actions/workflows/ci.yml/badge.svg)](https://github.com/dassi-git/react-node-shop/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-18-61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248)

A full-stack (MERN) ordering system for custom fruit platter designs.
Unlike a classic shop, the price of a custom platter depends on the fruits, size, delivery date and extras,
so customers **request a quote**, an admin prices it, and the customer pays only after accepting it.

**Live demo:** https://happily-events.vercel.app – demo data only; the payment step and image upload are turned off.

<p align="center">
  <img src="docs/demo.gif" alt="Home page and gallery; the customer picks three fruits for a tray and requests a quote; the admin prices it; the customer accepts" width="900">
</p>
<p align="center"><sub>Demo with Hebrew and English subtitles · <a href="docs/demo.webm">sharper video (webm)</a></sub></p>

## Features

**Site**
- Magazine-style home page with rotating hero photos, a filterable gallery of past work with a lightbox, About and FAQ pages
- Responsive design with gentle motion, a pinned buy bar on phones and lighter images on small screens
- Accessibility statement, skip link and labelled icon buttons; privacy policy and terms, accepted at registration
- Link previews, page titles, `sitemap.xml` and `robots.txt` for search engines

**Customers**
- Product catalog with filtering, product pages with photo zoom and configurable options (size, extras)
- "Choose your fruits" trays – the customer picks a set number of fruits, checked against what is in season on the delivery date
- Order steps shown from basket to payment
- Basket kept on the server, quote requests, order history and status tracking
- Accept or reject quotes, then pay (Stripe Checkout, test mode)
- Registration, login, profile and password reset by email

**Admins**
- Product, bundle and user management, with image upload
- Quote management: price incoming requests and send quotes, with an email to the business for each new request
- Order management with a full status history
- Seasonal fruit management – which fruits are available, and their price adjustment, by date range

## Order flow

```mermaid
flowchart LR
    A[Customer configures<br/>a platter] --> B[quote_requested]
    B -->|admin prices it| C[quote_sent]
    C -->|customer accepts| D[quote_accepted]
    C -->|customer rejects| X[quote_rejected]
    D --> E[payment_pending]
    E -->|Stripe webhook verified| F[paid]
    F --> G[preparing] --> H[in_delivery] --> I[completed]
```

## Engineering highlights

- **Server-side pricing** – unit prices come from the database, never from the browser, so a customer cannot change the price of an order.
- **Atomic stock reservation** – stock is reserved with a single conditional update (`quantity >= requested`), so two parallel orders cannot sell the last unit twice. If creating the order fails, the stock is returned.
- **Authentication** – JWT in an HttpOnly cookie (`Secure` and `SameSite=Strict` in production), CSRF protection for state-changing requests, and the admin role re-checked against the database on every admin request.
- **Access control** – users cannot read or change other users' orders, baskets or payments. Automated tests cover this.
- **Abuse protection** – separate rate limits for login (5 per 15 min), registration, password reset and payments.
- **Password reset** – one-time random token, stored hashed (SHA-256), valid for one hour; the response is the same whether or not the email exists.
- **Hardening** – Helmet, CORS allow-list, request size limit, upload type and size checks, error details hidden in production.
- **Payments** – Stripe webhook signatures are verified before an order is marked as paid.
- **Logging** – Winston, with `GET /health` (process) and `GET /ready` (database) endpoints.
- **Backups** – the database is backed up every night by GitHub Actions, encrypted before upload (see [Backups](#backups)).

## Tests

Server tests use Node's built-in test runner with an in-memory MongoDB, so they need no setup:

```bash
cd server
npm test
```

They cover authorization, orders and stock, quotes, payments (including the webhook), failure cases, upload validation, the new-order email, the sitemap, backup and restore, and a full end-to-end flow. Results and the cases behind each fix are documented in [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

## Getting started

Requirements: Node.js 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/dassi-git/react-node-shop.git
cd react-node-shop

cd server && npm install
cp .env.example .env        # fill in the values
npm run dev                 # http://localhost:8888

# in a second terminal
cd client && npm install
cp .env.example .env
npm start                   # http://localhost:3000
```

`server/.env`:

| Variable | Purpose |
|---|---|
| `DATABASE_URI` | MongoDB connection string |
| `ACCESS_TOKEN_SECRET` | JWT signing secret |
| `PORT` | Server port (default 8888) |
| `CLIENT_URL` | Allowed CORS origin |
| `EMAIL_USER`, `EMAIL_PASSWORD` | Gmail app password, only for password-reset emails |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Optional, for Stripe test payments |

To get an admin account, register a user with the username `admin`, then run `node scripts/promoteUser.js` from the `server` folder.

To fill an empty database with demo products, seasonal fruits, a demo customer (`demo`) and an admin (`admin`), run `node scripts/seedDemo.js` from the `server` folder. Passwords are taken from `DEMO_USER_PASSWORD` and `DEMO_ADMIN_PASSWORD`, or generated and printed once.

## Backups

A GitHub Actions workflow ([`.github/workflows/backup.yml`](.github/workflows/backup.yml)) backs up the database every night and keeps each backup for 30 days as a workflow artifact. The repository is public, so the backup is encrypted (AES-256, `openssl`) before upload; only the encrypted file leaves the runner.

**Setup** (repository Settings → Secrets and variables → Actions):

- `BACKUP_DATABASE_URI` – a connection string with the database name, ideally for a MongoDB user with the read-only `read` role.
- `BACKUP_PASSPHRASE` – at least 16 characters. Keep a copy outside GitHub: without it the backups cannot be opened.

Run it once by hand from the Actions tab (**Daily database backup → Run workflow**) to check the setup.

**Restore:** download the artifact, then from the `server` folder:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in shop-backup-YYYY-MM-DD.tar.gz.enc | tar -xz
node scripts/restoreDb.js backup             # shows what is in the backup, changes nothing
node scripts/restoreDb.js backup --confirm   # replaces those collections in DATABASE_URI
```

`openssl` asks for the passphrase. To check a backup without touching the live data, point `DATABASE_URI` at an empty database first.

## Tech stack

**Client:** React 18, Redux Toolkit, RTK Query, React Router, PrimeReact
**Server:** Node.js, Express 5, MongoDB, Mongoose, JWT, bcrypt, Helmet, express-rate-limit, Multer, Nodemailer, Stripe, Winston
**Testing:** node:test, mongodb-memory-server, Jest + React Testing Library

## API overview

| Area | Main endpoints |
|---|---|
| Users | `POST /api/user/register`, `/login`, `/forgot-password`, `/reset-password` · `GET /api/user/profile` |
| Products | `GET/POST/PUT/DELETE /api/product` |
| Basket | `GET/POST/DELETE /api/basket` |
| Orders | `POST /api/order` · `GET /api/order/my` · `POST /api/order/:id/accept-quote` · `PUT /api/order/:id/status` (admin) |
| Quotes | `POST /api/quote` (admin) · `PUT /api/quote/:id/accept` · `PUT /api/quote/:id/reject` |
| Payments | `POST /api/payment/stripe/checkout` · `POST /api/payment/stripe/webhook` |
| Bundles, seasons | `/api/bundle`, `/api/fruit-season` |

## Project structure

```
client/src/
  features/       Redux slices and RTK Query APIs (product, basket, order, season, user)
  components/     Shared components and route guards
server/
  controllers/    Request handlers and business logic
  services/       Shared logic (seasonal fruit pricing)
  middleware/     Auth, admin check, CSRF, rate limits, validation
  models/         Mongoose schemas
  routes/         API routes
  scripts/        Admin utilities
docs/             Project plan, production-readiness checklist, test results
```

## Author

Hadassa Miller · [GitHub](https://github.com/dassi-git)

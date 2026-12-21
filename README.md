# Aula Dates & Dry Fruits — Storefront & Shopify Theme

Production storefront, standalone Node.js backend, product catalog CSVs, and Shopify Liquid theme package for **Aula Dates & Dry Fruits** ([aulacart.com](https://aulacart.com)).

## Repository Structure

```text
├── frontend/          # React 18 + Tailwind storefront (SPA, zero-build setup)
│   ├── index.html
│   ├── app.js
│   └── assets/        # Active images, fonts, vendor JS
├── backend/           # Standalone Node.js HTTP server (local preview / API)
│   ├── server.js
│   ├── package.json
│   └── .env.example   # Copy to .env locally (never commit real secrets)
├── database/          # Shopify import CSV, catalog CSV/JSON & CRM schema templates
└── shopify-theme/     # Uploadable Shopify theme zip & import guide
```

## Tech Stack

- **Frontend:** React 18 (`React.createElement`), Tailwind CSS, Lucide Icons, Canvas Confetti
- **Storefront & Checkout:** Shopify Liquid theme (`aulacart.com`) using Shopify Cart AJAX API (`/products/<handle>.js`, `/cart/clear.js`, `/cart/add.js`) and native `/checkout` with **Razorpay**
- **Standalone Backend:** Node.js built-in `http`, `fs`, `path`, `crypto`, `zlib` + `razorpay` SDK & `dotenv`
- **Data Storage:** CSV/JSON catalog files (`shopify_products_import.csv`, `products.json`)

## Shopify Deployment

1. Upload `shopify-theme/aula-dates-shopify-theme.zip` via **Shopify Admin → Online Store → Themes → Upload zip file** and publish.
2. Import `database/shopify_products_import.csv` via **Shopify Admin → Products → Import** and ensure products are **Active**.
3. Configure shipping rates in **Settings → Shipping and delivery** (Free delivery on orders ≥ ₹1,500).
4. Payments run through Shopify's native **Razorpay** integration in Live Mode.

## Local Development

```powershell
cd backend
npm install
copy .env.example .env
node server.js
```

Visit `http://localhost:3000/` (local preview uses `backend/server.js`; live `aulacart.com` routes checkout directly to Shopify `/checkout`).

## Security

See [SECURITY.md](./SECURITY.md) for architecture, PCI-DSS scope, and hardening controls.

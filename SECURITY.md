# Security Policy & Architecture

## Payment & Card Data Scope (PCI-DSS)

On the live storefront (`aulacart.com`), **no card numbers, CVVs, or expiry dates ever touch custom frontend JavaScript or Node.js code**. Checkout redirects directly to **Shopify's native `/checkout`**, processed through **Razorpay** under PCI-DSS Level 1 compliance.

## Implemented Controls (`backend/server.js`)

- **Authentication & Authorization:** `ADMIN_API_TOKEN` Bearer auth (constant-time `crypto.timingSafeEqual`) protects `GET /api/crm/leads`, `GET /api/crm/leads/export.csv`, and `POST /api/save-image`.
- **Rate Limiting & DoS Protection:** Per-IP sliding-window limits (`429 Too Many Requests`), strict request body size limits (`413 Payload Too Large`), and HTTP header/request/keep-alive timeouts.
- **Security Headers:** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, and `Strict-Transport-Security` over HTTPS.
- **Path Traversal & File Protection:** `path.resolve` root containment, `path.basename` sanitization, image extension allowlist, and `403 Forbidden` blocking for dotfiles, `data/`, `scripts/`, `node_modules/`, and server source files.
- **Crypto & Token Hygiene:** `crypto.randomInt()` reset codes with 15-minute expiry, constant-time HMAC signature checks on `/api/verify-payment`, CSV formula-injection neutralization, and strict CORS origin allowlisting.
- **Secret Management:** Zero private API keys in frontend assets or Git history. `.env` is excluded via `.gitignore`; `backend/.env.example` holds placeholders only.

## Deployment Checklist

- Set `NODE_ENV=production` and a strong random `ADMIN_API_TOKEN` if hosting `backend/server.js` outside localhost.
- Keep 2FA enabled on Shopify Admin, Razorpay Dashboard, and GitHub.
- Report security issues to `auladates@gmail.com`.

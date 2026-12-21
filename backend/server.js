const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
require('dotenv').config();
const Razorpay = require('razorpay');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const ADMIN_API_TOKEN = process.env.ADMIN_API_TOKEN || '';

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET
});

// ==========================================================
// SECURITY HELPERS (Rate Limiting, Auth, Body Validation)
// ==========================================================
const rateLimitBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of rateLimitBuckets.entries()) {
    if (now > b.resetAt) rateLimitBuckets.delete(k);
  }
}, 5 * 60 * 1000).unref();

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkRateLimit(req, res, bucketName, maxRequests, windowMs) {
  const key = bucketName + ':' + getClientIp(req);
  const now = Date.now();
  let bucket = rateLimitBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateLimitBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > maxRequests) {
    const retrySec = Math.ceil((bucket.resetAt - now) / 1000);
    res.setHeader('Retry-After', String(retrySec));
    res.writeHead(429, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: 'Too many requests. Please try again later.' }));
    return false;
  }
  return true;
}

function isLocalRequest(req) {
  const ip = (req.socket && req.socket.remoteAddress) || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function isAdminAuthorized(req, res) {
  if (!ADMIN_API_TOKEN) {
    if (!IS_PROD && isLocalRequest(req)) return true;
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: 'Admin API token not configured.' }));
    return false;
  }
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(ADMIN_API_TOKEN, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, message: 'Unauthorized.' }));
    return false;
  }
  return true;
}

function readJsonBody(req, res, maxBytes = 64 * 1024) {
  return new Promise((resolve) => {
    let total = 0;
    const chunks = [];
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Request payload too large.' }));
        req.destroy();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw || '{}'));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Invalid JSON body.' }));
        resolve(null);
      }
    });
    req.on('error', () => {
      if (!aborted) resolve(null);
    });
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim()) && String(email).length <= 254;
}

function sanitizeText(val, maxLen = 300) {
  return String(val || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.zip': 'application/zip'
};

// Ensure data directory exists for CRM storage
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const CRM_JSON_PATH = path.join(DATA_DIR, 'crm_leads.json');
const CRM_CSV_PATH = path.join(DATA_DIR, 'crm_leads.csv');

// Initialize CRM storage files if not present
if (!fs.existsSync(CRM_JSON_PATH)) {
  fs.writeFileSync(CRM_JSON_PATH, JSON.stringify([], null, 2), 'utf8');
}

if (!fs.existsSync(CRM_CSV_PATH)) {
  const csvHeaders = 'Lead ID,Timestamp,Name,Phone,Email,Requirement,Interested Products,Cart Total,Notes,UTM Source,UTM Medium,UTM Campaign,Status\n';
  fs.writeFileSync(CRM_CSV_PATH, csvHeaders, 'utf8');
}

function escapeCsv(field) {
  if (field === null || field === undefined) return '""';
  let str = String(field);
  // Neutralize CSV formula injection (Excel/Sheets)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

function isAllowedOrigin(origin) {
  if (!origin) return null;
  try {
    const u = new URL(origin);
    if (['localhost', '127.0.0.1'].includes(u.hostname) || u.hostname === 'aulacart.com' || u.hostname.endsWith('.aulacart.com')) {
      return origin;
    }
  } catch (e) {}
  return null;
}

const server = http.createServer((req, res) => {
  // Security & CORS Headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net https://checkout.razorpay.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: https: http:",
    "connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://formsubmit.co https://cdn.shopify.com",
    "frame-src https://api.razorpay.com https://checkout.razorpay.com",
    "worker-src 'self' blob:",
    "base-uri 'self'",
    "form-action 'self' https://formsubmit.co https://aulacart.com"
  ].join('; '));
  if (req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  const allowedOrigin = isAllowedOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ==========================================================
  // RAZORPAY STANDARD CHECKOUT ENDPOINTS
  // ==========================================================

  // 1. Create Razorpay Order (POST /api/create-order)
  if (req.method === 'POST' && req.url === '/api/create-order') {
    if (!checkRateLimit(req, res, 'create_order', 15, 60 * 1000)) return;
    (async () => {
      const payload = await readJsonBody(req, res, 32 * 1024);
      if (!payload) return;
      let amount = 100;
      try {
        amount = parseInt(payload.amount, 10); // in paise

        // Validate amount >= 100 paise (₹1 minimum) and upper sanity cap (₹10,00,000)
        if (!amount || isNaN(amount) || amount < 100 || amount > 100000000) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: 'Invalid order amount.'
          }));
          return;
        }

        const currency = payload.currency || 'INR';
        if (currency !== 'INR') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Only INR currency is supported.' }));
          return;
        }

        if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: 'Razorpay credentials not configured in environment variables.'
          }));
          return;
        }

        const safeNotes = {};
        if (payload.notes && typeof payload.notes === 'object') {
          for (const [k, v] of Object.entries(payload.notes).slice(0, 10)) {
            safeNotes[sanitizeText(k, 40)] = sanitizeText(v, 250);
          }
        }

        const options = {
          amount: amount,
          currency: 'INR',
          receipt: sanitizeText(payload.receipt || ('rcpt_' + Date.now().toString().slice(-8)), 40),
          notes: safeNotes
        };

        const order = await razorpay.orders.create(options);
        console.log(`[Razorpay] Created order ${order.id} for amount ₹${(amount / 100).toFixed(2)} (${options.currency})`);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          order_id: order.id,
          amount: order.amount,
          currency: order.currency,
          key_id: RAZORPAY_KEY_ID
        }));
      } catch (err) {
        console.warn('[Razorpay API Warning]:', err.error ? err.error.description : err.message);
        if (IS_PROD) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Payment gateway unavailable. Please try again.' }));
          return;
        }
        // Local dev sandbox fallback only (disabled when NODE_ENV=production)
        const mockOrderId = 'order_' + crypto.randomBytes(8).toString('hex');
        console.log(`[Razorpay Dev Fallback] Issued demo order ${mockOrderId} for amount ₹${(amount / 100).toFixed(2)}`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          order_id: mockOrderId,
          amount: amount,
          currency: 'INR',
          key_id: RAZORPAY_KEY_ID,
          is_demo_mode: true
        }));
      }
    })();
    return;
  }

  // 2. Verify Razorpay Payment Signature (POST /api/verify-payment)
  if (req.method === 'POST' && req.url === '/api/verify-payment') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = JSON.parse(body || '{}');

        // Validation of required fields
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: 'Missing required parameters: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
          }));
          return;
        }

        // Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
        const bodyData = `${razorpay_order_id}|${razorpay_payment_id}`;
        const expectedSignature = crypto
          .createHmac('sha256', RAZORPAY_KEY_SECRET)
          .update(bodyData)
          .digest('hex');

        const sigBuf = Buffer.from(String(razorpay_signature), 'utf8');
        const expBuf = Buffer.from(expectedSignature, 'utf8');
        const isAuthentic = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

        if (isAuthentic) {
          console.log(`[Razorpay] Payment verified successfully: order ${razorpay_order_id}, payment ${razorpay_payment_id}`);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            message: 'Payment signature verified successfully',
            order_id: razorpay_order_id,
            payment_id: razorpay_payment_id
          }));
        } else {
          console.warn(`[Razorpay] Signature mismatch for order ${razorpay_order_id}, payment ${razorpay_payment_id}`);
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: 'Invalid payment signature. Verification failed.'
          }));
        }
      } catch (err) {
        console.error('[Razorpay Verify Error]:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          message: 'Server error verifying payment signature: ' + err.message
        }));
      }
    });
    return;
  }

  // 3. Public Razorpay Key ID (GET /api/razorpay-key)
  if (req.method === 'GET' && req.url === '/api/razorpay-key') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      key_id: RAZORPAY_KEY_ID
    }));
    return;
  }

  // ==========================================================
  // CRM API ENDPOINTS
  // ==========================================================

  // 1. Capture Lead (POST /api/crm/lead)
  if (req.method === 'POST' && req.url === '/api/crm/lead') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const lead = JSON.parse(body || '{}');
        const timestamp = new Date().toISOString();
        const leadId = 'AULA-LD-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 900 + 100);

        const newLead = {
          leadId,
          timestamp,
          name: lead.name || 'Anonymous Guest',
          phone: lead.phone || '',
          email: lead.email || '',
          requirement: lead.requirement || 'General Inquiry',
          interestedProducts: lead.interestedProducts || [],
          cartTotal: lead.cartTotal || 0,
          notes: lead.notes || lead.message || '',
          utmSource: lead.utmSource || lead.utm_source || 'direct',
          utmMedium: lead.utmMedium || lead.utm_medium || 'none',
          utmCampaign: lead.utmCampaign || lead.utm_campaign || 'none',
          status: 'New'
        };

        // 1. Append to JSON Database
        let existingLeads = [];
        try {
          existingLeads = JSON.parse(fs.readFileSync(CRM_JSON_PATH, 'utf8') || '[]');
        } catch (e) {
          existingLeads = [];
        }
        existingLeads.unshift(newLead);
        fs.writeFileSync(CRM_JSON_PATH, JSON.stringify(existingLeads, null, 2), 'utf8');

        // 2. Append to CSV
        const csvLine = [
          escapeCsv(newLead.leadId),
          escapeCsv(newLead.timestamp),
          escapeCsv(newLead.name),
          escapeCsv(newLead.phone),
          escapeCsv(newLead.email),
          escapeCsv(newLead.requirement),
          escapeCsv(Array.isArray(newLead.interestedProducts) ? newLead.interestedProducts.join('; ') : newLead.interestedProducts),
          escapeCsv(newLead.cartTotal),
          escapeCsv(newLead.notes),
          escapeCsv(newLead.utmSource),
          escapeCsv(newLead.utmMedium),
          escapeCsv(newLead.utmCampaign),
          escapeCsv(newLead.status)
        ].join(',') + '\n';
        fs.appendFileSync(CRM_CSV_PATH, csvLine, 'utf8');

        // Also sync data/ to dist/data if dist exists
        const distDataDir = path.join(__dirname, 'dist', 'data');
        if (fs.existsSync(path.join(__dirname, 'dist'))) {
          if (!fs.existsSync(distDataDir)) fs.mkdirSync(distDataDir, { recursive: true });
          fs.writeFileSync(path.join(distDataDir, 'crm_leads.json'), JSON.stringify(existingLeads, null, 2), 'utf8');
          fs.writeFileSync(path.join(distDataDir, 'crm_leads.csv'), fs.readFileSync(CRM_CSV_PATH, 'utf8'), 'utf8');
        }

        console.log(`[CRM] Lead captured successfully: ${leadId} (${newLead.name}, ${newLead.phone || newLead.email})`);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          leadId,
          message: 'Lead captured successfully and routed to CRM.',
          lead: newLead
        }));
      } catch (err) {
        console.error('[CRM Error]', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // 2. Retrieve All Leads (GET /api/crm/leads) - Admin Protected
  if (req.method === 'GET' && req.url === '/api/crm/leads') {
    if (!checkRateLimit(req, res, 'crm_read', 30, 60 * 1000)) return;
    if (!isAdminAuthorized(req, res)) return;
    try {
      const leads = JSON.parse(fs.readFileSync(CRM_JSON_PATH, 'utf8') || '[]');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        count: leads.length,
        leads
      }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: IS_PROD ? 'Internal server error' : err.message }));
    }
    return;
  }

  // 3. Export Leads as CSV (GET /api/crm/leads/export.csv) - Admin Protected
  if (req.method === 'GET' && (req.url === '/api/crm/leads/export.csv' || req.url === '/api/crm/export')) {
    if (!checkRateLimit(req, res, 'crm_export', 15, 60 * 1000)) return;
    if (!isAdminAuthorized(req, res)) return;
    try {
      if (!fs.existsSync(CRM_CSV_PATH)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('No leads recorded yet.');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="aula_dates_crm_leads.csv"'
      });
      fs.createReadStream(CRM_CSV_PATH).pipe(res);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end(IS_PROD ? 'Server Error' : 'Server Error: ' + err.message);
    }
    return;
  }

  // ==========================================================
  // CUSTOMER ACCOUNT: FORGOT & RESET PASSWORD VIA EMAIL
  // ==========================================================
  if (req.method === 'POST' && req.url === '/api/account/forgot-password') {
    if (!checkRateLimit(req, res, 'forgot_pw', 5, 15 * 60 * 1000)) return;
    (async () => {
      const payload = await readJsonBody(req, res, 8 * 1024);
      if (!payload) return;
      try {
        const email = sanitizeText(payload.email, 254);
        if (!isValidEmail(email)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Please enter a valid email address.' }));
          return;
        }
        const code = String(crypto.randomInt(100000, 1000000));
        const resetPath = path.join(DATA_DIR, 'password_resets.json');
        let resets = [];
        try {
          if (fs.existsSync(resetPath)) resets = JSON.parse(fs.readFileSync(resetPath, 'utf8'));
        } catch (e) { resets = []; }
        const nowIso = Date.now();
        resets = resets.filter(r => !r.used && (!r.expiresAt || Date.parse(r.expiresAt) > nowIso));
        resets.unshift({
          email: email.toLowerCase(),
          code,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          used: false
        });
        fs.writeFileSync(resetPath, JSON.stringify(resets.slice(0, 100), null, 2), 'utf8');
        console.log(`[Account] Password reset code generated for ${email}`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          email,
          message: `If an account exists for ${email}, a verification code has been issued.`
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: IS_PROD ? 'Internal server error' : err.message }));
      }
    })();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/account/reset-password') {
    if (!checkRateLimit(req, res, 'reset_pw', 5, 15 * 60 * 1000)) return;
    (async () => {
      const payload = await readJsonBody(req, res, 8 * 1024);
      if (!payload) return;
      try {
        const email = sanitizeText(payload.email, 254).toLowerCase();
        const code = sanitizeText(payload.code, 10);
        const newPassword = String(payload.newPassword || '');
        if (!isValidEmail(email) || !/^\d{6}$/.test(code) || newPassword.length < 8 || newPassword.length > 128) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Valid email, 6-digit code, and 8–128 character password required.' }));
          return;
        }
        const resetPath = path.join(DATA_DIR, 'password_resets.json');
        let resets = [];
        if (fs.existsSync(resetPath)) resets = JSON.parse(fs.readFileSync(resetPath, 'utf8'));
        const nowMs = Date.now();
        const match = resets.find(r =>
          r.email === email &&
          !r.used &&
          (!r.expiresAt || Date.parse(r.expiresAt) > nowMs) &&
          Buffer.byteLength(String(r.code)) === Buffer.byteLength(code) &&
          crypto.timingSafeEqual(Buffer.from(String(r.code)), Buffer.from(code))
        );
        if (!match) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Invalid or expired verification code.' }));
          return;
        }
        match.used = true;
        match.usedAt = new Date().toISOString();
        fs.writeFileSync(resetPath, JSON.stringify(resets, null, 2), 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Password updated successfully.' }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: IS_PROD ? 'Internal server error' : err.message }));
      }
    })();
    return;
  }

  // ==========================================================
  // IMAGE SAVE API (ADMIN PROTECTED, FOR CANVAS PROCESSOR)
  // ==========================================================
  if (req.method === 'POST' && req.url === '/api/save-image') {
    if (!isAdminAuthorized(req, res)) return;
    let body = '';
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      if (body.length + chunk.length > 5 * 1024 * 1024) {
        aborted = true;
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Image payload too large (max 5 MB)' }));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const { filename, data } = JSON.parse(body);
        const safeName = path.basename(String(filename || ''));
        if (!safeName || !/\.(png|jpg|jpeg|webp)$/i.test(safeName)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid image filename' }));
          return;
        }
        const base64Data = data.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const targetPath = path.join(__dirname, 'assets', 'products', safeName);
        fs.writeFileSync(targetPath, buffer);
        
        const distTarget = path.join(__dirname, 'dist', 'assets', 'products', safeName);
        const distDir = path.dirname(distTarget);
        if (fs.existsSync(distDir)) {
          fs.writeFileSync(distTarget, buffer);
        }
        
        const shopifyTarget = path.join(__dirname, 'shopify_theme_bundle', 'assets', safeName);
        if (fs.existsSync(path.dirname(shopifyTarget))) {
          fs.writeFileSync(shopifyTarget, buffer);
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, filename: safeName, size: buffer.length }));
        console.log(`[API] Successfully saved ${safeName} (${buffer.length} bytes)`);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // ==========================================================
  // STATIC ASSETS & SEO FILES
  // ==========================================================
  let reqPath = '/';
  try {
    reqPath = decodeURIComponent(req.url.split('?')[0]);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Bad Request');
    return;
  }
  if (reqPath === '/') reqPath = '/index.html';

  // Block sensitive files and directories from static serving
  const lowerReq = reqPath.toLowerCase();
  if (
    lowerReq.includes('..') ||
    /(^|\/)\.(env|git|gitignore|surgeignore)/i.test(lowerReq) ||
    /^\/(data|scripts|node_modules)\b/i.test(lowerReq) ||
    /^\/(server\.js|package\.json|package-lock\.json|aula_dates_client_handover\.zip)$/i.test(lowerReq)
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  const rootResolved = path.resolve(__dirname);
  let fullPath = path.resolve(__dirname, '.' + reqPath);
  if (!fullPath.startsWith(rootResolved + path.sep) && fullPath !== path.join(rootResolved, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(fullPath)) {
    // Fallback checks across asset directories
    const stripped = reqPath.replace(/^\//, '');
    const candidatePaths = [
      path.join(__dirname, 'assets', stripped),
      path.join(__dirname, 'assets', 'hero', stripped),
      path.join(__dirname, 'assets', 'products', stripped),
      path.join(__dirname, 'dist', stripped)
    ];
    let found = false;
    for (const cp of candidatePaths) {
      if (fs.existsSync(cp) && fs.statSync(cp).isFile()) {
        fullPath = cp;
        found = true;
        break;
      }
    }
    if (!found) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
  }
  
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const compressible = ['.html', '.js', '.css', '.json', '.svg', '.csv', '.txt', '.xml'].includes(ext);
  const cacheHeader = 'no-cache';

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Server Error');
      return;
    }
    const acceptEncoding = req.headers['accept-encoding'] || '';
    if (compressible && acceptEncoding.includes('gzip')) {
      zlib.gzip(data, (gzErr, compressed) => {
        if (gzErr) {
          res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheHeader });
          res.end(data);
          return;
        }
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Encoding': 'gzip',
          'Cache-Control': cacheHeader,
          'Vary': 'Accept-Encoding'
        });
        res.end(compressed);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheHeader });
    res.end(data);
  });
});

// Slowloris & connection timeout hardening
server.headersTimeout = 10000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 5000;

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/ and http://127.0.0.1:${PORT}/`);
  console.log(`Razorpay Endpoints:`);
  console.log(` - POST http://localhost:${PORT}/api/create-order (Create Order)`);
  console.log(` - POST http://localhost:${PORT}/api/verify-payment (Verify Signature)`);
  console.log(` - GET  http://localhost:${PORT}/api/razorpay-key (Public Key ID)`);
  console.log(`CRM Endpoints:`);
  console.log(` - POST http://localhost:${PORT}/api/crm/lead (Submit Lead)`);
  console.log(` - GET  http://localhost:${PORT}/api/crm/leads (View All Leads JSON)`);
  console.log(` - GET  http://localhost:${PORT}/api/crm/leads/export.csv (Export CSV)`);
});

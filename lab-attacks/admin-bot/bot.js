// Simulated admin for the lab (Phases 2 and 3).
//
// POST /visit  {"path": "/admin"}                       -> admin opens the Themes tab (CSS leak)
// POST /visit  {"path": "/?prefs=<encoded JSON>"}        -> admin opens the poisoned link (XSS)
//
// The bot logs in once through the API, then reuses the same admin token on
// every visit, like a real admin session. The token stays stable across rounds,
// which the CSS leak needs.
//
// Usage: npm install && node bot.js

const http = require('http');
const puppeteer = require('puppeteer-core');

const FRONT = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
const API = (process.env.API_URL || 'http://localhost:8000/api').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@store.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';
const PORT = Number(process.env.BOT_PORT || 7000);
const VISIT_MS = Number(process.env.VISIT_MS || 6000);

let adminToken = null;

async function getAdminToken() {
  if (adminToken) return adminToken;
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const data = await res.json();
  if (!res.ok || !data.token) throw new Error(`admin login failed: ${data.message || res.status}`);
  adminToken = data.token;
  return adminToken;
}

async function visit(relPath) {
  const token = await getAdminToken();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  try {
    const page = await browser.newPage();
    // Same origin as the store, so the admin's token sits in localStorage as in the SPA.
    await page.goto(FRONT, { waitUntil: 'domcontentloaded' });
    await page.evaluate((t) => localStorage.setItem('auth_token', t), token);

    await page.goto(FRONT + relPath, { waitUntil: 'networkidle2' });

    // Admin opens the Themes tab, which applies the pending theme CSS.
    if (relPath.startsWith('/admin')) {
      await page.evaluate(() => {
        const tab = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Themes'));
        if (tab) tab.click();
      });
    }
    await new Promise((r) => setTimeout(r, VISIT_MS));
  } finally {
    await browser.close();
  }
}

let queue = Promise.resolve();

http
  .createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/visit') {
      res.writeHead(404).end();
      return;
    }
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      let relPath;
      try {
        relPath = JSON.parse(body).path;
      } catch {
        return res.writeHead(400).end('bad json');
      }
      // Only the lab frontend may be visited: relative paths only, no other hosts.
      if (typeof relPath !== 'string' || !relPath.startsWith('/') || relPath.startsWith('//')) {
        return res.writeHead(400).end('path must be a relative path on the lab frontend');
      }
      queue = queue.then(() => visit(relPath)).catch((err) => console.error('visit failed:', err.message));
      res.writeHead(202, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ queued: true, path: relPath }));
    });
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`Admin bot listening on 127.0.0.1:${PORT} (frontend ${FRONT})`);
  });

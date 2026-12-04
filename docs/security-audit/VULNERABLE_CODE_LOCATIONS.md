# CYBERLAB & Storefront — Vulnerable Code Locations

## 1. REAL-01: Forgeable Bearer Token / Auth Bypass
- **File:** `express_backend/server.js`
- **Lines:** 71–76
- **Vulnerable Code:**
```javascript
function getUserIdFromToken(token) {
  if (!token) return null;
  if (tokens.has(token)) return tokens.get(token);
  const match = String(token).match(/^(?:json_tok|expr_tok)_(\d+)_/);
  return match ? Number(match[1]) : null;
}
```
- **Problem:** Trusts an unverified regex match on the Bearer token string when the token is absent from the server-side `tokens` map.
- **Secure Alternative:** Issue cryptographically random tokens (`crypto.randomBytes(32).toString('hex')`) or HMAC-signed JWTs verified with `crypto.timingSafeEqual`, and reject unknown tokens (`return tokens.get(token) || null;`).
- **Safe Reproduction:**
  `Invoke-RestMethod "http://127.0.0.1:8000/api/auth/me" -Headers @{ Authorization = "Bearer expr_tok_1_forged" }`

---

## 2. REAL-02: Publicly Exposed `store.json` with Plaintext Passwords
- **File:** `E_commerce_frontEnd/public/data/store.json` (lines 273–396) and `express_backend/server.js` (line 8, 130)
- **Vulnerable Code:**
```json
{
  "id": 1,
  "name": "Store Admin",
  "email": "admin@store.com",
  "password": "admin123",
  "roles": ["admin"]
}
```
- **Problem:** Storing the user table with plaintext passwords inside Vite's `public/` directory exposes all credentials at `/data/store.json`.
- **Secure Alternative:** Move `store.json` outside `public/` (e.g., `express_backend/data/store.json`) and hash passwords with `scrypt` / `bcrypt` / `argon2`.
- **Safe Reproduction:** `Invoke-RestMethod "http://localhost:5173/data/store.json"`

---

## 3. REAL-03: Negative Cart Quantity / Stock & Price Manipulation
- **File:** `express_backend/server.js`
- **Lines:** 281–314
- **Vulnerable Code:**
```javascript
  if (existing) {
    existing.quantity += Number(quantity || 1);
  } else {
    const nextId = rawItems.reduce((m, i) => Math.max(m, Number(i.id) || 0), 0) + 1;
    rawItems.push({
      id: nextId,
      product_id: targetProd.id,
      product_variant_id: resolvedVariantId,
      quantity: Number(quantity || 1),
    });
  }
```
- **Problem:** Negative or non-integer `quantity` values are accepted, causing negative order totals and increasing product stock on checkout.
- **Secure Alternative:** Validate `const qty = Number(quantity); if (!Number.isInteger(qty) || qty < 1 || qty > 100) return res.status(422).json({ message: 'Invalid quantity' });`.
- **Safe Reproduction:** `POST http://127.0.0.1:8000/api/cart/items` with `{"product_id":1,"product_variant_id":101,"quantity":-2}`.

---

## 4. REAL-04: Mass Assignment in Address & Admin Endpoints
- **File:** `express_backend/server.js`
- **Lines:** 468, 587, 609, 619
- **Vulnerable Code:**
```javascript
const addr = { id: nextId, ...req.body };
// ...
Object.assign(prod, req.body);
```
- **Problem:** Unfiltered object spreading/merging lets callers overwrite `id` or inject arbitrary keys.
- **Secure Alternative:** Destructure and allowlist explicit fields (`const { label, first_name, last_name, phone, line1, city, postal_code, country, is_default } = req.body || {};`).

---

## 5. REAL-05: Hardcoded Fallback JWT Secret
- **File:** `backend/app/config.py`
- **Lines:** 7
- **Vulnerable Code:**
```python
JWT_SECRET = os.getenv("JWT_SECRET", "cyberlab-dev-jwt-secret-key-2026")
```
- **Problem:** Weak default secret allows offline token forgery if `JWT_SECRET` is not set in production.
- **Secure Alternative:** Fail fast when `JWT_SECRET` is missing in non-dev environments or generate an ephemeral secret per startup.

---

## 6. LAB-01 & LAB-02: CSS Injection & Token Leakage (Isolated Lab)
- **File:** `labs/css_injection_lab/app.py`
- **Lines:** 92, 127–129, 177–178
- **Vulnerable Code:**
```python
rendered_style = f".profile-card {{ border-color: {raw_css}; }}"
# ...
+ (f' | <input type="hidden" name="import_token" value="{target_token}" />' if role == "admin" else ...)
```
- **Problem:** Unsanitized `raw_css` allows `; }` breakout and `input[value^="..."]` + `url(/collect?...)` exfiltration.
- **Secure Alternative:** `re.fullmatch(r"#[0-9a-fA-F]{6}", raw_css)` + `Content-Security-Policy: default-src 'self'; style-src 'self'; img-src 'self'` (already implemented at lines 58–89).

---

## 7. LAB-03 & LAB-04: Prototype Pollution & Auth Bypass (Isolated Lab)
- **File:** `labs/prototype_pollution_lab/server.js`
- **Lines:** 65–77 (`unsafeMerge`), 178 (`vulnerableAllowed`)
- **Vulnerable Code:**
```javascript
function unsafeMerge(target, source) {
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      if (!target[key] || typeof target[key] !== 'object') target[key] = {};
      unsafeMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}
// Line 178:
const vulnerableAllowed = Boolean(actor.canImport || actor.role === 'admin');
```
- **Problem:** `unsafeMerge` pollutes `Object.prototype`, and `actor.canImport` reads inherited prototype properties.
- **Secure Alternative:** `safeMerge()` (lines 79–94) blocking `__proto__`, `constructor`, `prototype`, and `Object.hasOwn(actor, 'canImport')` + `SERVER_ROLE_PERMISSIONS.get(role)` (lines 156–160).

---

## 8. LAB-05 & LAB-06: Unsafe Deserialization & Simulated RCE (Isolated Lab)
- **File:** `labs/prototype_pollution_lab/server.js`
- **Lines:** 234–250 (`deserialization`), 254–312 (`rce`)
- **Note:** Educational simulations only; no `eval()`, `node-serialize`, or `child_process` is executed.
- **Secure Alternative:** Strict `JSON.parse()` + schema check (lines 201–231) and HTTP `403` block (lines 266–277).

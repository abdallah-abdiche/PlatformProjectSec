# CYBERLAB & Storefront — Security Overview

## Finding Counts

| Category | Confirmed | Likely | Not Vulnerable | Not Tested |
|---|---|---|---|---|
| **Real Application (`express_backend`, `E_commerce_frontEnd`, `backend`)** | 4 | 3 | 3 | 1 |
| **Isolated Training Labs (`labs/`)** | 6 (4 real lab flaws + 2 simulations) | 0 | 0 | 0 |
| **Total** | **10** | **3** | **3** | **1** |

### Severity Breakdown (Real Application Findings)
- **Critical:** 2 (`REAL-01` Forgeable Bearer Token, `REAL-02` Exposed `store.json` with Plaintext Passwords)
- **High:** 1 (`REAL-03` Negative Cart Quantity / Stock & Price Manipulation)
- **Medium:** 3 (`REAL-04` Mass Assignment, `REAL-05` Hardcoded Fallback JWT Secret, `REAL-06` Missing Auth Rate Limiting)
- **Low:** 1 (`REAL-07` Auth Token in `localStorage`)

---

## Most Dangerous Attack Paths

1. **Immediate Unauthenticated Admin Takeover (Real Application):**
   - `GET /data/store.json` (`REAL-02`) exposes `admin@store.com` / `admin123` directly, **or** an attacker skips login completely by sending `Authorization: Bearer expr_tok_1_any` (`REAL-01`) to `/api/admin/*` to gain full admin access to orders, products, customers, and support tickets.
2. **Checkout Price & Inventory Manipulation (Real Application):**
   - Sending negative `quantity` to `POST /api/cart/items` (`REAL-03`) creates negative `grand_total` values and inflates product inventory on checkout.
3. **6-Stage Educational Attack Chain (Isolated Labs Only):**
   - `CSS Injection` → `CSS Token Leakage` (`:8001`) → `Prototype Pollution` → `Auth Bypass` → `Simulated Deserialization` → `Simulated RCE` (`:8002`).

---

## Files Requiring Immediate Attention

1. `express_backend/server.js` (lines 71–76, 126–142, 281–314, 468, 587)
2. `E_commerce_frontEnd/public/data/store.json` (contains plaintext passwords in a publicly served static folder)
3. `E_commerce_frontEnd/src/data/storeService.js` (lines 144–151, mirrors regex token parsing)
4. `backend/app/config.py` (line 7, hardcoded fallback `JWT_SECRET`)

---

## Recommended Remediation Order

1. **P0 (Critical):** Remove regex token fallback in `express_backend/server.js:74-75` and `storeService.js:149-150`; require valid server-issued/HMAC-signed tokens.
2. **P0 (Critical):** Move `store.json` out of `E_commerce_frontEnd/public/` into `express_backend/data/` and hash all user passwords (Argon2/bcrypt/scrypt).
3. **P1 (High):** Enforce positive integer quantity validation (`qty >= 1 && Number.isInteger(qty)`) in `express_backend/server.js:282-329`.
4. **P2 (Medium):** Allowlist fields instead of `...req.body` / `Object.assign(..., req.body)`, add rate limiting on `/api/auth/login`, and remove the hardcoded fallback `JWT_SECRET` in `backend/app/config.py:7`.

# CYBERLAB Remediation Guide

This guide documents the vulnerable code patterns, implemented fixes, and regression verification for all confirmed vulnerabilities in `labs/css_injection_lab/app.py` and `labs/prototype_pollution_lab/server.js`.

---

## 1. CSS Injection & Token Leakage (`labs/css_injection_lab/app.py`)

### Vulnerable Pattern
```python
rendered_style = f".profile-card {{ border-color: {raw_css}; }}"
```
No input validation and no `Content-Security-Policy` header.

### Corrected Pattern
```python
is_valid_hex = bool(re.fullmatch(r"#[0-9a-fA-F]{6}", raw_css))
safe_color = raw_css if is_valid_hex else "#00D4FF"
rendered_style = f":root {{ --profile-accent: {safe_color}; }}"
headers = {
    "Content-Security-Policy": "default-src 'self'; style-src 'self'; img-src 'self'",
    "X-Content-Type-Options": "nosniff",
}
```

### Why the Fix Works
- Strict regex `^#[0-9a-fA-F]{6}$` blocks `;`, `{`, `}`, `url(...)`, `@import`, and attribute selectors.
- CSS custom properties (`--profile-accent`) cannot introduce new selectors.
- `style-src 'self'` and `img-src 'self'` block inline style injection and external resource exfiltration.

---

## 2. Prototype Pollution (`labs/prototype_pollution_lab/server.js`)

### Vulnerable Pattern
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
```

### Corrected Pattern
```javascript
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function safeMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (BLOCKED_KEYS.has(key) || !Object.hasOwn(source, key)) {
      continue;
    }
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      if (!Object.hasOwn(target, key) || typeof target[key] !== 'object') {
        target[key] = {};
      }
      safeMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}
```

### Why the Fix Works
- `Object.keys(source)` + `Object.hasOwn()` prevents prototype chain traversal.
- Explicitly skipping `__proto__`, `constructor`, and `prototype` ensures `Object.prototype` is never mutated.

---

## 3. Authorization Bypass (`labs/prototype_pollution_lab/server.js`)

### Vulnerable Pattern
```javascript
const vulnerableAllowed = Boolean(actor.canImport || actor.role === 'admin');
```

### Corrected Pattern
```javascript
const SERVER_ROLE_PERMISSIONS = new Map([
  ['anonymous', { canImport: false }],
  ['user', { canImport: false }],
  ['admin', { canImport: true }],
]);

const serverPerms = SERVER_ROLE_PERMISSIONS.get(role) || { canImport: false };
const allowed =
  serverPerms.canImport === true &&
  (Object.hasOwn(actor, 'canImport') ? actor.canImport === true : role === 'admin');
```

### Why the Fix Works
- `Map.prototype.get()` and `Object.hasOwn()` never fall back to `Object.prototype`, so even if another module pollutes `Object.prototype`, authorization decisions remain intact.

---

## 4. Unsafe Deserialization & RCE (`labs/prototype_pollution_lab/server.js`)

### Vulnerable Pattern
Accepting serialized executable markers (`_$$ND_FUNC$$_`, `function(`, `require(`) in import payloads.

### Corrected Pattern
```javascript
const parsed = JSON.parse(raw);
if (typeof parsed !== 'object' || parsed === null || typeof parsed.taskName !== 'string') {
  return sendJson(res, 400, { exploited: false, status_code: 400, ... });
}
```
And for command/action runners, disable arbitrary execution and enforce an allowlist + least-privilege container isolation (`read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true` in `docker-compose.yml`).

---

## 5. Regression Verification

Run the automated regression suite from the repository root:
```powershell
cd c:\ProjectBoustia
python tests\test_cyberlab_security.py
```
Expected output: `Ran 7 tests ... OK`.

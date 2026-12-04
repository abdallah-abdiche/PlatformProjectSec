const DB_STORAGE_KEY = 'store_db_v1';
const CARTS_STORAGE_KEY = 'store_carts_v1';
const TOKENS_STORAGE_KEY = 'store_tokens_v1';

let memoryDb = null;
let loadPromise = null;

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Failed to write ${key} to localStorage:`, err);
  }
}

async function fetchInitialJson() {
  const res = await fetch('/data/store.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load /data/store.json (${res.status})`);
  }
  const data = await res.json();
  return {
    categories: Array.isArray(data.categories) ? data.categories : [],
    products: Array.isArray(data.products) ? data.products : [],
    users: Array.isArray(data.users) ? data.users : [],
    orders: Array.isArray(data.orders) ? data.orders : [],
  };
}

export async function ensureStoreLoaded() {
  if (memoryDb) return memoryDb;

  const cached = readJsonStorage(DB_STORAGE_KEY, null);
  if (cached && Array.isArray(cached.products) && Array.isArray(cached.categories)) {
    memoryDb = {
      categories: cached.categories,
      products: cached.products,
      users: Array.isArray(cached.users) ? cached.users : [],
      orders: Array.isArray(cached.orders) ? cached.orders : [],
    };
    return memoryDb;
  }

  if (!loadPromise) {
    loadPromise = fetchInitialJson()
      .then((data) => {
        memoryDb = data;
        writeJsonStorage(DB_STORAGE_KEY, memoryDb);
        return memoryDb;
      })
      .finally(() => {
        loadPromise = null;
      });
  }

  return loadPromise;
}

export async function getStoreDb() {
  return await ensureStoreLoaded();
}

export async function saveStoreDb(nextDb) {
  memoryDb = {
    categories: nextDb.categories || [],
    products: nextDb.products || [],
    users: nextDb.users || [],
    orders: nextDb.orders || [],
  };
  writeJsonStorage(DB_STORAGE_KEY, memoryDb);
  return memoryDb;
}

export async function resetStoreFromJson() {
  localStorage.removeItem(DB_STORAGE_KEY);
  memoryDb = null;
  const fresh = await fetchInitialJson();
  memoryDb = fresh;
  writeJsonStorage(DB_STORAGE_KEY, memoryDb);
  return memoryDb;
}

export async function exportStoreJson() {
  const db = await ensureStoreLoaded();
  return JSON.stringify(db, null, 2);
}

export async function importStoreJson(parsed) {
  if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.categories)) {
    throw new Error('Invalid store JSON: expected "products" and "categories" arrays.');
  }
  const current = await ensureStoreLoaded();
  const nextDb = {
    categories: parsed.categories,
    products: parsed.products,
    users: Array.isArray(parsed.users) ? parsed.users : current.users,
    orders: Array.isArray(parsed.orders) ? parsed.orders : current.orders,
  };
  return await saveStoreDb(nextDb);
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hydrateProduct(product, categories) {
  const cat = categories.find((c) => Number(c.id) === Number(product.category_id)) || null;
  const primaryImg =
    product.primary_image ||
    (Array.isArray(product.images) && product.images[0]?.url) ||
    '/product.jpg';
  return {
    ...product,
    primary_image: primaryImg,
    category: cat
      ? { id: cat.id, name: cat.name, slug: cat.slug }
      : product.category || { id: null, name: 'General', slug: 'general' },
  };
}

// ── Auth Token Helpers ──────────────────────────────────────────────

export function createAuthTokenForUser(userId) {
  const token = `json_tok_${userId}_${Date.now().toString(36)}`;
  const tokens = readJsonStorage(TOKENS_STORAGE_KEY, {});
  tokens[token] = userId;
  writeJsonStorage(TOKENS_STORAGE_KEY, tokens);
  return token;
}

export function getUserIdFromToken(token) {
  if (!token) return null;
  const tokens = readJsonStorage(TOKENS_STORAGE_KEY, {});
  if (tokens[token]) return tokens[token];
  // Support deterministic fallback if token matches json_tok_<id>_*
  const match = String(token).match(/^json_tok_(\d+)_/);
  return match ? Number(match[1]) : null;
}

export function revokeAuthToken(token) {
  if (!token) return;
  const tokens = readJsonStorage(TOKENS_STORAGE_KEY, {});
  delete tokens[token];
  writeJsonStorage(TOKENS_STORAGE_KEY, tokens);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const safe = { ...user };
  delete safe.password;
  return safe;
}

// ── Cart Storage Helpers ────────────────────────────────────────────

export function getCartKey(authToken, sessionToken) {
  const userId = getUserIdFromToken(authToken);
  if (userId) return `user_${userId}`;
  return `guest_${sessionToken || 'default'}`;
}

export function readRawCart(cartKey) {
  const carts = readJsonStorage(CARTS_STORAGE_KEY, {});
  return Array.isArray(carts[cartKey]) ? carts[cartKey] : [];
}

export function writeRawCart(cartKey, items) {
  const carts = readJsonStorage(CARTS_STORAGE_KEY, {});
  carts[cartKey] = items;
  writeJsonStorage(CARTS_STORAGE_KEY, carts);
}

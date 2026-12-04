const express = require('express');
const cors = require('cors');
const serialize = require('node-serialize'); // intentionally vulnerable: used for theme bundle import
const { DB_CONFIG, initMysqlAndSeed, loadStoreFromMysql, syncStoreToMysql, getPool } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 8000);

let mysqlReady = false;
let cachedDb = null;

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// In-memory token & cart stores
const tokens = new Map(); // token -> userId
const carts = new Map();  // cartKey -> array of raw cart items

function readStore() {
  if (!cachedDb) {
    throw new Error('MySQL database is not initialized.');
  }
  return cachedDb;
}

function writeStore(db) {
  cachedDb = db;
  if (mysqlReady && getPool()) {
    syncStoreToMysql(getPool(), db).catch((err) => {
      console.error('MySQL sync error:', err.message);
    });
  }
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function hydrateProduct(product, categories) {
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

function getBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function getUserIdFromToken(token) {
  if (!token) return null;
  if (tokens.has(token)) return tokens.get(token);
  const match = String(token).match(/^(?:json_tok|expr_tok)_(\d+)_/);
  return match ? Number(match[1]) : null;
}

function getCurrentUser(req, db) {
  const token = getBearerToken(req);
  const userId = getUserIdFromToken(token);
  if (!userId) return null;
  return db.users.find((u) => Number(u.id) === Number(userId)) || null;
}

function requireAuth(req, res, next) {
  const db = readStore();
  const user = getCurrentUser(req, db);
  if (!user) {
    return res.status(401).json({ message: 'Unauthenticated' });
  }
  req.db = db;
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    const isAdmin = Array.isArray(req.user.roles) && req.user.roles.includes('admin');
    if (!isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  });
}

function resolveCartKey(req) {
  const token = getBearerToken(req);
  const userId = getUserIdFromToken(token);
  if (userId) return `user_${userId}`;
  const sessionToken = req.headers['x-session-token'] || 'default';
  return `guest_${sessionToken}`;
}

function hydrateCartItems(rawItems, db) {
  return rawItems
    .map((ci) => {
      const prod = db.products.find((p) => Number(p.id) === Number(ci.product_id));
      if (!prod) return null;
      const hydratedProd = hydrateProduct(prod, db.categories);
      const variants = hydratedProd.variants || [];
      const variant =
        variants.find((v) => Number(v.id) === Number(ci.product_variant_id)) ||
        variants[0] ||
        null;
      const unitPrice = variant?.price ?? hydratedProd.base_price ?? 0;
      return {
        id: ci.id,
        product_id: hydratedProd.id,
        product_variant_id: variant?.id || ci.product_variant_id,
        quantity: ci.quantity,
        unit_price: unitPrice,
        product: hydratedProd,
        variant: variant ? { ...variant, product: hydratedProd } : null,
      };
    })
    .filter(Boolean);
}

// ── Health ──────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    backend: 'express',
    source: 'mysql',
    mysql: {
      connected: mysqlReady,
      host: `${DB_CONFIG.host}:${DB_CONFIG.port}`,
      database: DB_CONFIG.database,
    },
  });
});

// ── Auth ────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const db = readStore();
  const normalized = String(email || '').trim().toLowerCase();
  const user = db.users.find(
    (u) => String(u.email || '').toLowerCase() === normalized && u.password === password
  );
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (user.is_active === false) {
    return res.status(403).json({ message: 'This account has been deactivated.' });
  }
  const token = `expr_tok_${user.id}_${Date.now().toString(36)}`;
  tokens.set(token, user.id);
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, password_confirmation } = req.body || {};
  if (password_confirmation !== undefined && password !== password_confirmation) {
    return res.status(422).json({ message: 'Password confirmation does not match.' });
  }
  const db = readStore();
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized || !password) {
    return res.status(422).json({ message: 'Email and password are required.' });
  }
  if (db.users.some((u) => String(u.email || '').toLowerCase() === normalized)) {
    return res.status(422).json({ message: 'An account with this email already exists.' });
  }
  const maxId = db.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0);
  const newUser = {
    id: maxId + 1,
    name: String(name || '').trim() || 'Customer',
    email: normalized,
    password,
    phone: '',
    roles: ['customer'],
    is_active: true,
    created_at: new Date().toISOString(),
    addresses: [],
  };
  db.users.push(newUser);
  writeStore(db);
  const token = `expr_tok_${newUser.id}_${Date.now().toString(36)}`;
  tokens.set(token, newUser.id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.patch('/api/auth/me', requireAuth, (req, res) => {
  const { name, email, phone } = req.body || {};
  if (name !== undefined) req.user.name = name;
  if (email !== undefined) req.user.email = email;
  if (phone !== undefined) req.user.phone = phone;
  writeStore(req.db);
  res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/me/change-password', requireAuth, (req, res) => {
  const { current_password, password } = req.body || {};
  if (req.user.password !== current_password) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }
  req.user.password = password;
  writeStore(req.db);
  res.json({ success: true });
});

app.post('/api/auth/logout', (req, res) => {
  const token = getBearerToken(req);
  if (token) tokens.delete(token);
  res.json({ success: true });
});

// ── Categories & Products ───────────────────────────────────────────
app.get('/api/categories', (req, res) => {
  const db = readStore();
  const data = db.categories
    .filter((c) => c.is_active !== false)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  res.json({ data });
});

app.get('/api/products', (req, res) => {
  const db = readStore();
  const filter = req.query.filter || {};
  const categoryId = filter.category_id || req.query.category_id;
  const search = filter.search || req.query.search;
  const sort = req.query.sort;
  const perPage = req.query.per_page;

  let list = db.products
    .filter((p) => p.is_active !== false)
    .map((p) => hydrateProduct(p, db.categories));

  if (categoryId) {
    list = list.filter((p) => Number(p.category_id) === Number(categoryId));
  }
  if (search) {
    const q = String(search).toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }
  if (sort === 'price_asc') list.sort((a, b) => a.base_price - b.base_price);
  else if (sort === 'price_desc') list.sort((a, b) => b.base_price - a.base_price);
  else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));

  if (perPage) list = list.slice(0, Number(perPage));
  res.json({ data: list });
});

app.get('/api/products/:slug', (req, res) => {
  const db = readStore();
  const found = db.products.find(
    (p) => p.slug === req.params.slug || String(p.id) === String(req.params.slug)
  );
  if (!found) return res.status(404).json({ message: 'Product not found' });
  res.json({ data: hydrateProduct(found, db.categories) });
});

// ── Cart ────────────────────────────────────────────────────────────
app.get('/api/cart', (req, res) => {
  const db = readStore();
  const key = resolveCartKey(req);
  const rawItems = carts.get(key) || [];
  res.json({ cart: { items: hydrateCartItems(rawItems, db) } });
});

app.post('/api/cart/items', (req, res) => {
  const { product_variant_id, product_id, quantity = 1 } = req.body || {};
  const db = readStore();
  const key = resolveCartKey(req);
  const rawItems = [...(carts.get(key) || [])];

  let targetProd = db.products.find((p) =>
    product_id
      ? Number(p.id) === Number(product_id)
      : (p.variants || []).some((v) => Number(v.id) === Number(product_variant_id))
  );
  if (!targetProd && db.products.length > 0) targetProd = db.products[0];
  if (!targetProd) return res.status(404).json({ message: 'Product not found' });

  const chosenVariant =
    (targetProd.variants || []).find((v) => Number(v.id) === Number(product_variant_id)) ||
    targetProd.variants?.[0];
  const resolvedVariantId = chosenVariant ? chosenVariant.id : product_variant_id;

  const existing = rawItems.find((i) => Number(i.product_variant_id) === Number(resolvedVariantId));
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
  carts.set(key, rawItems);
  res.json({ cart: { items: hydrateCartItems(rawItems, db) } });
});

app.patch('/api/cart/items/:id', (req, res) => {
  const db = readStore();
  const key = resolveCartKey(req);
  let rawItems = [...(carts.get(key) || [])];
  const qty = Number(req.body?.quantity || 0);
  if (qty <= 0) {
    rawItems = rawItems.filter((i) => Number(i.id) !== Number(req.params.id));
  } else {
    const item = rawItems.find((i) => Number(i.id) === Number(req.params.id));
    if (item) item.quantity = qty;
  }
  carts.set(key, rawItems);
  res.json({ cart: { items: hydrateCartItems(rawItems, db) } });
});

app.delete('/api/cart/items/:id', (req, res) => {
  const db = readStore();
  const key = resolveCartKey(req);
  const rawItems = (carts.get(key) || []).filter((i) => Number(i.id) !== Number(req.params.id));
  carts.set(key, rawItems);
  res.json({ cart: { items: hydrateCartItems(rawItems, db) } });
});

app.delete('/api/cart', (req, res) => {
  carts.set(resolveCartKey(req), []);
  res.json({ cart: { items: [] } });
});

app.post('/api/cart/merge', (req, res) => {
  const db = readStore();
  const token = getBearerToken(req);
  const userId = getUserIdFromToken(token);
  if (!userId) return res.json({ cart: { items: [] } });

  const guestSession = req.body?.guest_session_token || req.headers['x-session-token'] || 'default';
  const guestKey = `guest_${guestSession}`;
  const userKey = `user_${userId}`;
  const guestItems = carts.get(guestKey) || [];
  const userItems = [...(carts.get(userKey) || [])];

  for (const gi of guestItems) {
    const match = userItems.find((ui) => Number(ui.product_variant_id) === Number(gi.product_variant_id));
    if (match) match.quantity += gi.quantity;
    else {
      const nextId = userItems.reduce((m, i) => Math.max(m, Number(i.id) || 0), 0) + 1;
      userItems.push({ ...gi, id: nextId });
    }
  }
  carts.set(userKey, userItems);
  carts.set(guestKey, []);
  res.json({ cart: { items: hydrateCartItems(userItems, db) } });
});

// ── Checkout & Orders ───────────────────────────────────────────────
app.post('/api/checkout', (req, res) => {
  const db = readStore();
  const key = resolveCartKey(req);
  const rawItems = carts.get(key) || [];
  const cartItems = hydrateCartItems(rawItems, db);
  if (cartItems.length === 0) {
    return res.status(400).json({ message: 'Your cart is empty.' });
  }

  const checkoutData = req.body || {};
  const orderItems = cartItems.map((ci) => {
    const unitPrice = parseFloat(ci.unit_price || 0);
    const qty = parseInt(ci.quantity || 1, 10);
    return {
      product_id: ci.product_id,
      variant_id: ci.product_variant_id,
      product_name_snapshot: ci.product?.name || 'Product',
      quantity: qty,
      unit_price: unitPrice,
      line_total: Number((unitPrice * qty).toFixed(2)),
    };
  });

  const subtotal = orderItems.reduce((s, it) => s + it.line_total, 0);
  const shipping = subtotal > 100 ? 0 : 15;
  const tax = subtotal * 0.05;
  const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

  for (const item of orderItems) {
    const prod = db.products.find((p) => Number(p.id) === Number(item.product_id));
    const variant = prod?.variants?.find((v) => Number(v.id) === Number(item.variant_id));
    if (variant) variant.stock = Math.max(0, (variant.stock || 0) - item.quantity);
  }

  const user = getCurrentUser(req, db);
  const nextId = db.orders.reduce((max, o) => Math.max(max, Number(o.id) || 0), 1000) + 1;
  const newOrder = {
    id: nextId,
    order_number: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    user_id: user ? user.id : null,
    email: checkoutData.email,
    shipping_first_name: checkoutData.shipping_first_name,
    shipping_last_name: checkoutData.shipping_last_name,
    shippingAddress: {
      address_line1: checkoutData.shipping_address_line1,
      city: checkoutData.shipping_city,
      postal_code: checkoutData.shipping_postal_code,
      country: checkoutData.shipping_country,
    },
    payment_method: checkoutData.payment_method || 'card',
    payment_status: checkoutData.payment_method === 'cod' ? 'pending' : 'paid',
    status: 'pending',
    grand_total: grandTotal,
    created_at: new Date().toISOString(),
    items: orderItems,
  };

  db.orders.unshift(newOrder);
  writeStore(db);
  carts.set(key, []);
  res.status(201).json({ order: newOrder });
});

app.get('/api/orders', requireAuth, (req, res) => {
  const orders = req.db.orders
    .filter(
      (o) =>
        Number(o.user_id) === Number(req.user.id) ||
        (o.email && o.email.toLowerCase() === req.user.email.toLowerCase())
    )
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ data: orders });
});

app.post('/api/orders/:orderNumber/cancel', requireAuth, (req, res) => {
  const order = req.db.orders.find(
    (o) =>
      o.order_number === req.params.orderNumber &&
      (Number(o.user_id) === Number(req.user.id) ||
        (o.email && o.email.toLowerCase() === req.user.email.toLowerCase()))
  );
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.status !== 'pending' && order.status !== 'processing') {
    return res.status(400).json({ message: 'Only pending or processing orders can be cancelled.' });
  }
  order.status = 'cancelled';
  writeStore(req.db);
  res.json({ order });
});

// ── Addresses ───────────────────────────────────────────────────────
app.get('/api/addresses', requireAuth, (req, res) => {
  res.json({ data: req.user.addresses || [] });
});

app.post('/api/addresses', requireAuth, (req, res) => {
  req.user.addresses = req.user.addresses || [];
  const nextId = req.user.addresses.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1;
  const addr = { id: nextId, ...req.body };
  if (addr.is_default) req.user.addresses.forEach((a) => { a.is_default = false; });
  req.user.addresses.push(addr);
  writeStore(req.db);
  res.status(201).json({ address: addr });
});

app.delete('/api/addresses/:id', requireAuth, (req, res) => {
  req.user.addresses = (req.user.addresses || []).filter((a) => Number(a.id) !== Number(req.params.id));
  writeStore(req.db);
  res.json({ success: true });
});

app.post('/api/addresses/:id/default', requireAuth, (req, res) => {
  req.user.addresses = (req.user.addresses || []).map((a) => ({
    ...a,
    is_default: Number(a.id) === Number(req.params.id),
  }));
  writeStore(req.db);
  res.json({ data: req.user.addresses });
});

// ── Admin Endpoints ─────────────────────────────────────────────────
app.get('/api/admin/analytics/overview', requireAdmin, (req, res) => {
  const db = req.db;
  const totalRevenue = db.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.grand_total || 0), 0);
  const totalOrders = db.orders.length;
  const customers = db.users.filter((u) => !u.roles?.includes('admin'));
  const pendingOrders = db.orders.filter((o) => o.status === 'pending').length;

  const statusCounts = {};
  for (const o of db.orders) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  }

  const productSales = new Map();
  const categoryRevenue = new Map();
  for (const o of db.orders) {
    if (o.status === 'cancelled') continue;
    for (const it of o.items || []) {
      const prev = productSales.get(it.product_id) || {
        id: it.product_id,
        name: it.product_name_snapshot,
        units_sold: 0,
        revenue: 0,
      };
      prev.units_sold += Number(it.quantity || 0);
      prev.revenue += Number(it.line_total || 0);
      productSales.set(it.product_id, prev);

      const prod = db.products.find((p) => Number(p.id) === Number(it.product_id));
      const cat = db.categories.find((c) => Number(c.id) === Number(prod?.category_id));
      const catName = cat?.name || 'Other';
      categoryRevenue.set(catName, (categoryRevenue.get(catName) || 0) + Number(it.line_total || 0));
    }
  }

  const lowStockProducts = db.products
    .filter((p) => (p.variants || []).some((v) => (v.stock || 0) <= 5))
    .map((p) => hydrateProduct(p, db.categories));

  res.json({
    summary: {
      total_revenue: Number(totalRevenue.toFixed(2)),
      total_orders: totalOrders,
      total_customers: customers.length,
      total_products: db.products.length,
      pending_orders: pendingOrders,
      average_order_value: totalOrders ? Number((totalRevenue / totalOrders).toFixed(2)) : 0,
      low_stock_count: lowStockProducts.length,
    },
    recent_orders: [...db.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5),
    top_products: [...productSales.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    category_stats: [...categoryRevenue.entries()].map(([name, revenue]) => ({ name, revenue })),
    low_stock_products: lowStockProducts,
    status_counts: statusCounts,
  });
});

app.get('/api/admin/products', requireAdmin, (req, res) => {
  const data = req.db.products.map((p) => hydrateProduct(p, req.db.categories));
  res.json({ data });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = req.db;
  const productData = req.body || {};
  const nextProdId = db.products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
  const price = parseFloat(productData.base_price ?? productData.price ?? 0);
  const stock = parseInt(productData.stock ?? productData.quantity ?? 10, 10);
  const imgUrl = productData.img || productData.primary_image || '/product.jpg';
  const baseSlug = slugify(productData.name) || `product-${nextProdId}`;

  const newProduct = {
    id: nextProdId,
    name: productData.name,
    slug: `${baseSlug}-${nextProdId}`,
    base_price: price,
    compare_price: productData.compare_price ? parseFloat(productData.compare_price) : null,
    category_id: productData.category_id ? Number(productData.category_id) : null,
    short_description: productData.short_description || productData.description || '',
    description: productData.description || '',
    primary_image: imgUrl,
    is_active: productData.is_active !== false,
    variants: Array.isArray(productData.variants) && productData.variants.length > 0
      ? productData.variants
      : [{ id: nextProdId * 100 + 1, sku: `SKU-${Date.now()}`, price, stock, attributes: { Edition: 'Standard' } }],
    images: [{ url: imgUrl, is_primary: true }],
  };
  db.products.unshift(newProduct);
  writeStore(db);
  res.status(201).json({ data: hydrateProduct(newProduct, db.categories) });
});

app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
  const prod = req.db.products.find((p) => Number(p.id) === Number(req.params.id));
  if (!prod) return res.status(404).json({ message: 'Product not found' });
  Object.assign(prod, req.body);
  writeStore(req.db);
  res.json({ data: hydrateProduct(prod, req.db.categories) });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  req.db.products = req.db.products.filter((p) => Number(p.id) !== Number(req.params.id));
  writeStore(req.db);
  res.json({ success: true });
});

app.get('/api/admin/categories', requireAdmin, (req, res) => {
  res.json({ data: req.db.categories });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const nextId = req.db.categories.reduce((m, c) => Math.max(m, Number(c.id) || 0), 0) + 1;
  const cat = {
    id: nextId,
    slug: slugify(req.body.name),
    sort_order: req.db.categories.length + 1,
    is_active: true,
    ...req.body,
  };
  req.db.categories.push(cat);
  writeStore(req.db);
  res.status(201).json({ data: cat });
});

app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const cat = req.db.categories.find((c) => Number(c.id) === Number(req.params.id));
  if (!cat) return res.status(404).json({ message: 'Category not found' });
  Object.assign(cat, req.body);
  writeStore(req.db);
  res.json({ data: cat });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  req.db.categories = req.db.categories.filter((c) => Number(c.id) !== Number(req.params.id));
  writeStore(req.db);
  res.json({ success: true });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const data = [...req.db.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ data });
});

app.get('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const order = req.db.orders.find((o) => Number(o.id) === Number(req.params.id));
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json({ data: order });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const order = req.db.orders.find((o) => Number(o.id) === Number(req.params.id));
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (req.body.status) order.status = req.body.status;
  if (req.body.payment_status) order.payment_status = req.body.payment_status;
  writeStore(req.db);
  res.json({ data: order });
});

app.get('/api/admin/customers', requireAdmin, (req, res) => {
  const data = req.db.users.map(sanitizeUser);
  res.json({ data });
});

app.patch('/api/admin/customers/:id/status', requireAdmin, (req, res) => {
  const user = req.db.users.find((u) => Number(u.id) === Number(req.params.id));
  if (!user) return res.status(404).json({ message: 'Customer not found' });
  user.is_active = !user.is_active;
  writeStore(req.db);
  res.json({ data: sanitizeUser(user) });
});

app.post('/api/upload', requireAdmin, (req, res) => {
  res.json({ url: req.body?.image_base64 || '/product.jpg' });
});

// ── Support Tickets ─────────────────────────────────────────────────
app.get('/api/support', requireAuth, (req, res) => {
  const tickets = req.db.support_tickets
    .filter(
      (t) =>
        Number(t.user_id) === Number(req.user.id) ||
        (t.email && t.email.toLowerCase() === req.user.email.toLowerCase())
    )
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ data: tickets });
});

app.post('/api/support', requireAuth, (req, res) => {
  const { subject, category = 'General', priority = 'medium', message } = req.body || {};
  if (!subject || !message) {
    return res.status(422).json({ message: 'Subject and message are required.' });
  }
  const nextId = req.db.support_tickets.reduce((m, t) => Math.max(m, Number(t.id) || 0), 5000) + 1;
  const now = new Date().toISOString();
  const ticket = {
    id: nextId,
    ticket_number: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
    user_id: req.user.id,
    user_name: req.user.name,
    email: req.user.email,
    subject: String(subject).trim(),
    category: String(category).trim(),
    priority: String(priority).trim(),
    status: 'open',
    message: String(message).trim(),
    admin_reply: '',
    created_at: now,
    updated_at: now,
  };
  req.db.support_tickets.unshift(ticket);
  writeStore(req.db);
  res.status(201).json({ data: ticket });
});

app.get('/api/admin/support', requireAdmin, (req, res) => {
  const tickets = [...req.db.support_tickets].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
  res.json({ data: tickets });
});

app.patch('/api/admin/support/:id', requireAdmin, (req, res) => {
  const ticket = req.db.support_tickets.find((t) => Number(t.id) === Number(req.params.id));
  if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
  if (req.body.status !== undefined) ticket.status = req.body.status;
  if (req.body.admin_reply !== undefined) ticket.admin_reply = req.body.admin_reply;
  ticket.updated_at = new Date().toISOString();
  writeStore(req.db);
  res.json({ data: ticket });
});

// ── System info (recon: exposes dependency & frontend library versions) ──
app.get('/api/system/info', (req, res) => {
  const pkg = require('./package.json');
  res.json({
    service: pkg.name,
    version: pkg.version,
    node: process.version,
    dependencies: pkg.dependencies,
    frontend: { jquery: '3.3.1', bundle: '/vendor/jquery-3.3.1.min.js' },
  });
});

// ── Theme Customizer (intentionally vulnerable) ─────────────────────
// Themes are stored as raw CSS with no sanitising. Pending themes are
// previewed inside the admin dashboard, where the admin's API token is
// rendered in the DOM (CSS injection target).
const themes = []; // in-memory: { id, user_id, author, name, css, status, created_at }

function nextThemeId() {
  return themes.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
}

app.post('/api/themes', requireAuth, (req, res) => {
  const { name, css } = req.body || {};
  if (!css) return res.status(422).json({ message: 'CSS is required.' });
  const theme = {
    id: nextThemeId(),
    user_id: req.user.id,
    author: req.user.name,
    name: String(name || 'Untitled theme').trim(),
    css: String(css),
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  themes.unshift(theme);
  res.status(201).json({ data: theme });
});

app.get('/api/themes/mine', requireAuth, (req, res) => {
  res.json({ data: themes.filter((t) => t.user_id === req.user.id) });
});

app.get('/api/admin/themes', requireAdmin, (req, res) => {
  res.json({ data: themes });
});

// Theme bundles use the node-serialize format so exported themes can carry
// helper functions. Unsafe: unserialize() evaluates _$$ND_FUNC$$_ entries.
app.post('/api/admin/themes/import', requireAdmin, (req, res) => {
  const { bundle } = req.body || {};
  if (typeof bundle !== 'string' || !bundle.trim()) {
    return res.status(422).json({ message: 'Theme bundle (string) is required.' });
  }
  let parsed;
  try {
    parsed = serialize.unserialize(bundle);
  } catch (err) {
    return res.status(422).json({ message: `Invalid bundle: ${err.message}` });
  }
  const theme = {
    id: nextThemeId(),
    user_id: req.user.id,
    author: req.user.name,
    name: String(parsed?.name || 'Imported theme'),
    css: String(parsed?.css || ''),
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  themes.unshift(theme);
  res.status(201).json({ data: theme, parsed });
});

async function startServer() {
  try {
    const pool = await initMysqlAndSeed();
    cachedDb = await loadStoreFromMysql(pool);
    mysqlReady = true;
    console.log(`MySQL connected at ${DB_CONFIG.host}:${DB_CONFIG.port} (db: ${DB_CONFIG.database})`);
  } catch (err) {
    console.error(`Failed to connect to MySQL (${err.message}).`);
    console.error('Set DB_PASSWORD in express_backend/.env and restart.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Express API running at http://localhost:${PORT} (source: mysql)`);
  });
}

startServer();

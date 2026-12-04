const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// Load simple .env file if present (no extra dependency required)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim();
    if (!(k in process.env)) {
      process.env[k] = v;
    }
  }
}

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'seven_store',
};

const SCHEMA_PATH = path.resolve(__dirname, '..', 'database', 'schema.sql');
const SEED_PATH = path.resolve(__dirname, '..', 'database', 'fakedata.sql');

let pool = null;

async function initMysqlAndSeed() {
  // 1. Connect without database first to ensure database exists
  const adminConn = await mysql.createConnection({
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
    multipleStatements: true,
  });

  await adminConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await adminConn.end();

  // 2. Create pool for seven_store
  pool = mysql.createPool({
    ...DB_CONFIG,
    waitForConnections: true,
    connectionLimit: 10,
    multipleStatements: true,
  });

  // 3. Create tables if they do not exist
  const [tables] = await pool.query('SHOW TABLES');
  if (tables.length === 0 && fs.existsSync(SCHEMA_PATH)) {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8')
      .replace(/CREATE DATABASE[\s\S]*?;/i, '')
      .replace(/USE\s+\w+\s*;/i, '');
    await pool.query(schemaSql);
    console.log('MySQL schema initialized from database/schema.sql');
  }

  // 4. Seed from database/fakedata.sql if categories table is empty
  const [catCountRows] = await pool.query('SELECT COUNT(*) AS cnt FROM categories');
  if (catCountRows[0].cnt === 0 && fs.existsSync(SEED_PATH)) {
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8')
      .replace(/USE\s+\w+\s*;/i, '');
    await pool.query(seedSql);
    console.log('MySQL seeded from database/fakedata.sql');
  }

  return pool;
}

async function seedDatabase(dbPool, seed) {
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    for (const c of seed.categories || []) {
      await conn.query(
        'INSERT INTO categories (id, name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [c.id, c.name, c.slug, c.description || null, c.sort_order || 0, c.is_active !== false]
      );
    }

    for (const p of seed.products || []) {
      await conn.query(
        'INSERT INTO products (id, category_id, name, slug, base_price, compare_price, short_description, description, primary_image, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          p.id,
          p.category_id || null,
          p.name,
          p.slug,
          p.base_price || 0,
          p.compare_price ?? null,
          p.short_description || null,
          p.description || null,
          p.primary_image || '/product.jpg',
          p.is_active !== false,
        ]
      );
      for (const v of p.variants || []) {
        await conn.query(
          'INSERT INTO product_variants (id, product_id, sku, price, stock, attributes) VALUES (?, ?, ?, ?, ?, ?)',
          [v.id, p.id, v.sku, v.price, v.stock || 0, JSON.stringify(v.attributes || {})]
        );
      }
      for (const img of p.images || []) {
        await conn.query(
          'INSERT INTO product_images (product_id, url, is_primary) VALUES (?, ?, ?)',
          [p.id, img.url, Boolean(img.is_primary)]
        );
      }
    }

    for (const u of seed.users || []) {
      const role = Array.isArray(u.roles) && u.roles.includes('admin') ? 'admin' : 'customer';
      await conn.query(
        'INSERT INTO users (id, name, email, password_hash, phone, role, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [u.id, u.name, u.email, u.password, u.phone || '', role, u.is_active !== false]
      );
      for (const a of u.addresses || []) {
        await conn.query(
          'INSERT INTO user_addresses (id, user_id, label, first_name, last_name, phone, line1, city, postal_code, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [a.id, u.id, a.label || 'Home', a.first_name || '', a.last_name || '', a.phone || '', a.line1 || '', a.city || '', a.postal_code || '', a.country || 'US', Boolean(a.is_default)]
        );
      }
    }

    for (const o of seed.orders || []) {
      const addr = o.shippingAddress || {};
      await conn.query(
        'INSERT INTO orders (id, order_number, user_id, email, shipping_first_name, shipping_last_name, shipping_address_line1, shipping_city, shipping_postal_code, shipping_country, payment_method, payment_status, status, grand_total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          o.id,
          o.order_number,
          o.user_id || null,
          o.email,
          o.shipping_first_name || '',
          o.shipping_last_name || '',
          addr.address_line1 || '',
          addr.city || '',
          addr.postal_code || '',
          addr.country || 'US',
          o.payment_method || 'card',
          o.payment_status || 'paid',
          o.status || 'pending',
          o.grand_total || 0,
          o.created_at ? new Date(o.created_at) : new Date(),
        ]
      );
      for (const it of o.items || []) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, variant_id, product_name_snapshot, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [o.id, it.product_id || null, it.variant_id || null, it.product_name_snapshot, it.quantity || 1, it.unit_price || 0, it.line_total || 0]
        );
      }
    }

    for (const t of seed.support_tickets || []) {
      await conn.query(
        'INSERT INTO support_tickets (id, ticket_number, user_id, user_name, email, subject, category, priority, status, message, admin_reply, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          t.id,
          t.ticket_number,
          t.user_id || null,
          t.user_name,
          t.email,
          t.subject,
          t.category || 'General',
          t.priority || 'medium',
          t.status || 'open',
          t.message,
          t.admin_reply || '',
          t.created_at ? new Date(t.created_at) : new Date(),
        ]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function loadStoreFromMysql(dbPool) {
  const [categories] = await dbPool.query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
  const [products] = await dbPool.query('SELECT * FROM products ORDER BY id ASC');
  const [variants] = await dbPool.query('SELECT * FROM product_variants ORDER BY id ASC');
  const [images] = await dbPool.query('SELECT * FROM product_images ORDER BY id ASC');
  const [users] = await dbPool.query('SELECT * FROM users ORDER BY id ASC');
  const [addresses] = await dbPool.query('SELECT * FROM user_addresses ORDER BY id ASC');
  const [orders] = await dbPool.query('SELECT * FROM orders ORDER BY created_at DESC, id DESC');
  const [orderItems] = await dbPool.query('SELECT * FROM order_items ORDER BY id ASC');
  const [tickets] = await dbPool.query('SELECT * FROM support_tickets ORDER BY created_at DESC, id DESC');

  const variantsByProd = new Map();
  for (const v of variants) {
    const attrs = typeof v.attributes === 'string' ? JSON.parse(v.attributes || '{}') : (v.attributes || {});
    const list = variantsByProd.get(v.product_id) || [];
    list.push({ id: v.id, sku: v.sku, price: Number(v.price), stock: v.stock, attributes: attrs });
    variantsByProd.set(v.product_id, list);
  }

  const imagesByProd = new Map();
  for (const im of images) {
    const list = imagesByProd.get(im.product_id) || [];
    list.push({ url: im.url, is_primary: Boolean(im.is_primary) });
    imagesByProd.set(im.product_id, list);
  }

  const hydratedProducts = products.map((p) => ({
    ...p,
    base_price: Number(p.base_price),
    compare_price: p.compare_price !== null ? Number(p.compare_price) : null,
    is_active: Boolean(p.is_active),
    variants: variantsByProd.get(p.id) || [],
    images: imagesByProd.get(p.id) || [{ url: p.primary_image || '/product.jpg', is_primary: true }],
  }));

  const addrByUser = new Map();
  for (const a of addresses) {
    const list = addrByUser.get(a.user_id) || [];
    list.push({ ...a, is_default: Boolean(a.is_default) });
    addrByUser.set(a.user_id, list);
  }

  const hydratedUsers = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    password: u.password_hash,
    phone: u.phone || '',
    roles: [u.role || 'customer'],
    is_active: Boolean(u.is_active),
    created_at: u.created_at,
    addresses: addrByUser.get(u.id) || [],
  }));

  const itemsByOrder = new Map();
  for (const it of orderItems) {
    const list = itemsByOrder.get(it.order_id) || [];
    list.push({
      product_id: it.product_id,
      variant_id: it.variant_id,
      product_name_snapshot: it.product_name_snapshot,
      quantity: it.quantity,
      unit_price: Number(it.unit_price),
      line_total: Number(it.line_total),
    });
    itemsByOrder.set(it.order_id, list);
  }

  const hydratedOrders = orders.map((o) => ({
    id: o.id,
    order_number: o.order_number,
    user_id: o.user_id,
    email: o.email,
    shipping_first_name: o.shipping_first_name,
    shipping_last_name: o.shipping_last_name,
    shippingAddress: {
      address_line1: o.shipping_address_line1,
      city: o.shipping_city,
      postal_code: o.shipping_postal_code,
      country: o.shipping_country,
    },
    payment_method: o.payment_method,
    payment_status: o.payment_status,
    status: o.status,
    grand_total: Number(o.grand_total),
    created_at: o.created_at,
    items: itemsByOrder.get(o.id) || [],
  }));

  return {
    categories: categories.map((c) => ({ ...c, is_active: Boolean(c.is_active) })),
    products: hydratedProducts,
    users: hydratedUsers,
    orders: hydratedOrders,
    support_tickets: tickets,
  };
}

async function syncStoreToMysql(dbPool, db) {
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE order_items');
    await conn.query('TRUNCATE TABLE orders');
    await conn.query('TRUNCATE TABLE support_tickets');
    await conn.query('TRUNCATE TABLE user_addresses');
    await conn.query('TRUNCATE TABLE users');
    await conn.query('TRUNCATE TABLE product_images');
    await conn.query('TRUNCATE TABLE product_variants');
    await conn.query('TRUNCATE TABLE products');
    await conn.query('TRUNCATE TABLE categories');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    conn.release();
    throw err;
  }
  conn.release();
  await seedDatabase(dbPool, db);
}

function getPool() {
  return pool;
}

module.exports = {
  DB_CONFIG,
  initMysqlAndSeed,
  loadStoreFromMysql,
  syncStoreToMysql,
  getPool,
};

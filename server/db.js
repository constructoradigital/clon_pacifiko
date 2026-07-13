require('dotenv').config({ quiet: true });

if (process.env.USE_FILE_DB === 'true') {
  module.exports = require('./file-db');
  return;
}

const { Pool } = require('pg');
const { products: seedProducts } = require('./data');

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const pool = new Pool({
  connectionString,
  host: connectionString ? undefined : process.env.PGHOST || '127.0.0.1',
  port: connectionString ? undefined : Number(process.env.PGPORT || 5432),
  database: connectionString ? undefined : process.env.PGDATABASE || 'el_polvorin',
  user: connectionString ? undefined : process.env.PGUSER || 'postgres',
  password: connectionString ? undefined : process.env.PGPASSWORD || 'postgres',
  ssl: process.env.PGSSL === 'true' || process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function query(text, params) {
  return pool.query(text, params);
}

async function initializeDatabase(defaultUsers) {
  await query(`
    create table if not exists users (
      id text primary key,
      email text unique not null,
      name text not null,
      password_hash text not null,
      role text not null check (role in ('administrador', 'cajero', 'cliente')),
      phone text,
      address text,
      created_at timestamptz not null default now()
    );

    create table if not exists sessions (
      token text primary key,
      user_id text not null references users(id) on delete cascade,
      created_at timestamptz not null default now()
    );

    create table if not exists products (
      id text primary key,
      section text not null,
      category text not null,
      name text not null,
      cost numeric(12, 2) not null default 0,
      price numeric(12, 2) not null,
      old_price numeric(12, 2),
      stock integer not null default 0,
      rating integer not null default 4,
      badge text,
      image text not null,
      created_by text references users(id) on delete set null,
      created_at timestamptz not null default now()
    );

    create table if not exists carts (
      cart_id text primary key,
      items jsonb not null default '[]'::jsonb,
      updated_at timestamptz not null default now()
    );

    create table if not exists orders (
      id text primary key,
      user_id text references users(id) on delete set null,
      cart_id text,
      channel text not null check (channel in ('ecommerce', 'pos')),
      customer jsonb not null default '{}'::jsonb,
      cashier jsonb,
      items jsonb not null default '[]'::jsonb,
      status text not null,
      total numeric(12, 2) not null,
      total_label text not null,
      created_at timestamptz not null default now()
    );

    create table if not exists saved_searches (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      query text not null,
      created_at timestamptz not null default now()
    );

    create table if not exists custom_orders (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      title text not null,
      details text not null,
      budget numeric(12, 2),
      status text not null default 'recibido',
      created_at timestamptz not null default now()
    );

    alter table users drop constraint if exists users_role_check;
    alter table users add constraint users_role_check check (role in ('administrador', 'cajero', 'cliente'));
    alter table users add column if not exists phone text;
    alter table users add column if not exists address text;
    alter table products add column if not exists cost numeric(12, 2) not null default 0;
    alter table orders add column if not exists user_id text references users(id) on delete set null;

    create index if not exists idx_products_category on products(category);
    create index if not exists idx_products_section on products(section);
    create index if not exists idx_orders_cart_id on orders(cart_id);
    create index if not exists idx_orders_channel on orders(channel);
    create index if not exists idx_orders_user_id on orders(user_id);
    create index if not exists idx_saved_searches_user_id on saved_searches(user_id);
    create index if not exists idx_custom_orders_user_id on custom_orders(user_id);
  `);

  for (const user of defaultUsers) {
    await query(
      `insert into users (id, email, name, password_hash, role)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do update set
         email = excluded.email,
         name = excluded.name,
         password_hash = excluded.password_hash,
         role = excluded.role`,
      [user.id, user.email, user.name, user.passwordHash, user.role],
    );
  }

  for (const product of seedProducts) {
    await query(
      `insert into products (id, section, category, name, cost, price, old_price, stock, rating, badge, image)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do nothing`,
      [
        product.id,
        product.section,
        product.category,
        product.name,
        product.cost || 0,
        product.price,
        product.oldPrice,
        product.stock,
        product.rating,
        product.badge,
        product.image,
      ],
    );
  }
}

function mapProduct(row) {
  return row && {
    badge: row.badge,
    category: row.category,
    createdAt: row.created_at,
    createdBy: row.created_by,
    cost: Number(row.cost || 0),
    id: row.id,
    image: row.image,
    name: row.name,
    oldPrice: row.old_price === null ? null : Number(row.old_price),
    price: Number(row.price),
    rating: Number(row.rating),
    section: row.section,
    stock: Number(row.stock),
  };
}

function mapUser(row) {
  return row && {
    address: row.address || '',
    email: row.email,
    id: row.id,
    name: row.name,
    passwordHash: row.password_hash,
    phone: row.phone || '',
    role: row.role,
  };
}

async function createUser(user) {
  const result = await query(
    `insert into users (id, email, name, password_hash, role, phone, address)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning *`,
    [user.id, user.email, user.name, user.passwordHash, user.role, user.phone || '', user.address || ''],
  );
  return mapUser(result.rows[0]);
}

async function updateUserProfile(userId, profile) {
  const result = await query(
    `update users
     set name = coalesce($2, name), phone = coalesce($3, phone), address = coalesce($4, address)
     where id = $1
     returning *`,
    [userId, profile.name || null, profile.phone || null, profile.address || null],
  );
  return mapUser(result.rows[0]);
}

async function findUserByEmail(email) {
  const result = await query('select * from users where lower(email) = lower($1) limit 1', [email]);
  return mapUser(result.rows[0]);
}

async function findUserById(id) {
  const result = await query('select * from users where id = $1 limit 1', [id]);
  return mapUser(result.rows[0]);
}

async function createSession(token, userId) {
  await query('insert into sessions (token, user_id) values ($1, $2)', [token, userId]);
}

async function deleteSession(token) {
  await query('delete from sessions where token = $1', [token]);
}

async function findSession(token) {
  const result = await query('select * from sessions where token = $1 limit 1', [token]);
  return result.rows[0] || null;
}

async function listProducts() {
  const result = await query('select * from products order by created_at desc, name asc');
  return result.rows.map(mapProduct);
}

async function findProduct(productId, client = pool) {
  const result = await client.query('select * from products where id = $1 limit 1', [productId]);
  return mapProduct(result.rows[0]);
}

async function createProduct(product) {
  const result = await query(
    `insert into products (id, section, category, name, cost, price, old_price, stock, rating, badge, image, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     returning *`,
    [
      product.id,
      product.section,
      product.category,
      product.name,
      product.cost || 0,
      product.price,
      product.oldPrice,
      product.stock,
      product.rating,
      product.badge,
      product.image,
      product.createdBy,
    ],
  );
  return mapProduct(result.rows[0]);
}

async function deleteProduct(productId) {
  await query('delete from products where id = $1', [productId]);
}

async function readCart(cartId) {
  const result = await query('select items from carts where cart_id = $1 limit 1', [cartId]);
  return { items: result.rows[0]?.items || [] };
}

async function saveCart(cartId, cart) {
  await query(
    `insert into carts (cart_id, items, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (cart_id) do update set items = excluded.items, updated_at = now()`,
    [cartId, JSON.stringify(cart.items || [])],
  );
}

async function listOrders({ cartId, includeAll, userId }) {
  let result;
  if (includeAll) {
    result = await query('select * from orders order by created_at desc');
  } else if (userId) {
    result = await query(
      "select * from orders where user_id = $1 or (cart_id = $2 and channel <> 'pos') order by created_at desc",
      [userId, cartId],
    );
  } else {
    result = await query("select * from orders where cart_id = $1 and channel <> 'pos' order by created_at desc", [cartId]);
  }
  return result.rows.map(mapOrder);
}

async function listPosSales() {
  const result = await query("select * from orders where channel = 'pos' order by created_at desc");
  return result.rows.map(mapOrder);
}

function mapOrder(row) {
  return {
    cashier: row.cashier,
    cartId: row.cart_id,
    channel: row.channel,
    createdAt: row.created_at,
    customer: row.customer,
    id: row.id,
    items: row.items,
    status: row.status,
    total: Number(row.total),
    totalLabel: row.total_label,
    userId: row.user_id,
  };
}

async function createOrder(order) {
  await query(
    `insert into orders (id, user_id, cart_id, channel, customer, cashier, items, status, total, total_label, created_at)
     values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8, $9, $10, $11)`,
    [
      order.id,
      order.userId || null,
      order.cartId || null,
      order.channel,
      JSON.stringify(order.customer || {}),
      order.cashier ? JSON.stringify(order.cashier) : null,
      JSON.stringify(order.items || []),
      order.status,
      order.total,
      order.totalLabel,
      order.createdAt,
    ],
  );
}

async function listSavedSearches(userId) {
  const result = await query('select * from saved_searches where user_id = $1 order by created_at desc', [userId]);
  return result.rows.map((row) => ({
    createdAt: row.created_at,
    id: row.id,
    query: row.query,
    userId: row.user_id,
  }));
}

async function createSavedSearch(search) {
  const result = await query(
    `insert into saved_searches (id, user_id, query)
     values ($1, $2, $3)
     returning *`,
    [search.id, search.userId, search.query],
  );
  return {
    createdAt: result.rows[0].created_at,
    id: result.rows[0].id,
    query: result.rows[0].query,
    userId: result.rows[0].user_id,
  };
}

async function deleteSavedSearch(userId, searchId) {
  await query('delete from saved_searches where user_id = $1 and id = $2', [userId, searchId]);
}

async function listCustomOrders(userId) {
  const result = await query('select * from custom_orders where user_id = $1 order by created_at desc', [userId]);
  return result.rows.map(mapCustomOrder);
}

function mapCustomOrder(row) {
  return {
    budget: row.budget === null ? null : Number(row.budget),
    createdAt: row.created_at,
    details: row.details,
    id: row.id,
    status: row.status,
    title: row.title,
    userId: row.user_id,
  };
}

async function createCustomOrder(order) {
  const result = await query(
    `insert into custom_orders (id, user_id, title, details, budget, status)
     values ($1, $2, $3, $4, $5, $6)
     returning *`,
    [order.id, order.userId, order.title, order.details, order.budget || null, order.status || 'recibido'],
  );
  return mapCustomOrder(result.rows[0]);
}

async function decrementInventory(items, buildLineItem) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const saleItems = [];

    for (const item of items) {
      const result = await client.query('select * from products where id = $1 for update', [item.productId]);
      const product = mapProduct(result.rows[0]);
      if (!product) {
        const error = new Error('Producto no encontrado');
        error.status = 404;
        throw error;
      }

      const quantity = Math.max(1, Number(item.quantity) || 1);
      if (product.stock < quantity) {
        const error = new Error(`Inventario insuficiente para ${product.name}`);
        error.status = 409;
        throw error;
      }

      const nextStock = product.stock - quantity;
      await client.query('update products set stock = $1 where id = $2', [nextStock, product.id]);
      saleItems.push(buildLineItem({ ...product, stock: nextStock }, quantity));
    }

    await client.query('commit');
    return saleItems;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  createOrder,
  createProduct,
  createSession,
  createCustomOrder,
  createSavedSearch,
  createUser,
  deleteProduct,
  decrementInventory,
  deleteSession,
  deleteSavedSearch,
  findProduct,
  findSession,
  findUserByEmail,
  findUserById,
  initializeDatabase,
  listCustomOrders,
  listOrders,
  listPosSales,
  listProducts,
  listSavedSearches,
  readCart,
  saveCart,
  updateUserProfile,
};

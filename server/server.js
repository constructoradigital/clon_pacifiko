const crypto = require('crypto');
const http = require('http');
const { URL } = require('url');
const db = require('./db');
const { categories, categoryTiles, heroSlides, promos, sections } = require('./data');

const PORT = Number(process.env.API_PORT || 4000);

const money = new Intl.NumberFormat('es-GT', {
  currency: 'GTQ',
  minimumFractionDigits: 2,
  style: 'currency',
});

const defaultUsers = [
  {
    id: 'admin',
    email: 'admin@elpolvorin.local',
    name: 'Administrador',
    passwordHash: hashPassword('admin123'),
    role: 'administrador',
  },
  {
    id: 'cajero',
    email: 'cajero@elpolvorin.local',
    name: 'Cajero',
    passwordHash: hashPassword('cajero123'),
    role: 'cajero',
  },
  {
    id: 'cliente-demo',
    email: 'cliente@elpolvorin.local',
    name: 'Cliente Demo',
    passwordHash: hashPassword('cliente123'),
    role: 'cliente',
  },
];

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function slugify(value) {
  const slug = normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || crypto.randomUUID();
}

function formatMoney(value) {
  return money.format(Number(value) || 0).replace('GTQ', 'Q');
}

function formatProduct(product) {
  const price = Number(product.price) || 0;
  const cost = Number(product.cost) || 0;
  const margin = price - cost;
  const marginPercent = price > 0 ? (margin / price) * 100 : 0;
  return {
    ...product,
    cost,
    costLabel: formatMoney(cost),
    margin,
    marginLabel: formatMoney(margin),
    marginPercent,
    marginPercentLabel: `${marginPercent.toFixed(1)}%`,
    priceLabel: formatMoney(price),
    oldPriceLabel: product.oldPrice ? formatMoney(product.oldPrice) : '',
  };
}

const adminEntities = ['brands', 'categories', 'customers', 'ecommerceSections', 'permissions', 'stores', 'subcategories', 'suppliers', 'users'];

function publicUser(user) {
  return {
    address: user.address || '',
    email: user.email,
    id: user.id,
    name: user.name,
    phone: user.phone || '',
    role: user.role,
  };
}

async function parseBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('JSON invalido');
    error.status = 400;
    throw error;
  }
}

function send(res, status, payload, headers = {}) {
  res.writeHead(status, {
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Cart-Id',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  });
  res.end(JSON.stringify(payload));
}

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : '';
}

async function getAuthUser(req) {
  const token = getBearerToken(req);
  if (!token) return null;

  const session = await db.findSession(token);
  if (!session) return null;

  return db.findUserById(session.user_id);
}

async function requireAuth(req, roles = []) {
  const user = await getAuthUser(req);
  if (!user) {
    const error = new Error('Debes iniciar sesion');
    error.status = 401;
    throw error;
  }

  if (roles.length && !roles.includes(user.role)) {
    const error = new Error('No tienes permisos para esta accion');
    error.status = 403;
    throw error;
  }

  return user;
}

async function getAllProducts() {
  return db.listProducts();
}

async function getProduct(productId) {
  return db.findProduct(productId);
}

async function saveCustomProduct(body, user) {
  const name = String(body.name || '').trim();
  const cost = Number(body.cost || 0);
  const price = Number(body.price);
  const stock = Number(body.stock);

  if (!name || !Number.isFinite(cost) || cost < 0 || !Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
    const error = new Error('Nombre, costo, precio e inventario son requeridos');
    error.status = 400;
    throw error;
  }

  const allProducts = await getAllProducts();
  const baseId = slugify(name);
  const id = allProducts.some((product) => product.id === baseId) ? `${baseId}-${Date.now().toString(36)}` : baseId;
  const category = await resolveEntityLabel('categories', body.categoryId, body.category || body.section || 'Equipo tactico');
  const subcategory = await resolveEntityLabel('subcategories', body.subcategoryId, body.subcategory || 'General');
  const brand = await resolveEntityLabel('brands', body.brandId, body.brand || 'El Polvorin');
  const store = await resolveEntityLabel('stores', body.storeId, body.store || 'Tienda central');
  const section = await resolveEntityLabel('ecommerceSections', body.sectionId, body.section || category.name || 'Equipo tactico');
  const product = {
    id,
    brand: brand.name,
    brandId: brand.id,
    badge: body.badge || 'POS',
    category: category.name,
    categoryId: category.id,
    cost,
    createdAt: new Date().toISOString(),
    createdBy: user.id,
    image: body.image || 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=500&q=80',
    name,
    oldPrice: body.oldPrice ? Number(body.oldPrice) : null,
    price,
    rating: Number(body.rating) || 4,
    section: section.name,
    sectionId: section.id,
    store: store.name,
    storeId: store.id,
    subcategory: subcategory.name,
    subcategoryId: subcategory.id,
    stock,
  };

  return db.createProduct(product);
}

async function updateCustomProduct(productId, body) {
  const updates = {};
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.cost !== undefined) updates.cost = Number(body.cost || 0);
  if (body.price !== undefined) updates.price = Number(body.price);
  if (body.oldPrice !== undefined) updates.oldPrice = body.oldPrice ? Number(body.oldPrice) : null;
  if (body.stock !== undefined) updates.stock = Number(body.stock);
  if (body.badge !== undefined) updates.badge = body.badge || '';
  if (body.image !== undefined) updates.image = body.image || 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=500&q=80';
  if (body.sectionId !== undefined || body.section !== undefined) {
    const section = await resolveEntityLabel('ecommerceSections', body.sectionId, body.section || 'Equipo tactico');
    updates.section = section.name;
    updates.sectionId = section.id;
  }
  if (body.rating !== undefined) updates.rating = Number(body.rating) || 4;
  if (body.categoryId !== undefined || body.category !== undefined) {
    const category = await resolveEntityLabel('categories', body.categoryId, body.category || body.section);
    updates.category = category.name;
    updates.categoryId = category.id;
  }
  if (body.subcategoryId !== undefined || body.subcategory !== undefined) {
    const subcategory = await resolveEntityLabel('subcategories', body.subcategoryId, body.subcategory || 'General');
    updates.subcategory = subcategory.name;
    updates.subcategoryId = subcategory.id;
  }
  if (body.brandId !== undefined || body.brand !== undefined) {
    const brand = await resolveEntityLabel('brands', body.brandId, body.brand);
    updates.brand = brand.name;
    updates.brandId = brand.id;
  }
  if (body.storeId !== undefined || body.store !== undefined) {
    const store = await resolveEntityLabel('stores', body.storeId, body.store);
    updates.store = store.name;
    updates.storeId = store.id;
  }

  if (!updates.name || !Number.isFinite(updates.cost) || updates.cost < 0 || !Number.isFinite(updates.price) || updates.price <= 0 || !Number.isFinite(updates.stock) || updates.stock < 0) {
    const error = new Error('Nombre, costo, precio e inventario son requeridos');
    error.status = 400;
    throw error;
  }

  return db.updateProduct(productId, updates);
}

async function resolveEntityLabel(entity, id, fallbackName) {
  const items = typeof db.listEntity === 'function' ? await db.listEntity(entity) : [];
  const found = items.find((item) => item.id === id || item.name === fallbackName);
  if (found) return { id: found.id, name: found.name };
  const name = fallbackName || id || '';
  return { id: id || slugify(name), name };
}

async function getAdminCatalog() {
  const catalog = {};
  for (const entity of adminEntities) {
    catalog[entity] = typeof db.listEntity === 'function' ? await db.listEntity(entity) : [];
  }
  return catalog;
}

function buildEntityPayload(entity, body) {
  const payload = { ...body };
  if (entity === 'users') {
    payload.role = body.role || 'cliente';
    if (body.password) payload.passwordHash = hashPassword(body.password);
  }
  if (entity === 'ecommerceSections') {
    payload.sortOrder = Number(body.sortOrder || 0);
    payload.status = body.status || 'Activa';
  }
  return payload;
}

async function decrementInventory(items) {
  const saleItems = await db.decrementInventory(items, (product, quantity) => ({
    product: formatProduct(product),
    productId: product.id,
    quantity,
    subtotal: product.price * quantity,
    subtotalLabel: formatMoney(product.price * quantity),
  }));

  const total = saleItems.reduce((sum, item) => sum + item.subtotal, 0);
  return {
    count: saleItems.reduce((sum, item) => sum + item.quantity, 0),
    items: saleItems,
    total,
    totalLabel: formatMoney(total),
  };
}

function getCartId(req) {
  return req.headers['x-cart-id'] || crypto.randomUUID();
}

async function hydrateCart(cart = { items: [] }) {
  const products = await getAllProducts();
  const items = cart.items
    .map((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      if (!product) return null;
      const quantity = Math.max(1, Math.min(Number(item.quantity) || 1, product.stock));
      return {
        product: formatProduct(product),
        productId: product.id,
        quantity,
        subtotal: product.price * quantity,
        subtotalLabel: formatMoney(product.price * quantity),
      };
    })
    .filter(Boolean);

  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    count,
    items,
    total,
    totalLabel: formatMoney(total),
  };
}

async function saveCart(cartId, cart) {
  await db.saveCart(cartId, cart);
}

async function readCart(cartId) {
  return db.readCart(cartId);
}

async function filterProducts(searchParams) {
  const q = normalize(searchParams.get('q'));
  const section = normalize(searchParams.get('section'));
  const category = normalize(searchParams.get('category'));
  const products = await getAllProducts();

  return products
    .filter((product) => !q || normalize(`${product.name} ${product.category} ${product.subcategory || ''} ${product.section}`).includes(q))
    .filter((product) => !section || normalize(product.section) === section)
    .filter((product) => !category || normalize(product.category) === category)
    .map(formatProduct);
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    return send(res, 204, {});
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, { ok: true, service: 'el-polvorin-api' });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    const body = await parseBody(req);
    const user = await db.findUserByEmail(String(body.email || ''));

    if (!user || user.passwordHash !== hashPassword(body.password || '')) {
      return send(res, 401, { message: 'Credenciales incorrectas' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await db.createSession(token, user.id);

    return send(res, 200, { token, user: publicUser(user) });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    const body = await parseBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || password.length < 6) {
      return send(res, 400, { message: 'Nombre, correo y password de 6 caracteres son requeridos' });
    }

    const existing = await db.findUserByEmail(email);
    if (existing) return send(res, 409, { message: 'Ya existe una cuenta con ese correo' });

    const user = await db.createUser({
      address: body.address || '',
      email,
      id: `cliente-${crypto.randomUUID()}`,
      name,
      passwordHash: hashPassword(password),
      phone: body.phone || '',
      role: 'cliente',
    });
    const token = crypto.randomBytes(32).toString('hex');
    await db.createSession(token, user.id);

    return send(res, 201, { token, user: publicUser(user) });
  }

  if (req.method === 'GET' && url.pathname === '/api/auth/me') {
    const user = await getAuthUser(req);
    return send(res, 200, { user: user ? publicUser(user) : null });
  }

  if (url.pathname === '/api/customer/profile') {
    const user = await requireAuth(req, ['cliente']);

    if (req.method === 'GET') {
      return send(res, 200, { user: publicUser(user) });
    }

    if (req.method === 'PATCH') {
      const updated = await db.updateUserProfile(user.id, await parseBody(req));
      return send(res, 200, { user: publicUser(updated) });
    }
  }

  if (url.pathname === '/api/customer/searches') {
    const user = await requireAuth(req, ['cliente']);

    if (req.method === 'GET') {
      return send(res, 200, { searches: await db.listSavedSearches(user.id) });
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      const query = String(body.query || '').trim();
      if (!query) return send(res, 400, { message: 'La busqueda no puede estar vacia' });

      const search = await db.createSavedSearch({
        id: `SRCH-${Date.now().toString(36).toUpperCase()}`,
        query,
        userId: user.id,
      });
      return send(res, 201, { search, searches: await db.listSavedSearches(user.id) });
    }
  }

  const savedSearchMatch = url.pathname.match(/^\/api\/customer\/searches\/([^/]+)$/);
  if (savedSearchMatch && req.method === 'DELETE') {
    const user = await requireAuth(req, ['cliente']);
    await db.deleteSavedSearch(user.id, decodeURIComponent(savedSearchMatch[1]));
    return send(res, 200, { searches: await db.listSavedSearches(user.id) });
  }

  if (url.pathname === '/api/customer/custom-orders') {
    const user = await requireAuth(req, ['cliente']);

    if (req.method === 'GET') {
      return send(res, 200, { customOrders: await db.listCustomOrders(user.id) });
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      const title = String(body.title || '').trim();
      const details = String(body.details || '').trim();
      if (!title || !details) return send(res, 400, { message: 'Titulo y detalle son requeridos' });

      const customOrder = await db.createCustomOrder({
        budget: body.budget ? Number(body.budget) : null,
        details,
        id: `PED-${Date.now().toString(36).toUpperCase()}`,
        title,
        userId: user.id,
      });
      return send(res, 201, { customOrder, customOrders: await db.listCustomOrders(user.id) });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const token = getBearerToken(req);
    await db.deleteSession(token);
    return send(res, 200, { ok: true });
  }

  if (req.method === 'GET' && url.pathname === '/api/home') {
    const formattedProducts = (await getAllProducts()).map(formatProduct);
    const catalog = await getAdminCatalog();
    const dynamicCategories = catalog.categories?.length ? catalog.categories.map((category) => category.name) : categories;
    const dynamicSections = (catalog.ecommerceSections?.length ? catalog.ecommerceSections : sections.map((name, index) => ({
      id: slugify(name),
      name,
      sortOrder: index + 1,
      status: 'Activa',
    })))
      .filter((section) => section.status !== 'Inactiva')
      .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
    return send(res, 200, {
      categories: dynamicCategories,
      categoryTiles,
      heroSlides,
      promos,
      sections: dynamicSections.map((section) => ({
        title: section.name,
        products: formattedProducts.filter((product) => product.sectionId === section.id || product.section === section.name),
      })),
    });
  }

  if (req.method === 'GET' && url.pathname === '/api/categories') {
    const catalog = await getAdminCatalog();
    return send(res, 200, { categories: catalog.categories?.length ? catalog.categories.map((category) => category.name) : categories });
  }

  if (req.method === 'GET' && url.pathname === '/api/products') {
    return send(res, 200, { products: await filterProducts(url.searchParams) });
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/catalog') {
    await requireAuth(req, ['administrador', 'cajero']);
    return send(res, 200, await getAdminCatalog());
  }

  const entityMatch = url.pathname.match(/^\/api\/admin\/(brands|categories|customers|ecommerceSections|permissions|stores|subcategories|suppliers|users)(?:\/([^/]+))?$/);
  if (entityMatch) {
    await requireAuth(req, ['administrador']);
    const entity = entityMatch[1];
    const entityId = entityMatch[2] ? decodeURIComponent(entityMatch[2]) : '';

    if (req.method === 'GET') {
      return send(res, 200, { [entity]: await db.listEntity(entity) });
    }

    if (req.method === 'POST' || req.method === 'PATCH') {
      const body = await parseBody(req);
      const items = await db.saveEntity(entity, buildEntityPayload(entity, { ...body, id: entityId || body.id }));
      return send(res, req.method === 'POST' ? 201 : 200, { [entity]: items, catalog: await getAdminCatalog() });
    }

    if (req.method === 'DELETE') {
      const items = await db.deleteEntity(entity, entityId);
      return send(res, 200, { [entity]: items, catalog: await getAdminCatalog() });
    }
  }

  if (url.pathname === '/api/admin/products') {
    const user = await requireAuth(req, ['administrador', 'cajero']);

    if (req.method === 'GET') {
      return send(res, 200, { products: (await getAllProducts()).map(formatProduct) });
    }

    if (req.method === 'POST') {
      const product = await saveCustomProduct(await parseBody(req), user);
      return send(res, 201, { product: formatProduct(product), products: (await getAllProducts()).map(formatProduct) });
    }
  }

  const adminProductMatch = url.pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
  if (adminProductMatch) {
    await requireAuth(req, ['administrador']);
    if (req.method === 'PATCH') {
      const product = await updateCustomProduct(decodeURIComponent(adminProductMatch[1]), await parseBody(req));
      if (!product) return send(res, 404, { message: 'Producto no encontrado' });
      return send(res, 200, { product: formatProduct(product), products: (await getAllProducts()).map(formatProduct) });
    }
    if (req.method === 'DELETE') {
      await db.deleteProduct(decodeURIComponent(adminProductMatch[1]));
      return send(res, 200, { products: (await getAllProducts()).map(formatProduct) });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/orders') {
    const cartId = getCartId(req);
    const user = await getAuthUser(req);
    const isStaff = user && ['administrador', 'cajero'].includes(user.role);
    const orders = await db.listOrders({ cartId, includeAll: Boolean(isStaff), userId: user?.role === 'cliente' ? user.id : null });
    return send(res, 200, { orders, cartId }, { 'X-Cart-Id': cartId });
  }

  if (url.pathname === '/api/cart') {
    const cartId = getCartId(req);

    if (req.method === 'GET') {
      return send(res, 200, { cart: await hydrateCart(await readCart(cartId)), cartId }, { 'X-Cart-Id': cartId });
    }

    if (req.method === 'DELETE') {
      await saveCart(cartId, { items: [] });
      return send(res, 200, { cart: await hydrateCart({ items: [] }), cartId }, { 'X-Cart-Id': cartId });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/cart/items') {
    const cartId = getCartId(req);
    const body = await parseBody(req);
    const product = await getProduct(body.productId);

    if (!product) return send(res, 404, { message: 'Producto no encontrado' });
    if (product.stock <= 0) return send(res, 409, { message: 'Producto sin inventario' });

    const cart = await readCart(cartId);
    const items = [...cart.items];
    const existing = items.find((item) => item.productId === product.id);
    const requested = Math.max(1, Number(body.quantity) || 1);

    if (existing) {
      existing.quantity = Math.min(existing.quantity + requested, product.stock);
    } else {
      items.push({ productId: product.id, quantity: Math.min(requested, product.stock) });
    }

    await saveCart(cartId, { items });
    return send(res, 200, { cart: await hydrateCart({ items }), cartId }, { 'X-Cart-Id': cartId });
  }

  const itemMatch = url.pathname.match(/^\/api\/cart\/items\/([^/]+)$/);
  if (itemMatch) {
    const cartId = getCartId(req);
    const productId = decodeURIComponent(itemMatch[1]);
    const cart = await readCart(cartId);
    let items = [...cart.items];

    if (req.method === 'PATCH') {
      const product = await getProduct(productId);
      if (!product) return send(res, 404, { message: 'Producto no encontrado' });
      const body = await parseBody(req);
      const quantity = Math.max(1, Math.min(Number(body.quantity) || 1, product.stock));
      items = items.map((item) => (item.productId === productId ? { ...item, quantity } : item));
      await saveCart(cartId, { items });
      return send(res, 200, { cart: await hydrateCart({ items }), cartId }, { 'X-Cart-Id': cartId });
    }

    if (req.method === 'DELETE') {
      items = items.filter((item) => item.productId !== productId);
      await saveCart(cartId, { items });
      return send(res, 200, { cart: await hydrateCart({ items }), cartId }, { 'X-Cart-Id': cartId });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/checkout') {
    const cartId = getCartId(req);
    const body = await parseBody(req);
    const user = await getAuthUser(req);
    const cart = await hydrateCart(await readCart(cartId));

    if (!cart.items.length) return send(res, 400, { message: 'El carrito esta vacio' });
    const customer = {
      address: body.address || user?.address || '',
      email: body.email || user?.email || '',
      name: body.name || user?.name || '',
      phone: body.phone || user?.phone || '',
    };

    if (!customer.name || !customer.email || !customer.address) {
      return send(res, 400, { message: 'Nombre, email y direccion son requeridos' });
    }

    await decrementInventory(cart.items);
    const order = {
      id: `PK-${Date.now().toString(36).toUpperCase()}`,
      cartId,
      channel: 'ecommerce',
      customer,
      items: cart.items,
      status: 'recibida',
      total: cart.total,
      totalLabel: cart.totalLabel,
      createdAt: new Date().toISOString(),
      userId: user?.role === 'cliente' ? user.id : null,
    };

    await db.createOrder(order);
    await saveCart(cartId, { items: [] });
    return send(res, 201, { cart: await hydrateCart({ items: [] }), order, cartId }, { 'X-Cart-Id': cartId });
  }

  if (url.pathname === '/api/pos/sales') {
    const user = await requireAuth(req, ['administrador', 'cajero']);

    if (req.method === 'GET') {
      return send(res, 200, { sales: await db.listPosSales() });
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      if (!Array.isArray(body.items) || !body.items.length) {
        return send(res, 400, { message: 'Agrega productos a la venta' });
      }

      const saleCart = await decrementInventory(body.items);
      const sale = {
        id: `POS-${Date.now().toString(36).toUpperCase()}`,
        cashier: publicUser(user),
        channel: 'pos',
        customer: {
          name: body.customerName || 'Cliente tienda',
          paymentMethod: body.paymentMethod || 'Efectivo',
        },
        items: saleCart.items,
        status: 'pagada',
        total: saleCart.total,
        totalLabel: saleCart.totalLabel,
        createdAt: new Date().toISOString(),
      };

      await db.createOrder(sale);
      return send(res, 201, { sale, products: (await getAllProducts()).map(formatProduct) });
    }
  }

  return send(res, 404, { message: 'Ruta no encontrada' });
}

const server = http.createServer((req, res) => {
  handleApi(req, res).catch((error) => {
    send(res, error.status || 500, { message: error.message || 'Error interno' });
  });
});

db.initializeDatabase(defaultUsers)
  .then(() => {
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`El Polvorin API listening on http://127.0.0.1:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('No se pudo inicializar PostgreSQL.');
    console.error(error.message);
    process.exit(1);
  });

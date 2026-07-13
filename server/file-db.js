const fs = require('fs/promises');
const path = require('path');
const { products: seedProducts, sections: seedSections } = require('./data');

const storageDir = path.join(__dirname, 'storage');
const storageFile = path.join(storageDir, 'local-db.json');

const emptyState = {
  brands: [],
  carts: {},
  categories: [],
  customers: [],
  customOrders: [],
  ecommerceSections: [],
  orders: [],
  permissions: [],
  products: [],
  savedSearches: [],
  sessions: [],
  stores: [],
  subcategories: [],
  suppliers: [],
  users: [],
};

const defaultRecords = {
  brands: [
    { id: 'el-polvorin', name: 'El Polvorin', notes: 'Marca propia', status: 'Activa' },
    { id: 'proveedores-tacticos', name: 'Proveedores tacticos', notes: 'Linea importada', status: 'Activa' },
    { id: 'importados', name: 'Importados', notes: 'Catalogo internacional', status: 'Activa' },
  ],
  customers: [
    { email: 'cliente@elpolvorin.local', id: 'cliente-demo', name: 'Cliente Demo', phone: '', status: 'Activo', storeId: 'tienda-central' },
  ],
  permissions: [
    { id: 'administrador', name: 'Administrador', scope: 'Todo el sistema', status: 'Activo' },
    { id: 'cajero', name: 'Cajero', scope: 'POS e inventario', status: 'Activo' },
    { id: 'cliente', name: 'Cliente', scope: 'Ecommerce y cuenta', status: 'Activo' },
  ],
  stores: [
    { address: 'Ciudad de Guatemala', id: 'tienda-central', name: 'Tienda central', status: 'Abierta' },
    { address: 'Online', id: 'ecommerce', name: 'Ecommerce', status: 'Activo' },
  ],
  suppliers: [
    { contact: 'Compras', id: 'proveedor-general', name: 'Proveedor general', phone: '', status: 'Activo' },
  ],
};

const entityNames = ['brands', 'categories', 'customers', 'ecommerceSections', 'permissions', 'stores', 'subcategories', 'suppliers', 'users'];

let writeQueue = Promise.resolve();

async function ensureStorage() {
  await fs.mkdir(storageDir, { recursive: true });
  try {
    await fs.access(storageFile);
  } catch {
    await fs.writeFile(storageFile, JSON.stringify(emptyState, null, 2));
  }
}

async function readState() {
  await ensureStorage();
  const raw = await fs.readFile(storageFile, 'utf8');
  return { ...emptyState, ...JSON.parse(raw) };
}

async function writeState(state) {
  writeQueue = writeQueue.then(async () => {
    await ensureStorage();
    await fs.writeFile(storageFile, JSON.stringify(state, null, 2));
  });
  return writeQueue;
}

function now() {
  return new Date().toISOString();
}

function slugify(value) {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || `item-${Date.now().toString(36)}`;
}

function mapProduct(product) {
  return product && {
    badge: product.badge,
    brand: product.brand || '',
    brandId: product.brandId || '',
    category: product.category,
    categoryId: product.categoryId || '',
    cost: Number(product.cost || 0),
    createdAt: product.createdAt,
    createdBy: product.createdBy || null,
    id: product.id,
    image: product.image,
    name: product.name,
    oldPrice: product.oldPrice === undefined ? null : product.oldPrice,
    price: Number(product.price),
    rating: Number(product.rating),
    section: product.section,
    sectionId: product.sectionId || '',
    store: product.store || '',
    storeId: product.storeId || '',
    subcategory: product.subcategory || '',
    subcategoryId: product.subcategoryId || '',
    stock: Number(product.stock),
  };
}

function mapUser(user) {
  return user && {
    address: user.address || '',
    email: user.email,
    id: user.id,
    name: user.name,
    passwordHash: user.passwordHash,
    phone: user.phone || '',
    role: user.role,
  };
}

async function initializeDatabase(defaultUsers) {
  const state = await readState();

  state.ecommerceSections = state.ecommerceSections || [];
  seedSections.forEach((name, index) => {
    const id = slugify(name);
    if (!state.ecommerceSections.some((section) => section.id === id || section.name === name)) {
      state.ecommerceSections.push({ id, name, sortOrder: index + 1, status: 'Activa' });
    }
  });

  const categoryNames = [...new Set(seedProducts.map((product) => product.category).filter(Boolean))];
  state.categories = state.categories || [];
  state.subcategories = state.subcategories || [];
  for (const name of categoryNames) {
    const id = slugify(name);
    if (!state.categories.some((category) => category.id === id || category.name === name)) {
      state.categories.push({ description: `Categoria ${name}`, id, name, status: 'Activa' });
    }
    const subcategoryId = `${id}-general`;
    if (!state.subcategories.some((subcategory) => subcategory.id === subcategoryId)) {
      state.subcategories.push({ categoryId: id, id: subcategoryId, name: 'General', status: 'Activa' });
    }
  }

  for (const [entity, records] of Object.entries(defaultRecords)) {
    state[entity] = state[entity] || [];
    for (const record of records) {
      if (!state[entity].some((item) => item.id === record.id)) {
        state[entity].push({ ...record, createdAt: now(), updatedAt: now() });
      }
    }
  }

  for (const user of defaultUsers) {
    const existingIndex = state.users.findIndex((candidate) => candidate.id === user.id);
    const storedUser = { ...user, address: user.address || '', phone: user.phone || '', createdAt: now() };
    if (existingIndex >= 0) {
      state.users[existingIndex] = { ...state.users[existingIndex], ...storedUser };
    } else {
      state.users.push(storedUser);
    }
  }

  for (const product of seedProducts) {
    if (!state.products.some((candidate) => candidate.id === product.id)) {
      state.products.push({
        ...product,
        brand: 'El Polvorin',
        brandId: 'el-polvorin',
        categoryId: slugify(product.category),
        cost: Number(product.cost || 0),
        createdAt: now(),
        createdBy: null,
        sectionId: slugify(product.section),
        store: 'Tienda central',
        storeId: 'tienda-central',
        subcategory: 'General',
        subcategoryId: `${slugify(product.category)}-general`,
      });
    }
  }

  state.products = state.products.map((product) => ({
    ...product,
    brand: product.brand || 'El Polvorin',
    brandId: product.brandId || 'el-polvorin',
    categoryId: product.categoryId || slugify(product.category),
    cost: Number(product.cost || 0),
    sectionId: product.sectionId || slugify(product.section),
    store: product.store || 'Tienda central',
    storeId: product.storeId || 'tienda-central',
    subcategory: product.subcategory || 'General',
    subcategoryId: product.subcategoryId || `${product.categoryId || slugify(product.category)}-general`,
  }));

  await writeState(state);
}

async function createUser(user) {
  const state = await readState();
  const storedUser = { ...user, createdAt: now() };
  state.users.push(storedUser);
  await writeState(state);
  return mapUser(storedUser);
}

async function updateUserProfile(userId, profile) {
  const state = await readState();
  const index = state.users.findIndex((user) => user.id === userId);
  if (index < 0) return null;
  state.users[index] = {
    ...state.users[index],
    address: profile.address || state.users[index].address || '',
    name: profile.name || state.users[index].name,
    phone: profile.phone || state.users[index].phone || '',
  };
  await writeState(state);
  return mapUser(state.users[index]);
}

async function findUserByEmail(email) {
  const state = await readState();
  return mapUser(state.users.find((user) => user.email.toLowerCase() === String(email).toLowerCase()));
}

async function findUserById(id) {
  const state = await readState();
  return mapUser(state.users.find((user) => user.id === id));
}

async function createSession(token, userId) {
  const state = await readState();
  state.sessions.push({ createdAt: now(), token, user_id: userId });
  await writeState(state);
}

async function deleteSession(token) {
  const state = await readState();
  state.sessions = state.sessions.filter((session) => session.token !== token);
  await writeState(state);
}

async function findSession(token) {
  const state = await readState();
  return state.sessions.find((session) => session.token === token) || null;
}

async function listProducts() {
  const state = await readState();
  return [...state.products].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || a.name.localeCompare(b.name)).map(mapProduct);
}

async function findProduct(productId) {
  const state = await readState();
  return mapProduct(state.products.find((product) => product.id === productId));
}

async function createProduct(product) {
  const state = await readState();
  const storedProduct = { ...product, createdAt: product.createdAt || now() };
  state.products.push(storedProduct);
  await writeState(state);
  return mapProduct(storedProduct);
}

async function updateProduct(productId, updates) {
  const state = await readState();
  const index = state.products.findIndex((product) => product.id === productId);
  if (index < 0) return null;
  state.products[index] = { ...state.products[index], ...updates, updatedAt: now() };
  await writeState(state);
  return mapProduct(state.products[index]);
}

async function deleteProduct(productId) {
  const state = await readState();
  state.products = state.products.filter((product) => product.id !== productId);
  await writeState(state);
}

async function listEntity(entity) {
  if (!entityNames.includes(entity)) return [];
  const state = await readState();
  const items = state[entity] || [];
  if (entity === 'users') return items.map(mapUser);
  return [...items].sort((a, b) => String(a.name || a.label || a.id).localeCompare(String(b.name || b.label || b.id)));
}

async function saveEntity(entity, item) {
  if (!entityNames.includes(entity)) return [];
  const state = await readState();
  state[entity] = state[entity] || [];
  const name = String(item.name || item.email || item.id || '').trim();
  const id = item.id || (entity === 'subcategories' && item.categoryId ? `${item.categoryId}-${slugify(name)}` : slugify(name));
  const existingIndex = state[entity].findIndex((candidate) => candidate.id === id);
  const nextItem = { ...item, id, name, updatedAt: now(), createdAt: item.createdAt || now() };
  if (entity === 'users') {
    nextItem.passwordHash = item.passwordHash || state[entity][existingIndex]?.passwordHash || '';
  }
  if (existingIndex >= 0) {
    state[entity][existingIndex] = { ...state[entity][existingIndex], ...nextItem };
  } else {
    state[entity].push(nextItem);
  }
  await writeState(state);
  return listEntity(entity);
}

async function deleteEntity(entity, id) {
  if (!entityNames.includes(entity)) return [];
  const state = await readState();
  state[entity] = (state[entity] || []).filter((item) => item.id !== id);
  await writeState(state);
  return listEntity(entity);
}

async function readCart(cartId) {
  const state = await readState();
  return { items: state.carts[cartId]?.items || [] };
}

async function saveCart(cartId, cart) {
  const state = await readState();
  state.carts[cartId] = { items: cart.items || [], updatedAt: now() };
  await writeState(state);
}

function mapOrder(order) {
  return {
    cashier: order.cashier || null,
    cartId: order.cartId || null,
    channel: order.channel,
    createdAt: order.createdAt,
    customer: order.customer,
    id: order.id,
    items: order.items,
    status: order.status,
    total: Number(order.total),
    totalLabel: order.totalLabel,
    userId: order.userId || null,
  };
}

async function listOrders({ cartId, includeAll, userId }) {
  const state = await readState();
  return state.orders
    .filter((order) => includeAll || order.userId === userId || (order.cartId === cartId && order.channel !== 'pos'))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(mapOrder);
}

async function listPosSales() {
  const state = await readState();
  return state.orders
    .filter((order) => order.channel === 'pos')
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(mapOrder);
}

async function createOrder(order) {
  const state = await readState();
  state.orders.push(order);
  await writeState(state);
}

async function listSavedSearches(userId) {
  const state = await readState();
  return state.savedSearches
    .filter((search) => search.userId === userId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function createSavedSearch(search) {
  const state = await readState();
  const storedSearch = { ...search, createdAt: now() };
  state.savedSearches.push(storedSearch);
  await writeState(state);
  return storedSearch;
}

async function deleteSavedSearch(userId, searchId) {
  const state = await readState();
  state.savedSearches = state.savedSearches.filter((search) => search.userId !== userId || search.id !== searchId);
  await writeState(state);
}

function mapCustomOrder(order) {
  return {
    budget: order.budget === undefined ? null : order.budget,
    createdAt: order.createdAt,
    details: order.details,
    id: order.id,
    status: order.status || 'recibido',
    title: order.title,
    userId: order.userId,
  };
}

async function listCustomOrders(userId) {
  const state = await readState();
  return state.customOrders
    .filter((order) => order.userId === userId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(mapCustomOrder);
}

async function createCustomOrder(order) {
  const state = await readState();
  const storedOrder = { ...order, createdAt: now(), status: order.status || 'recibido' };
  state.customOrders.push(storedOrder);
  await writeState(state);
  return mapCustomOrder(storedOrder);
}

async function decrementInventory(items, buildLineItem) {
  const state = await readState();
  const saleItems = [];

  for (const item of items) {
    const product = state.products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      const error = new Error('Producto no encontrado');
      error.status = 404;
      throw error;
    }

    const quantity = Math.max(1, Number(item.quantity) || 1);
    if (Number(product.stock) < quantity) {
      const error = new Error(`Inventario insuficiente para ${product.name}`);
      error.status = 409;
      throw error;
    }

    product.stock = Number(product.stock) - quantity;
    saleItems.push(buildLineItem(mapProduct(product), quantity));
  }

  await writeState(state);
  return saleItems;
}

module.exports = {
  createOrder,
  createProduct,
  createSession,
  createCustomOrder,
  createSavedSearch,
  createUser,
  deleteEntity,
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
  listEntity,
  listOrders,
  listPosSales,
  listProducts,
  listSavedSearches,
  readCart,
  saveCart,
  saveEntity,
  updateProduct,
  updateUserProfile,
};

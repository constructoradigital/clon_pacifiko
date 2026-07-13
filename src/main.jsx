import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Bell,
  BarChart3,
  Boxes,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  Heart,
  HelpCircle,
  Home,
  Loader2,
  LogOut,
  Menu,
  MoreVertical,
  Minus,
  Package,
  ScanBarcode,
  ReceiptText,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Bookmark,
  Settings,
  Shield,
  Store,
  Tags,
  Trash2,
  Truck,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const EMPTY_CART = { count: 0, items: [], total: 0, totalLabel: 'Q0.00' };

const navItems = [
  { id: 'equipo-tactico', label: 'Equipo tactico' },
  { id: 'ofertas', label: 'Ofertas' },
  { id: 'defensa-personal', label: 'Defensa personal' },
  { id: 'herramientas', label: 'Herramientas' },
  { id: 'accesorios', label: 'Accesorios' },
  { id: 'iluminacion', label: 'Iluminacion' },
  { id: 'mis-ordenes', label: 'Mis ordenes' },
  { id: 'pos', label: 'POS tienda' },
  { id: 'vender', label: 'Vender' },
];

const pageCopy = {
  'equipo-tactico': {
    kicker: 'Uso profesional y responsable',
    title: 'Equipo tactico',
    copy: 'Portaequipo, cinturones, mochilas y accesorios modulares para operaciones, campo y entrenamiento.',
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.category === 'Equipo tactico' || product.section === 'Equipo tactico',
  },
  ofertas: {
    kicker: 'Precios especiales',
    title: 'Ofertas destacadas',
    copy: 'Descuentos en equipo tactico, herramientas, iluminacion y accesorios de seguridad.',
    image: 'https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.oldPrice || product.badge?.includes('-'),
  },
  'defensa-personal': {
    kicker: 'Proteccion legal y consciente',
    title: 'Defensa personal',
    copy: 'Soluciones no letales, alarmas, primeros auxilios y articulos de preparacion personal.',
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.category === 'Defensa personal' || product.section === 'Defensa personal',
  },
  herramientas: {
    kicker: 'Campo y mantenimiento',
    title: 'Herramientas',
    copy: 'Multiherramientas, kits de mantenimiento y recursos para trabajo, campo y emergencia.',
    image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.category === 'Herramientas' || product.section === 'Herramientas',
  },
  accesorios: {
    kicker: 'Complementos tacticos',
    title: 'Accesorios tacticos',
    copy: 'Fundas, gafas, paracord, seguridad y almacenamiento para completar tu kit.',
    image: 'https://images.unsplash.com/photo-1520975682031-a55dcf61d44f?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.section === 'Accesorios' || product.category.includes('Accesorios') || product.category.includes('Seguridad'),
  },
  iluminacion: {
    kicker: 'Alta visibilidad',
    title: 'Iluminacion',
    copy: 'Linternas, lamparas y equipo de luz para campo, hogar, vehiculo y emergencias.',
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=85',
    filter: (product) => product.category === 'Iluminacion',
  },
};

async function api(path, options = {}) {
  const cartId = localStorage.getItem('polvorinCartId');
  const token = localStorage.getItem('polvorinAuthToken');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cartId ? { 'X-Cart-Id': cartId } : {}),
      ...options.headers,
    },
  });

  const nextCartId = response.headers.get('X-Cart-Id');
  if (nextCartId) localStorage.setItem('polvorinCartId', nextCartId);

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'No se pudo completar la solicitud');
  return payload;
}

function getInitialPage() {
  const hash = window.location.hash.replace('#', '');
  if (navItems.some((item) => item.id === hash)) return hash;
  if (['cuenta', 'ayuda'].includes(hash)) return hash;
  return 'home';
}

function Header({ activePage, authUser, cart, menuOpen, onCartOpen, onLogout, onNavigate, onSearch, query, setMenuOpen, setQuery }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSearch(query);
  }

  return (
    <header className="site-header">
      <div className="utility-bar">
        <span>Todos</span>
        <span>Atencion en Guatemala</span>
        <span>Compra responsable y segura</span>
      </div>
      <div className="main-header">
        <button className="icon-button" type="button" aria-label="Abrir menu" onClick={() => setMenuOpen(!menuOpen)}>
          <Menu size={24} />
        </button>
        <button className="brand brand-button" type="button" aria-label="Armeria El Polvorin" onClick={() => onNavigate('home')}>
          <img src="/brand/el-polvorin-dark-bg.png" alt="Armeria El Polvorin" />
        </button>
        <form className="search-box" onSubmit={handleSubmit}>
          <button type="button" className="department-button" onClick={() => setMenuOpen(!menuOpen)}>
            Todos <ChevronDown size={15} />
          </button>
          <input
            aria-label="Buscar productos"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar equipo, herramientas, accesorios..."
            value={query}
          />
          <button type="submit" aria-label="Buscar">
            <Search size={21} />
          </button>
        </form>
        <nav className="account-actions" aria-label="Acciones de cuenta">
          {authUser ? (
            <>
              <button type="button" onClick={() => onNavigate(authUser.role === 'cliente' ? 'cuenta' : 'pos')}>
                <ShieldCheck size={18} /> {authUser.role}
              </button>
              <button type="button" onClick={onLogout}><LogOut size={18} /> Salir</button>
            </>
          ) : (
            <button type="button" onClick={() => onNavigate('cuenta')}><User size={18} /> Ingresar</button>
          )}
          <button type="button" onClick={() => onNavigate('ayuda')}><HelpCircle size={18} /> Asesoria</button>
          <button className="cart-link" type="button" onClick={onCartOpen}>
            <ShoppingCart size={20} />
            <span>{cart.totalLabel}</span>
            <b>{cart.count}</b>
          </button>
        </nav>
      </div>
      <nav className="quick-nav" aria-label="Navegacion principal">
        {navItems.map((item) => (
          <button
            className={activePage === item.id ? 'active' : ''}
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

function CategorySidebar({ categories, onCategory }) {
  return (
    <aside className="category-sidebar">
      <div className="sidebar-title">Productos</div>
      {categories.map((category) => (
        <button type="button" onClick={() => onCategory(category)} key={category}>
          <span>{category}</span>
          <ChevronRight size={16} />
        </button>
      ))}
      <button className="more-button" type="button">Ver mas categorias</button>
    </aside>
  );
}

function Hero({ onNavigate, slides }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5200);

    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  function goToSlide(index) {
    setActiveSlide((index + slides.length) % slides.length);
    setPaused(true);
  }

  function getSlideTarget(index) {
    return index === 0 ? 'equipo-tactico' : 'defensa-personal';
  }

  return (
    <section className="hero-area">
      <div
        className="hero-carousel"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.map((slide, index) => (
          <article className={index === activeSlide ? 'hero-card active' : 'hero-card'} key={slide.title}>
            <img src={slide.image} alt="" />
            <div className="hero-overlay">
              <span>{slide.label}</span>
              <h1>{slide.title}</h1>
              <p>{slide.copy}</p>
              <button type="button" onClick={() => onNavigate(getSlideTarget(index))}>{slide.cta}</button>
            </div>
          </article>
        ))}
        {slides.length > 1 && (
          <>
            <button className="hero-control previous" type="button" aria-label="Slide anterior" onClick={() => goToSlide(activeSlide - 1)}>
              <ChevronLeft size={24} />
            </button>
            <button className="hero-control next" type="button" aria-label="Siguiente slide" onClick={() => goToSlide(activeSlide + 1)}>
              <ChevronRight size={24} />
            </button>
            <div className="hero-dots" aria-label="Seleccionar slide">
              {slides.map((slide, index) => (
                <button
                  aria-label={`Mostrar ${slide.title}`}
                  className={index === activeSlide ? 'active' : ''}
                  key={slide.title}
                  type="button"
                  onClick={() => goToSlide(index)}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="service-strip">
        <div><Truck size={22} /> Envio rapido</div>
        <div><Bell size={22} /> Promos diarias</div>
        <div><Star size={22} /> Miles de productos</div>
      </div>
    </section>
  );
}

function CategoryTiles({ tiles, onCategory }) {
  return (
    <section className="category-tiles" aria-label="Categorias destacadas">
      {tiles.map((tile) => (
        <button type="button" onClick={() => onCategory(tile.name)} key={tile.name}>
          <img src={tile.image} alt="" />
          <span>{tile.name}</span>
        </button>
      ))}
    </section>
  );
}

function ProductCard({ product, onAdd }) {
  return (
    <article className="product-card">
      <button className="wish-button" aria-label={`Agregar ${product.name} a favoritos`}>
        <Heart size={18} />
      </button>
      {product.badge && <span className="product-badge">{product.badge}</span>}
      <img src={product.image} alt={product.name} />
      <div className="rating" aria-label={`${product.rating} estrellas`}>
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} size={14} fill={index < product.rating ? 'currentColor' : 'none'} />
        ))}
      </div>
      <h3>{product.name}</h3>
      <small className={product.stock < 6 ? 'stock low' : 'stock'}>{product.stock} disponibles</small>
      <div className="price-row">
        <strong>{product.priceLabel}</strong>
        {product.oldPriceLabel && <span>{product.oldPriceLabel}</span>}
      </div>
      <button className="add-button" type="button" onClick={() => onAdd(product.id)}>Agregar</button>
    </article>
  );
}

function ProductSection({ onAdd, onViewMore, products, title }) {
  if (!products.length) return null;

  return (
    <section className="product-section" id={title}>
      <div className="section-heading">
        <h2>{title}</h2>
        {onViewMore && <button type="button" onClick={onViewMore}>Ver mas</button>}
      </div>
      <div className="product-row">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={onAdd} />
        ))}
      </div>
    </section>
  );
}

function PromoGrid({ promos }) {
  return (
    <section className="promo-grid">
      {promos.map((promo) => (
        <article className={`promo-card ${promo.theme}`} key={promo.title}>
          <span>{promo.label}</span>
          <h2>{promo.title}</h2>
          <p>{promo.copy}</p>
        </article>
      ))}
    </section>
  );
}

function HomePage({ home, onAdd, onCategory, onNavigate, sections }) {
  return (
    <>
      <Hero slides={home.heroSlides} onNavigate={onNavigate} />
      <CategoryTiles tiles={home.categoryTiles} onCategory={onCategory} />
      {sections.slice(0, 1).map((section) => (
        <ProductSection
          key={section.title}
          title={section.title}
          products={section.products}
          onAdd={onAdd}
          onViewMore={() => onNavigate('ofertas')}
        />
      ))}
      <PromoGrid promos={home.promos} />
      {sections.slice(1).map((section) => (
        <ProductSection
          key={section.title}
          title={section.title}
          products={section.products}
          onAdd={onAdd}
          onViewMore={() => onNavigate(section.title === 'Accesorios' ? 'accesorios' : 'defensa-personal')}
        />
      ))}
    </>
  );
}

function CatalogPage({ config, onAdd, products }) {
  return (
    <>
      <section className="catalog-hero">
        <img src={config.image} alt="" />
        <div>
          <span>{config.kicker}</span>
          <h1>{config.title}</h1>
          <p>{config.copy}</p>
        </div>
      </section>
      <section className="catalog-tools">
        <button type="button">Mas vendidos</button>
        <button type="button">Disponibilidad</button>
        <button type="button">Mejor precio</button>
        <button type="button">Uso responsable</button>
      </section>
      <section className="product-section">
        <div className="section-heading">
          <h2>{products.length} productos encontrados</h2>
        </div>
        {products.length ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onAdd={onAdd} />
            ))}
          </div>
        ) : (
          <div className="empty-state">Esta seccion estara lista cuando conectemos mas inventario.</div>
        )}
      </section>
    </>
  );
}

function SearchResults({ authUser, onAdd, onClear, onSaveSearch, products, query }) {
  return (
    <section className="product-section search-results">
      <div className="section-heading">
        <h2>Resultados para "{query}"</h2>
        <div className="section-actions">
          {authUser?.role === 'cliente' && <button type="button" onClick={() => onSaveSearch(query)}>Guardar busqueda</button>}
          <button type="button" onClick={onClear}>Limpiar</button>
        </div>
      </div>
      {products.length ? (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onAdd={onAdd} />
          ))}
        </div>
      ) : (
        <div className="empty-state">No encontramos productos con esa busqueda.</div>
      )}
    </section>
  );
}

function OrdersPage({ orders, onRefresh }) {
  return (
    <section className="orders-page">
      <div className="page-title">
        <span>Historial</span>
        <h1>Mis ordenes</h1>
        <p>Consulta compras creadas desde este navegador. Cuando agreguemos base de datos, aqui vivira el historial por cliente.</p>
        <button type="button" onClick={onRefresh}>Actualizar</button>
      </div>
      {orders.length ? (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div>
                <strong>{order.id}</strong>
                <span>{new Date(order.createdAt).toLocaleString('es-GT')}</span>
              </div>
              <b>{order.status}</b>
              <p>{order.items.length} productos</p>
              <h3>{order.totalLabel}</h3>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">Todavia no tienes ordenes. Haz una compra de prueba para verla aqui.</div>
      )}
    </section>
  );
}

function SellerPage() {
  const [sent, setSent] = useState(false);

  return (
    <section className="seller-page">
      <div className="seller-hero">
        <div>
          <span>Proveedores El Polvorin</span>
          <h1>Ofrece insumos tacticos y accesorios</h1>
          <p>Prepara tu catalogo, administra inventario y recibe solicitudes desde una experiencia pensada para proveedores especializados.</p>
        </div>
      </div>
      <div className="seller-grid">
        {['Publica tu catalogo', 'Recibe pedidos', 'Controla inventario'].map((item, index) => (
          <article key={item}>
            <span>0{index + 1}</span>
            <h3>{item}</h3>
            <p>Modulo preparado para conectarse a la base de datos y al panel administrativo.</p>
          </article>
        ))}
      </div>
      <form className="seller-form" onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
        <h2>Solicitud de vendedor</h2>
        <input placeholder="Nombre comercial" required />
        <input placeholder="Correo de contacto" required type="email" />
        <input placeholder="Categoria principal" required />
        <button type="submit">Enviar solicitud</button>
        {sent && <p>Solicitud recibida. Luego conectaremos esto a la base de datos.</p>}
      </form>
    </section>
  );
}

function SimplePage({ type }) {
  const isAccount = type === 'cuenta';
  return (
    <section className="simple-page">
      <div className="page-title">
        <span>{isAccount ? 'Cliente' : 'Soporte'}</span>
        <h1>{isAccount ? 'Mi cuenta' : 'Centro de ayuda'}</h1>
        <p>
          {isAccount
            ? 'Aqui se preparara el inicio de sesion, direcciones guardadas y preferencias del cliente.'
            : 'Encuentra asesoria sobre productos, disponibilidad, pagos, garantias y seguimiento de ordenes.'}
        </p>
      </div>
    </section>
  );
}

function LoginPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ address: '', email: 'cliente@elpolvorin.local', name: '', password: 'cliente123', phone: '' });
  const [status, setStatus] = useState({ error: false, loading: false, message: '' });

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      if (mode === 'register') {
        await onRegister(form);
        setStatus({ error: false, loading: false, message: 'Cuenta creada.' });
      } else {
        await onLogin(form);
        setStatus({ error: false, loading: false, message: 'Sesion iniciada.' });
      }
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span>{mode === 'register' ? 'Nuevo cliente' : 'Acceso'}</span>
        <h1>{mode === 'register' ? 'Crear cuenta de cliente' : 'Ingresar a El Polvorin'}</h1>
        <p>{mode === 'register'
          ? 'Guarda compras, pedidos personalizados, busquedas y datos de entrega para futuras compras.'
          : 'Clientes, administrador y cajero entran desde aqui; el sistema abre las herramientas segun el rol.'}</p>
        <div className="auth-switch">
          <button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => setMode('login')}>Ingresar</button>
          <button className={mode === 'register' ? 'active' : ''} type="button" onClick={() => setMode('register')}>Crear cuenta</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'register' && (
            <>
              <label>
                Nombre
                <input name="name" onChange={updateField} required value={form.name} />
              </label>
              <label>
                Telefono
                <input name="phone" onChange={updateField} value={form.phone} />
              </label>
              <label>
                Direccion
                <input name="address" onChange={updateField} required value={form.address} />
              </label>
            </>
          )}
          <label>
            Correo
            <input name="email" onChange={updateField} required type="email" value={form.email} />
          </label>
          <label>
            Password
            <input name="password" onChange={updateField} required type="password" value={form.password} />
          </label>
          <button type="submit" disabled={status.loading}>
            {status.loading ? 'Procesando...' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}
          </button>
          {status.message && <p className={status.error ? 'form-message error' : 'form-message'}>{status.message}</p>}
        </form>
      </div>
      <div className="credential-card">
        <h2>Usuarios demo</h2>
        <p><strong>Administrador:</strong> admin@elpolvorin.local / admin123</p>
        <p><strong>Cajero:</strong> cajero@elpolvorin.local / cajero123</p>
        <p><strong>Cliente:</strong> cliente@elpolvorin.local / cliente123</p>
      </div>
    </section>
  );
}

function CustomerPage({
  authUser,
  customOrders,
  onCreateCustomOrder,
  onDeleteSearch,
  onRefresh,
  onRunSearch,
  onUpdateProfile,
  orders,
  savedSearches,
}) {
  const [profile, setProfile] = useState({
    address: authUser.address || '',
    name: authUser.name || '',
    phone: authUser.phone || '',
  });
  const [request, setRequest] = useState({ budget: '', details: '', title: '' });
  const [status, setStatus] = useState({ error: false, loading: false, message: '' });

  useEffect(() => {
    setProfile({
      address: authUser.address || '',
      name: authUser.name || '',
      phone: authUser.phone || '',
    });
  }, [authUser]);

  async function submitProfile(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      await onUpdateProfile(profile);
      setStatus({ error: false, loading: false, message: 'Perfil actualizado.' });
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  async function submitRequest(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      await onCreateCustomOrder(request);
      setRequest({ budget: '', details: '', title: '' });
      setStatus({ error: false, loading: false, message: 'Pedido personalizado enviado.' });
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  return (
    <section className="customer-page">
      <div className="staff-header customer-header">
        <div>
          <span>Cliente</span>
          <h1>Mi cuenta</h1>
          <p>Compras, pedidos personalizados, datos de entrega y busquedas guardadas en tu perfil.</p>
        </div>
        <button type="button" onClick={onRefresh}>Actualizar</button>
      </div>

      <div className="customer-grid">
        <form className="admin-form" onSubmit={submitProfile}>
          <h2>Datos de cliente</h2>
          <input onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Nombre" required value={profile.name} />
          <input onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="Telefono" value={profile.phone} />
          <input onChange={(event) => setProfile({ ...profile, address: event.target.value })} placeholder="Direccion de entrega" required value={profile.address} />
          <button type="submit" disabled={status.loading}>Guardar perfil</button>
          {status.message && <p className={status.error ? 'form-message error' : 'form-message'}>{status.message}</p>}
        </form>

        <div className="customer-panel">
          <div className="section-heading">
            <h2>Mis compras</h2>
          </div>
          {orders.length ? (
            <div className="orders-list compact">
              {orders.map((order) => (
                <article className="order-card" key={order.id}>
                  <div>
                    <strong>{order.id}</strong>
                    <span>{new Date(order.createdAt).toLocaleString('es-GT')}</span>
                  </div>
                  <b>{order.status}</b>
                  <p>{order.items.length} productos</p>
                  <h3>{order.totalLabel}</h3>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">Tus compras apareceran aqui al finalizar pedidos con tu cuenta.</div>
          )}
        </div>
      </div>

      <div className="customer-grid">
        <div className="customer-panel">
          <div className="section-heading">
            <h2>Busquedas guardadas</h2>
          </div>
          {savedSearches.length ? (
            <div className="saved-list">
              {savedSearches.map((search) => (
                <article key={search.id}>
                  <button type="button" onClick={() => onRunSearch(search.query)}>
                    <Bookmark size={16} /> {search.query}
                  </button>
                  <button type="button" onClick={() => onDeleteSearch(search.id)}><Trash2 size={16} /></button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">Busca productos y guarda terminos para volver rapido.</div>
          )}
        </div>

        <form className="admin-form" onSubmit={submitRequest}>
          <h2>Pedido personalizado</h2>
          <input onChange={(event) => setRequest({ ...request, title: event.target.value })} placeholder="Que necesitas conseguir" required value={request.title} />
          <textarea onChange={(event) => setRequest({ ...request, details: event.target.value })} placeholder="Describe marca, medidas, uso, cantidad o fecha requerida" required value={request.details} />
          <input min="0" onChange={(event) => setRequest({ ...request, budget: event.target.value })} placeholder="Presupuesto estimado Q" type="number" value={request.budget} />
          <button type="submit" disabled={status.loading}>Enviar solicitud</button>
        </form>
      </div>

      <div className="customer-panel">
        <div className="section-heading">
          <h2>Pedidos personalizados enviados</h2>
        </div>
        {customOrders.length ? (
          <div className="custom-order-list">
            {customOrders.map((order) => (
              <article key={order.id}>
                <FileText size={20} />
                <div>
                  <strong>{order.title}</strong>
                  <p>{order.details}</p>
                  <span>{order.status} {order.budget ? `- Q${order.budget.toFixed(2)}` : ''}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">Aun no tienes pedidos especiales.</div>
        )}
      </div>
    </section>
  );
}

function StaffPage({ adminCatalog, authUser, categories, onCreateEntity, onCreateProduct, onDeleteEntity, onDeleteProduct, onLogout, onRefreshData, onSubmitSale, onUpdateEntity, onUpdateProduct, orders, products }) {
  if (authUser.role === 'cajero') {
    return (
      <CashierDashboard
        authUser={authUser}
        onLogout={onLogout}
        onRefreshData={onRefreshData}
        onSubmitSale={onSubmitSale}
        products={products}
      />
    );
  }

  return (
    <AdminDashboard
      authUser={authUser}
      catalog={adminCatalog}
      categories={categories}
      onCreateEntity={onCreateEntity}
      onCreateProduct={onCreateProduct}
      onDeleteEntity={onDeleteEntity}
      onDeleteProduct={onDeleteProduct}
      onLogout={onLogout}
      onRefreshData={onRefreshData}
      onSubmitSale={onSubmitSale}
      onUpdateEntity={onUpdateEntity}
      onUpdateProduct={onUpdateProduct}
      orders={orders}
      products={products}
    />
  );
}

function AdminDashboard({ authUser, catalog, categories, onCreateEntity, onCreateProduct, onDeleteEntity, onDeleteProduct, onLogout, onRefreshData, onSubmitSale, onUpdateEntity, onUpdateProduct, orders, products }) {
  const [mode, setMode] = useState('dashboard');
  const [staffSearch, setStaffSearch] = useState('');
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const cleanStaffSearch = normalizeText(staffSearch);
  const lowStock = products.filter((product) => product.stock <= 6);
  const posOrders = orders.filter((order) => order.channel === 'pos');
  const ecommerceOrders = orders.filter((order) => order.channel !== 'pos');
  const totalInventoryValue = products.reduce((sum, product) => sum + product.price * product.stock, 0);
  const totalLabel = new Intl.NumberFormat('es-GT', { currency: 'GTQ', style: 'currency' }).format(totalInventoryValue).replace('GTQ', 'Q');

  const menuGroups = [
    {
      label: 'MAIN',
      items: [
        { id: 'dashboard', icon: Home, label: 'Dashboard' },
        { id: 'pos', icon: ShoppingCart, label: 'POS' },
      ],
    },
    {
      label: 'CATALOG',
      items: [
        { id: 'products', icon: Package, label: 'Products' },
        { id: 'categories', icon: Boxes, label: 'Categories' },
        { id: 'subcategories', icon: Tags, label: 'Subcategories' },
        { id: 'brands', icon: Tags, label: 'Brands' },
        { id: 'ecommerceSections', icon: Store, label: 'Ecommerce sections' },
        { id: 'inventory', icon: Building2, label: 'Inventory' },
      ],
    },
    {
      label: 'SALES',
      items: [
        { id: 'sales', icon: ReceiptText, label: 'Sales' },
        { id: 'customers', icon: Users, label: 'Customers' },
      ],
    },
    {
      label: 'PROCUREMENT',
      items: [
        { id: 'suppliers', icon: Truck, label: 'Suppliers' },
      ],
    },
    {
      label: 'MANAGEMENT',
      items: [
        { id: 'reports', icon: BarChart3, label: 'Reports' },
        { id: 'hr', icon: ClipboardIcon, label: 'HR Reports' },
        { id: 'users', icon: UserCog, label: 'Users' },
        { id: 'permissions', icon: Shield, label: 'Permissions' },
        { id: 'stores', icon: Store, label: 'Stores' },
        { id: 'settings', icon: Settings, label: 'Settings' },
      ],
    },
  ];
  const hasStaffSearch = Boolean(cleanStaffSearch);
  const showStaffSearch = mode !== 'pos';
  const searchPlaceholderByMode = {
    brands: 'Buscar marcas o lineas...',
    categories: 'Buscar categorias...',
    subcategories: 'Buscar subcategorias...',
    customers: 'Buscar clientes...',
    dashboard: 'Buscar inventario o movimientos...',
    ecommerceSections: 'Buscar secciones ecommerce...',
    hr: 'Buscar reportes de personal...',
    inventory: 'Buscar productos del inventario...',
    permissions: 'Buscar permisos...',
    products: 'Buscar productos...',
    reports: 'Buscar reportes...',
    sales: 'Buscar ventas y pedidos...',
    settings: 'Buscar configuracion...',
    stores: 'Buscar tiendas...',
    suppliers: 'Buscar proveedores...',
    users: 'Buscar usuarios...',
  };
  const filteredProducts = hasStaffSearch
    ? products.filter((product) => normalizeProduct(product).includes(cleanStaffSearch))
    : products;
  const filteredOrders = hasStaffSearch
    ? orders.filter((order) => normalizeOrder(order).includes(cleanStaffSearch))
    : orders;
  const filteredDashboardProducts = hasStaffSearch
    ? (lowStock.length ? lowStock : products).filter((product) => normalizeProduct(product).includes(cleanStaffSearch))
    : (lowStock.length ? lowStock : products.slice(0, 8));
  const filteredDashboardOrders = hasStaffSearch
    ? orders.filter((order) => normalizeOrder(order).includes(cleanStaffSearch)).slice(0, 8)
    : orders.slice(0, 8);
  const categoryItems = (catalog.categories || []).map((category) => ({
    ...category,
    productCount: products.filter((product) => product.categoryId === category.id || product.category === category.name).length,
  }));
  const subcategoryItems = (catalog.subcategories || []).map((subcategory) => ({
    ...subcategory,
    categoryName: catalog.categories?.find((category) => category.id === subcategory.categoryId)?.name || '',
    productCount: products.filter((product) => product.subcategoryId === subcategory.id || product.subcategory === subcategory.name).length,
  }));
  const ecommerceSectionItems = (catalog.ecommerceSections || []).map((section) => ({
    ...section,
    productCount: products.filter((product) => product.sectionId === section.id || product.section === section.name).length,
  }));
  const reportItems = [
    { label: 'Ventas POS', value: posOrders.length },
    { label: 'Pedidos ecommerce', value: ecommerceOrders.length },
    { label: 'Inventario bajo', value: lowStock.length },
  ];
  const hrItems = [
    { label: 'Cajeros activos', value: '1' },
    { label: 'Turnos', value: 'Pendiente' },
    { label: 'Rendimiento por cajero', value: 'Preparado' },
  ];
  const settingItems = [
    { label: 'Base de datos', value: 'PostgreSQL' },
    { label: 'Moneda', value: 'GTQ' },
    { label: 'Roles', value: '3' },
  ];

  function selectMode(nextMode) {
    setMode(nextMode);
    setStaffSearch('');
    setSidebarExpanded(nextMode !== 'pos');
  }

  return (
    <section className={mode === 'pos' && !sidebarExpanded ? 'admin-dashboard sidebar-collapsed' : 'admin-dashboard'}>
      <aside className="admin-sidebar">
        <img src="/brand/el-polvorin-dark-bg.png" alt="Armeria El Polvorin" />
        <button
          aria-label={sidebarExpanded ? 'Contraer menu' : 'Expandir menu'}
          className="sidebar-toggle"
          type="button"
          onClick={() => setSidebarExpanded(!sidebarExpanded)}
        >
          {sidebarExpanded ? <ChevronLeft size={18} /> : <Menu size={18} />}
        </button>
        <nav>
          {menuGroups.map((group) => (
            <div className="admin-menu-group" key={group.label}>
              <span>{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button className={mode === item.id ? 'active' : ''} key={item.id} type="button" onClick={() => selectMode(item.id)}>
                    <Icon size={18} /> <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-user-card">
          <div>{authUser.name.slice(0, 2).toUpperCase()}</div>
          <span>{authUser.name}</span>
          <small>ADMIN</small>
          <button type="button" onClick={onLogout}>Salir</button>
        </div>
      </aside>
      <div className="admin-workspace">
        <div className="admin-topbar">
          {showStaffSearch && (
            <form className="admin-search" onSubmit={(event) => event.preventDefault()}>
              <Search size={18} />
              <input
                onChange={(event) => setStaffSearch(event.target.value)}
                placeholder={searchPlaceholderByMode[mode] || 'Buscar en esta seccion...'}
                value={staffSearch}
              />
              {staffSearch && (
                <button aria-label="Limpiar busqueda" type="button" onClick={() => setStaffSearch('')}>
                  <X size={16} />
                </button>
              )}
            </form>
          )}
          <span className="admin-role-pill">{authUser.role}</span>
        </div>
        {mode === 'dashboard' && (
          <>
            <div className="metric-grid">
              <MetricCard icon={Package} label="Productos activos" value={products.length} />
              <MetricCard icon={BarChart3} label="Valor inventario" value={totalLabel} />
              <MetricCard icon={ReceiptText} label="Ventas POS" value={posOrders.length} />
              <MetricCard icon={Users} label="Pedidos ecommerce" value={ecommerceOrders.length} />
            </div>
            <div className="dashboard-grid">
              <InventoryTable products={filteredDashboardProducts} title={lowStock.length ? 'Alertas de inventario' : 'Inventario reciente'} />
              <OrdersPanel orders={filteredDashboardOrders} title="Movimientos recientes" />
            </div>
          </>
        )}
        {mode === 'inventory' && <InventoryManager catalog={catalog} products={filteredProducts} title={hasStaffSearch ? 'Inventario filtrado' : 'Inventario completo'} />}
        {mode === 'products' && <ProductAdmin catalog={catalog} categories={categories} onCreateProduct={onCreateProduct} onUpdateProduct={onUpdateProduct} products={filteredProducts} />}
        {mode === 'sales' && <OrdersPanel orders={filteredOrders} title={hasStaffSearch ? 'Ventas y pedidos filtrados' : 'Ventas y pedidos'} />}
        {mode === 'pos' && <PosPanel onRefreshData={onRefreshData} onSubmitSale={onSubmitSale} products={products} />}
        {mode === 'categories' && <EntityManager entity="categories" fields={categoryFields} icon={Boxes} items={filterEntityItems(categoryItems, cleanStaffSearch)} metric={(item) => `${item.productCount || 0} productos`} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Categorias" />}
        {mode === 'subcategories' && <EntityManager entity="subcategories" fields={subcategoryFields(catalog.categories || [])} icon={Tags} items={filterEntityItems(subcategoryItems, cleanStaffSearch)} metric={(item) => `${item.categoryName || 'Sin categoria'} · ${item.productCount || 0} productos`} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Subcategorias" />}
        {mode === 'brands' && <EntityManager entity="brands" fields={brandFields} icon={Tags} items={filterEntityItems(catalog.brands || [], cleanStaffSearch)} metric={(item) => item.status || 'Activa'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Marcas y lineas" />}
        {mode === 'ecommerceSections' && <EntityManager entity="ecommerceSections" fields={ecommerceSectionFields} icon={Store} items={filterEntityItems(ecommerceSectionItems, cleanStaffSearch)} metric={(item) => `Orden ${item.sortOrder || '-'} - ${item.productCount || 0} productos`} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Secciones ecommerce" />}
        {mode === 'customers' && <EntityManager entity="customers" fields={customerFields(catalog.stores || [])} icon={Users} items={filterEntityItems(catalog.customers || [], cleanStaffSearch)} metric={(item) => item.email || item.phone || 'Cliente'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Clientes" />}
        {mode === 'suppliers' && <EntityManager entity="suppliers" fields={supplierFields} icon={Truck} items={filterEntityItems(catalog.suppliers || [], cleanStaffSearch)} metric={(item) => item.contact || item.status || 'Proveedor'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Proveedores" />}
        {mode === 'reports' && <AdminInfoPanel icon={BarChart3} title="Reportes" items={filterInfoItems(reportItems, cleanStaffSearch)} />}
        {mode === 'hr' && <AdminInfoPanel icon={ClipboardIcon} title="HR Reports" items={filterInfoItems(hrItems, cleanStaffSearch)} />}
        {mode === 'users' && <EntityManager entity="users" fields={userFields} icon={UserCog} items={filterEntityItems(catalog.users || [], cleanStaffSearch)} metric={(item) => item.role || 'usuario'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Usuarios" />}
        {mode === 'permissions' && <EntityManager entity="permissions" fields={permissionFields} icon={Shield} items={filterEntityItems(catalog.permissions || [], cleanStaffSearch)} metric={(item) => item.scope || item.status || 'Permiso'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Permisos" />}
        {mode === 'stores' && <EntityManager entity="stores" fields={storeFields} icon={Store} items={filterEntityItems(catalog.stores || [], cleanStaffSearch)} metric={(item) => item.address || item.status || 'Tienda'} onCreate={onCreateEntity} onDelete={onDeleteEntity} onUpdate={onUpdateEntity} title="Tiendas" />}
        {mode === 'settings' && <AdminInfoPanel icon={Settings} title="Configuracion" items={filterInfoItems(settingItems, cleanStaffSearch)} />}
      </div>
    </section>
  );
}

function AdminInfoPanel({ icon: Icon, items, title }) {
  return (
    <div className="admin-info-panel">
      <div className="section-heading">
        <h2><Icon size={20} /> {title}</h2>
      </div>
      {items.length ? (
        <div className="admin-info-list">
          {items.map((item) => (
            <article key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">No hay resultados en esta seccion.</div>
      )}
    </div>
  );
}

function ClipboardIcon(props) {
  return <FileText {...props} />;
}

function CashierDashboard({ authUser, onLogout, onRefreshData, onSubmitSale, products }) {
  const available = products.filter((product) => product.stock > 0).length;
  const lowStock = products.filter((product) => product.stock > 0 && product.stock <= 6).length;

  return (
    <section className="cashier-dashboard">
      <div className="cashier-header">
        <div>
          <span>{authUser.role}</span>
          <h1>Punto de venta</h1>
          <p>Cobro rapido, busqueda de productos y stock disponible para atencion en tienda.</p>
        </div>
        <div className="cashier-actions">
          <button type="button" onClick={onRefreshData}>Sincronizar</button>
          <button type="button" onClick={onLogout}>Salir</button>
        </div>
      </div>
      <div className="cashier-strip">
        <MetricCard icon={Package} label="Disponibles" value={available} />
        <MetricCard icon={Bell} label="Stock bajo" value={lowStock} />
        <MetricCard icon={CreditCard} label="Caja" value="Abierta" />
      </div>
      <PosPanel cashierMode onRefreshData={onRefreshData} onSubmitSale={onSubmitSale} products={products} />
    </section>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <article className="metric-card">
      <Icon size={22} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function OrdersPanel({ orders, title }) {
  return (
    <div className="inventory-panel">
      <div className="section-heading">
        <h2>{title}</h2>
      </div>
      {orders.length ? (
        <div className="orders-list compact admin-orders">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div>
                <strong>{order.id}</strong>
                <span>{new Date(order.createdAt).toLocaleString('es-GT')}</span>
              </div>
              <b>{order.channel || order.status}</b>
              <p>{order.items.length} productos</p>
              <h3>{order.totalLabel}</h3>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">No hay movimientos todavia.</div>
      )}
    </div>
  );
}

const categoryFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'description', label: 'Descripcion' },
  { name: 'status', label: 'Estado' },
];
function subcategoryFields(categories) {
  return [
    { name: 'name', label: 'Nombre', required: true },
    { name: 'categoryId', label: 'Categoria principal', options: categories },
    { name: 'status', label: 'Estado' },
  ];
}
const brandFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'notes', label: 'Notas' },
  { name: 'status', label: 'Estado' },
];
const supplierFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'contact', label: 'Contacto' },
  { name: 'phone', label: 'Telefono' },
  { name: 'status', label: 'Estado' },
];
const permissionFields = [
  { name: 'name', label: 'Rol o permiso', required: true },
  { name: 'scope', label: 'Alcance' },
  { name: 'status', label: 'Estado' },
];
const storeFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'address', label: 'Direccion' },
  { name: 'status', label: 'Estado' },
];
const ecommerceSectionFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'sortOrder', label: 'Orden', type: 'number' },
  { name: 'status', label: 'Estado' },
];
const userFields = [
  { name: 'name', label: 'Nombre', required: true },
  { name: 'email', label: 'Correo', required: true, type: 'email' },
  { name: 'phone', label: 'Telefono' },
  { name: 'role', label: 'Rol', options: [{ id: 'administrador', name: 'Administrador' }, { id: 'cajero', name: 'Cajero' }, { id: 'cliente', name: 'Cliente' }] },
  { name: 'password', label: 'Password nuevo', type: 'password' },
];

function customerFields(stores) {
  return [
    { name: 'name', label: 'Nombre', required: true },
    { name: 'email', label: 'Correo', type: 'email' },
    { name: 'phone', label: 'Telefono' },
    { name: 'storeId', label: 'Tienda asignada', options: stores },
    { name: 'status', label: 'Estado' },
  ];
}

function EntityManager({ entity, fields, icon: Icon, items, metric, onCreate, onDelete, onUpdate, title }) {
  const emptyForm = fields.reduce((acc, field) => ({ ...acc, [field.name]: field.options?.[0]?.id || '' }), {});
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState('');
  const [status, setStatus] = useState({ error: false, loading: false, message: '' });

  function startCreate() {
    setEditingId('');
    setForm(emptyForm);
    setFormOpen(true);
    setStatus({ error: false, loading: false, message: '' });
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm(fields.reduce((acc, field) => ({ ...acc, [field.name]: item[field.name] || '' }), {}));
    setFormOpen(true);
    setOpenMenuId('');
    setStatus({ error: false, loading: false, message: '' });
  }

  function reset() {
    setEditingId('');
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function submit(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      if (editingId) {
        await onUpdate(entity, editingId, form);
      } else {
        await onCreate(entity, form);
      }
      reset();
      setStatus({ error: false, loading: false, message: 'Guardado.' });
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  return (
    <div className="admin-crud">
      <div className="inventory-panel">
        <div className="section-heading entity-heading">
          <h2><Icon size={20} /> {title}</h2>
          <button type="button" onClick={startCreate}><Plus size={16} /> Agregar</button>
        </div>
        {formOpen && (
          <Modal title={editingId ? `Editar ${title.toLowerCase()}` : `Agregar ${title.toLowerCase()}`} onClose={reset}>
            <form className="admin-form modal-form" onSubmit={submit}>
              <div className="responsive-form-grid">
                {fields.map((field) => (
                  <FieldControl key={field.name} label={field.label}>
                    {field.options ? (
                      <select name={field.name} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} value={form[field.name] || ''}>
                        {field.options.map((option) => (
                          <option key={option.id} value={option.id}>{option.name}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        name={field.name}
                        onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                        placeholder={field.label}
                        required={field.required}
                        type={field.type || 'text'}
                        value={form[field.name] || ''}
                      />
                    )}
                  </FieldControl>
                ))}
              </div>
              <div className="form-row compact-actions">
                <button type="submit" disabled={status.loading}>{status.loading ? 'Guardando...' : editingId ? 'Actualizar' : 'Guardar'}</button>
                <button className="secondary-button" type="button" onClick={reset}>Cancelar</button>
              </div>
              {status.message && <p className={status.error ? 'form-message error' : 'form-message'}>{status.message}</p>}
            </form>
          </Modal>
        )}
        <div className="entity-list">
          {items.length ? items.map((item) => (
            <article key={item.id}>
              <div>
                <strong>{item.name || item.email || item.id}</strong>
                <span>{metric(item)}</span>
              </div>
              <div className="row-actions">
                <button aria-label="Acciones" className="icon-button" type="button" onClick={() => setOpenMenuId(openMenuId === item.id ? '' : item.id)}>
                  <MoreVertical size={17} />
                </button>
                {openMenuId === item.id && (
                  <div className="action-menu">
                    <button type="button" onClick={() => startEdit(item)}>Editar</button>
                    <button className="danger-action" type="button" onClick={() => { setOpenMenuId(''); onDelete(entity, item.id); }}>Eliminar</button>
                  </div>
                )}
              </div>
            </article>
          )) : <div className="empty-state">No hay registros.</div>}
        </div>
      </div>
    </div>
  );
}

function Modal({ children, onClose, title }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-panel" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button aria-label="Cerrar modal" className="icon-button" type="button" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

function FieldControl({ children, label }) {
  return (
    <label className="field-control">
      <span>{label}</span>
      {children}
    </label>
  );
}

function ProductAdmin({ catalog, categories, onCreateProduct, onUpdateProduct, products }) {
  const emptyProductForm = {
    badge: 'Nuevo',
    brandId: catalog.brands?.[0]?.id || '',
    categoryId: catalog.categories?.[0]?.id || '',
    cost: '',
    image: '',
    name: '',
    oldPrice: '',
    price: '',
    sectionId: catalog.ecommerceSections?.[0]?.id || '',
    storeId: catalog.stores?.[0]?.id || '',
    subcategoryId: catalog.subcategories?.[0]?.id || '',
    stock: '',
  };
  const [form, setForm] = useState(emptyProductForm);
  const [formOpen, setFormOpen] = useState(false);
  const [status, setStatus] = useState({ error: false, loading: false, message: '' });
  const [editingProduct, setEditingProduct] = useState(null);

  useEffect(() => {
    if (!formOpen && !editingProduct) {
      setForm(emptyProductForm);
    }
  }, [catalog.brands?.length, catalog.categories?.length, catalog.ecommerceSections?.length, catalog.stores?.length, catalog.subcategories?.length]);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, form);
      } else {
        await onCreateProduct(form);
      }
      setForm(emptyProductForm);
      setFormOpen(false);
      setEditingProduct(null);
      setStatus({ error: false, loading: false, message: 'Producto guardado para ecommerce y POS.' });
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  function editProduct(product) {
    setEditingProduct(product);
    setFormOpen(true);
    setForm({
      badge: product.badge || '',
      brandId: product.brandId || catalog.brands?.[0]?.id || '',
      categoryId: product.categoryId || catalog.categories?.find((category) => category.name === product.category)?.id || '',
      cost: product.cost || '',
      image: product.image || '',
      name: product.name || '',
      oldPrice: product.oldPrice || '',
      price: product.price || '',
      sectionId: product.sectionId || catalog.ecommerceSections?.find((section) => section.name === product.section)?.id || catalog.ecommerceSections?.[0]?.id || '',
      storeId: product.storeId || catalog.stores?.[0]?.id || '',
      subcategoryId: product.subcategoryId || catalog.subcategories?.find((subcategory) => subcategory.name === product.subcategory)?.id || '',
      stock: product.stock || '',
    });
  }

  function startCreate() {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setFormOpen(true);
    setStatus({ error: false, loading: false, message: '' });
  }

  function closeEditor() {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setFormOpen(false);
  }

  const availableSubcategories = (catalog.subcategories || []).filter((subcategory) => (
    !form.categoryId || subcategory.categoryId === form.categoryId
  ));

  return (
    <div className="admin-crud">
      <div className="inventory-panel">
        <div className="section-heading entity-heading">
          <h2>Productos</h2>
          <button type="button" onClick={startCreate}><Plus size={16} /> Agregar producto</button>
        </div>
        {formOpen && (
          <Modal title={editingProduct ? 'Editar producto' : 'Agregar producto'} onClose={closeEditor}>
            <form className="admin-form modal-form" onSubmit={submit}>
              <div className="responsive-form-grid product-form-grid">
                <FieldControl label="Nombre del producto">
                  <input name="name" onChange={updateField} placeholder="Nombre del producto" required value={form.name} />
                </FieldControl>
                <FieldControl label="Costo interno">
                  <input min="0" name="cost" onChange={updateField} placeholder="Costo Q" required type="number" value={form.cost} />
                </FieldControl>
                <FieldControl label="Precio de venta">
                  <input min="0" name="price" onChange={updateField} placeholder="Precio Q" required type="number" value={form.price} />
                </FieldControl>
                <FieldControl label="Precio anterior">
                  <input min="0" name="oldPrice" onChange={updateField} placeholder="Precio anterior" type="number" value={form.oldPrice} />
                </FieldControl>
                <FieldControl label="Inventario inicial">
                  <input min="0" name="stock" onChange={updateField} placeholder="Inventario" required type="number" value={form.stock} />
                </FieldControl>
                <FieldControl label="Etiqueta comercial">
                  <input name="badge" onChange={updateField} placeholder="Etiqueta" value={form.badge} />
                </FieldControl>
                <FieldControl label="Sección del ecommerce">
                  <select name="sectionId" onChange={updateField} value={form.sectionId}>
                    <option value="">Seleccionar seccion ecommerce</option>
                    {(catalog.ecommerceSections || []).map((section) => (
                      <option key={section.id} value={section.id}>{section.name}</option>
                    ))}
                  </select>
                </FieldControl>
                <FieldControl label="Categoría">
                  <select name="categoryId" onChange={(event) => setForm({ ...form, categoryId: event.target.value, subcategoryId: '' })} value={form.categoryId}>
                    <option value="">Seleccionar categoria</option>
                    {(catalog.categories || []).map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </FieldControl>
                <FieldControl label="Subcategoría">
                  <select name="subcategoryId" onChange={updateField} value={form.subcategoryId}>
                    <option value="">Seleccionar subcategoria</option>
                    {availableSubcategories.map((subcategory) => (
                      <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>
                    ))}
                  </select>
                </FieldControl>
                <FieldControl label="Marca">
                  <select name="brandId" onChange={updateField} value={form.brandId}>
                    <option value="">Seleccionar marca</option>
                    {(catalog.brands || []).map((brand) => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                </FieldControl>
                <FieldControl label="Tienda">
                  <select name="storeId" onChange={updateField} value={form.storeId}>
                    <option value="">Seleccionar tienda</option>
                    {(catalog.stores || []).map((store) => (
                      <option key={store.id} value={store.id}>{store.name}</option>
                    ))}
                  </select>
                </FieldControl>
                <FieldControl label="Imagen del producto">
                  <input name="image" onChange={updateField} placeholder="URL de imagen opcional" value={form.image} />
                </FieldControl>
              </div>
              <div className="form-row compact-actions">
                <button type="submit" disabled={status.loading}>{status.loading ? 'Guardando...' : editingProduct ? 'Actualizar producto' : 'Guardar producto'}</button>
                <button className="secondary-button" type="button" onClick={closeEditor}>Cancelar</button>
              </div>
              {status.message && <p className={status.error ? 'form-message error' : 'form-message'}>{status.message}</p>}
            </form>
          </Modal>
        )}
        <InventoryTable canEdit catalog={catalog} onUpdateProduct={onUpdateProduct} products={products} onEditProduct={editProduct} />
      </div>
    </div>
  );
}

function InventoryManager({ catalog, products, title }) {
  const [brandFilter, setBrandFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [reportOpen, setReportOpen] = useState(false);

  const filteredInventory = products.filter((product) => (
    (categoryFilter === 'all' || product.categoryId === categoryFilter || product.category === categoryFilter)
    && (brandFilter === 'all' || product.brandId === brandFilter || product.brand === brandFilter)
  ));
  const totalUnits = filteredInventory.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const totalCost = filteredInventory.reduce((sum, product) => sum + Number(product.cost || 0) * Number(product.stock || 0), 0);
  const totalValue = filteredInventory.reduce((sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0), 0);
  const totalMargin = totalValue - totalCost;
  const marginPercent = totalValue > 0 ? (totalMargin / totalValue) * 100 : 0;
  const lowStock = filteredInventory.filter((product) => Number(product.stock || 0) <= 6);
  const costLabel = new Intl.NumberFormat('es-GT', { currency: 'GTQ', style: 'currency' }).format(totalCost).replace('GTQ', 'Q');
  const moneyLabel = new Intl.NumberFormat('es-GT', { currency: 'GTQ', style: 'currency' }).format(totalValue).replace('GTQ', 'Q');
  const marginLabel = new Intl.NumberFormat('es-GT', { currency: 'GTQ', style: 'currency' }).format(totalMargin).replace('GTQ', 'Q');
  const categoryName = catalog.categories?.find((category) => category.id === categoryFilter)?.name || 'Todas';
  const brandName = catalog.brands?.find((brand) => brand.id === brandFilter)?.name || 'Todas';

  function resetFilters() {
    setBrandFilter('all');
    setCategoryFilter('all');
  }

  return (
    <div className="inventory-manager">
      <div className="inventory-toolbar">
        <div>
          <span>Filtros de inventario</span>
          <strong>{title}</strong>
        </div>
        <select onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}>
          <option value="all">Todas las categorias</option>
          {(catalog.categories || []).map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <select onChange={(event) => setBrandFilter(event.target.value)} value={brandFilter}>
          <option value="all">Todas las marcas</option>
          {(catalog.brands || []).map((brand) => (
            <option key={brand.id} value={brand.id}>{brand.name}</option>
          ))}
        </select>
        <button className="secondary-button" type="button" onClick={resetFilters}>Limpiar</button>
        <button type="button" onClick={() => setReportOpen(!reportOpen)}><BarChart3 size={16} /> Reporte</button>
      </div>
      <div className="inventory-summary-grid">
        <MetricCard icon={Package} label="Productos" value={filteredInventory.length} />
        <MetricCard icon={Boxes} label="Unidades" value={totalUnits} />
        <MetricCard icon={BarChart3} label="Inversion" value={costLabel} />
        <MetricCard icon={CreditCard} label="Margen" value={marginLabel} />
      </div>
      {reportOpen && (
        <div className="inventory-report">
          <div className="section-heading">
            <h2>Reporte de inventario</h2>
          </div>
          <div className="admin-info-list">
            <article><span>Categoria</span><strong>{categoryName}</strong></article>
            <article><span>Marca</span><strong>{brandName}</strong></article>
            <article><span>Productos filtrados</span><strong>{filteredInventory.length}</strong></article>
            <article><span>Unidades disponibles</span><strong>{totalUnits}</strong></article>
            <article><span>Inversion en costo</span><strong>{costLabel}</strong></article>
            <article><span>Venta estimada</span><strong>{moneyLabel}</strong></article>
            <article><span>Margen estimado</span><strong>{marginLabel}</strong></article>
            <article><span>Margen porcentual</span><strong>{marginPercent.toFixed(1)}%</strong></article>
            <article><span>Alertas de stock</span><strong>{lowStock.length}</strong></article>
          </div>
          <InventoryTable products={lowStock} title="Productos con stock bajo en este reporte" />
        </div>
      )}
      <InventoryTable products={filteredInventory} title="Detalle de inventario" />
    </div>
  );
}

function InventoryTable({ canDelete = false, canEdit = false, onDeleteProduct, onEditProduct, onUpdateProduct, products, title = 'Inventario ecommerce' }) {
  const [openMenuId, setOpenMenuId] = useState('');
  const hasActions = (canEdit && onEditProduct) || canDelete;

  return (
    <div className="inventory-panel">
      <div className="section-heading">
        <h2>{title}</h2>
      </div>
      <div className="inventory-list">
        {products.map((product) => (
          <article key={product.id}>
            <img src={product.image} alt="" />
            <div>
              <strong>{product.name}</strong>
              <span>{product.category}{product.subcategory ? ` · ${product.subcategory}` : ''}{product.brand ? ` · ${product.brand}` : ''}{product.store ? ` · ${product.store}` : ''}</span>
              {(product.costLabel || product.marginLabel) && <span>Costo {product.costLabel || 'Q0.00'} · Margen {product.marginLabel || 'Q0.00'} ({product.marginPercentLabel || '0.0%'})</span>}
            </div>
            <b>{product.priceLabel}</b>
            <small className={product.stock < 6 ? 'stock low' : 'stock'}>{product.stock} disp.</small>
            {hasActions && (
              <div className="row-actions">
                <button aria-label="Acciones de producto" className="icon-button" type="button" onClick={() => setOpenMenuId(openMenuId === product.id ? '' : product.id)}>
                  <MoreVertical size={17} />
                </button>
                {openMenuId === product.id && (
                  <div className="action-menu">
                    {canEdit && onEditProduct && <button type="button" onClick={() => { setOpenMenuId(''); onEditProduct(product); }}>Editar</button>}
                    {canDelete && <button className="danger-action" type="button" onClick={() => { setOpenMenuId(''); onDeleteProduct(product.id); }}>Eliminar</button>}
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
        {!products.length && <div className="empty-state">No hay productos para mostrar.</div>}
      </div>
    </div>
  );
}

function PosPanel({ cashierMode = false, initialSearch = '', onSubmitSale, products }) {
  const [items, setItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [customerName, setCustomerName] = useState('');
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState({ error: false, loading: false, message: '' });

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  const filteredProducts = products
    .filter((product) => !search || normalizeProduct(product).includes(normalizeText(search)))
    .slice(0, 12);

  const saleLines = items
    .map((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      return product ? { ...item, product, subtotal: product.price * item.quantity } : null;
    })
    .filter(Boolean);

  const total = saleLines.reduce((sum, item) => sum + item.subtotal, 0);
  const totalLabel = new Intl.NumberFormat('es-GT', { currency: 'GTQ', style: 'currency' }).format(total).replace('GTQ', 'Q');

  function addProduct(product) {
    setItems((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current.map((item) => (
          item.productId === product.id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item
        ));
      }
      return [...current, { productId: product.id, quantity: 1 }];
    });
  }

  function updateQuantity(productId, quantity) {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product) return;
    if (quantity < 1) {
      setItems((current) => current.filter((item) => item.productId !== productId));
      return;
    }
    setItems((current) => current.map((item) => (
      item.productId === productId ? { ...item, quantity: Math.min(quantity, product.stock) } : item
    )));
  }

  async function submit(event) {
    event.preventDefault();
    setStatus({ error: false, loading: true, message: '' });
    try {
      const sale = await onSubmitSale({ customerName, items, paymentMethod });
      setItems([]);
      setCustomerName('');
      setStatus({ error: false, loading: false, message: `Venta ${sale.id} registrada.` });
    } catch (error) {
      setStatus({ error: true, loading: false, message: error.message });
    }
  }

  return (
    <div className={cashierMode ? 'pos-grid cashier-pos' : 'pos-grid'}>
      <div className="pos-products">
        <div className="pos-search">
          <Search size={18} />
          <input onChange={(event) => setSearch(event.target.value)} placeholder="Buscar para vender en tienda..." value={search} />
        </div>
        <div className="pos-product-list">
          {filteredProducts.map((product) => (
            <button disabled={product.stock <= 0} key={product.id} type="button" onClick={() => addProduct(product)}>
              <img src={product.image} alt="" />
              <span>{product.name}</span>
              <b>{product.priceLabel}</b>
              <small>{product.stock} disp.</small>
            </button>
          ))}
        </div>
      </div>
      <form className="pos-ticket" onSubmit={submit}>
        <h2>Ticket POS</h2>
        <input onChange={(event) => setCustomerName(event.target.value)} placeholder="Cliente opcional" value={customerName} />
        <select onChange={(event) => setPaymentMethod(event.target.value)} value={paymentMethod}>
          <option>Efectivo</option>
          <option>Tarjeta</option>
          <option>Transferencia</option>
        </select>
        <div className="ticket-lines">
          {saleLines.length ? saleLines.map((item) => (
            <article key={item.productId}>
              <div>
                <strong>{item.product.name}</strong>
                <span>{item.product.priceLabel}</span>
              </div>
              <div className="qty-control">
                <button type="button" onClick={() => updateQuantity(item.productId, item.quantity - 1)}><Minus size={15} /></button>
                <span>{item.quantity}</span>
                <button type="button" onClick={() => updateQuantity(item.productId, item.quantity + 1)} disabled={item.quantity >= item.product.stock}>
                  <Plus size={15} />
                </button>
              </div>
            </article>
          )) : (
            <div className="empty-state">Agrega productos para iniciar una venta.</div>
          )}
        </div>
        <div className="cart-total">
          <span>Total</span>
          <strong>{totalLabel}</strong>
        </div>
        <button type="submit" disabled={!items.length || status.loading}>{status.loading ? 'Cobrando...' : 'Cobrar y descontar inventario'}</button>
        {status.message && <p className={status.error ? 'form-message error' : 'form-message'}>{status.message}</p>}
      </form>
    </div>
  );
}

function normalizeProduct(product) {
  return normalizeText(`${product.name} ${product.category} ${product.subcategory || ''} ${product.brand || ''} ${product.section} ${product.badge || ''}`);
}

function normalizeOrder(order) {
  const items = (order.items || []).map((item) => item.product?.name || item.productId || '').join(' ');
  const customer = order.customer ? Object.values(order.customer).join(' ') : '';
  return normalizeText(`${order.id} ${order.channel} ${order.status} ${order.totalLabel} ${customer} ${items}`);
}

function filterInfoItems(items, query) {
  if (!query) return items;
  return items.filter((item) => normalizeText(`${item.label} ${item.value}`).includes(query));
}

function filterEntityItems(items, query) {
  if (!query) return items;
  return items.filter((item) => normalizeText(Object.values(item).join(' ')).includes(query));
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function CartDrawer({ authUser, cart, checkoutStatus, onCheckout, onClose, onRemove, onUpdate, open }) {
  const [form, setForm] = useState({ address: '', email: '', name: '', phone: '' });

  useEffect(() => {
    if (authUser?.role === 'cliente') {
      setForm({
        address: authUser.address || '',
        email: authUser.email || '',
        name: authUser.name || '',
        phone: authUser.phone || '',
      });
    }
  }, [authUser]);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function submit(event) {
    event.preventDefault();
    onCheckout(form);
  }

  return (
    <div className={open ? 'cart-overlay open' : 'cart-overlay'} aria-hidden={!open}>
      <aside className="cart-drawer" aria-label="Carrito de compras">
        <div className="cart-header">
          <div>
            <strong>Mi carreta</strong>
            <span>{cart.count} productos</span>
          </div>
          <button type="button" aria-label="Cerrar carrito" onClick={onClose}><X size={22} /></button>
        </div>

        <div className="cart-items">
          {cart.items.length ? cart.items.map((item) => (
            <article className="cart-item" key={item.productId}>
              <img src={item.product.image} alt={item.product.name} />
              <div>
                <h3>{item.product.name}</h3>
                <strong>{item.subtotalLabel}</strong>
                <div className="qty-control">
                  <button type="button" onClick={() => onUpdate(item.productId, item.quantity - 1)} disabled={item.quantity <= 1}>
                    <Minus size={15} />
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => onUpdate(item.productId, item.quantity + 1)} disabled={item.quantity >= item.product.stock}>
                    <Plus size={15} />
                  </button>
                  <button type="button" className="remove-button" onClick={() => onRemove(item.productId)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          )) : (
            <div className="empty-state">Tu carreta esta vacia.</div>
          )}
        </div>

        <form className="checkout-form" onSubmit={submit}>
          <div className="cart-total">
            <span>Total</span>
            <strong>{cart.totalLabel}</strong>
          </div>
          <input name="name" onChange={updateField} placeholder="Nombre completo" required value={form.name} />
          <input name="email" onChange={updateField} placeholder="Correo electronico" required type="email" value={form.email} />
          <input name="phone" onChange={updateField} placeholder="Telefono" value={form.phone} />
          <input name="address" onChange={updateField} placeholder="Direccion de entrega" required value={form.address} />
          <button type="submit" disabled={!cart.items.length || checkoutStatus.loading}>
            {checkoutStatus.loading ? 'Procesando...' : 'Finalizar compra'}
          </button>
          {checkoutStatus.message && <p className={checkoutStatus.error ? 'form-message error' : 'form-message'}>{checkoutStatus.message}</p>}
        </form>
      </aside>
    </div>
  );
}

function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [adminCatalog, setAdminCatalog] = useState({
    brands: [],
    categories: [],
    customers: [],
    ecommerceSections: [],
    permissions: [],
    stores: [],
    subcategories: [],
    suppliers: [],
    users: [],
  });
  const [allProducts, setAllProducts] = useState([]);
  const [authUser, setAuthUser] = useState(null);
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState({ error: false, loading: false, message: '' });
  const [customOrders, setCustomOrders] = useState([]);
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [savedSearches, setSavedSearches] = useState([]);

  const sections = useMemo(() => home?.sections || [], [home]);

  useEffect(() => {
    Promise.all([loadStorefront(), api('/auth/me')])
      .then(([, authPayload]) => setAuthUser(authPayload.user || null))
      .catch((error) => setNotice(error.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(getInitialPage());
      setResults(null);
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (activePage === 'mis-ordenes' || activePage === 'pos') loadOrders();
  }, [activePage]);

  useEffect(() => {
    if (authUser?.role === 'cliente') loadCustomerData();
    if (authUser && ['administrador', 'cajero'].includes(authUser.role)) loadAdminCatalog();
  }, [authUser]);

  function navigate(page) {
    setActivePage(page);
    setResults(null);
    setMenuOpen(false);
    window.location.hash = page === 'home' ? '' : page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function refreshCart() {
    const payload = await api('/cart');
    setCart(payload.cart || EMPTY_CART);
  }

  async function loadStorefront() {
    const [homePayload, cartPayload, productsPayload] = await Promise.all([api('/home'), api('/cart'), api('/products')]);
    setHome(homePayload);
    setCart(cartPayload.cart || EMPTY_CART);
    setAllProducts(productsPayload.products || []);
  }

  async function loadAdminCatalog() {
    const catalogPayload = await api('/admin/catalog');
    setAdminCatalog(catalogPayload);
  }

  async function login(form) {
    const payload = await api('/auth/login', {
      body: JSON.stringify(form),
      method: 'POST',
    });
    localStorage.setItem('polvorinAuthToken', payload.token);
    setAuthUser(payload.user);
    setNotice(`Bienvenido, ${payload.user.name}.`);
    navigate(payload.user.role === 'cliente' ? 'cuenta' : 'pos');
  }

  async function register(form) {
    const payload = await api('/auth/register', {
      body: JSON.stringify(form),
      method: 'POST',
    });
    localStorage.setItem('polvorinAuthToken', payload.token);
    setAuthUser(payload.user);
    setNotice(`Cuenta creada para ${payload.user.name}.`);
    navigate('cuenta');
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Local logout still clears the token if the session already expired.
    }
    localStorage.removeItem('polvorinAuthToken');
    setAuthUser(null);
    setCustomOrders([]);
    setSavedSearches([]);
    setNotice('Sesion cerrada.');
    navigate('home');
  }

  async function loadOrders() {
    try {
      const payload = await api('/orders');
      setOrders(payload.orders || []);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function loadCustomerData() {
    try {
      const [ordersPayload, searchesPayload, requestsPayload] = await Promise.all([
        api('/orders'),
        api('/customer/searches'),
        api('/customer/custom-orders'),
      ]);
      setOrders(ordersPayload.orders || []);
      setSavedSearches(searchesPayload.searches || []);
      setCustomOrders(requestsPayload.customOrders || []);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function updateCustomerProfile(profile) {
    const payload = await api('/customer/profile', {
      body: JSON.stringify(profile),
      method: 'PATCH',
    });
    setAuthUser(payload.user);
    setNotice('Perfil actualizado.');
  }

  async function saveSearch(queryText) {
    const payload = await api('/customer/searches', {
      body: JSON.stringify({ query: queryText }),
      method: 'POST',
    });
    setSavedSearches(payload.searches || []);
    setNotice('Busqueda guardada en tu cuenta.');
  }

  async function deleteSavedSearch(searchId) {
    const payload = await api(`/customer/searches/${encodeURIComponent(searchId)}`, { method: 'DELETE' });
    setSavedSearches(payload.searches || []);
  }

  async function createCustomOrder(form) {
    const payload = await api('/customer/custom-orders', {
      body: JSON.stringify(form),
      method: 'POST',
    });
    setCustomOrders(payload.customOrders || []);
    setNotice('Pedido personalizado enviado.');
  }

  async function addToCart(productId) {
    try {
      const payload = await api('/cart/items', {
        body: JSON.stringify({ productId, quantity: 1 }),
        method: 'POST',
      });
      setCart(payload.cart);
      setCartOpen(true);
      setNotice('Producto agregado a la carreta.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function updateCartItem(productId, quantity) {
    if (quantity < 1) return;
    const payload = await api(`/cart/items/${encodeURIComponent(productId)}`, {
      body: JSON.stringify({ quantity }),
      method: 'PATCH',
    });
    setCart(payload.cart);
  }

  async function removeCartItem(productId) {
    const payload = await api(`/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE' });
    setCart(payload.cart);
  }

  async function searchProducts(nextQuery) {
    const cleanQuery = nextQuery.trim();
    if (!cleanQuery) {
      setResults(null);
      return;
    }

    try {
      const payload = await api(`/products?q=${encodeURIComponent(cleanQuery)}`);
      setResults({ products: payload.products, query: cleanQuery });
      setActivePage('home');
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function filterByCategory(category) {
    try {
      const payload = await api(`/products?category=${encodeURIComponent(category)}`);
      setQuery(category);
      setResults({ products: payload.products, query: category });
      setActivePage('home');
      setMenuOpen(false);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function checkout(form) {
    setCheckoutStatus({ error: false, loading: true, message: '' });
    try {
      const payload = await api('/checkout', {
        body: JSON.stringify(form),
        method: 'POST',
      });
      setCart(payload.cart || EMPTY_CART);
      setCheckoutStatus({
        error: false,
        loading: false,
        message: `Orden ${payload.order.id} creada correctamente.`,
      });
      await refreshCart();
      await loadStorefront();
      await loadOrders();
    } catch (error) {
      setCheckoutStatus({ error: true, loading: false, message: error.message });
    }
  }

  async function createProduct(form) {
    const payload = await api('/admin/products', {
      body: JSON.stringify(form),
      method: 'POST',
    });
    setAllProducts(payload.products || allProducts);
    await loadStorefront();
    await loadAdminCatalog();
    setNotice('Producto cargado correctamente.');
  }

  async function updateProduct(productId, form) {
    const payload = await api(`/admin/products/${encodeURIComponent(productId)}`, {
      body: JSON.stringify(form),
      method: 'PATCH',
    });
    setAllProducts(payload.products || allProducts);
    await loadStorefront();
    await loadAdminCatalog();
    setNotice('Producto actualizado correctamente.');
  }

  async function deleteProduct(productId) {
    const payload = await api(`/admin/products/${encodeURIComponent(productId)}`, { method: 'DELETE' });
    setAllProducts(payload.products || []);
    await loadStorefront();
    setNotice('Producto eliminado del inventario.');
  }

  async function createEntity(entity, form) {
    const payload = await api(`/admin/${entity}`, {
      body: JSON.stringify(form),
      method: 'POST',
    });
    setAdminCatalog(payload.catalog || { ...adminCatalog, [entity]: payload[entity] || [] });
    await loadStorefront();
    setNotice('Registro agregado.');
  }

  async function updateEntity(entity, entityId, form) {
    const payload = await api(`/admin/${entity}/${encodeURIComponent(entityId)}`, {
      body: JSON.stringify(form),
      method: 'PATCH',
    });
    setAdminCatalog(payload.catalog || { ...adminCatalog, [entity]: payload[entity] || [] });
    await loadStorefront();
    setNotice('Registro actualizado.');
  }

  async function deleteEntity(entity, entityId) {
    const payload = await api(`/admin/${entity}/${encodeURIComponent(entityId)}`, { method: 'DELETE' });
    setAdminCatalog(payload.catalog || { ...adminCatalog, [entity]: payload[entity] || [] });
    await loadStorefront();
    setNotice('Registro eliminado.');
  }

  async function submitSale(salePayload) {
    const payload = await api('/pos/sales', {
      body: JSON.stringify(salePayload),
      method: 'POST',
    });
    setAllProducts(payload.products || allProducts);
    await Promise.all([loadStorefront(), loadOrders()]);
    setNotice('Venta POS registrada y stock actualizado.');
    return payload.sale;
  }

  function renderContent() {
    if (results) {
      return (
        <SearchResults
          authUser={authUser}
          onAdd={addToCart}
          onClear={() => {
            setQuery('');
            setResults(null);
          }}
          onSaveSearch={saveSearch}
          products={results.products}
          query={results.query}
        />
      );
    }

    if (activePage === 'mis-ordenes') return <OrdersPage orders={orders} onRefresh={loadOrders} />;
    if (activePage === 'cuenta' && !authUser) return <LoginPage onLogin={login} onRegister={register} />;
    if (activePage === 'cuenta' && authUser?.role === 'cliente') {
      return (
        <CustomerPage
          authUser={authUser}
          customOrders={customOrders}
          onCreateCustomOrder={createCustomOrder}
          onDeleteSearch={deleteSavedSearch}
          onRefresh={loadCustomerData}
          onRunSearch={searchProducts}
          onUpdateProfile={updateCustomerProfile}
          orders={orders}
          savedSearches={savedSearches}
        />
      );
    }
    if (activePage === 'pos') {
      if (!authUser) return <LoginPage onLogin={login} onRegister={register} />;
      if (authUser.role === 'cliente') return <CustomerPage authUser={authUser} customOrders={customOrders} onCreateCustomOrder={createCustomOrder} onDeleteSearch={deleteSavedSearch} onRefresh={loadCustomerData} onRunSearch={searchProducts} onUpdateProfile={updateCustomerProfile} orders={orders} savedSearches={savedSearches} />;
      return (
        <StaffPage
          adminCatalog={adminCatalog}
          authUser={authUser}
          categories={home.categories}
          onCreateEntity={createEntity}
          onCreateProduct={createProduct}
          onDeleteEntity={deleteEntity}
          onDeleteProduct={deleteProduct}
          onLogout={logout}
          onRefreshData={loadStorefront}
          onSubmitSale={submitSale}
          onUpdateEntity={updateEntity}
          onUpdateProduct={updateProduct}
          orders={orders}
          products={allProducts}
        />
      );
    }
    if (activePage === 'vender') return <SellerPage />;
    if (activePage === 'cuenta' || activePage === 'ayuda') return <SimplePage type={activePage} />;

    if (pageCopy[activePage]) {
      const config = pageCopy[activePage];
      const products = allProducts.filter(config.filter);
      return <CatalogPage config={config} products={products} onAdd={addToCart} />;
    }

    return (
      <HomePage
        home={home}
        onAdd={addToCart}
        onCategory={filterByCategory}
        onNavigate={navigate}
        sections={sections}
      />
    );
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <Loader2 size={34} />
        <span>Cargando armeria...</span>
      </div>
    );
  }

  if (!home) {
    return (
      <div className="loading-screen">
        <strong>No se pudo cargar la tienda.</strong>
        <span>{notice}</span>
      </div>
    );
  }

  const isInternalPortal = activePage === 'pos' && authUser && ['administrador', 'cajero'].includes(authUser.role);

  if (isInternalPortal) {
    return (
      <>
        {notice && (
          <button className="toast" type="button" onClick={() => setNotice('')}>
            {notice}
          </button>
        )}
        <StaffPage
          adminCatalog={adminCatalog}
          authUser={authUser}
          categories={home.categories}
          onCreateEntity={createEntity}
          onCreateProduct={createProduct}
          onDeleteEntity={deleteEntity}
          onDeleteProduct={deleteProduct}
          onLogout={logout}
          onRefreshData={loadStorefront}
          onSubmitSale={submitSale}
          onUpdateEntity={updateEntity}
          onUpdateProduct={updateProduct}
          orders={orders}
          products={allProducts}
        />
      </>
    );
  }

  return (
    <>
      <Header
        activePage={activePage}
        authUser={authUser}
        cart={cart}
        menuOpen={menuOpen}
        onCartOpen={() => setCartOpen(true)}
        onLogout={logout}
        onNavigate={navigate}
        onSearch={searchProducts}
        query={query}
        setMenuOpen={setMenuOpen}
        setQuery={setQuery}
      />
      {notice && (
        <button className="toast" type="button" onClick={() => setNotice('')}>
          {notice}
        </button>
      )}
      <main className={menuOpen ? 'page-shell menu-open' : 'page-shell'}>
        <CategorySidebar categories={home.categories} onCategory={filterByCategory} />
        <div className="content">{renderContent()}</div>
      </main>
      <CartDrawer
        authUser={authUser}
        cart={cart}
        checkoutStatus={checkoutStatus}
        onCheckout={checkout}
        onClose={() => setCartOpen(false)}
        onRemove={removeCartItem}
        onUpdate={updateCartItem}
        open={cartOpen}
      />
      <footer className="site-footer">
        <img src="/brand/el-polvorin-light-bg.png" alt="Armeria El Polvorin" />
        <span>Ecommerce tactico full-stack local con React y Node.js.</span>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

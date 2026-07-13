const products = require('./catalog-seed.json');

const categories = [
  'Equipo tactico',
  'Defensa personal',
  'Herramientas',
  'Accesorios tacticos',
  'Iluminacion',
  'Botiquines y primeros auxilios',
  'Cuidado y mantenimiento',
  'Seguridad y almacenamiento',
  'Entrenamiento',
  'Ropa y proteccion',
  'Camping y supervivencia',
  'Insumos operativos',
];

const heroSlides = [
  {
    label: 'Equipo profesional',
    title: 'Insumos tacticos para estar preparado',
    copy: 'Herramientas, accesorios, proteccion e iluminacion para seguridad, entrenamiento y defensa personal responsable.',
    cta: 'Ver equipo tactico',
    image: 'https://images.unsplash.com/photo-1534367610401-9f5ed68180aa?auto=format&fit=crop&w=1500&q=85',
  },
  {
    label: 'Defensa personal',
    title: 'Proteccion practica para cada dia',
    copy: 'Soluciones no letales, botiquines, linternas y accesorios pensados para uso legal y responsable.',
    cta: 'Comprar defensa',
    image: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=1500&q=85',
  },
];

const categoryTiles = [
  { name: 'Equipo tactico', image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=500&q=80' },
  { name: 'Defensa personal', image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=500&q=80' },
  { name: 'Herramientas', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=500&q=80' },
  { name: 'Accesorios tacticos', image: 'https://images.unsplash.com/photo-1520975682031-a55dcf61d44f?auto=format&fit=crop&w=500&q=80' },
  { name: 'Iluminacion', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=500&q=80' },
  { name: 'Botiquines y primeros auxilios', image: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&w=500&q=80' },
  { name: 'Cuidado y mantenimiento', image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=500&q=80' },
  { name: 'Seguridad y almacenamiento', image: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=500&q=80' },
];

const promos = [
  {
    theme: 'electronics',
    label: 'Equipo tactico',
    title: 'Arma tu kit operativo',
    copy: 'Chalecos, cinturones, mochilas y accesorios modulares.',
  },
  {
    theme: 'home',
    label: 'Defensa personal',
    title: 'Proteccion responsable',
    copy: 'Soluciones practicas para seguridad personal y emergencias.',
  },
  {
    theme: 'gaming',
    label: 'Herramientas',
    title: 'Listo para campo',
    copy: 'Multiherramientas, iluminacion y mantenimiento.',
  },
];

const sections = ['Equipo tactico', 'Defensa personal', 'Herramientas', 'Accesorios', 'Iluminacion'];

module.exports = {
  categories,
  categoryTiles,
  heroSlides,
  products,
  promos,
  sections,
};

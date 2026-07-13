const crypto = require('crypto');
const db = require('./db');

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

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

db.initializeDatabase(defaultUsers)
  .then(() => {
    console.log('Base de datos PostgreSQL lista.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('No se pudo preparar PostgreSQL.');
    console.error(error.message);
    process.exit(1);
  });

# Base de datos

El backend usa PostgreSQL mediante `DATABASE_URL`.

## Local rapido sin PostgreSQL

Para desarrollo local puedes usar almacenamiento en archivo:

```bash
USE_FILE_DB=true
npm run dev
```

Los datos se guardan en `server/storage/local-db.json`, que no se sube a Git.

## Local

1. Crea una base llamada `el_polvorin`.
2. Copia `.env.example` a `.env`.
3. Ajusta `DATABASE_URL` si tu usuario, password o puerto son distintos.
4. Ejecuta:

```bash
npm run db:migrate
npm run dev
```

## Supabase + Vercel

1. En Supabase, copia el connection string de PostgreSQL.
2. En Vercel, crea estas variables de entorno:

```bash
DATABASE_URL=postgresql://...
PGSSL=true
```

3. Ejecuta la migracion una vez con esa misma `DATABASE_URL`:

```bash
npm run db:migrate
```

El arranque del API tambien intenta crear tablas y sembrar datos base si no existen.

## Modulos persistidos

- Usuarios con roles `administrador`, `cajero` y `cliente`.
- Sesiones de login.
- Productos e inventario compartido entre ecommerce y POS.
- Carritos.
- Ordenes ecommerce y ventas POS.
- Busquedas guardadas por cliente.
- Pedidos personalizados por cliente.

## Catalogo ficticio inicial

El catalogo de prueba ya no esta escrito dentro de la interfaz. Vive en:

```bash
server/catalog-seed.json
```

Cuando ejecutas `npm run db:migrate`, ese catalogo se inserta en PostgreSQL si los productos no existen. Despues el administrador puede agregar productos reales desde el panel, y el ecommerce siempre consume el catalogo desde la API/base de datos.

## Usuarios iniciales

- Administrador: `admin@elpolvorin.local` / `admin123`
- Cajero: `cajero@elpolvorin.local` / `cajero123`
- Cliente: `cliente@elpolvorin.local` / `cliente123`

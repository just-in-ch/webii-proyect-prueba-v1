/**
 * Carga database/schema_completo.sql usando la misma conexión (pool) que
 * ya usa la app — pensado para correrse desde la Shell de Render (o
 * cualquier entorno donde psql no esté disponible o el acceso externo a
 * la base esté restringido). Usa las mismas variables de entorno
 * DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD/DB_SSL que ya tiene
 * configurado el servicio.
 *
 * Uso: node scripts/load-schema.js
 */
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

async function main() {
  const rutaEsquema = path.join(__dirname, '..', 'database', 'schema_completo.sql');
  const sql = fs.readFileSync(rutaEsquema, 'utf8');

  console.log('Cargando esquema en la base de datos...');
  await pool.query(sql);
  console.log('Esquema cargado correctamente.');

  await pool.end();
}

main().catch((err) => {
  console.error('Error al cargar el esquema:', err.message);
  process.exit(1);
});

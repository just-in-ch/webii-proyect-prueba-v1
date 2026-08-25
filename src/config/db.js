require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Render (y la mayoría de Postgres administrados) exigen SSL; un
  // Postgres local o RDS normalmente no. Se activa solo con DB_SSL=true
  // en el .env de ese entorno específico, sin afectar a los demás.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

module.exports = pool;
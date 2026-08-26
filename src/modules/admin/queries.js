const pool = require('../../config/db');

/**
 * Cuenta cuántos administradores existen — se usa para permitir crear el
 * primero sin autenticación (arranque inicial del sistema) y exigir un
 * token de administrador para crear cualquiera después de ese.
 */
const contarAdministradores = () => {
  return pool.query('SELECT COUNT(*)::int AS total FROM administradores')
    .then(({ rows }) => rows[0].total);
};

const obtenerPorCorreo = (correo) => {
  return pool.query('SELECT * FROM administradores WHERE correo = $1', [correo])
    .then(({ rows }) => rows[0] || null);
};

const obtenerIdRolAdministrador = () => {
  return pool.query("SELECT id_rol FROM roles WHERE nombre_rol = 'ADMINISTRADOR'")
    .then(({ rows }) => (rows[0] ? rows[0].id_rol : null));
};

const crear = ({ nombre, correo, password_hash, id_rol }) => {
  return pool.query(
    `INSERT INTO administradores (nombre, correo, password_hash, id_rol)
     VALUES ($1, $2, $3, $4)
     RETURNING id_administrador, nombre, correo, id_rol, activo, fecha_creacion`,
    [nombre, correo, password_hash, id_rol]
  ).then(({ rows }) => rows[0]);
};

const actualizarUltimoAcceso = (idAdministrador) => {
  return pool.query(
    'UPDATE administradores SET ultimo_acceso = NOW() WHERE id_administrador = $1',
    [idAdministrador]
  );
};

module.exports = {
  contarAdministradores,
  obtenerPorCorreo,
  obtenerIdRolAdministrador,
  crear,
  actualizarUltimoAcceso,
};

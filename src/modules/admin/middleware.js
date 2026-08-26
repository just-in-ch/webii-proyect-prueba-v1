const jwt = require('jsonwebtoken');
const queries = require('./queries');

/**
 * Exige un JWT de administrador válido en `Authorization: Bearer <token>`
 * (el que devuelve POST /api/admin/login). Deja el payload en req.admin.
 */
const requireAdmin = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    const error = new Error('Falta el token de administrador (header Authorization: Bearer <token>)');
    error.status = 401;
    return next(error);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.tipo !== 'administrador') {
      throw new Error('El token no corresponde a una cuenta de administrador');
    }
    req.admin = payload;
    next();
  } catch {
    const error = new Error('Token de administrador inválido o expirado');
    error.status = 401;
    next(error);
  }
};

/**
 * Para POST /api/admin/administradores: si todavía no existe ningún
 * administrador, permite crear el primero sin autenticación (arranque
 * inicial del sistema). En cuanto exista al menos uno, exige un token de
 * administrador válido para poder crear más.
 */
const allowBootstrapOrRequireAdmin = async (req, res, next) => {
  const total = await queries.contarAdministradores();
  if (total === 0) return next();
  return requireAdmin(req, res, next);
};

module.exports = { requireAdmin, allowBootstrapOrRequireAdmin };

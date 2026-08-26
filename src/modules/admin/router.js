const express = require('express');
const router = express.Router();
const controller = require('./controller');
const { requireAdmin, allowBootstrapOrRequireAdmin } = require('./middleware');
const wrap = require('../../utils/wrap');

/**
 * Módulo /api/admin — panel de administrador. Reutiliza los servicios ya
 * existentes de /contribuyentes (Integrante 1) y /certificate (Integrante 2)
 * vía require(), sin modificar sus archivos — igual patrón que /api/documentos.
 * Usa la tabla `administradores` del esquema, que ya existía pero no se
 * usaba en ningún lugar del proyecto.
 */

/**
 * POST /api/admin/administradores
 * Crea una cuenta de administrador. Si todavía no existe ninguna, no pide
 * autenticación (arranque inicial); si ya existe al menos una, exige un
 * token de administrador válido (Authorization: Bearer <token>).
 * Body: { nombre, correo, password }  (password: mín. 8 caracteres)
 * Respuesta: 201 con el administrador creado (sin password_hash).
 * Errores: 400 (campos faltantes/contraseña corta), 401 (falta token
 * cuando ya hay administradores), 409 (correo duplicado).
 */
router.post('/administradores', wrap(allowBootstrapOrRequireAdmin), wrap(controller.crearAdministrador));

/**
 * POST /api/admin/login
 * Body: { correo, password }
 * Respuesta: 200 con { success: true, token, administrador }.
 * Errores: 401 (credenciales inválidas), 403 (cuenta desactivada).
 */
router.post('/login', wrap(controller.login));

/**
 * GET /api/admin/contribuyentes  (requiere token de administrador)
 * Lista TODOS los contribuyentes registrados (cualquier estado), para
 * poder buscar/consultar si alguien ya existe en la base de datos.
 */
router.get('/contribuyentes', wrap(requireAdmin), wrap(controller.todosLosContribuyentes));

/**
 * GET /api/admin/contribuyentes/pendientes  (requiere token de administrador)
 * Lista los contribuyentes en estado PENDIENTE, listos para aprobar.
 */
router.get('/contribuyentes/pendientes', wrap(requireAdmin), wrap(controller.contribuyentesPendientes));

/**
 * PATCH /api/admin/contribuyentes/:id/activar  (requiere token de administrador)
 * Aprueba la cuenta: cambia su estado a ACTIVO.
 */
router.patch('/contribuyentes/:id/activar', wrap(requireAdmin), wrap(controller.activarContribuyente));

/**
 * GET /api/admin/solicitudes/pendientes  (requiere token de administrador)
 * Lista las solicitudes de certificado en estado PENDIENTE.
 */
router.get('/solicitudes/pendientes', wrap(requireAdmin), wrap(controller.solicitudesPendientes));

/**
 * POST /api/admin/solicitudes/:id/emitir  (requiere token de administrador)
 * Aprueba y emite el certificado (genera el par de llaves RSA vía /crypto).
 */
router.post('/solicitudes/:id/emitir', wrap(requireAdmin), wrap(controller.emitirCertificado));

module.exports = router;

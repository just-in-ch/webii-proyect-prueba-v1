const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const contribuyentesService = require('../contribuyentes/service');
const certificateService = require('../certificate/service');
const queries = require('./queries');

const crearAdministrador = async ({ nombre, correo, password }) => {
  if (!nombre || !correo || !password) {
    const error = new Error('nombre, correo y password son obligatorios');
    error.status = 400;
    throw error;
  }
  if (password.length < 8) {
    const error = new Error('La contraseña debe tener al menos 8 caracteres');
    error.status = 400;
    throw error;
  }

  const existente = await queries.obtenerPorCorreo(correo);
  if (existente) {
    const error = new Error('Ya existe un administrador con ese correo');
    error.status = 409;
    throw error;
  }

  const idRol = await queries.obtenerIdRolAdministrador();
  if (!idRol) {
    const error = new Error('No existe el rol ADMINISTRADOR en el sistema');
    error.status = 500;
    throw error;
  }

  const password_hash = await bcrypt.hash(password, 10);
  return queries.crear({ nombre, correo, password_hash, id_rol: idRol });
};

const login = async ({ correo, password }) => {
  if (!correo || !password) {
    const error = new Error('correo y password son obligatorios');
    error.status = 400;
    throw error;
  }

  const admin = await queries.obtenerPorCorreo(correo);
  if (!admin) {
    const error = new Error('Credenciales inválidas');
    error.status = 401;
    throw error;
  }
  if (!admin.activo) {
    const error = new Error('Esta cuenta de administrador está desactivada');
    error.status = 403;
    throw error;
  }

  const valido = await bcrypt.compare(password, admin.password_hash);
  if (!valido) {
    const error = new Error('Credenciales inválidas');
    error.status = 401;
    throw error;
  }

  await queries.actualizarUltimoAcceso(admin.id_administrador);

  const token = jwt.sign(
    { tipo: 'administrador', id_administrador: admin.id_administrador, correo: admin.correo },
    process.env.JWT_SECRET,
    { expiresIn: '4h' }
  );

  return {
    token,
    administrador: { id_administrador: admin.id_administrador, nombre: admin.nombre, correo: admin.correo },
  };
};

const listarTodosLosContribuyentes = () => {
  return contribuyentesService.listarContribuyentes();
};

const listarContribuyentesPendientes = async () => {
  const todos = await contribuyentesService.listarContribuyentes();
  return todos.filter((c) => c.estado === 'PENDIENTE');
};

const activarContribuyente = (idContribuyente) => {
  return contribuyentesService.cambiarEstadoContribuyente(idContribuyente, 'ACTIVO');
};

const listarSolicitudesPendientes = async () => {
  const todas = await certificateService.listarSolicitudes();
  return todas.filter((s) => s.estado === 'PENDIENTE');
};

const emitirCertificado = (idSolicitud) => {
  return certificateService.emitirCertificado(idSolicitud);
};

module.exports = {
  crearAdministrador,
  login,
  listarTodosLosContribuyentes,
  listarContribuyentesPendientes,
  activarContribuyente,
  listarSolicitudesPendientes,
  emitirCertificado,
};

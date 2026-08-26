const service = require('./service');

const crearAdministrador = async (req, res) => {
  const admin = await service.crearAdministrador(req.body);
  res.status(201).json(admin);
};

const login = async (req, res) => {
  const resultado = await service.login(req.body);
  res.json({ success: true, ...resultado });
};

const todosLosContribuyentes = async (req, res) => {
  res.json(await service.listarTodosLosContribuyentes());
};

const contribuyentesPendientes = async (req, res) => {
  res.json(await service.listarContribuyentesPendientes());
};

const activarContribuyente = async (req, res) => {
  res.json(await service.activarContribuyente(req.params.id));
};

const solicitudesPendientes = async (req, res) => {
  res.json(await service.listarSolicitudesPendientes());
};

const emitirCertificado = async (req, res) => {
  res.status(201).json(await service.emitirCertificado(req.params.id));
};

module.exports = {
  crearAdministrador,
  login,
  todosLosContribuyentes,
  contribuyentesPendientes,
  activarContribuyente,
  solicitudesPendientes,
  emitirCertificado,
};

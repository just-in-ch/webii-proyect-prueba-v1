require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

const ROOT_DIR = path.join(__dirname, '..');

// Esta API está pensada para que otros equipos la consuman desde sus
// propios sitios (el popup de firma en pages/firmar_popup.html, u otro
// dominio que llame a /api/documentos/validar directo desde el
// navegador) — no hay forma de conocer de antemano cada dominio, así
// que se permite cualquier origen. CORS solo protege llamadas hechas
// desde un navegador; una llamada servidor-a-servidor nunca estuvo
// restringida por esto.
app.use(cors());

// Límite por defecto de Express (100kb) es insuficiente para el XML de una
// factura electrónica firmada; se sube a un tamaño razonable para documentos.
app.use(express.json({ limit: '10mb' }));

// Archivos estáticos del frontend — pages/ ya es autocontenido (incluye
// multimedia/ y styles.css), así que una sola línea sirve todo.
app.use(express.static(path.join(ROOT_DIR, 'pages')));

// Rutas del módulo de contribuyentes
const contribuyentesRouter = require('./modules/contribuyentes/router');
app.use('/api/contribuyentes', contribuyentesRouter);
app.use('/api/recuperacion-pin', require('./modules/recuperacion_pin/router'));
app.use('/api/roles', require('./modules/roles/router'));
app.use('/api/certificados', require('./modules/certificate/router'));
app.use('/api/auth', require('./modules/auth/router'));
app.use('/api/documentos', require('./modules/documentos/router'));
app.use('/api/admin', require('./modules/admin/router'));

// Fallback: cualquier otra ruta que no sea /api/* intenta resolverse como página HTML
app.get('/:page', (req, res, next) => {
  if (req.params.page.startsWith('api')) return next();
  let page = req.params.page;
  if (!page.endsWith('.html')) page += '.html';
  res.sendFile(path.join(ROOT_DIR, 'pages', page), (err) => {
    if (err) next();
  });
});

// Middleware centralizado de manejo de errores
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor' });
});

// Solo escucha un puerto cuando se corre directo (node src/app.js / npm
// start) — en Render, EC2 o local. Se exporta como módulo por si algún
// entorno serverless necesita importar `app` sin abrir un puerto.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}

module.exports = app;

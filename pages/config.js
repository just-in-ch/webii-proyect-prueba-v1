// Configuración de dónde vive el backend real (API + base de datos).
//
// El propio Express (en Render, en local, o en cualquier otro lugar
// donde se corra `npm start`) sirve pages/ Y la API desde el mismo
// origen, así que las llamadas a fetch('/api/...') ya funcionan tal
// cual, sin necesidad de una URL absoluta.
window.HSM_API_BASE = '';

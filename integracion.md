# Guía de integración — API de Firma Digital (HSM Sign CR)

Esta guía es para **cualquier otro equipo** que necesite firmar o validar
documentos digitalmente usando este servicio, sin tener que leer el
código fuente. No importa si tu proyecto es de tributación directa,
facturación, contratos u otra cosa — el flujo es el mismo.

Hay **dos formas de integrar**, según qué tan sensible sea lo que
estás haciendo:

- **Opción recomendada — SDK con popup** (sección 2): el usuario escribe
  su PIN de firma en una ventana de HSM Sign CR, nunca en tu sitio. Ideal
  si firmas documentos desde el navegador del usuario final.
- **Opción directa — API REST** (secciones 4 a 6): tu propio backend
  llama directo a los endpoints con `fetch`/`curl`/lo que uses. Más
  simple, pero implica que tu sistema recibe el PIN del usuario en algún
  punto para reenviarlo.

## 1. Qué hace este servicio

Recibe un documento XML, lo firma digitalmente con la llave privada del
usuario (protegida en un HSM simulado) y devuelve el XML firmado.
También puede validar si un XML ya firmado es auténtico y no fue
alterado. Internamente usa RSA-2048 + SHA-256 (XMLDSig), el mismo
esquema que usa Hacienda Costa Rica para facturación electrónica.

Lo que **no** hace: no genera el contenido del documento (eso lo arma tu
sistema), no gestiona usuarios de tu aplicación — usa a los
"contribuyentes" registrados en este servicio.

## 2. Opción recomendada: SDK con popup (`hsmSignCheckout.js`)

Igual que una pasarela de pagos nunca deja que el comercio vea el número
de tarjeta completo, aquí el PIN de firma nunca toca tu sitio: se abre
una ventana propia de HSM Sign CR (hospedada en
`https://hsmsigncr.netlify.app`) donde el usuario lo escribe
directamente, y tu sitio solo recibe el resultado por `postMessage`.

**1. Copia `pages/hsmSignCheckout.js`** a tu proyecto (o impórtalo
directo desde `https://hsmsigncr.netlify.app/hsmSignCheckout.js`).

**2. Úsalo así:**
```html
<script type="module">
  import { firmarConHSMSignCR, describirResultadoFirma } from './hsmSignCheckout.js';

  async function firmarFactura() {
    const resultado = await firmarConHSMSignCR({
      identificacion: '101110111',           // cédula del contribuyente
      xmlFactura: '<FacturaElectronica>...</FacturaElectronica>',
    });

    if (resultado.status === 'completed') {
      console.log('XML firmado:', resultado.xmlFirmado);
      console.log('Hash:', resultado.hashDocumento);
    } else {
      alert(describirResultadoFirma(resultado));
    }
  }
</script>
```

**3. Para validar una firma** no hace falta popup (no hay ningún dato
sensible de por medio) — es una llamada directa:
```js
import { validarConHSMSignCR } from './hsmSignCheckout.js';

const resultado = await validarConHSMSignCR(xmlFirmadoComoTexto);
console.log(resultado.esValida, resultado.signerName);
```

`resultado` de `firmarConHSMSignCR` siempre resuelve (nunca rechaza por
PIN incorrecto o firma fallida) con una de estas formas:
```js
{ status: 'completed', xmlFirmado, hashDocumento, serialCertificado }
{ status: 'cancelled' }                     // el usuario cerró el popup
{ status: 'rejected', motivo }              // PIN incorrecto, sin certificado, etc.
```

Requiere que el navegador del usuario permita ventanas emergentes para
tu sitio — `firmarConHSMSignCR` rechaza la promesa con un error claro si
el popup fue bloqueado, para que puedas avisarle al usuario.

## 3. Opción directa: dónde está la API REST

```
BASE_URL = <pídele esta URL al equipo de HSM Sign CR>
```

Ejemplo local de desarrollo: `http://localhost:3000`. Todos los
endpoints de esta guía van después de esa base, ej.
`{BASE_URL}/api/documentos/firmar`.

Todas las peticiones son JSON normal por HTTP — se pueden probar a mano
en Postman o llamar desde cualquier lenguaje/backend.

## 4. Requisito previo: el usuario debe existir como "contribuyente"

Antes de poder firmar nada, la persona/empresa dueña del documento debe:

1. **Existir como contribuyente** en este sistema, con estado `ACTIVO`.
2. **Tener un certificado digital `VIGENTE`** emitido.

Si tu sistema ya tiene sus propios usuarios, dos formas de resolverlo:

- **Opción A:** que cada usuario se registre una sola vez
  en HSM Sign CR (vía `pages/register.html` o `POST /api/contribuyentes`)
  y obtenga su certificado antes de que tu sistema intente firmar nada
  a su nombre. Tu sistema solo necesita guardarse su `identificacion`
  (cédula/DIMEX) para poder pedir firmas después.
- **Opción B (recomendada):** tu backend llama directamente a `POST
  /api/contribuyentes` para registrar al usuario, y coordina con el
  equipo de HSM Sign CR para que se active la cuenta y se emita el
  certificado (ver paso 5 del flujo abajo). Útil si quieres automatizar
  el alta, pero requiere que también manejen el PIN de firma del
  usuario, que es sensible.

Sea cual sea la opción, **el PIN de firma es del usuario, no tuyo** —
tu sistema no debe guardarlo permanentemente. Con la opción del SDK
(sección 2) esto ni siquiera aplica: el PIN nunca pasa por tu sistema.

## 5. Flujo completo de alta (referencia — normalmente ya está hecho antes de integrar)

```
1. GET  /api/roles                                   → obtener id_rol de CONTRIBUYENTE
2. POST /api/contribuyentes                           → registrar al usuario
3. PATCH /api/contribuyentes/:id/estado {"estado":"ACTIVO"}   → activar cuenta
4. POST /api/certificados/solicitudes {"id_contribuyente"}    → solicitar certificado
5. POST /api/certificados/solicitudes/:id/emitir      → emitir certificado (queda VIGENTE)
```

Con eso ya listo, tu integración del día a día son solo los pasos 6 y 7
de abajo (o el SDK de la sección 2, que hace lo mismo por dentro).

## 6. Firmar un documento (API directa)

**`POST {BASE_URL}/api/documentos/firmar`**

Headers: `Content-Type: application/json`

Body:
```json
{
  "identificacion": "101110111",
  "pin": "PinDelUsuario123!",
  "xmlFactura": "<FacturaElectronica><Clave>...</Clave><Total>15000.00</Total></FacturaElectronica>"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `identificacion` | string | Cédula/DIMEX del contribuyente ya registrado en HSM Sign CR. |
| `pin` | string | PIN de firma del usuario (lo ingresa él mismo, tu sistema no lo guarda). |
| `xmlFactura` | string | El XML completo a firmar, como texto. |

Respuesta exitosa (`200`):
```json
{
  "success": true,
  "xmlFirmado": "<FacturaElectronica ...><Signature ...>...</Signature></FacturaElectronica>",
  "hashDocumento": "9f8c...",
  "serialCertificado": "CERT-20260821-XXXXXXXX"
}
```

Guarda `xmlFirmado` — es el documento oficial ya firmado, lo que le
entregas a tu usuario o lo que archivas.

Errores posibles:

| Código | Causa | Qué hacer |
|---|---|---|
| `400` | Falta algún campo, o el usuario no tiene certificado `VIGENTE` | Verifica que completó el paso 5 del flujo de alta. |
| `401` | PIN incorrecto | Pídele al usuario que reingrese el PIN — no reintentes automáticamente. |
| `404` | No existe un contribuyente con esa `identificacion` | Regístralo primero (ver sección 4). |

Ejemplo con `curl`:
```bash
curl -X POST {BASE_URL}/api/documentos/firmar \
  -H "Content-Type: application/json" \
  -d '{"identificacion":"101110111","pin":"PinDelUsuario123!","xmlFactura":"<FacturaElectronica><Clave>1234</Clave><Total>1000</Total></FacturaElectronica>"}'
```

Ejemplo con `fetch` (Node.js / navegador):
```js
const res = await fetch(`${BASE_URL}/api/documentos/firmar`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identificacion, pin, xmlFactura }),
});
const data = await res.json();
if (!res.ok) throw new Error(data.error);
// data.xmlFirmado es el documento firmado
```

## 7. Validar la firma de un documento (API directa)

**`POST {BASE_URL}/api/documentos/validar`**

Headers: `Content-Type: application/json`

Body:
```json
{ "xmlFirmado": "<FacturaElectronica ...><Signature ...>...</Signature></FacturaElectronica>" }
```

Solo necesitas el XML ya firmado — no hace falta mandar identificación
ni ningún otro dato, la firma ya trae todo lo necesario para verificarse.

Respuesta si la firma es válida (`200`):
```json
{
  "esValida": true,
  "signerId": "101110111",
  "signerName": "Ana Pérez",
  "algorithm": "RSA-2048",
  "certificateStatus": "VIGENTE",
  "signatureDate": "2026-08-21T10:59:55.711Z"
}
```

Respuesta si es inválida (igual `200`, revisa `esValida`):
```json
{ "esValida": false, "motivo": "La firma no es válida: el documento pudo haber sido alterado después de firmarse..." }
```

Casos en los que `esValida` sale `false`:
- El documento fue modificado después de firmarse (aunque sea un espacio).
- La llave que firmó no corresponde a ningún certificado emitido por este sistema.
- El certificado del firmante ya no está `VIGENTE` (fue revocado, expiró o fue renovado) —
  revisa `certificateStatus` para saber cuál de los tres.

Ejemplo con `curl`:
```bash
curl -X POST {BASE_URL}/api/documentos/validar \
  -H "Content-Type: application/json" \
  -d '{"xmlFirmado":"<...>"}'
```

### Consultar el certificado de alguien antes de recibir cualquier documento

Si necesitas verificar que un contribuyente ya tiene certificado digital vigente
(por ejemplo, al inscribirlo en tu propio sistema, antes de que te mande su
primera factura), no hace falta esperar a un documento firmado — puedes
consultarlo directo por su cédula/DIMEX, sin conocer ningún ID interno de
HSM Sign CR:

```
GET {BASE_URL}/api/documentos/certificados/por-identificacion/:identificacion
```

Devuelve un arreglo con los certificados de esa persona (revisa que alguno
tenga `estado: "VIGENTE"`). Responde `404` si esa identificación no está
registrada en HSM Sign CR todavía.

Si en cambio solo conoces el **nombre** (no la cédula), busca así:

```
GET {BASE_URL}/api/documentos/certificados/por-nombre?nombre=Ana
```

Coincidencia parcial, sin distinguir mayúsculas/minúsculas — puede devolver
más de un resultado. Cada uno trae `identificacion`, `nombre_razon_social`,
`estadoContribuyente`, `firmaVigente` (booleano) y `certificado` (el
certificado `VIGENTE`, o `null` si no tiene ninguno):

```json
[
  {
    "identificacion": "101110111",
    "nombre_razon_social": "Ana Prueba",
    "tipo_contribuyente": "FISICO",
    "estadoContribuyente": "ACTIVO",
    "firmaVigente": true,
    "certificado": { "numero_serie": "CERT-...", "estado": "VIGENTE", "...": "..." }
  }
]
```

## 8. Buenas prácticas al integrar

- **Prefiere el SDK con popup (sección 2)** si el usuario final firma
  desde su propio navegador — así tu sistema nunca toca su PIN.
- Si usas la API directa: **nunca guardes el PIN** del usuario en tu
  base de datos ni en logs — pásalo directo del formulario del usuario
  a la llamada de `/firmar` y descártalo.
- **Usa HTTPS en producción.** Mientras el backend esté solo con IP
  pública sin TLS (ver README del proyecto), no mandes datos sensibles
  por una red que no controles.
- **No reintentes automáticamente** un PIN incorrecto (`401` en la API
  directa, o `status: 'rejected'` con el SDK) — podrías activar el
  bloqueo por intentos fallidos del lado del usuario. Deja que él vuelva
  a escribir el PIN.
- **Guarda `xmlFirmado` completo**, no solo el hash — es el documento
  legal, el hash por sí solo no sirve para reconstruirlo.
- Antes de integrar en tu ambiente de pruebas, corre el flujo de la
  sección 5 una vez a mano (Postman o `curl`) con un contribuyente de
  prueba, para confirmar que tu conexión funciona antes de automatizar
  nada.

## 9. Referencia completa de endpoints

Para el resto de operaciones (cambiar PIN, renovar/revocar certificado,
consultar historial, etc.) ver el `README.md` de la raíz del proyecto —
esta guía solo cubre lo que un equipo externo necesita para firmar y
validar.

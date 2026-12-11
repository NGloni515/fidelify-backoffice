# Módulo Mi tarjeta

Una pantalla, solo para el dueño: **Mi tarjeta** (`/tarjeta`). Cambia el nombre
de la tarjeta, el premio, cuántos sellos pide, los colores y el logo, con una
vista previa; y tiene el QR de inscripción para el letrero del mostrador.

Contraparte de `fidelify-backend/agent/features/modulo_tarjeta.md`, que tiene
el **contrato de los endpoints**, el freno de los sellos y cómo llega el cambio
a las tarjetas guardadas. Este documento describe solo el lado del panel.

---

## Archivos

| Archivo | Qué |
|---|---|
| `src/pages/CardPage.tsx` | La pantalla, con `CardEditor`, `CardPreview`, `ContrastWarning`, `LogoCard` y `JoinCard` |
| `src/api/client.ts` | `cardApi` (`get`, `update`, `setLogo`, `removeLogo`) y los tipos `CardView`, `CardChanges` y `BrandColors` |
| `src/api/http.ts` | `request()`: con un `FormData` deja que el navegador ponga el `Content-Type` |
| `src/format.ts` | `contrastRatio`, `contrastLabel` y `MIN_READABLE_CONTRAST` |
| `src/components/OwnerOnly.tsx` | Envuelve la ruta en `main.tsx` |
| `src/layout/AppLayout.tsx` | Oculta el enlace a las cajeras (`ownerOnly`) |

`qrcode.react` dibuja el QR.

---

## Quién la usa

El dueño. A la cajera no se le muestra el enlace, y si abre la ruta a mano
`OwnerOnly` le dice que es del dueño. Las dos cosas son cosmética: el backend
le responde 403.

---

## Reglas

- **La vista previa sigue al formulario**, antes de guardar: nombre del
  negocio, logo, sellos, premio y los tres colores. Es aproximada; cada
  billetera acomoda la tarjeta a su manera, y la pantalla lo dice.
- **Se manda solo lo que cambió.** "Guardar cambios" está deshabilitado
  mientras no haya cambios. Tras guardar, el formulario se rehace con lo que
  devolvió el servidor.
- **Los límites del formulario vienen de la API** (`limits`): largo del nombre
  y del premio, mínimo y máximo de sellos, tamaño del logo. Son feedback: el
  backend vuelve a validar, y su mensaje se muestra tal cual. Ahí entra el
  freno de los sellos: "No puedes bajar a 6 sellos: 2 tarjetas ya tienen 6 o
  más…".
- **El contraste se avisa y no se impone.** Si el texto o las etiquetas quedan
  bajo 4,5 a 1 contra el fondo, un aviso lo dice con el número, y se puede
  guardar igual. Es lo único que calcula el panel, y es presentación: el
  backend no lo valida.
- **El logo se sube apenas se elige el archivo**, sin pasar por "Guardar
  cambios". Quitarlo pide confirmación (`window.confirm`).
- **El QR codifica `joinUrl`, tal como lo da la API.** El panel no arma el
  enlace.
  - Si la API dice que no es imprimible (`printable: false`: un dominio
    provisional o `localhost`), un aviso pide no imprimirlo y la descarga queda
    deshabilitada. El QR se sigue viendo, para probarlo con el celular.
  - La descarga es un PNG de 1024 px por lado (por la densidad de pantalla,
    más), con el margen de 4 módulos que pide el estándar. El QR de la pantalla
    es otro, chico: impreso saldría borroso.
  - Sin `joinUrl` (falta `PUBLIC_WEB_URL` en el backend) la tarjeta lo dice y
    no hay QR.
- El primario de la pantalla es "Guardar cambios"; "Quitar el logo" y
  "Descargar QR para imprimir" son `secondary`.

---

## Sin resolver

- **El selector de archivo dice "Choose File"** si el navegador está en inglés:
  es el control nativo.
- **La vista previa es una sola**, con la forma de Apple. Google acomoda los
  mismos datos distinto.

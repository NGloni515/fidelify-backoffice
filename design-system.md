# Design System — Panel del negocio (CSS con variables)

Traducción del sistema definido en [`../design-system.md`](../design-system.md).
Ese archivo manda; este solo dice **cómo se escribe en este repo**. Ningún color
se define aquí que no exista allá.

Todo el estilo está en un archivo: [`src/index.css`](src/index.css). No hay
librería de componentes, ni CSS-in-JS, ni Tailwind.

> **Este panel lleva la marca de Fidelify.** La página pública (`fidelify-web`)
> lleva la del negocio y se tiñe con sus colores. No se copian estilos de una a
> la otra, aunque los dos `index.css` se parezcan.

---

## 1. Reglas de escritura

**Nunca un hex literal en un componente ni en una regla nueva.** Siempre la
variable:

```css
/* ✗ */
.badge { background: #fce4ec; color: #c2185b; }

/* ✓ */
.badge { background: var(--accent-soft); color: var(--accent); }
```

**Los estilos van por clase**, definidos en `index.css`. `style` en línea solo
para un valor que sale de datos.

**Antes de crear una clase, buscar si ya existe.** El archivo es chico a
propósito: `card`, `row`, `alert`, `muted` cubren casi todo.

---

## 2. Tokens

Declarados en `:root`:

| Variable | Para |
|---|---|
| `--bg` | fondo de página; hover de un enlace de navegación |
| `--surface` | barra lateral, tarjetas, inputs |
| `--text` | texto |
| `--muted` | texto secundario |
| `--border` | bordes; sello vacío |
| `--accent` | botón primario, enlace activo, sello lleno, punto de la marca |
| `--accent-soft` | botón secundario, fondo del enlace activo |
| `--ok` / `--ok-soft` | aviso de éxito (texto / fondo) |
| `--error` / `--error-soft` | error (texto / fondo) |

Los valores están en [`../design-system.md`](../design-system.md) §2.1.

---

## 3. Clases que ya existen

| Clase | Qué es |
|---|---|
| `shell`, `sidebar`, `content` | estructura: barra lateral de 220px + contenido de hasta 760px |
| `brand`, `brand-mark` | nombre de Fidelify en la barra |
| `account` | pie de la barra: negocio, usuario y "Cerrar sesión" |
| `login`, `login-card` | pantalla de acceso: una tarjeta centrada |
| `loading` | "Cargando…" mientras se restaura la sesión |
| `nav-link` (+ `active`) | enlace de sección. `active` lo pone `NavLink` |
| `card` (+ `empty`) | contenedor. `empty` es un aviso centrado de que no hay nada que mostrar ("No tiene una tarjeta activa.") |
| `row` | fila de controles que se parte en varias líneas si no caben |
| `alert ok`, `alert error` | aviso de resultado |
| `form-stack` | formulario en columna: un campo debajo del otro, con su aviso y su botón |
| `hint` | ayuda debajo de un campo, dentro de su `label` |
| `list`, `list-item` (+ `inactive`), `item-info` | una lista con separadores (Equipo, Clientes, historial); `inactive` atenúa una fila |
| `item-link`, `item-aside` | fila que entera es un enlace, con un dato a la derecha que baja si no cabe |
| `search` | campo de búsqueda con su botón al lado |
| `pager` | "Anterior" y "Siguiente" con la página en medio |
| `back` | enlace para volver, arriba del título |
| `facts` | pares dato–valor (`dl`); bajo 720px el valor va debajo del dato |
| `stats`, `stat`, `stat-label`, `stat-value` | fila de tarjetas de número del Inicio: etiqueta, valor en el tamaño del título de página y un `hint` debajo |
| `tags`, `tag` | etiquetas chicas y neutras: el rol, "Desactivada", "Cumpleaños" |
| `check` | un `label` con una casilla a la izquierda y su texto al lado, en vez de arriba |
| `muted` | párrafo secundario |
| `stamps`, `stamp` (+ `filled`) | los círculos de la tarjeta |
| `preview`, `wallet-preview` (+ `-row`, `-brand`, `-field`, `-label`, `-reward`) | la vista previa de la tarjeta en Mi tarjeta. Sus colores son los del negocio, en `style` en línea porque salen de datos |
| `qr`, `join-link` | el QR de inscripción y su enlace; `qr` es también el de la ficha del cliente |

`input[type='color']` lleva su propio alto y no se estira: con el `flex: 1` del
resto de los inputs, dentro de un `label` en columna, queda de 20px. La casilla
(`input[type='checkbox']`) tampoco: mide 20px y toma `--accent` como color.

`button`, `input`, `select`, `textarea` y `label` están estilizados por etiqueta: un `<button>` es
primario sin clase, y `className="secondary"` lo hace secundario. Un `<label>`
que envuelve su `<input>` queda con el texto arriba del campo.

---

## 4. Componentes

**Botones.** Un primario por vista. En la caja, con una tarjeta cargada, ese
lugar es de "+ Dar sello"; "Canjear premio", "Canjear cupón", "Buscar" y
"Cancelar" son `secondary`.

**Sellos.** `Stamps` (`src/components/Stamps.tsx`) pinta un círculo por cada
sello del programa, en la caja y en la ficha del cliente. Lleva
`aria-label` con el conteo en texto ("3 de 8 sellos"): los círculos solos no le
dicen nada a un lector de pantalla.

**Avisos.** El resultado de una operación va en un `alert`, arriba de la tarjeta
del cliente. El texto del error es el del backend.

**Formularios.** Van en una `card form-stack`, con un `label` que envuelve a
cada campo. La ayuda va en un `hint` dentro del mismo `label`. En Equipo el
primario es "Agregar cajera" y en Cupones "Crear cupón"; las acciones de cada
fila y "Guardar regalo" son `secondary`. En Mi tarjeta es "Guardar cambios"; "Quitar el logo" y
"Descargar QR para imprimir" son `secondary`.

**Contraste del negocio.** Mi tarjeta avisa en un `alert error` cuando el texto
o las etiquetas quedan bajo 4,5 a 1 contra el fondo, y deja guardar
([`../design-system.md`](../design-system.md) §2.2). No hay un token de
advertencia: el aviso usa el de error.

---

## 5. Pantallas chicas

La caja se usa en un celular o una tablet. Bajo **720px** la barra lateral pasa
arriba, sus enlaces se deslizan en horizontal y la cuenta queda en una fila
debajo.

Toda pantalla nueva se mira a ancho de celular antes de darla por terminada.

---

## 6. Deuda

| Qué | Dónde |
|---|---|
| El lector de QR trae su propia interfaz, en inglés y sin estos estilos | `html5-qrcode`, en `CashierPage.tsx` |
| El campo para escribir el código usa placeholder como label | `CashierPage.tsx` |
| Con una tarjeta cargada hay dos primarios a la vez: "Escanear código QR" y "+ Dar sello" | `CashierPage.tsx` |
| `#fff` literal como texto del botón primario | `src/index.css` |
| El favicon es el de la plantilla de Vite | `public/favicon.svg` |
| El selector de archivo del logo es el nativo: su texto sale en el idioma del navegador | `CardPage.tsx` |

---

## 7. Verificación

```bash
npm run build
npm run lint
```

Y **mirar la pantalla** a ancho de escritorio y de celular.

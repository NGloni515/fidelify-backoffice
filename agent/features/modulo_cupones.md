# Módulo Cupones

Una pantalla, solo para el dueño: **Cupones** (`/cupones`). Crea un cupón con
fechas, ve los que tiene y cuántas veces se usaron, y termina o cancela uno.
Abajo configura el **regalo de cumpleaños**. El canje se hace en la caja
([`modulo_caja`](modulo_caja.md)).

Contraparte de `fidelify-backend/agent/features/modulo_cupones.md`, que tiene
el **contrato de los endpoints**, las reglas de fechas y de canje, y cómo
aparece el cupón en la tarjeta. Este documento describe solo el lado del panel.

---

## Archivos

| Archivo | Qué |
|---|---|
| `src/pages/CouponsPage.tsx` | La pantalla, con `CouponForm`, `CouponList`, `CouponRow`, y `BirthdaySection` con su `BirthdayForm` |
| `src/api/client.ts` | `couponsApi` (`get`, `create`, `end`, `birthday`, `setBirthday`) y los tipos `CouponsOverview`, `Coupon`, `CouponStatus`, `NewCoupon`, `BirthdayGift` y `BirthdayGiftChanges` |
| `src/format.ts` | `couponDaysLabel` ("Del 10 de febrero de 2027 al 14 de febrero de 2027") y `couponUsesLabel` ("Usado 12 de 50 veces") |
| `src/components/OwnerOnly.tsx` | Envuelve la ruta en `main.tsx` |
| `src/layout/AppLayout.tsx` | Oculta el enlace a las cajeras (`ownerOnly`) |

---

## Quién la usa

El dueño. A la cajera no se le muestra el enlace, y si abre la ruta a mano
`OwnerOnly` le dice que es del dueño. Las dos cosas son cosmética: el backend
le responde 403. La cajera sí canjea cupones, desde la caja.

---

## Reglas

- **Los límites del formulario vienen de la API**: el largo del nombre y de las
  condiciones, el tope de usos y el rango de fechas (`today` a `latestEnd`, en
  la hora de Ecuador). Son feedback: el backend vuelve a validar y su mensaje
  se muestra tal cual.
- **Las fechas viajan como `YYYY-MM-DD`**, igual que las da un
  `<input type="date">`. El panel no las convierte a horas.
- **El estado lo decide el backend** (`status`): Programado, Vigente, Agotado o
  Terminado. El panel no compara fechas.
- Tras crear un cupón, el aviso recuerda que ya está en la tarjeta de los
  clientes y enlaza a **Mensajes** para avisarles: el cupón no hace sonar el
  celular.
- **Terminar y cancelar piden confirmación** (`window.confirm`). Un cupón
  vigente o agotado se **termina**: se va de las tarjetas y conserva sus usos.
  Uno programado se **cancela**: se borra.
- Un cupón terminado queda en la lista, atenuado, con su fecha de fin y sus
  usos, y sin botones.
- El primario de la pantalla es "Crear cupón"; las acciones de cada fila y
  "Guardar regalo" son `secondary`.

### El regalo de cumpleaños

Una tarjeta al final de la pantalla, con su propia consulta
(`['birthday-gift']`, `GET /coupons/birthday`).

- **Qué se regala**: un nombre ("1 cono gratis") y condiciones opcionales,
  con los mismos largos que un cupón. Y si está activo, con una casilla.
- **Las reglas que se explican vienen de la API**: la hora del saludo, cuántos
  días vale y con cuánta anticipación hay que estar inscrito (`greetingHour`,
  `validDays`, `minDaysJoined`). El panel no guarda copias.
- Dice cuántos clientes dejaron su cumpleaños ("12 de 140 clientes") y, si ya
  se entregó alguno, cuántos regalos se entregaron y usaron en los últimos 12
  meses.
- "Guardar regalo" se habilita solo si algo cambió. Tras guardar, la respuesta
  reemplaza la consulta y el formulario se rearma con ella (`key`).
- Apagarlo no les quita el cupón a quienes ya lo recibieron, y cambiar el
  regalo no cambia los ya entregados. Lo decide el backend
  (`fidelify-backend/agent/features/modulo_cupones.md`).
- Los cupones de cumpleaños **no aparecen en "Tus cupones"**: son de un solo
  cliente cada uno.

---

## Sin resolver

- **Editar un cupón.** Se termina y se crea otro.
- **Una vista previa** de cómo se ve en la tarjeta.
- **Quiénes lo usaron.** La lista dice cuántos, no quiénes.

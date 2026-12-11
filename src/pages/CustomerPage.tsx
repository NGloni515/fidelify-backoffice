import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeCanvas } from 'qrcode.react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { customersApi, passesApi, type CustomerDetail } from '../api/client'
import { Stamps } from '../components/Stamps'
import { formatCalendarDate, formatDate, formatDateTime, movementLabel } from '../format'

export function CustomerPage() {
  const { id = '' } = useParams()
  const customer = useQuery({ queryKey: ['customer', id], queryFn: () => customersApi.get(id), retry: false })

  return (
    <section>
      <Link to="/clientes" className="back">
        ← Clientes
      </Link>
      {customer.isPending && <p className="muted">Cargando…</p>}
      {customer.error && <div className="alert error">{customer.error.message}</div>}
      {customer.data && <Detail customer={customer.data} />}
    </section>
  )
}

function Detail({ customer }: { customer: CustomerDetail }) {
  return (
    <>
      <h1>{customer.name}</h1>
      <p className="muted">
        {customer.phone}
        {customer.email && ` · ${customer.email}`}
      </p>

      <div className="card">
        <dl className="facts">
          <dt>Se inscribió</dt>
          <dd>{formatDate(customer.joinedAt)}</dd>
          <dt>Cumpleaños</dt>
          <dd>{customer.birthDate ? formatCalendarDate(customer.birthDate) : 'No lo dejó'}</dd>
          <dt>Aceptó el uso de sus datos</dt>
          <dd>{formatDateTime(customer.consentAt)}</dd>
        </dl>
      </div>

      {customer.passes.length === 0 && <div className="card empty">No tiene una tarjeta activa.</div>}
      {customer.passes.map((pass) => (
        <PassSection key={pass.serialNumber} customerId={customer.id} pass={pass} />
      ))}

      <EraseSection customer={customer} />
    </>
  )
}

function EraseSection({ customer }: { customer: CustomerDetail }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const erase = useMutation({
    mutationFn: () => customersApi.erase(customer.id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['customers'] })
      await navigate('/clientes', { replace: true, state: { notice: `Se borraron los datos de ${customer.name}.` } })
      // Only once the page has left: removing a query it still watches would refetch it into a 404.
      queryClient.removeQueries({ queryKey: ['customer', customer.id] })
    },
  })

  function onErase() {
    if (!window.confirm(`¿Borrar los datos de ${customer.name}? Su tarjeta queda anulada y no se puede deshacer.`)) return
    erase.mutate()
  }

  return (
    <div className="card form-stack">
      <h2>Borrar sus datos</h2>
      <p className="muted">
        Si el cliente te lo pide. Se borran su nombre, su teléfono, su correo y su cumpleaños, y su tarjeta queda anulada,
        también en su celular. Los sellos que ya le diste siguen contando en el Inicio, sin su nombre. No se puede
        deshacer.
      </p>
      {erase.error && <div className="alert error">{erase.error.message}</div>}
      <button type="button" className="secondary" disabled={erase.isPending} onClick={onErase}>
        {erase.isPending ? 'Borrando…' : 'Borrar los datos'}
      </button>
    </div>
  )
}

function RecoverSection({ pass }: { pass: CustomerDetail['passes'][number] }) {
  const options = [
    { device: 'iPhone', link: pass.walletLinks.apple },
    { device: 'Android', link: pass.walletLinks.google },
  ].filter((option): option is { device: string; link: string } => option.link !== null)
  const [device, setDevice] = useState<string | null>(null)
  const shown = options.find((option) => option.device === device)

  if (options.length === 0) return null

  return (
    <div className="card">
      <h2>Guardar la tarjeta otra vez</h2>
      <p className="muted">
        Para quien perdió su tarjeta o cambió de celular. Comprueba primero que sea la persona de esta ficha: quien escanee
        el QR se lleva su tarjeta, con sus sellos y premios.
      </p>
      <div className="row">
        {options.map((option) => (
          <button
            key={option.device}
            type="button"
            className="secondary"
            aria-pressed={option.device === device}
            onClick={() => setDevice(option.device === device ? null : option.device)}
          >
            {option.device === device ? 'Ocultar el QR' : `QR para ${option.device}`}
          </button>
        ))}
      </div>
      {shown && (
        <QRCodeCanvas
          className="qr"
          value={shown.link}
          size={200}
          marginSize={4}
          title={`QR para guardar la tarjeta en un ${shown.device}`}
        />
      )}
    </div>
  )
}

function PassSection({ customerId, pass }: { customerId: string; pass: CustomerDetail['passes'][number] }) {
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<string | null>(null)

  const adjust = useMutation({
    mutationFn: (input: { stamps: number; note: string }) => passesApi.adjust(pass.serialNumber, input.stamps, input.note),
    onSuccess: (result) => {
      setNotice(
        result.rewardEarned ? 'Ajuste guardado. Con él completó la tarjeta: tiene un premio disponible.' : 'Ajuste guardado.',
      )
      void queryClient.invalidateQueries({ queryKey: ['customer', customerId] })
      void queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })

  function onAdjust(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formElement = e.currentTarget
    const form = new FormData(formElement)
    setNotice(null)
    adjust.mutate(
      {
        stamps: Number(form.get('direction')) * Number(form.get('count')),
        note: String(form.get('note')).trim(),
      },
      { onSuccess: () => formElement.reset() },
    )
  }

  return (
    <>
      {notice && <div className="alert ok">{notice}</div>}

      <div className="card">
        <h2>{pass.program.name}</h2>
        <p className="muted">Código {pass.serialNumber}</p>
        <Stamps filled={pass.balance} total={pass.program.stampsRequired} />
        <p>
          Premios disponibles: <strong>{pass.rewardsReady}</strong> ({pass.program.rewardText})
        </p>
      </div>

      <RecoverSection pass={pass} />

      <div className="card">
        <h2>Historial</h2>
        {pass.movements.length === 0 ? (
          <p className="muted">Todavía no tiene sellos ni canjes.</p>
        ) : (
          <ul className="list">
            {pass.movements.map((movement, i) => (
              <li key={`${movement.at}-${i}`} className="list-item item-info">
                <strong>{movementLabel(movement.type, movement.amount)}</strong>
                <span className="muted">
                  {formatDateTime(movement.at)}
                  {movement.staffName && ` · ${movement.staffName}`}
                </span>
                {movement.note && <span>{movement.note}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <form className="card form-stack" onSubmit={onAdjust}>
        <h2>Ajustar sellos</h2>
        <p className="muted">Para corregir un error de la caja. Queda en el historial con tu nombre y el motivo.</p>
        <div className="row">
          <label>
            Qué hacer
            <select name="direction" defaultValue="1">
              <option value="1">Sumar sellos</option>
              <option value="-1">Quitar sellos</option>
            </select>
          </label>
          <label>
            Cuántos
            <input name="count" type="number" inputMode="numeric" min={1} max={20} defaultValue={1} required />
          </label>
        </div>
        <label>
          Motivo
          <input name="note" required minLength={3} maxLength={200} placeholder="Ej.: la caja olvidó dar un sello" />
        </label>
        {adjust.error && <div className="alert error">{adjust.error.message}</div>}
        <button type="submit" disabled={adjust.isPending}>
          {adjust.isPending ? 'Guardando…' : 'Guardar ajuste'}
        </button>
      </form>
    </>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { couponsApi, type BirthdayGift, type Coupon, type CouponStatus, type CouponsOverview } from '../api/client'
import { couponDaysLabel, couponUsesLabel, formatCalendarDate, plural } from '../format'

const STATUS_LABEL: Record<CouponStatus, string> = {
  SCHEDULED: 'Programado',
  ACTIVE: 'Vigente',
  SOLD_OUT: 'Agotado',
  ENDED: 'Terminado',
}

export function CouponsPage() {
  const [created, setCreated] = useState<string | null>(null)
  const overview = useQuery({ queryKey: ['coupons'], queryFn: couponsApi.get })

  return (
    <section>
      <h1>Cupones</h1>
      <p className="muted">
        Aparecen en la tarjeta que tus clientes guardaron en su billetera. Cada cliente usa cada cupón una vez,
        mostrando su tarjeta en la caja.
      </p>

      {created && (
        <div className="alert ok">
          Listo. “{created}” ya está en la tarjeta de tus clientes. Si quieres avisarles,{' '}
          <Link to="/mensajes">mándales un mensaje</Link>.
        </div>
      )}
      {overview.isPending && <p className="muted">Cargando…</p>}
      {overview.error && <div className="alert error">{overview.error.message}</div>}
      {overview.data && (
        <>
          <CouponForm data={overview.data} onCreated={setCreated} />
          <CouponList coupons={overview.data.coupons} />
          <BirthdaySection limits={overview.data} />
        </>
      )}
    </section>
  )
}

function CouponForm({ data, onCreated }: { data: CouponsOverview; onCreated: (title: string | null) => void }) {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [startsOn, setStartsOn] = useState(data.today)
  const [endsOn, setEndsOn] = useState('')
  const [maxUses, setMaxUses] = useState('')

  const create = useMutation({
    mutationFn: () =>
      couponsApi.create({
        title,
        details: details || undefined,
        startsOn,
        endsOn,
        maxUses: maxUses ? Number(maxUses) : undefined,
      }),
    onSuccess: (coupon) => {
      setTitle('')
      setDetails('')
      setStartsOn(data.today)
      setEndsOn('')
      setMaxUses('')
      onCreated(coupon.title)
      void queryClient.invalidateQueries({ queryKey: ['coupons'] })
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    onCreated(null)
    create.mutate()
  }

  return (
    <form className="card form-stack" onSubmit={onSubmit}>
      <h2>Nuevo cupón</h2>
      <label>
        Nombre del cupón
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={data.maxTitleLength} />
        <span className="hint">Corto, como “2x1 en conos”: es lo que se ve en el frente de la tarjeta.</span>
      </label>
      <label>
        Condiciones (opcional)
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={data.maxDetailsLength}
          rows={2}
        />
        <span className="hint">Se ven al reverso de la tarjeta, como “Solo conos de una bola”.</span>
      </label>
      <div className="row">
        <label>
          Desde
          <input
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            required
            min={data.today}
            max={data.latestEnd}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
            required
            min={startsOn || data.today}
            max={data.latestEnd}
          />
        </label>
      </div>
      <label>
        Límite de usos (opcional)
        <input
          type="number"
          inputMode="numeric"
          value={maxUses}
          onChange={(e) => setMaxUses(e.target.value)}
          min={1}
          max={data.maxUses}
        />
        <span className="hint">Cuántos clientes pueden usarlo en total. Vacío, no tiene límite.</span>
      </label>
      {create.error && <div className="alert error">{create.error.message}</div>}
      <button type="submit" disabled={create.isPending}>
        {create.isPending ? 'Creando…' : 'Crear cupón'}
      </button>
    </form>
  )
}

function CouponList({ coupons }: { coupons: Coupon[] }) {
  return (
    <div className="card">
      <h2>Tus cupones</h2>
      {coupons.length === 0 ? (
        <p className="muted">
          Todavía no has creado cupones. Aquí vas a ver cada uno, hasta cuándo vale y cuántas veces lo usaron.
        </p>
      ) : (
        <ul className="list">
          {coupons.map((coupon) => (
            <CouponRow key={coupon.id} coupon={coupon} />
          ))}
        </ul>
      )}
    </div>
  )
}

function CouponRow({ coupon }: { coupon: Coupon }) {
  const queryClient = useQueryClient()
  const end = useMutation({
    mutationFn: () => couponsApi.end(coupon.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  })
  const scheduled = coupon.status === 'SCHEDULED'
  const ended = coupon.status === 'ENDED'

  function onEnd() {
    const question = scheduled
      ? `¿Cancelar “${coupon.title}”? Todavía no empieza: se borra y sale de la tarjeta de tus clientes.`
      : `¿Terminar “${coupon.title}” ahora? Sale de la tarjeta de tus clientes y ya no se puede usar en la caja.`
    if (window.confirm(question)) end.mutate()
  }

  return (
    <li className={ended ? 'list-item inactive' : 'list-item'}>
      <div className="item-info">
        <strong>{coupon.title}</strong>
        {coupon.details && <span>{coupon.details}</span>}
        <span className="muted">
          {ended ? `Terminó el ${formatCalendarDate(coupon.endsOn)}` : couponDaysLabel(coupon.startsOn, coupon.endsOn)}
        </span>
        <span className="muted">{couponUsesLabel(coupon.uses, coupon.maxUses)}</span>
        <span className="tags">
          <span className="tag">{STATUS_LABEL[coupon.status]}</span>
        </span>
      </div>
      {!ended && (
        <div className="row">
          <button className="secondary" disabled={end.isPending} onClick={onEnd}>
            {scheduled ? 'Cancelar cupón' : 'Terminar ahora'}
          </button>
        </div>
      )}
      {end.error && <div className="alert error">{end.error.message}</div>}
    </li>
  )
}

type TextLimits = Pick<CouponsOverview, 'maxTitleLength' | 'maxDetailsLength'>

function BirthdaySection({ limits }: { limits: TextLimits }) {
  const [saved, setSaved] = useState<BirthdayGift | null>(null)
  const gift = useQuery({ queryKey: ['birthday-gift'], queryFn: couponsApi.birthday })

  return (
    <div className="card form-stack">
      <h2>Regalo de cumpleaños</h2>
      {gift.isPending && <p className="muted">Cargando…</p>}
      {gift.error && <div className="alert error">{gift.error.message}</div>}
      {gift.data && (
        <>
          <p className="muted">
            El día de su cumpleaños, a las {gift.data.greetingHour}:00, a cada cliente le suena el celular con un
            saludo y el regalo aparece en su tarjeta. Vale {gift.data.validDays} días y se usa una vez, en la caja.
          </p>
          <p className="muted">
            {`Lo reciben quienes dejaron su cumpleaños al inscribirse (${gift.data.withBirthday.toLocaleString('es-EC')} de ${plural(gift.data.customers, 'cliente', 'clientes')}) y se inscribieron al menos ${gift.data.minDaysJoined} días antes.`}
          </p>
          {gift.data.lastYear.given > 0 && (
            <p className="muted">
              En los últimos 12 meses: {plural(gift.data.lastYear.given, 'regalo entregado', 'regalos entregados')},{' '}
              {plural(gift.data.lastYear.used, 'usado', 'usados')}.
            </p>
          )}
          {saved && (
            <div className="alert ok">
              {saved.active
                ? `Listo. Cada cliente va a recibir “${saved.title}” en su cumpleaños.`
                : 'Listo. Nadie recibe un regalo en su cumpleaños hasta que lo vuelvas a activar.'}
            </div>
          )}
          <BirthdayForm key={giftKey(gift.data)} gift={gift.data} limits={limits} onSaved={setSaved} />
        </>
      )}
    </div>
  )
}

const giftKey = (gift: BirthdayGift) => JSON.stringify([gift.active, gift.title, gift.details])

function BirthdayForm({
  gift,
  limits,
  onSaved,
}: {
  gift: BirthdayGift
  limits: TextLimits
  onSaved: (gift: BirthdayGift | null) => void
}) {
  const queryClient = useQueryClient()
  const [active, setActive] = useState(gift.active)
  const [title, setTitle] = useState(gift.title ?? '')
  const [details, setDetails] = useState(gift.details ?? '')
  const changed = active !== gift.active || title !== (gift.title ?? '') || details !== (gift.details ?? '')

  const save = useMutation({
    mutationFn: () => couponsApi.setBirthday({ active, title, details: details || undefined }),
    onSuccess: (result) => {
      queryClient.setQueryData(['birthday-gift'], result)
      onSaved(result)
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    onSaved(null)
    save.mutate()
  }

  return (
    <form className="form-stack" onSubmit={onSubmit}>
      <label className="check">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Regalar un cupón a cada cliente en su cumpleaños
      </label>
      <label>
        Regalo
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={limits.maxTitleLength} />
        <span className="hint">Corto, como “1 cono gratis”: va en la tarjeta y en el saludo.</span>
      </label>
      <label>
        Condiciones (opcional)
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={limits.maxDetailsLength}
          rows={2}
        />
        <span className="hint">Se ven al reverso de la tarjeta, como “De cualquier sabor”.</span>
      </label>
      {save.error && <div className="alert error">{save.error.message}</div>}
      <div className="row">
        <button type="submit" className="secondary" disabled={!changed || save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar regalo'}
        </button>
      </div>
    </form>
  )
}

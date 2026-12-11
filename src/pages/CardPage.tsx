import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeCanvas } from 'qrcode.react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { cardApi, type BrandColors, type CardChanges, type CardView } from '../api/client'
import { contrastLabel, contrastRatio, MIN_READABLE_CONTRAST } from '../format'

const editorKey = ({ program, colors }: CardView) =>
  [program.name, program.rewardText, program.stampsRequired, colors.background, colors.foreground, colors.label].join(
    '|',
  )

export function CardPage() {
  const [saved, setSaved] = useState(false)
  const card = useQuery({ queryKey: ['card'], queryFn: cardApi.get })

  return (
    <section>
      <h1>Mi tarjeta</h1>
      <p className="muted">
        Así ven tus clientes tu tarjeta en su billetera. Lo que cambies aquí les llega solo a las tarjetas que ya
        guardaron.
      </p>

      {saved && <div className="alert ok">Listo. Tus clientes ya ven los cambios en su tarjeta.</div>}
      {card.isPending && <p className="muted">Cargando…</p>}
      {card.error && <div className="alert error">{card.error.message}</div>}
      {card.data && (
        <>
          <CardEditor key={editorKey(card.data)} card={card.data} onSaved={setSaved} />
          <LogoCard card={card.data} />
          <JoinCard card={card.data} />
        </>
      )}
    </section>
  )
}

function CardEditor({ card, onSaved }: { card: CardView; onSaved: (saved: boolean) => void }) {
  const queryClient = useQueryClient()
  const [programName, setProgramName] = useState(card.program.name)
  const [rewardText, setRewardText] = useState(card.program.rewardText)
  const [stamps, setStamps] = useState(String(card.program.stampsRequired))
  const [colors, setColors] = useState<BrandColors>(card.colors)
  const { limits } = card

  const changes: CardChanges = {
    ...(programName !== card.program.name && { programName }),
    ...(rewardText !== card.program.rewardText && { rewardText }),
    ...(Number(stamps) !== card.program.stampsRequired && { stampsRequired: Number(stamps) }),
    ...(colors.background.toUpperCase() !== card.colors.background && { backgroundColor: colors.background }),
    ...(colors.foreground.toUpperCase() !== card.colors.foreground && { foregroundColor: colors.foreground }),
    ...(colors.label.toUpperCase() !== card.colors.label && { labelColor: colors.label }),
  }
  const changed = Object.keys(changes).length > 0

  const save = useMutation({
    mutationFn: () => cardApi.update(changes),
    onSuccess: (view) => {
      queryClient.setQueryData(['card'], view)
      onSaved(true)
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    onSaved(false)
    save.mutate()
  }

  const setColor = (key: keyof BrandColors) => (e: ChangeEvent<HTMLInputElement>) =>
    setColors((current) => ({ ...current, [key]: e.target.value }))

  return (
    <form className="card form-stack" onSubmit={onSubmit}>
      <h2>Diseño</h2>
      <figure className="preview">
        <CardPreview
          name={card.business.name}
          logoUrl={card.logoUrl}
          stamps={stamps}
          rewardText={rewardText}
          colors={colors}
        />
        <figcaption className="hint">Vista aproximada: cada billetera la acomoda a su manera.</figcaption>
      </figure>
      <label>
        Nombre de la tarjeta
        <input
          value={programName}
          onChange={(e) => setProgramName(e.target.value)}
          required
          maxLength={limits.maxProgramNameLength}
        />
        <span className="hint">Google Wallet lo muestra debajo del nombre de tu negocio.</span>
      </label>
      <label>
        Premio
        <input
          value={rewardText}
          onChange={(e) => setRewardText(e.target.value)}
          required
          maxLength={limits.maxRewardLength}
        />
        <span className="hint">Lo que gana el cliente al completar la tarjeta, como “1 helado gratis”.</span>
      </label>
      <label>
        Sellos para el premio
        <input
          type="number"
          inputMode="numeric"
          value={stamps}
          onChange={(e) => setStamps(e.target.value)}
          required
          min={limits.minStamps}
          max={limits.maxStamps}
        />
        <span className="hint">Para bajarlos, ninguna tarjeta puede tener ya esa cantidad de sellos.</span>
      </label>
      <div className="row">
        <label>
          Fondo
          <input type="color" value={colors.background.toLowerCase()} onChange={setColor('background')} />
        </label>
        <label>
          Texto
          <input type="color" value={colors.foreground.toLowerCase()} onChange={setColor('foreground')} />
        </label>
        <label>
          Etiquetas
          <input type="color" value={colors.label.toLowerCase()} onChange={setColor('label')} />
        </label>
      </div>
      <p className="hint">
        Las etiquetas son los títulos chicos, como SELLOS. El fondo y el texto también pintan la cabecera de tu página
        de inscripción.
      </p>
      <ContrastWarning colors={colors} />
      {save.error && <div className="alert error">{save.error.message}</div>}
      <button type="submit" disabled={!changed || save.isPending}>
        {save.isPending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  )
}

function CardPreview({
  name,
  logoUrl,
  stamps,
  rewardText,
  colors,
}: {
  name: string
  logoUrl: string | null
  stamps: string
  rewardText: string
  colors: BrandColors
}) {
  const label = { color: colors.label }
  return (
    <div className="wallet-preview" style={{ background: colors.background, color: colors.foreground }}>
      <div className="wallet-preview-row">
        <span className="wallet-preview-brand">
          {logoUrl && <img src={logoUrl} alt="" />}
          <strong>{name}</strong>
        </span>
        <span className="wallet-preview-field end">
          <span className="wallet-preview-label" style={label}>
            SELLOS
          </span>
          <span>0 de {stamps || '…'}</span>
        </span>
      </div>
      <span className="wallet-preview-field">
        <span className="wallet-preview-label" style={label}>
          AL COMPLETAR
        </span>
        <span className="wallet-preview-reward">{rewardText || '…'}</span>
      </span>
      <div className="wallet-preview-row">
        <span className="wallet-preview-field">
          <span className="wallet-preview-label" style={label}>
            CLIENTE
          </span>
          <span>Nombre del cliente</span>
        </span>
        <span className="wallet-preview-field end">
          <span className="wallet-preview-label" style={label}>
            PREMIOS
          </span>
          <span>Ninguno todavía</span>
        </span>
      </div>
    </div>
  )
}

function ContrastWarning({ colors }: { colors: BrandColors }) {
  const text = contrastRatio(colors.foreground, colors.background)
  const labels = contrastRatio(colors.label, colors.background)
  const hard = [
    text < MIN_READABLE_CONTRAST && `el texto (${contrastLabel(text)})`,
    labels < MIN_READABLE_CONTRAST && `las etiquetas (${contrastLabel(labels)})`,
  ].filter((part) => part !== false)
  if (hard.length === 0) return null

  return (
    <div className="alert error">
      Sobre este fondo, {hard.join(' y ')} se {labels < MIN_READABLE_CONTRAST ? 'van' : 'va'} a leer con dificultad. Lo recomendable es un contraste de
      al menos {contrastLabel(MIN_READABLE_CONTRAST)}. Puedes guardarlo igual.
    </div>
  )
}

function LogoCard({ card }: { card: CardView }) {
  const queryClient = useQueryClient()
  const [done, setDone] = useState<string | null>(null)
  const onSuccess = (message: string) => (view: CardView) => {
    queryClient.setQueryData(['card'], view)
    setDone(message)
  }
  const upload = useMutation({
    mutationFn: cardApi.setLogo,
    onSuccess: onSuccess('Listo. Tu logo ya está en la tarjeta.'),
  })
  const remove = useMutation({
    mutationFn: cardApi.removeLogo,
    onSuccess: onSuccess('Listo. La tarjeta muestra solo el nombre de tu negocio.'),
  })
  const busy = upload.isPending || remove.isPending
  const error = upload.error ?? remove.error
  const { minLogoSide, maxLogoBytes } = card.limits

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setDone(null)
    remove.reset()
    upload.mutate(file)
  }

  function onRemove() {
    if (!window.confirm('¿Quitar el logo? La tarjeta va a mostrar solo el nombre de tu negocio.')) return
    setDone(null)
    upload.reset()
    remove.mutate()
  }

  return (
    <div className="card form-stack">
      <h2>Logo</h2>
      <label>
        {card.logoUrl ? 'Cambiar el logo' : 'Subir el logo'}
        <input type="file" accept="image/png" onChange={onFile} disabled={busy} />
        <span className="hint">
          Una imagen PNG, mejor con fondo transparente, de al menos {minLogoSide} × {minLogoSide} píxeles y hasta{' '}
          {maxLogoBytes / 1024} KB. Se ve sobre el color de fondo de la tarjeta.
        </span>
      </label>
      {upload.isPending && <p className="muted">Subiendo…</p>}
      {done && <div className="alert ok">{done}</div>}
      {error && <div className="alert error">{error.message}</div>}
      {card.logoUrl && (
        <div className="row">
          <button type="button" className="secondary" onClick={onRemove} disabled={busy}>
            Quitar el logo
          </button>
        </div>
      )}
    </div>
  )
}

function JoinCard({ card }: { card: CardView }) {
  const printCanvas = useRef<HTMLCanvasElement>(null)
  const { joinUrl, printable } = card

  function download() {
    const canvas = printCanvas.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `qr-${card.business.slug}.png`
    link.click()
  }

  return (
    <div className="card">
      <h2>QR de inscripción</h2>
      {!joinUrl ? (
        <p className="muted">El enlace de inscripción todavía no está listo. Escríbele a soporte de Fidelify.</p>
      ) : (
        <>
          <p className="muted">
            Tus clientes lo escanean para sacar su tarjeta. Va en el letrero del mostrador y en tus redes.
          </p>
          <QRCodeCanvas
            className="qr"
            value={joinUrl}
            size={200}
            marginSize={4}
            title={`QR de inscripción de ${card.business.name}`}
          />
          <a className="join-link" href={joinUrl} target="_blank" rel="noreferrer">
            {joinUrl}
          </a>
          {!printable && (
            <div className="alert error">
              Este enlace usa un dominio provisional. No imprimas este QR todavía: cuando Fidelify pase a su dominio
              definitivo, un QR impreso con este enlace deja de funcionar.
            </div>
          )}
          <div className="row">
            <button type="button" className="secondary" onClick={download} disabled={!printable}>
              Descargar QR para imprimir
            </button>
          </div>
          {/* Big enough to print sharp; the one on screen would come out blurry. */}
          <div hidden>
            <QRCodeCanvas ref={printCanvas} value={joinUrl} size={1024} marginSize={4} />
          </div>
        </>
      )}
    </div>
  )
}

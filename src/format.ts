const date = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' })
const dateTime = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' })
// The backend sends a birthday as YYYY-MM-DD; read and printed in UTC so the
// local timezone cannot move it to the day before.
const calendarDate = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'UTC' })

export const formatDate = (iso: string) => date.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const formatCalendarDate = (ymd: string) => calendarDate.format(new Date(`${ymd}T00:00:00Z`))

export function plural(count: number, one: string, many: string) {
  return `${count.toLocaleString('es-EC')} ${count === 1 ? one : many}`
}

export function stampsLabel(count: number) {
  return plural(count, 'sello', 'sellos')
}

export function movementLabel(type: 'STAMP' | 'REDEEM' | 'ADJUST', amount: number) {
  if (type === 'REDEEM') return 'Premio canjeado'
  const signed = `${amount > 0 ? '+' : '-'}${stampsLabel(Math.abs(amount))}`
  return type === 'ADJUST' ? `Ajuste: ${signed}` : signed
}

export function couponDaysLabel(startsOn: string, endsOn: string) {
  return startsOn === endsOn
    ? `Solo el ${formatCalendarDate(endsOn)}`
    : `Del ${formatCalendarDate(startsOn)} al ${formatCalendarDate(endsOn)}`
}

export function couponUsesLabel(uses: number, maxUses: number | null) {
  if (maxUses !== null) return `Usado ${uses.toLocaleString('es-EC')} de ${plural(maxUses, 'vez', 'veces')}`
  return uses === 0 ? 'Nadie lo ha usado todavía' : `Usado ${plural(uses, 'vez', 'veces')}`
}

function luminance(hex: string) {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

// WCAG 2 contrast ratio of two #RRGGBB colors, from 1 to 21.
export function contrastRatio(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export const MIN_READABLE_CONTRAST = 4.5

export function contrastLabel(ratio: number) {
  return `${ratio.toLocaleString('es-EC', { maximumFractionDigits: 1 })} a 1`
}

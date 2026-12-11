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

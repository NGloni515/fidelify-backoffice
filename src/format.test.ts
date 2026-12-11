import { describe, expect, it } from 'vitest'
import {
  contrastLabel,
  contrastRatio,
  couponDaysLabel,
  couponUsesLabel,
  formatCalendarDate,
  movementLabel,
  plural,
  stampsLabel,
} from './format'

describe('plural', () => {
  it('picks the word by the count', () => {
    expect(plural(1, 'visita', 'visitas')).toBe('1 visita')
    expect(plural(0, 'visita', 'visitas')).toBe('0 visitas')
    expect(plural(2, 'premio canjeado', 'premios canjeados')).toBe('2 premios canjeados')
  })
})

describe('stampsLabel', () => {
  it('uses the singular only for one', () => {
    expect(stampsLabel(1)).toBe('1 sello')
    expect(stampsLabel(0)).toBe('0 sellos')
    expect(stampsLabel(3)).toBe('3 sellos')
  })
})

describe('movementLabel', () => {
  it('shows stamps given with a plus sign', () => {
    expect(movementLabel('STAMP', 1)).toBe('+1 sello')
    expect(movementLabel('STAMP', 2)).toBe('+2 sellos')
  })

  it('shows a redemption without its amount, which counts rewards and not stamps', () => {
    expect(movementLabel('REDEEM', -1)).toBe('Premio canjeado')
  })

  it('shows an adjustment with its sign', () => {
    expect(movementLabel('ADJUST', 1)).toBe('Ajuste: +1 sello')
    expect(movementLabel('ADJUST', -2)).toBe('Ajuste: -2 sellos')
  })
})

describe('formatCalendarDate', () => {
  it('keeps the day whatever the timezone', () => {
    expect(formatCalendarDate('1990-03-07')).toBe('7 de marzo de 1990')
  })
})

describe('couponDaysLabel', () => {
  it('names the first and the last day, both included', () => {
    expect(couponDaysLabel('2027-02-10', '2027-02-14')).toBe('Del 10 de febrero de 2027 al 14 de febrero de 2027')
  })

  it('says so when it lasts a single day', () => {
    expect(couponDaysLabel('2027-06-01', '2027-06-01')).toBe('Solo el 1 de junio de 2027')
  })
})

describe('couponUsesLabel', () => {
  it('counts uses against the limit', () => {
    expect(couponUsesLabel(2, 50)).toBe('Usado 2 de 50 veces')
    expect(couponUsesLabel(0, 1)).toBe('Usado 0 de 1 vez')
  })

  it('counts uses alone when there is no limit', () => {
    expect(couponUsesLabel(0, null)).toBe('Nadie lo ha usado todavía')
    expect(couponUsesLabel(1, null)).toBe('Usado 1 vez')
    expect(couponUsesLabel(3, null)).toBe('Usado 3 veces')
  })
})

describe('contrastRatio', () => {
  it('goes from 1, the same color, to 21, black on white', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBe(21)
    expect(contrastRatio('#591223', '#591223')).toBe(1)
  })

  it('does not depend on which color is the text', () => {
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
    expect(contrastRatio('#FFFFFF', '#777777')).toBeCloseTo(4.48, 2)
  })
})

describe('contrastLabel', () => {
  it('reads as a ratio with one decimal', () => {
    expect(contrastLabel(21)).toBe('21 a 1')
    expect(contrastLabel(4.477)).toBe('4,5 a 1')
  })
})

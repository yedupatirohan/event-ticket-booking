import { describe, expect, it } from 'vitest'

import { formatPrice } from './formatPrice'

const RUPEE = '\u20B9'

describe('formatPrice', () => {
  it('formats a decimal string with the rupee sign and two decimals', () => {
    expect(formatPrice('500.00')).toBe(`${RUPEE}500.00`)
  })

  it('pads whole numbers to two decimals', () => {
    expect(formatPrice('100')).toBe(`${RUPEE}100.00`)
    expect(formatPrice(999.5)).toBe(`${RUPEE}999.50`)
  })

  it('formats zero as a price', () => {
    expect(formatPrice('0')).toBe(`${RUPEE}0.00`)
  })

  it('does not add thousands separators', () => {
    expect(formatPrice('1000.00')).toBe(`${RUPEE}1000.00`)
  })
})

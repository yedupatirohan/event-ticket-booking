const RUPEE = '\u20B9'

// One price format for every page: rupee sign, two decimals, no separators.
export function formatPrice(value) {
  return `${RUPEE}${Number(value).toFixed(2)}`
}

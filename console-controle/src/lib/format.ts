/** Formats français de la maquette : « 248 760 », « +8,4 % », « 18:42:06 ». */
const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

// Intl insère une espace fine insécable ; la maquette utilise une espace normale insécable.
const clean = (value: string) => value.replace(/ /g, ' ')

export function n(value: unknown, fallback = '—') {
  if (value === null || value === undefined || value === '' || Number.isNaN(Number(value))) return fallback
  const number = Number(value)
  return clean(Number.isInteger(number) ? integer.format(number) : decimal.format(number))
}

/** Nombres compacts des axes et des grands volumes : 1,3 M · 260 k. */
export function compact(value: unknown, fallback = '—') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return fallback
  const number = Number(value)
  const abs = Math.abs(number)
  if (abs >= 1_000_000) return `${clean(decimal.format(Number((number / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2))))} M`
  if (abs >= 10_000) return `${clean(integer.format(Math.round(number / 1000)))} k`
  return n(number)
}

export function percent(value: unknown, { signed = false, digits = 1 } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const number = Number(value)
  const text = clean(new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(Math.abs(number)))
  const sign = signed ? (number > 0 ? '+' : number < 0 ? '−' : '') : number < 0 ? '−' : ''
  return `${sign}${text} %`
}

export function time(value: string | number | Date = new Date()) {
  return new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function hm(value: string | number | Date) {
  return new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function longDate(value: string | number | Date) {
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function shortDateTime(value: unknown) {
  if (!value) return ''
  const date = new Date(String(value))
  return `${date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${hm(date)}`
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'NN'
  return (parts.length === 1 ? parts[0].slice(0, 1) : parts[0][0] + parts[1][0]).toUpperCase()
}

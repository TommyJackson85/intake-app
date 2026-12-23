/**
 * Deterministic conflict matching for the demo intake screen.
 * Close matches are rule-based. They are not a legal conflict determination.
 */

const NAME_SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'esq'])
const ENTITY_SUFFIXES = new Set(['llc', 'inc', 'corp', 'co', 'ltd', 'pllc', 'lp'])
const STREET_SUFFIXES: Record<string, string> = {
  street: 'st',
  st: 'st',
  road: 'rd',
  rd: 'rd',
  avenue: 'ave',
  ave: 'ave',
  boulevard: 'blvd',
  blvd: 'blvd',
  drive: 'dr',
  dr: 'dr',
  lane: 'ln',
  ln: 'ln',
  court: 'ct',
  ct: 'ct',
  place: 'pl',
  pl: 'pl',
  terrace: 'ter',
  ter: 'ter',
  circle: 'cir',
  cir: 'cir',
  highway: 'hwy',
  hwy: 'hwy',
  parkway: 'pkwy',
  pkwy: 'pkwy',
  trail: 'trl',
  trl: 'trl',
}
const DIRECTIONS: Record<string, string> = {
  north: 'n',
  south: 's',
  east: 'e',
  west: 'w',
  n: 'n',
  s: 's',
  e: 'e',
  w: 'w',
}

export type PersonNameMatchKind = 'exact' | 'close'

function collapseSpaces(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

export function normalizePersonName(value: string | null | undefined): string {
  return collapseSpaces(
    (value || '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/[^a-z0-9\s,]/g, ' '),
  )
}

function nameTokens(value: string | null | undefined): string[] {
  const normalized = normalizePersonName(value).replace(/,/g, ' ')
  const tokens = normalized.split(' ').filter(Boolean)
  while (tokens.length > 1 && (NAME_SUFFIXES.has(tokens[tokens.length - 1]) || ENTITY_SUFFIXES.has(tokens[tokens.length - 1]))) {
    tokens.pop()
  }
  if (
    tokens.length >= 3 &&
    tokens[tokens.length - 1] === 'c' &&
    tokens[tokens.length - 2] === 'l' &&
    tokens[tokens.length - 3] === 'l'
  ) {
    tokens.splice(tokens.length - 3, 3)
  }
  return tokens.filter((token) => token !== 'demo')
}

function splitName(value: string | null | undefined): { first: string; last: string; tokens: string[] } {
  const raw = normalizePersonName(value)
  if (raw.includes(',')) {
    const [lastPart, firstPart] = raw.split(',', 2)
    const lastTokens = nameTokens(lastPart)
    const firstTokens = nameTokens(firstPart)
    const tokens = [...firstTokens, ...lastTokens]
    return {
      first: firstTokens[0] || '',
      last: lastTokens[lastTokens.length - 1] || '',
      tokens,
    }
  }
  const tokens = nameTokens(value)
  return {
    first: tokens[0] || '',
    last: tokens.length > 1 ? tokens[tokens.length - 1] : tokens[0] || '',
    tokens,
  }
}

function editDistance(left: string, right: string): number {
  if (left === right) return 0
  if (!left) return right.length
  if (!right) return left.length
  const prev = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = prev[0]
    prev[0] = i
    for (let j = 1; j <= right.length; j += 1) {
      const nextDiagonal = prev[j]
      const cost = left[i - 1] === right[j - 1] ? 0 : 1
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + cost)
      diagonal = nextDiagonal
    }
  }
  return prev[right.length]
}

function firstNamesClose(left: string, right: string): boolean {
  if (!left || !right) return false
  if (left === right) return true
  if (left.length === 1 || right.length === 1) return left[0] === right[0]
  if (left.startsWith(right) || right.startsWith(left)) return Math.min(left.length, right.length) >= 3
  return Math.min(left.length, right.length) >= 4 && editDistance(left, right) <= 1
}

export function personNameMatchKind(
  leftValue: string | null | undefined,
  rightValue: string | null | undefined,
): PersonNameMatchKind | null {
  const left = splitName(leftValue)
  const right = splitName(rightValue)
  if (left.tokens.length === 0 || right.tokens.length === 0) return null

  const leftKey = left.tokens.join(' ')
  const rightKey = right.tokens.join(' ')
  if (leftKey === rightKey) return 'exact'
  if (left.tokens.length > 1 && right.tokens.length > 1) {
    const leftReversed = [left.last, ...left.tokens.slice(0, -1)].join(' ')
    const rightReversed = [right.last, ...right.tokens.slice(0, -1)].join(' ')
    if (leftKey === rightReversed || rightKey === leftReversed) return 'exact'
  }

  if (left.last.length >= 3 && left.last === right.last && firstNamesClose(left.first, right.first)) {
    return 'close'
  }

  const shorter = left.tokens.length <= right.tokens.length ? left.tokens : right.tokens
  const longer = left.tokens.length <= right.tokens.length ? right.tokens : left.tokens
  if (shorter.length >= 2 && shorter.every((token) => longer.includes(token))) return 'close'

  if (leftKey.length >= 8 && rightKey.length >= 8 && editDistance(leftKey, rightKey) <= 1) return 'close'
  return null
}

export function personNameMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  return personNameMatchKind(left, right) != null
}

export function normalizeEmailForMatch(value: string | null | undefined): string {
  const email = (value || '').trim().toLowerCase()
  const at = email.indexOf('@')
  if (at <= 0) return ''
  const local = email.slice(0, at).split('+')[0]
  const domain = email.slice(at + 1)
  if (!local || !domain) return ''
  return `${local}@${domain}`
}

export function emailMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  const a = normalizeEmailForMatch(left)
  const b = normalizeEmailForMatch(right)
  return Boolean(a && b && a === b)
}

export function phoneDigits(value: string | null | undefined): string {
  const digits = (value || '').replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1)
  return digits
}

export function phoneMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  const a = phoneDigits(left)
  const b = phoneDigits(right)
  return a.length >= 10 && b.length >= 10 && a.slice(-10) === b.slice(-10)
}

function normalizeAddressTokens(value: string | null | undefined): string[] {
  const raw = collapseSpaces(
    (value || '')
      .toLowerCase()
      .replace(/#/g, ' unit ')
      .replace(/[^a-z0-9\s]/g, ' '),
  )
  const tokens = raw.split(' ').filter(Boolean)
  const cleaned: string[] = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token === 'unit' || token === 'apt' || token === 'suite' || token === 'ste') {
      i += 1
      continue
    }
    cleaned.push(DIRECTIONS[token] || STREET_SUFFIXES[token] || token)
  }
  return cleaned
}

function houseNumber(tokens: string[]): string {
  return tokens[0] && /^\d+[a-z]?$/.test(tokens[0]) ? tokens[0] : ''
}

function streetTokens(tokens: string[]): string[] {
  const start = houseNumber(tokens) ? 1 : 0
  const street: string[] = []
  for (let i = start; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (/^\d{5}$/.test(token) || token === 'fl' || token === 'florida') break
    street.push(token)
    if (Object.values(STREET_SUFFIXES).includes(token)) break
  }
  return street
}

export function propertyMatch(leftValue: string | null | undefined, rightValue: string | null | undefined): boolean {
  const left = normalizeAddressTokens(leftValue)
  const right = normalizeAddressTokens(rightValue)
  if (left.length === 0 || right.length === 0) return false
  if (left.join(' ') === right.join(' ')) return true

  const leftNumber = houseNumber(left)
  const rightNumber = houseNumber(right)
  if (leftNumber && rightNumber && leftNumber !== rightNumber) return false

  const leftStreet = streetTokens(left)
  const rightStreet = streetTokens(right)
  if (leftStreet.length === 0 || rightStreet.length === 0) return false
  if (leftStreet.join(' ') === rightStreet.join(' ')) {
    return Boolean(leftNumber && rightNumber)
  }

  if (!leftNumber || !rightNumber) {
    const shorter = left.join(' ').length <= right.join(' ').length ? left.join(' ') : right.join(' ')
    const longer = left.join(' ').length <= right.join(' ').length ? right.join(' ') : left.join(' ')
    return shorter.length >= 12 && longer.includes(shorter)
  }

  return false
}

export function won(n: number): string {
  return Math.round(n).toLocaleString('ko-KR')
}

/** 큰 숫자를 "170만" 처럼 짧게 */
export function shortWon(n: number): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 10_000) {
    const man = abs / 10_000
    return `${sign}${man >= 100 ? Math.round(man).toLocaleString('ko-KR') : Math.round(man * 10) / 10}만`
  }
  return `${sign}${won(abs)}`
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`
}

/** "3,108,706" / "170만" / "1.5만" 같은 입력을 숫자로 */
export function parseAmount(s: string): number {
  const t = s.replace(/[,\s원]/g, '')
  if (!t) return 0
  const m = t.match(/^(-?\d+(?:\.\d+)?)만(\d*)$/)
  if (m) return Math.round(parseFloat(m[1]) * 10_000 + (m[2] ? Number(m[2]) : 0))
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n) : 0
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

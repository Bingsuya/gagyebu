const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(): string {
  return toISO(new Date())
}

export function addDays(iso: string, n: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** 월요일 시작 주 (플래너와 같은 방식) */
export function weekStart(iso: string): string {
  const d = fromISO(iso)
  const dow = (d.getDay() + 6) % 7 // 월=0 … 일=6
  d.setDate(d.getDate() - dow)
  return toISO(d)
}

export function weekDays(iso: string): string[] {
  const start = weekStart(iso)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

const DOW = ['일', '월', '화', '수', '목', '금', '토']

export function dayLabel(iso: string): string {
  const d = fromISO(iso)
  return `${d.getMonth() + 1}/${d.getDate()} (${DOW[d.getDay()]})`
}

export function dowLabel(iso: string): string {
  return DOW[fromISO(iso).getDay()]
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${y}년 ${m}월`
}

export function monthsOfYear(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`)
}

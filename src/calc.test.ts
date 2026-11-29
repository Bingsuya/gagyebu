import { describe, expect, it } from 'vitest'
import { initialState } from './seed'
import { monthActual, planSummary, remainingBudget, weekSummary } from './calc'
import { parseAmount } from './format'
import { weekStart } from './dates'
import type { AppState } from './types'

describe('월 예산', () => {
  it('예상 결산 = 예상 수입 − 고정 − 예상 변동 (11월 예: 848,706)', () => {
    const s = planSummary({
      month: '2026-11',
      incomePlan: [
        { id: 'a', name: '월급', amount: 3_108_706 },
        { id: 'b', name: '기타', amount: 140_000 },
      ],
      fixed: [{ id: 'f', name: '고정', planned: 700_000 }],
      variableBudget: 1_700_000,
      categoryBudgets: {},
      savingPlan: 0,
      pledge: '',
      reflection: '',
    })
    expect(s.income).toBe(3_248_706)
    expect(s.balance).toBe(848_706)
  })
})

describe('일별 기록 → 주간/월간', () => {
  const base = (): AppState => {
    const s = initialState()
    s.legacy = {}
    s.plans['2026-12'] = {
      month: '2026-12',
      incomePlan: [],
      fixed: [{ id: 'f1', name: '월세+관리비', planned: 615_000, actual: 620_000 }],
      variableBudget: 1_700_000,
      categoryBudgets: {},
      savingPlan: 600_000,
      pledge: '',
      reflection: '',
    }
    s.entries = [
      { id: '1', date: '2026-12-01', kind: 'expense', categoryId: 'food', amount: 10_300, memo: '편의점', tag: 'A' },
      { id: '2', date: '2026-12-02', kind: 'expense', categoryId: 'leisure', amount: 53_500, memo: '술', tag: 'B' },
      { id: '3', date: '2026-12-10', kind: 'income', categoryId: 'inc-salary', amount: 3_108_706, memo: '' },
      { id: '4', date: '2026-12-10', kind: 'saving', categoryId: 'save-deposit', amount: 500_000, memo: '' },
    ]
    return s
  }

  it('주간 합계는 월요일~일요일 기준', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30')
    const w = weekSummary(base(), '2026-12-02')
    expect(w.expense).toBe(63_800)
    expect(w.expenseByCat).toEqual({ food: 10_300, leisure: 53_500 })
  })

  it('남은 변동 예산', () => {
    expect(remainingBudget(base(), '2026-12-01').remaining).toBe(1_689_700)
    expect(remainingBudget(base(), '2026-12-31').remaining).toBe(1_636_200)
  })

  it('월 마감: 고정은 실제 금액, 저축은 결산에서 빼지 않는다', () => {
    const m = monthActual(base(), '2026-12')
    expect(m.fixed).toBe(620_000)
    expect(m.variable).toBe(63_800)
    expect(m.saving).toBe(500_000)
    expect(m.balance).toBe(3_108_706 - 620_000 - 63_800)
    expect(m.tagA).toBe(10_300)
    expect(m.tagB).toBe(53_500)
  })
})

describe('시트에서 가져온 달 위에 앱 기록', () => {
  const withLegacy = (): AppState => {
    const s = initialState()
    s.legacy['2026-11'] = {
      month: '2026-11',
      salary: 3_000_000,
      income: 4_000_000,
      fixed: 700_000,
      saving: 600_000,
      variable: { food: 200_000, leisure: 100_000 },
      actualSaving: 2_999_999,
    }
    return s
  }

  it('앱 기록이 없으면 시트 값을 그대로 쓴다 (실제 저축은 시트 값)', () => {
    const m = monthActual(withLegacy(), '2026-11')
    expect(m.variable).toBe(300_000)
    expect(m.balance).toBe(4_000_000 - 700_000 - 300_000)
    expect(m.actualSaving).toBe(2_999_999)
    expect(m.targetSaving).toBeCloseTo(900_000)
  })

  it('앱에 기록한 항목은 시트 값을 대신하고, 나머지는 시트 값을 쓴다', () => {
    const s = withLegacy()
    s.plans['2026-11'] = {
      month: '2026-11',
      incomePlan: [],
      fixed: [{ id: 'f', name: '월세+관리비', planned: 615_000 }],
      variableBudget: 0,
      categoryBudgets: {},
      savingPlan: 0,
      pledge: '',
      reflection: '',
    }
    s.entries.push({ id: 'x', date: '2026-11-29', kind: 'expense', categoryId: 'food', amount: 10_000, memo: '' })
    const m = monthActual(s, '2026-11')
    expect(m.fixed).toBe(615_000) // 700,000 + 615,000 이 아니라
    expect(m.variable).toBe(10_000)
    expect(m.income).toBe(4_000_000) // 수입은 아직 시트 값
    expect(m.actualSaving).toBe(4_000_000 - 615_000 - 10_000)
  })
})

describe('금액 입력', () => {
  it.each([
    ['3,108,706', 3_108_706],
    ['170만', 1_700_000],
    ['1.5만', 15_000],
    ['3만5000', 35_000],
    ['', 0],
  ])('%s → %d', (s, n) => expect(parseAmount(s)).toBe(n))
})

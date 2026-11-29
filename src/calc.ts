import type { AppState, Entry, MonthPlan } from './types'
import { monthOf, monthsOfYear, weekDays } from './dates'

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export function emptyPlan(month: string): MonthPlan {
  return {
    month,
    incomePlan: [],
    fixed: [],
    variableBudget: 0,
    categoryBudgets: {},
    savingPlan: 0,
    pledge: '',
    reflection: '',
  }
}

export function entriesOfMonth(state: AppState, month: string): Entry[] {
  return state.entries.filter((e) => monthOf(e.date) === month)
}

export function byCategory(entries: Entry[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of entries) out[e.categoryId] = (out[e.categoryId] ?? 0) + e.amount
  return out
}

export interface PlanSummary {
  income: number
  fixed: number
  variable: number
  /** 예상 결산 = 예상 수입 − 고정 지출 − 예상 변동 지출 */
  balance: number
}

export function planSummary(plan: MonthPlan): PlanSummary {
  const income = sum(plan.incomePlan.map((i) => i.amount))
  const fixed = sum(plan.fixed.map((f) => f.planned))
  const variable = plan.variableBudget
  return { income, fixed, variable, balance: income - fixed - variable }
}

export interface MonthActual {
  month: string
  /** 시트에서 가져온 달인지 */
  legacy: boolean
  salary: number
  income: number
  fixed: number
  variableByCat: Record<string, number>
  variable: number
  /** 저축·투자 납입액 */
  saving: number
  /** 한달결산 = 실제 수입 − 고정 지출 − 실제 변동 지출 (= 이달 실제로 모은 돈) */
  balance: number
  /** 실제 저축액. 보통 balance와 같고, 시트에서 가져온 달은 시트 값 */
  actualSaving: number
  /** 목표 저축액 = 월급 × 저축률 */
  targetSaving: number
  /** A(의미있는 소비) / B(회피 소비) 합계 */
  tagA: number
  tagB: number
  hasData: boolean
}

export function monthActual(state: AppState, month: string): MonthActual {
  const es = entriesOfMonth(state, month)
  const lg = state.legacy[month]
  const plan = state.plans[month]

  // 시트에서 가져온 달이라도 앱에 직접 기록한 항목이 있으면 그 항목은 앱 기록으로 대신한다 (중복 합산 방지)
  const expense = es.filter((e) => e.kind === 'expense')
  const incomeEntries = es.filter((e) => e.kind === 'income')
  const savingEntries = es.filter((e) => e.kind === 'saving')
  const planFixed = plan?.fixed ?? []

  const useLgVariable = !!lg && expense.length === 0
  const useLgIncome = !!lg && incomeEntries.length === 0
  const useLgFixed = !!lg && planFixed.length === 0
  const useLgSaving = !!lg && savingEntries.length === 0

  const variableByCat = useLgVariable ? { ...lg.variable } : byCategory(expense)
  const variable = sum(Object.values(variableByCat))

  const salary = useLgIncome
    ? lg.salary
    : sum(incomeEntries.filter((e) => e.categoryId === state.settings.salaryCategoryId).map((e) => e.amount))
  const income = useLgIncome ? lg.income : sum(incomeEntries.map((e) => e.amount))
  const fixed = useLgFixed ? lg.fixed : sum(planFixed.map((f) => f.actual ?? f.planned))
  const saving = useLgSaving ? lg.saving : sum(savingEntries.map((e) => e.amount))

  const balance = income - fixed - variable
  const allLegacy = useLgVariable && useLgIncome && useLgFixed && useLgSaving
  const actualSaving = allLegacy && lg.actualSaving != null ? lg.actualSaving : balance

  return {
    month,
    legacy: !!lg && (useLgVariable || useLgIncome || useLgFixed || useLgSaving),
    salary,
    income,
    fixed,
    variableByCat,
    variable,
    saving,
    balance,
    actualSaving,
    targetSaving: salary * state.settings.savingRate,
    tagA: sum(expense.filter((e) => e.tag === 'A').map((e) => e.amount)),
    tagB: sum(expense.filter((e) => e.tag === 'B').map((e) => e.amount)),
    hasData: !!lg || es.length > 0 || planFixed.length > 0,
  }
}

export interface WeekSummary {
  days: string[]
  byDay: Record<string, Entry[]>
  expenseByCat: Record<string, number>
  expense: number
  income: number
  saving: number
}

export function weekSummary(state: AppState, anyDay: string): WeekSummary {
  const days = weekDays(anyDay)
  const set = new Set(days)
  const es = state.entries.filter((e) => set.has(e.date))
  const byDay: Record<string, Entry[]> = Object.fromEntries(days.map((d) => [d, []]))
  for (const e of es) byDay[e.date].push(e)
  const expense = es.filter((e) => e.kind === 'expense')
  return {
    days,
    byDay,
    expenseByCat: byCategory(expense),
    expense: sum(expense.map((e) => e.amount)),
    income: sum(es.filter((e) => e.kind === 'income').map((e) => e.amount)),
    saving: sum(es.filter((e) => e.kind === 'saving').map((e) => e.amount)),
  }
}

/** 이달 변동 예산 중 남은 금액 (해당 날짜까지 쓴 것 기준) */
export function remainingBudget(state: AppState, uptoDay: string) {
  const month = monthOf(uptoDay)
  const plan = state.plans[month]
  const spent = sum(
    state.entries
      .filter((e) => e.kind === 'expense' && monthOf(e.date) === month && e.date <= uptoDay)
      .map((e) => e.amount),
  )
  const budget = plan?.variableBudget ?? 0
  return { budget, spent, remaining: budget - spent, hasBudget: budget > 0 }
}

export interface PeriodSummary {
  months: MonthActual[]
  income: number
  fixed: number
  variable: number
  saving: number
  actualSaving: number
  targetSaving: number
  /** 저축률 = 실제 저축액 / 수입 */
  savingRate: number
}

export function periodSummary(state: AppState, months: string[]): PeriodSummary {
  const ms = months.map((m) => monthActual(state, m))
  const live = ms.filter((m) => m.hasData)
  const income = sum(live.map((m) => m.income))
  const actualSaving = sum(live.map((m) => m.actualSaving))
  return {
    months: ms,
    income,
    fixed: sum(live.map((m) => m.fixed)),
    variable: sum(live.map((m) => m.variable)),
    saving: sum(live.map((m) => m.saving)),
    actualSaving,
    targetSaving: sum(live.map((m) => m.targetSaving)),
    savingRate: income > 0 ? actualSaving / income : 0,
  }
}

export function halfMonths(year: number, half: 1 | 2): string[] {
  const all = monthsOfYear(year)
  return half === 1 ? all.slice(0, 6) : all.slice(6)
}

export function yearSaving(state: AppState, year: number): number {
  return periodSummary(state, monthsOfYear(year)).actualSaving
}

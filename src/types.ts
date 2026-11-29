export type EntryKind = 'expense' | 'income' | 'saving'

export interface Category {
  id: string
  name: string
  kind: EntryKind
  /** 무엇이 이 카테고리에 들어가는지 (입력할 때 힌트로 보여줌) */
  desc?: string
  /** true: 내가 줄일 수 있는 것 / false: 줄이고 싶진 않은 것 / undefined: 구분 없음 */
  reducible?: boolean
  /** 더 이상 쓰지 않는 카테고리. 과거 기록은 그대로 남는다. */
  archived?: boolean
}

/** A. 의미있는 소비 / B. 회피 소비 */
export type SpendTag = 'A' | 'B'

export interface Entry {
  id: string
  /** YYYY-MM-DD */
  date: string
  kind: EntryKind
  categoryId: string
  amount: number
  memo: string
  tag?: SpendTag
}

export interface FixedItem {
  id: string
  name: string
  /** 예산 잡을 때 금액 */
  planned: number
  /** 마감 때 실제 금액 (비어 있으면 planned와 같다고 본다) */
  actual?: number
  note?: string
}

export interface IncomePlanItem {
  id: string
  name: string
  amount: number
}

export interface MonthPlan {
  /** YYYY-MM */
  month: string
  incomePlan: IncomePlanItem[]
  fixed: FixedItem[]
  /** 예상 변동 지출 (총액) */
  variableBudget: number
  /** 카테고리별 예상 금액 (선택) */
  categoryBudgets: Record<string, number>
  /** 이번 달 저축 계획 */
  savingPlan: number
  /** 이 달의 다짐 */
  pledge: string
  /** 이 달의 반성 / 회고 */
  reflection: string
}

/** 구글 시트에서 가져온 월 합계 (일별 내역 없이 합계만 있는 달) */
export interface LegacyMonth {
  month: string
  salary: number
  income: number
  fixed: number
  saving: number
  variable: Record<string, number>
  /** 시트의 "실제 저축액(한달결산)" — 수동 보정이 들어간 값이라 그대로 쓴다 */
  actualSaving?: number
}

export interface HalfReview {
  /** 예: 2026-H1 */
  key: string
  praise: string
  regret: string
  etc: string
}

export interface Goal {
  id: string
  text: string
  done: boolean
  /** 숫자 목표: 연간 실제 저축액과 연결 */
  metric?: 'yearSaving'
  target?: number
  stretch?: number
}

export interface YearGoals {
  year: number
  items: Goal[]
}

export interface AppState {
  version: 1
  categories: Category[]
  entries: Entry[]
  plans: Record<string, MonthPlan>
  legacy: Record<string, LegacyMonth>
  halfReviews: Record<string, HalfReview>
  goals: Record<string, YearGoals>
  settings: {
    /** 목표 저축률 (월급 대비) */
    savingRate: number
    /** 월급으로 볼 수입 카테고리 */
    salaryCategoryId: string
  }
}

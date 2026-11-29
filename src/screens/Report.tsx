import { useState } from 'react'
import { useStore } from '../store'
import { monthsOfYear } from '../dates'
import { pct, shortWon, won } from '../format'
import { AutoTextarea, Section, Segmented, Stepper } from '../ui'
import { halfMonths, periodSummary, type PeriodSummary } from '../calc'
import type { HalfReview } from '../types'

type Tab = 'year' | 'h1' | 'h2'

export function Report({ year, setYear, openMonth }: { year: number; setYear: (y: number) => void; openMonth: (m: string) => void }) {
  const [tab, setTab] = useState<Tab>(new Date().getMonth() < 6 ? 'h1' : 'h2')
  const { state } = useStore()
  const months = tab === 'year' ? monthsOfYear(year) : halfMonths(year, tab === 'h1' ? 1 : 2)
  const ps = periodSummary(state, months)

  return (
    <div className="screen">
      <Stepper label={`${year}년`} onPrev={() => setYear(year - 1)} onNext={() => setYear(year + 1)} />
      <Segmented
        value={tab}
        options={[
          ['h1', '상반기 결산'],
          ['h2', '하반기 결산'],
          ['year', '연간'],
        ]}
        onChange={setTab}
      />

      <div className="kpis">
        <div className="kpi income">
          <span>수입</span>
          <b>{shortWon(ps.income)}</b>
        </div>
        <div className="kpi result">
          <span>실제 저축</span>
          <b>{shortWon(ps.actualSaving)}</b>
        </div>
        <div className="kpi">
          <span>저축률</span>
          <b>{pct(ps.savingRate)}</b>
        </div>
        <div className="kpi">
          <span>목표 대비</span>
          <b className={ps.actualSaving - ps.targetSaving >= 0 ? 'good' : 'bad'}>
            {ps.actualSaving - ps.targetSaving >= 0 ? '+' : ''}
            {shortWon(ps.actualSaving - ps.targetSaving)}
          </b>
        </div>
      </div>

      <Section title={tab === 'year' ? '월별 정리' : '6개월 정리'}>
        <MonthTable ps={ps} openMonth={openMonth} />
      </Section>

      {tab !== 'year' && <HalfReviewForm reviewKey={`${year}-${tab === 'h1' ? 'H1' : 'H2'}`} />}
    </div>
  )
}

function MonthTable({ ps, openMonth }: { ps: PeriodSummary; openMonth: (m: string) => void }) {
  const { state } = useStore()
  const ms = ps.months
  const usedCats = state.categories.filter((c) => c.kind === 'expense' && ms.some((m) => m.variableByCat[c.id]))
  const totalOf = (f: (m: (typeof ms)[number]) => number) => ms.filter((m) => m.hasData).reduce((a, m) => a + f(m), 0)
  const cell = (m: (typeof ms)[number], v: number) => (m.hasData && v ? won(v) : m.hasData ? '' : '')

  const rows: { label: string; get: (m: (typeof ms)[number]) => number; cls?: string }[] = [
    { label: '수입', get: (m) => m.income, cls: 'income' },
    { label: '고정지출', get: (m) => m.fixed, cls: 'expense' },
    ...usedCats.map((c) => ({ label: c.name, get: (m: (typeof ms)[number]) => m.variableByCat[c.id] ?? 0 })),
    { label: '실제 변동지출', get: (m) => m.variable, cls: 'expense strong' },
    { label: '저축 납입', get: (m) => m.saving },
    { label: '목표 저축액', get: (m) => m.targetSaving },
    { label: '실제 저축액', get: (m) => m.actualSaving, cls: 'result strong' },
    { label: '실저축 − 목표', get: (m) => m.actualSaving - m.targetSaving, cls: 'diff' },
  ]

  return (
    <div className="table-scroll">
      <table className="grid">
        <thead>
          <tr>
            <th className="sticky">분류</th>
            {ms.map((m) => (
              <th key={m.month}>
                <button className="link" onClick={() => openMonth(m.month)}>
                  {Number(m.month.slice(5))}월
                </button>
              </th>
            ))}
            <th>합계</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const total = totalOf(r.get)
            return (
              <tr key={r.label} className={r.cls}>
                <th className="sticky">{r.label}</th>
                {ms.map((m) => {
                  const v = r.get(m)
                  return (
                    <td key={m.month} className={`num ${r.cls === 'diff' && m.hasData ? (v >= 0 ? 'good' : 'bad') : ''}`}>
                      {cell(m, v)}
                    </td>
                  )
                })}
                <td className={`num total-col ${r.cls === 'diff' ? (total >= 0 ? 'good' : 'bad') : ''}`}>{total ? won(total) : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function HalfReviewForm({ reviewKey }: { reviewKey: string }) {
  const { state, update } = useStore()
  const r: HalfReview = state.halfReviews[reviewKey] ?? { key: reviewKey, praise: '', regret: '', etc: '' }
  const set = (patch: Partial<HalfReview>) =>
    update((s) => {
      s.halfReviews[reviewKey] = { ...r, ...patch }
    })
  return (
    <>
      <Section title="칭찬할 점" tone="income">
        <AutoTextarea value={r.praise} onChange={(v) => set({ praise: v })} placeholder="예: 저축 34%! 생각보다 잘 해냈다" />
      </Section>
      <Section title="반성할 점" tone="expense">
        <AutoTextarea value={r.regret} onChange={(v) => set({ regret: v })} placeholder="예: 여가 지출이 계속 예산을 넘었다" />
      </Section>
      <Section title="기타 (다음 반기에 바꿀 것)">
        <AutoTextarea value={r.etc} onChange={(v) => set({ etc: v })} placeholder="예: 카테고리 바꾸기 — 건강을 아픔/챙기기/운동으로" />
      </Section>
    </>
  )
}

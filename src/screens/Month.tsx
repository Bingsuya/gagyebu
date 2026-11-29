import { useState } from 'react'
import { useStore } from '../store'
import type { MonthPlan } from '../types'
import { addMonths, monthLabel } from '../dates'
import { uid, won } from '../format'
import { AutoTextarea, Formula, MoneyInput, Section, Segmented, Stepper } from '../ui'
import { emptyPlan, monthActual, planSummary } from '../calc'

export function Month({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const [tab, setTab] = useState<'plan' | 'close'>('plan')
  return (
    <div className="screen">
      <Stepper label={monthLabel(month)} onPrev={() => setMonth(addMonths(month, -1))} onNext={() => setMonth(addMonths(month, 1))} />
      <Segmented
        value={tab}
        options={[
          ['plan', '한 달 예산 잡기'],
          ['close', '한 달 결산하기'],
        ]}
        onChange={setTab}
      />
      {tab === 'plan' ? <Plan month={month} /> : <Close month={month} />}
    </div>
  )
}

function usePlan(month: string) {
  const { state, update } = useStore()
  const plan = state.plans[month] ?? emptyPlan(month)
  const edit = (fn: (p: MonthPlan) => void) =>
    update((s) => {
      s.plans[month] ??= emptyPlan(month)
      fn(s.plans[month])
    })
  return { plan, edit, exists: !!state.plans[month] }
}

function Plan({ month }: { month: string }) {
  const { state } = useStore()
  const { plan, edit, exists } = usePlan(month)
  const s = planSummary(plan)
  const prevMonth = addMonths(month, -1)
  const prevPlan = state.plans[prevMonth]
  const varCats = state.categories.filter((c) => c.kind === 'expense' && !c.archived)
  const catBudgetSum = Object.values(plan.categoryBudgets).reduce((a, b) => a + (b || 0), 0)

  function copyPrev() {
    if (!prevPlan) return
    edit((p) => {
      p.incomePlan = prevPlan.incomePlan.map((i) => ({ ...i, id: uid() }))
      p.fixed = prevPlan.fixed.map((f) => ({ ...f, id: uid(), actual: undefined }))
      p.variableBudget = prevPlan.variableBudget
      p.categoryBudgets = { ...prevPlan.categoryBudgets }
      p.savingPlan = prevPlan.savingPlan
    })
  }

  return (
    <>
      <Formula
        terms={[
          { label: '예상 수입', value: s.income, tone: 'income' },
          { label: '고정 지출', value: s.fixed, tone: 'expense' },
          { label: '예상 변동 지출', value: s.variable, tone: 'expense' },
          { label: '예상 결산', value: s.balance, tone: 'result' },
        ]}
      />

      {!exists && prevPlan && (
        <button className="btn ghost wide" onClick={copyPrev}>
          {monthLabel(prevMonth)} 예산 그대로 가져오기
        </button>
      )}

      <Section title="수입 내역" tone="income">
        <ItemList
          items={plan.incomePlan.map((i) => ({ id: i.id, name: i.name, amount: i.amount }))}
          namePlaceholder="분류 (예: 월급)"
          onChange={(id, patch) =>
            edit((p) => {
              const it = p.incomePlan.find((i) => i.id === id)
              if (it) Object.assign(it, patch)
            })
          }
          onAdd={() => edit((p) => void p.incomePlan.push({ id: uid(), name: p.incomePlan.length ? '' : '월급', amount: 0 }))}
          onRemove={(id) => edit((p) => void (p.incomePlan = p.incomePlan.filter((i) => i.id !== id)))}
        />
        <TotalRow label="합계" value={s.income} />
      </Section>

      <Section title="고정 지출 내역" tone="expense">
        <ItemList
          items={plan.fixed.map((f) => ({ id: f.id, name: f.name, amount: f.planned, note: f.note }))}
          namePlaceholder="분류 (예: 월세+관리비)"
          withNote
          onChange={(id, patch) =>
            edit((p) => {
              const it = p.fixed.find((f) => f.id === id)
              if (!it) return
              if (patch.name !== undefined) it.name = patch.name
              if (patch.amount !== undefined) it.planned = patch.amount
              if (patch.note !== undefined) it.note = patch.note
            })
          }
          onAdd={() => edit((p) => void p.fixed.push({ id: uid(), name: '', planned: 0 }))}
          onRemove={(id) => edit((p) => void (p.fixed = p.fixed.filter((f) => f.id !== id)))}
        />
        <TotalRow label="합계" value={s.fixed} />
        <p className="hint">월세·관리비·통신비·구독·보험·전기/수도. 다음 달에 그대로 가져올 수 있어요.</p>
      </Section>

      <Section title="예상 변동 지출" tone="expense">
        <label className="field">
          <span>이번 달 변동 지출 목표</span>
          <MoneyInput value={plan.variableBudget} onChange={(n) => edit((p) => void (p.variableBudget = n))} placeholder="예: 170만" />
        </label>
        <details className="cat-budgets">
          <summary>
            종류별 예상 금액 (선택){catBudgetSum > 0 && <span className="muted"> · 합계 {won(catBudgetSum)}</span>}
          </summary>
          <ul className="rows">
            {varCats.map((c) => (
              <li key={c.id}>
                <span>
                  {c.name}
                  {c.reducible === true && <span className="badge reduce">줄일 수 있음</span>}
                </span>
                <MoneyInput
                  className="small"
                  value={plan.categoryBudgets[c.id] ?? 0}
                  onChange={(n) =>
                    edit((p) => {
                      if (n) p.categoryBudgets[c.id] = n
                      else delete p.categoryBudgets[c.id]
                    })
                  }
                  ariaLabel={`${c.name} 예상 금액`}
                />
              </li>
            ))}
          </ul>
          {catBudgetSum > 0 && catBudgetSum !== plan.variableBudget && (
            <button className="btn ghost small" onClick={() => edit((p) => void (p.variableBudget = catBudgetSum))}>
              종류별 합계({won(catBudgetSum)})를 변동 지출 목표로
            </button>
          )}
        </details>
      </Section>

      <Section title="저축 계획" tone="result">
        <label className="field">
          <span>이번 달 저축할 금액</span>
          <MoneyInput value={plan.savingPlan} onChange={(n) => edit((p) => void (p.savingPlan = n))} placeholder="예: 60만" />
        </label>
      </Section>

      <Section title="이 달의 다짐" tone="income">
        <AutoTextarea value={plan.pledge} onChange={(v) => edit((p) => void (p.pledge = v))} placeholder="이번 달엔 이렇게 써 볼래요" />
      </Section>
    </>
  )
}

interface Item {
  id: string
  name: string
  amount: number
  note?: string
}

function ItemList({
  items,
  namePlaceholder,
  withNote,
  onChange,
  onAdd,
  onRemove,
}: {
  items: Item[]
  namePlaceholder: string
  withNote?: boolean
  onChange: (id: string, patch: Partial<Item>) => void
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  return (
    <>
      <ul className="items">
        {items.map((it) => (
          <li key={it.id}>
            <input className="item-name" value={it.name} placeholder={namePlaceholder} onChange={(e) => onChange(it.id, { name: e.target.value })} />
            <MoneyInput className="item-amount" value={it.amount} onChange={(n) => onChange(it.id, { amount: n })} ariaLabel={`${it.name || '항목'} 금액`} />
            <button className="icon-btn small" onClick={() => onRemove(it.id)} aria-label="삭제">
              ×
            </button>
            {withNote && (
              <input className="item-note" value={it.note ?? ''} placeholder="비고" onChange={(e) => onChange(it.id, { note: e.target.value })} />
            )}
          </li>
        ))}
      </ul>
      <button className="btn ghost small" onClick={onAdd}>
        + 추가
      </button>
    </>
  )
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="total-row">
      <span>{label}</span>
      <span className="num">{won(value)}</span>
    </div>
  )
}

function Close({ month }: { month: string }) {
  const { state } = useStore()
  const { plan, edit, exists } = usePlan(month)
  const a = monthActual(state, month)
  const ps = planSummary(plan)

  const cats = state.categories.filter(
    (c) => c.kind === 'expense' && (!c.archived || a.variableByCat[c.id] || plan.categoryBudgets[c.id]),
  )
  const unknown = Object.keys(a.variableByCat).filter((id) => !state.categories.some((c) => c.id === id))
  const over = (id: string) => (plan.categoryBudgets[id] ?? 0) > 0 && (a.variableByCat[id] ?? 0) > plan.categoryBudgets[id]
  const savingGap = a.actualSaving - a.targetSaving

  return (
    <>
      <Formula
        terms={[
          { label: '실제 수입', value: a.income, tone: 'income' },
          { label: '고정 지출', value: a.fixed, tone: 'expense' },
          { label: '실제 변동 지출', value: a.variable, tone: 'expense' },
          { label: '한달 결산', value: a.balance, tone: 'result' },
        ]}
      />
      {a.legacy && <p className="hint center">이 달은 구글 시트에서 가져온 합계가 포함돼 있어요.</p>}

      {exists && (
        <Section title="예상 vs 실제">
          <table className="cmp">
            <thead>
              <tr>
                <th />
                <th>예상</th>
                <th>실제</th>
                <th>차이</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['수입', ps.income, a.income, 1],
                  ['고정 지출', ps.fixed, a.fixed, -1],
                  ['변동 지출', ps.variable, a.variable, -1],
                  ['결산', ps.balance, a.balance, 1],
                ] as const
              ).map(([label, p, r, sign]) => {
                const d = r - p
                const good = d * sign >= 0
                return (
                  <tr key={label}>
                    <th>{label}</th>
                    <td className="num">{won(p)}</td>
                    <td className="num">{won(r)}</td>
                    <td className={`num ${d === 0 ? '' : good ? 'good' : 'bad'}`}>
                      {d > 0 ? '+' : ''}
                      {won(d)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Section>
      )}

      <Section title="변동 지출 내역" tone="expense">
        <table className="cmp">
          <thead>
            <tr>
              <th>분류</th>
              <th>예상</th>
              <th>실제</th>
            </tr>
          </thead>
          <tbody>
            {cats.map((c) => {
              const actual = a.variableByCat[c.id] ?? 0
              const budget = plan.categoryBudgets[c.id]
              if (!actual && !budget) return null
              return (
                <tr key={c.id} className={over(c.id) ? 'over' : ''}>
                  <th>
                    {c.name}
                    {over(c.id) && c.reducible === true && <span className="badge reduce">줄일 수 있음</span>}
                    {over(c.id) && c.reducible === false && <span className="badge keep">괜찮아요</span>}
                  </th>
                  <td className="num muted">{budget ? won(budget) : '-'}</td>
                  <td className={`num ${over(c.id) ? 'bad' : ''}`}>{won(actual)}</td>
                </tr>
              )
            })}
            {unknown.map((id) => (
              <tr key={id}>
                <th className="muted">(삭제된 카테고리)</th>
                <td />
                <td className="num">{won(a.variableByCat[id])}</td>
              </tr>
            ))}
            <tr className="total">
              <th>합계</th>
              <td className="num">{plan.variableBudget ? won(plan.variableBudget) : '-'}</td>
              <td className="num">{won(a.variable)}</td>
            </tr>
          </tbody>
        </table>
        {(a.tagA > 0 || a.tagB > 0) && (
          <div className="ab">
            <span className="tag-dot a">A</span> 의미있는 소비 <b>{won(a.tagA)}</b>
            <span className="sep" />
            <span className="tag-dot b">B</span> 회피 소비 <b>{won(a.tagB)}</b>
          </div>
        )}
      </Section>

      {plan.fixed.length > 0 && (
        <Section title="고정 지출 (실제)" tone="expense">
          <ul className="rows">
            {plan.fixed.map((f) => (
              <li key={f.id}>
                <span>
                  {f.name || '-'}
                  {f.actual != null && f.actual !== f.planned && <span className="muted small"> (예상 {won(f.planned)})</span>}
                </span>
                <MoneyInput
                  className="small"
                  value={f.actual ?? f.planned}
                  onChange={(n) =>
                    edit((p) => {
                      const it = p.fixed.find((x) => x.id === f.id)
                      if (it) it.actual = n
                    })
                  }
                  ariaLabel={`${f.name} 실제 금액`}
                />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="저축" tone="result">
        <ul className="rows">
          <li>
            <span>저축 계획 / 실제 납입</span>
            <span className="num">
              {plan.savingPlan ? won(plan.savingPlan) : '-'} / {won(a.saving)}
            </span>
          </li>
          <li>
            <span>목표 저축액 (월급의 {Math.round(state.settings.savingRate * 100)}%)</span>
            <span className="num">{won(a.targetSaving)}</span>
          </li>
          <li>
            <span>실제 저축액 (한달결산)</span>
            <span className="num">{won(a.actualSaving)}</span>
          </li>
          <li className="total">
            <span>실저축 − 목표</span>
            <span className={`num ${savingGap >= 0 ? 'good' : 'bad'}`}>
              {savingGap > 0 ? '+' : ''}
              {won(savingGap)}
            </span>
          </li>
        </ul>
      </Section>

      {plan.pledge && (
        <Section title="이 달의 다짐">
          <p className="pledge">{plan.pledge}</p>
        </Section>
      )}

      <Section title="이 달의 반성 · 회고" tone="income">
        <AutoTextarea
          rows={6}
          value={plan.reflection}
          onChange={(v) => edit((p) => void (p.reflection = v))}
          placeholder="잘한 점, 아쉬운 점, 다음 달에 바꿔 볼 것"
        />
      </Section>
    </>
  )
}

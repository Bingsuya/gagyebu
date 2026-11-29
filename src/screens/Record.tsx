import { useMemo, useState } from 'react'
import { catName, useStore } from '../store'
import type { Entry, EntryKind, SpendTag } from '../types'
import { addDays, dayLabel, today } from '../dates'
import { uid, won } from '../format'
import { MoneyInput, Segmented, Stepper } from '../ui'
import { byCategory, remainingBudget, sum } from '../calc'

const KIND_LABEL: Record<EntryKind, string> = { expense: '지출', income: '수입', saving: '저축' }

interface Draft {
  id?: string
  kind: EntryKind
  amount: number
  categoryId: string
  memo: string
  tag?: SpendTag
}

const blank = (kind: EntryKind = 'expense'): Draft => ({ kind, amount: 0, categoryId: '', memo: '' })

export function Record({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const { state, update } = useStore()
  const [draft, setDraft] = useState<Draft>(blank())
  const [error, setError] = useState('')

  const cats = state.categories.filter((c) => c.kind === draft.kind && !c.archived)
  const selected = state.categories.find((c) => c.id === draft.categoryId)

  const dayEntries = useMemo(() => state.entries.filter((e) => e.date === date), [state.entries, date])
  const expenses = dayEntries.filter((e) => e.kind === 'expense')
  const incomes = dayEntries.filter((e) => e.kind === 'income')
  const savings = dayEntries.filter((e) => e.kind === 'saving')
  const subtotal = byCategory(expenses)
  const rb = remainingBudget(state, date)

  function save() {
    if (!draft.amount) return setError('금액을 입력해 주세요')
    if (!draft.categoryId) return setError('종류를 골라 주세요')
    const entry: Entry = {
      id: draft.id ?? uid(),
      date,
      kind: draft.kind,
      amount: draft.amount,
      categoryId: draft.categoryId,
      memo: draft.memo.trim(),
      tag: draft.kind === 'expense' ? draft.tag : undefined,
    }
    update((s) => {
      const i = s.entries.findIndex((e) => e.id === entry.id)
      if (i >= 0) s.entries[i] = entry
      else s.entries.push(entry)
    })
    setDraft(blank(draft.kind))
    setError('')
  }

  function edit(e: Entry) {
    setDraft({ id: e.id, kind: e.kind, amount: e.amount, categoryId: e.categoryId, memo: e.memo, tag: e.tag })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function remove(id: string) {
    if (!confirm('이 내역을 지울까요?')) return
    update((s) => {
      s.entries = s.entries.filter((e) => e.id !== id)
    })
    if (draft.id === id) setDraft(blank(draft.kind))
  }

  return (
    <div className="screen">
      <Stepper
        label={
          <>
            {dayLabel(date)}
            {date === today() && <span className="pill">오늘</span>}
          </>
        }
        onPrev={() => setDate(addDays(date, -1))}
        onNext={() => setDate(addDays(date, 1))}
        right={
          <input type="date" className="date-pick" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="날짜 선택" />
        }
      />

      <section className={`card entry-form ${draft.kind}`}>
        <Segmented
          value={draft.kind}
          options={[
            ['expense', '지출'],
            ['income', '수입'],
            ['saving', '저축'],
          ]}
          onChange={(k) => setDraft({ ...blank(k), amount: draft.amount, memo: draft.memo })}
        />
        <div className="amount-row">
          <MoneyInput className="big" value={draft.amount} onChange={(n) => setDraft({ ...draft, amount: n })} ariaLabel="금액" />
          <span className="unit">원</span>
        </div>
        <input
          className="memo-input"
          placeholder={draft.kind === 'expense' ? '내역 (예: 편의점, 반찬)' : '내역'}
          value={draft.memo}
          onChange={(e) => setDraft({ ...draft, memo: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        <div className="chips">
          {cats.map((c) => (
            <button key={c.id} className={`chip ${draft.categoryId === c.id ? 'on' : ''}`} onClick={() => setDraft({ ...draft, categoryId: c.id })}>
              {c.name}
            </button>
          ))}
        </div>
        {selected?.desc && <p className="hint">{selected.name}: {selected.desc}</p>}
        {draft.kind === 'expense' && (
          <div className="tag-row">
            <span className="muted">이 소비는</span>
            <button className={`tag-btn a ${draft.tag === 'A' ? 'on' : ''}`} onClick={() => setDraft({ ...draft, tag: draft.tag === 'A' ? undefined : 'A' })}>
              A 의미있는 소비
            </button>
            <button className={`tag-btn b ${draft.tag === 'B' ? 'on' : ''}`} onClick={() => setDraft({ ...draft, tag: draft.tag === 'B' ? undefined : 'B' })}>
              B 회피 소비
            </button>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          {draft.id && (
            <button className="btn ghost" onClick={() => setDraft(blank(draft.kind))}>
              취소
            </button>
          )}
          <button className="btn primary" onClick={save}>
            {draft.id ? '수정하기' : `${KIND_LABEL[draft.kind]} 기록`}
          </button>
        </div>
      </section>

      {rb.hasBudget && (
        <div className="budget-strip">
          이달 변동 예산 {won(rb.budget)} 중 <b className={rb.remaining < 0 ? 'neg' : ''}>{won(rb.remaining)}원 남음</b>
        </div>
      )}

      <DayList title="지출 내역" tone="expense" entries={expenses} onEdit={edit} onRemove={remove} />
      {expenses.length > 0 && (
        <section className="card expense">
          <header className="card-head">
            <h2>오늘 종류별</h2>
          </header>
          <ul className="rows">
            {Object.entries(subtotal).map(([cid, v]) => (
              <li key={cid}>
                <span>{catName(state, cid)}</span>
                <span className="num">{won(v)}</span>
              </li>
            ))}
            <li className="total">
              <span>지출 합계</span>
              <span className="num">{won(sum(expenses.map((e) => e.amount)))}</span>
            </li>
            {incomes.length > 0 && (
              <li className="total">
                <span>결산 (수입 − 지출)</span>
                <span className="num">{won(sum(incomes.map((e) => e.amount)) - sum(expenses.map((e) => e.amount)))}</span>
              </li>
            )}
          </ul>
        </section>
      )}
      <DayList title="수입 내역" tone="income" entries={incomes} onEdit={edit} onRemove={remove} />
      <DayList title="저축 내역" tone="result" entries={savings} onEdit={edit} onRemove={remove} />

      {dayEntries.length === 0 && <p className="empty">아직 기록이 없어요. 위에서 첫 내역을 남겨 보세요.</p>}
    </div>
  )
}

function DayList({
  title,
  tone,
  entries,
  onEdit,
  onRemove,
}: {
  title: string
  tone: string
  entries: Entry[]
  onEdit: (e: Entry) => void
  onRemove: (id: string) => void
}) {
  const { state } = useStore()
  if (entries.length === 0) return null
  return (
    <section className={`card ${tone}`}>
      <header className="card-head">
        <h2>{title}</h2>
      </header>
      <ul className="entries">
        {entries.map((e) => (
          <li key={e.id}>
            <button className="entry-main" onClick={() => onEdit(e)}>
              <span className="entry-cat">{catName(state, e.categoryId)}</span>
              <span className="entry-memo">
                {e.memo || <span className="muted">-</span>}
                {e.tag && <span className={`tag-dot ${e.tag === 'A' ? 'a' : 'b'}`}>{e.tag}</span>}
              </span>
              <span className="num">{won(e.amount)}</span>
            </button>
            <button className="icon-btn small" onClick={() => onRemove(e.id)} aria-label="삭제">
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

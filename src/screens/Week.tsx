import { catName, useStore } from '../store'
import { addDays, dayLabel, fromISO, today, weekDays } from '../dates'
import { won } from '../format'
import { Bar, Section, Stepper } from '../ui'
import { remainingBudget, sum, weekSummary } from '../calc'

export function Week({ date, setDate, openDay }: { date: string; setDate: (d: string) => void; openDay: (d: string) => void }) {
  const { state } = useStore()
  const w = weekSummary(state, date)
  const days = weekDays(date)
  const first = fromISO(days[0])
  const last = fromISO(days[6])
  const rb = remainingBudget(state, days[6] < today() ? days[6] : today() < days[0] ? days[0] : today())
  const prev = weekSummary(state, addDays(date, -7))
  const maxCat = Math.max(1, ...Object.values(w.expenseByCat))
  const cats = Object.entries(w.expenseByCat).sort((a, b) => b[1] - a[1])
  const diff = w.expense - prev.expense

  return (
    <div className="screen">
      <Stepper
        label={`${first.getMonth() + 1}/${first.getDate()} ~ ${last.getMonth() + 1}/${last.getDate()}`}
        onPrev={() => setDate(addDays(date, -7))}
        onNext={() => setDate(addDays(date, 7))}
      />

      <section className="card hero expense">
        <p className="muted">이번 주에 쓴 돈</p>
        <p className="hero-num">{won(w.expense)}원</p>
        {prev.expense > 0 && (
          <p className="muted small">
            지난주보다 {won(Math.abs(diff))}원 {diff > 0 ? '더 썼어요' : diff < 0 ? '덜 썼어요' : '같아요'}
          </p>
        )}
        {rb.hasBudget && (
          <p className="small">
            이달 변동 예산 {won(rb.budget)} 중 <b className={rb.remaining < 0 ? 'neg' : ''}>{won(rb.remaining)}원 남음</b>
          </p>
        )}
      </section>

      <Section title="일주일 지출 (종류별)" tone="expense">
        {cats.length === 0 ? (
          <p className="empty">이번 주 지출이 없어요.</p>
        ) : (
          <ul className="rows">
            {cats.map(([cid, v]) => (
              <li key={cid} className="with-bar">
                <span>{catName(state, cid)}</span>
                <Bar value={v} max={maxCat} />
                <span className="num">{won(v)}</span>
              </li>
            ))}
            <li className="total">
              <span>지출 합계</span>
              <span />
              <span className="num">{won(w.expense)}</span>
            </li>
          </ul>
        )}
      </Section>

      {(w.income > 0 || w.saving > 0) && (
        <Section title="일주일 수입·저축" tone="income">
          <ul className="rows">
            <li>
              <span>수입 합계</span>
              <span className="num">{won(w.income)}</span>
            </li>
            <li>
              <span>저축</span>
              <span className="num">{won(w.saving)}</span>
            </li>
            <li className="total">
              <span>일주일 결산 (수입 − 지출)</span>
              <span className="num">{won(w.income - w.expense)}</span>
            </li>
          </ul>
        </Section>
      )}

      <Section title="요일별">
        <ul className="days">
          {w.days.map((d) => {
            const es = w.byDay[d]
            const exp = sum(es.filter((e) => e.kind === 'expense').map((e) => e.amount))
            return (
              <li key={d}>
                <button className="day-row" onClick={() => openDay(d)}>
                  <span className={`day-name ${d === today() ? 'today' : ''}`}>{dayLabel(d)}</span>
                  <span className="day-items">
                    {es
                      .filter((e) => e.kind === 'expense')
                      .map((e) => e.memo || catName(state, e.categoryId))
                      .join(', ') || <span className="muted">-</span>}
                  </span>
                  <span className="num">{exp ? won(exp) : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </Section>
    </div>
  )
}

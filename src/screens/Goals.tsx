import { useState } from 'react'
import { useStore } from '../store'
import type { Goal } from '../types'
import { uid, won } from '../format'
import { Bar, MoneyInput, Section, Stepper } from '../ui'
import { yearSaving } from '../calc'

export function Goals({ year, setYear }: { year: number; setYear: (y: number) => void }) {
  const { state, update } = useStore()
  const key = String(year)
  const items = state.goals[key]?.items ?? []
  const saved = yearSaving(state, year)
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  const edit = (fn: (items: Goal[]) => void) =>
    update((s) => {
      s.goals[key] ??= { year, items: [] }
      fn(s.goals[key].items)
    })

  function add() {
    if (!text.trim()) return
    edit((xs) => void xs.push({ id: uid(), text: text.trim(), done: false }))
    setText('')
  }

  const done = items.filter((g) => g.done).length

  return (
    <div className="screen">
      <Stepper label={`${year}년, 나의 다짐`} onPrev={() => setYear(year - 1)} onNext={() => setYear(year + 1)} />

      {items.length > 0 && (
        <p className="center muted">
          {items.length}개 중 {done}개 완료
        </p>
      )}

      <Section title="다짐">
        <ol className="goals">
          {items.map((g) => {
            const linked = g.metric === 'yearSaving' && g.target
            const max = Math.max(g.stretch ?? 0, g.target ?? 0)
            return (
              <li key={g.id} className={g.done ? 'done' : ''}>
                <label className="goal-line">
                  <input
                    type="checkbox"
                    checked={g.done}
                    onChange={(e) =>
                      edit((xs) => {
                        const it = xs.find((x) => x.id === g.id)
                        if (it) it.done = e.target.checked
                      })
                    }
                  />
                  <span className="goal-text">{g.text}</span>
                  <button className="icon-btn small" onClick={(e) => (e.preventDefault(), setEditing(editing === g.id ? null : g.id))} aria-label="편집">
                    ⋯
                  </button>
                </label>
                {linked && (
                  <div className="goal-progress">
                    <Bar value={saved} max={max} />
                    <p className="small">
                      올해 실제 저축 <b>{won(saved)}원</b> · 목표 {won(g.target!)}
                      {g.stretch ? ` (max ${won(g.stretch)})` : ''}
                      {saved >= max ? ' 🎉 max 달성!' : saved >= g.target! ? ' 🎉 목표 달성!' : ` · ${won(g.target! - saved)}원 남음`}
                    </p>
                  </div>
                )}
                {editing === g.id && (
                  <div className="goal-edit">
                    <input
                      value={g.text}
                      onChange={(e) =>
                        edit((xs) => {
                          const it = xs.find((x) => x.id === g.id)
                          if (it) it.text = e.target.value
                        })
                      }
                    />
                    <label className="field inline">
                      <input
                        type="checkbox"
                        checked={g.metric === 'yearSaving'}
                        onChange={(e) =>
                          edit((xs) => {
                            const it = xs.find((x) => x.id === g.id)
                            if (it) it.metric = e.target.checked ? 'yearSaving' : undefined
                          })
                        }
                      />
                      <span>연간 실제 저축액과 연결</span>
                    </label>
                    {g.metric === 'yearSaving' && (
                      <div className="two">
                        <label className="field">
                          <span>목표</span>
                          <MoneyInput
                            value={g.target ?? 0}
                            onChange={(n) =>
                              edit((xs) => {
                                const it = xs.find((x) => x.id === g.id)
                                if (it) it.target = n
                              })
                            }
                          />
                        </label>
                        <label className="field">
                          <span>max (선택)</span>
                          <MoneyInput
                            value={g.stretch ?? 0}
                            onChange={(n) =>
                              edit((xs) => {
                                const it = xs.find((x) => x.id === g.id)
                                if (it) it.stretch = n || undefined
                              })
                            }
                          />
                        </label>
                      </div>
                    )}
                    <button
                      className="btn ghost small danger"
                      onClick={() => {
                        if (confirm('이 다짐을 지울까요?')) edit((xs) => void xs.splice(xs.findIndex((x) => x.id === g.id), 1))
                      }}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <div className="add-row">
          <input value={text} placeholder="새 다짐 적기" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn primary small" onClick={add}>
            추가
          </button>
        </div>
      </Section>
    </div>
  )
}

import { useRef, useState } from 'react'
import { useStore } from '../store'
import type { AppState, Category, EntryKind } from '../types'
import { initialState } from '../seed'
import { uid } from '../format'
import { Section, Segmented } from '../ui'
import { today } from '../dates'

export function Settings({ onClose }: { onClose: () => void }) {
  const { state, update, replace } = useStore()
  const [kind, setKind] = useState<EntryKind>('expense')
  const fileRef = useRef<HTMLInputElement>(null)
  const cats = state.categories.filter((c) => c.kind === kind)
  const used = new Set(state.entries.map((e) => e.categoryId))

  const editCat = (id: string, patch: Partial<Category>) =>
    update((s) => {
      const c = s.categories.find((x) => x.id === id)
      if (c) Object.assign(c, patch)
    })

  function move(id: string, dir: -1 | 1) {
    update((s) => {
      const same = s.categories.filter((c) => c.kind === kind)
      const i = same.findIndex((c) => c.id === id)
      const j = i + dir
      if (j < 0 || j >= same.length) return
      const a = s.categories.indexOf(same[i])
      const b = s.categories.indexOf(same[j])
      ;[s.categories[a], s.categories[b]] = [s.categories[b], s.categories[a]]
    })
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `가계부-백업-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function importJson(f: File) {
    try {
      const data = JSON.parse(await f.text()) as AppState
      if (data?.version !== 1 || !Array.isArray(data.entries)) throw new Error()
      if (confirm(`백업을 불러올까요? 지금 데이터는 백업 내용으로 바뀌어요. (내역 ${data.entries.length}건)`)) replace(data)
    } catch {
      alert('가계부 백업 파일이 아니에요.')
    }
  }

  return (
    <div className="screen">
      <div className="settings-head">
        <h1>설정</h1>
        <button className="btn ghost small" onClick={onClose}>
          닫기
        </button>
      </div>

      <Section title="카테고리">
        <Segmented
          value={kind}
          options={[
            ['expense', '지출'],
            ['saving', '저축'],
            ['income', '수입'],
          ]}
          onChange={setKind}
        />
        <ul className="cat-edit">
          {cats.map((c, i) => (
            <li key={c.id} className={c.archived ? 'archived' : ''}>
              <div className="cat-line">
                <input value={c.name} onChange={(e) => editCat(c.id, { name: e.target.value })} aria-label="이름" />
                <button className="icon-btn small" disabled={i === 0} onClick={() => move(c.id, -1)} aria-label="위로">
                  ↑
                </button>
                <button className="icon-btn small" disabled={i === cats.length - 1} onClick={() => move(c.id, 1)} aria-label="아래로">
                  ↓
                </button>
              </div>
              <input className="cat-desc" value={c.desc ?? ''} placeholder="포함하는 것 (예: 외식, 배달, 카페)" onChange={(e) => editCat(c.id, { desc: e.target.value })} />
              <div className="cat-opts">
                {kind === 'expense' && (
                  <select
                    value={c.reducible === true ? 'r' : c.reducible === false ? 'k' : ''}
                    onChange={(e) => editCat(c.id, { reducible: e.target.value === 'r' ? true : e.target.value === 'k' ? false : undefined })}
                  >
                    <option value="">구분 없음</option>
                    <option value="r">내가 줄일 수 있는 것</option>
                    <option value="k">줄이고 싶진 않은 것</option>
                  </select>
                )}
                <label className="field inline">
                  <input type="checkbox" checked={!!c.archived} onChange={(e) => editCat(c.id, { archived: e.target.checked })} />
                  <span>안 씀</span>
                </label>
                {!used.has(c.id) && (
                  <button
                    className="btn ghost small danger"
                    onClick={() => confirm(`'${c.name}' 카테고리를 지울까요?`) && update((s) => void (s.categories = s.categories.filter((x) => x.id !== c.id)))}
                  >
                    삭제
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <button className="btn ghost small" onClick={() => update((s) => void s.categories.push({ id: uid(), name: '새 카테고리', kind }))}>
          + 카테고리 추가
        </button>
        <p className="hint">기록이 있는 카테고리는 지우는 대신 "안 씀"으로 숨겨요. 지난 달 기록과 결산은 그대로 남아요.</p>
      </Section>

      <Section title="저축 목표">
        <label className="field">
          <span>목표 저축률 (월급 대비 %)</span>
          <input
            type="number"
            inputMode="numeric"
            value={Math.round(state.settings.savingRate * 100)}
            onChange={(e) => update((s) => void (s.settings.savingRate = Math.max(0, Number(e.target.value) || 0) / 100))}
          />
        </label>
      </Section>

      <Section title="백업">
        <p className="hint">데이터는 이 기기의 브라우저에 저장돼요. 가끔 백업 파일을 받아 두세요.</p>
        <div className="btn-row">
          <button className="btn primary small" onClick={exportJson}>
            백업 파일 받기
          </button>
          <button className="btn ghost small" onClick={() => fileRef.current?.click()}>
            백업 불러오기
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) importJson(f)
            }}
          />
        </div>
        <button
          className="btn ghost small danger"
          onClick={() => confirm('모든 기록을 지우고 처음 상태로 돌릴까요? (되돌릴 수 없어요)') && replace(initialState())}
        >
          처음 상태로 초기화
        </button>
      </Section>
    </div>
  )
}

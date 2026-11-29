import { useEffect, useState, type ReactNode } from 'react'
import { parseAmount, won } from './format'

export function Stepper({ label, onPrev, onNext, right }: { label: ReactNode; onPrev: () => void; onNext: () => void; right?: ReactNode }) {
  return (
    <div className="stepper">
      <button className="icon-btn" onClick={onPrev} aria-label="이전">‹</button>
      <div className="stepper-label">{label}</div>
      <button className="icon-btn" onClick={onNext} aria-label="다음">›</button>
      {right}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function MoneyInput({
  value,
  onChange,
  placeholder = '0',
  className = '',
  autoFocus,
  ariaLabel,
}: {
  value: number
  onChange: (n: number) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
  ariaLabel?: string
}) {
  const [text, setText] = useState(value ? won(value) : '')
  useEffect(() => {
    setText((t) => (parseAmount(t) === value ? t : value ? won(value) : ''))
  }, [value])
  return (
    <input
      className={`money-input ${className}`}
      inputMode="numeric"
      placeholder={placeholder}
      value={text}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parseAmount(e.target.value))
      }}
      onBlur={() => setText(value ? won(value) : '')}
    />
  )
}

export type Tone = 'income' | 'expense' | 'result'

export interface FormulaTerm {
  label: string
  value: number
  tone: Tone
}

/** 플래너의 동그라미 수식: 수입 − 고정 − 변동 = 결산 */
export function Formula({ terms }: { terms: FormulaTerm[] }) {
  return (
    <div className="formula">
      {terms.map((t, i) => (
        <div className="formula-cell" key={t.label}>
          {i > 0 && <span className="formula-op">{i === terms.length - 1 ? '=' : '−'}</span>}
          <div className={`bubble ${t.tone}`}>
            <span className="bubble-label">{t.label}</span>
            <span className={`bubble-value ${t.value < 0 ? 'neg' : ''}`}>{won(t.value)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Section({ title, tone, right, children }: { title: string; tone?: Tone; right?: ReactNode; children: ReactNode }) {
  return (
    <section className={`card ${tone ?? ''}`}>
      <header className="card-head">
        <h2>{title}</h2>
        {right}
      </header>
      {children}
    </section>
  )
}

export function Bar({ value, max, over }: { value: number; max: number; over?: boolean }) {
  const p = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="bar">
      <div className={`bar-fill ${over ? 'over' : ''}`} style={{ width: `${p}%` }} />
    </div>
  )
}

export function AutoTextarea({ value, onChange, placeholder, rows = 4 }: { value: string; onChange: (s: string) => void; placeholder?: string; rows?: number }) {
  return <textarea className="note" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

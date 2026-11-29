import { useState } from 'react'
import { StoreProvider } from './store'
import { monthOf, today } from './dates'
import { Record } from './screens/Record'
import { Week } from './screens/Week'
import { Month } from './screens/Month'
import { Report } from './screens/Report'
import { Goals } from './screens/Goals'
import { Settings } from './screens/Settings'

type Tab = 'record' | 'week' | 'month' | 'report' | 'goals'

const TABS: [Tab, string, string][] = [
  ['record', '기록', '✎'],
  ['week', '주간', '▦'],
  ['month', '월 예산·결산', '◐'],
  ['report', '반기·연간', '▤'],
  ['goals', '다짐', '♡'],
]

function Shell() {
  const [tab, setTab] = useState<Tab>('record')
  const [settings, setSettings] = useState(false)
  const [date, setDate] = useState(today())
  const [month, setMonth] = useState(monthOf(today()))
  const [year, setYear] = useState(Number(today().slice(0, 4)))

  const go = (t: Tab) => {
    setSettings(false)
    setTab(t)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">가계부</span>
        <button className="icon-btn" onClick={() => setSettings((v) => !v)} aria-label="설정">
          ⚙
        </button>
      </header>
      <main>
        {settings ? (
          <Settings onClose={() => setSettings(false)} />
        ) : tab === 'record' ? (
          <Record date={date} setDate={setDate} />
        ) : tab === 'week' ? (
          <Week
            date={date}
            setDate={setDate}
            openDay={(d) => {
              setDate(d)
              go('record')
            }}
          />
        ) : tab === 'month' ? (
          <Month month={month} setMonth={setMonth} />
        ) : tab === 'report' ? (
          <Report
            year={year}
            setYear={setYear}
            openMonth={(m) => {
              setMonth(m)
              go('month')
            }}
          />
        ) : (
          <Goals year={year} setYear={setYear} />
        )}
      </main>
      <nav className="tabbar">
        {TABS.map(([t, label, icon]) => (
          <button key={t} className={!settings && tab === t ? 'on' : ''} onClick={() => go(t)}>
            <span className="tab-icon" aria-hidden>
              {icon}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

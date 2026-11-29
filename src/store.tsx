import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppState } from './types'
import { initialState } from './seed'

const KEY = 'gagyebu:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed?.version === 1) return parsed
    }
  } catch {
    /* 저장소를 못 쓰면 초기값으로 */
  }
  return initialState()
}

type Updater = (draft: AppState) => void

interface Store {
  state: AppState
  update: (fn: Updater) => void
  replace: (s: AppState) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* noop */
    }
  }, [state])

  const update = useCallback((fn: Updater) => {
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

  const replace = useCallback((s: AppState) => setState(s), [])

  return <Ctx.Provider value={{ state, update, replace }}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export function catName(state: AppState, id: string): string {
  return state.categories.find((c) => c.id === id)?.name ?? '(삭제된 카테고리)'
}

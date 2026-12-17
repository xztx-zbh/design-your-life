import { useCallback, useRef, useState } from 'react'
import type { Doc } from '../types'

const HISTORY_LIMIT = 60

export interface DocStore {
  doc: Doc
  commit: (updater: (doc: Doc) => Doc) => void
  beginLive: () => void
  live: (updater: (doc: Doc) => Doc) => void
  endLive: () => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
}

export function useDocStore(initial: Doc): DocStore {
  const [doc, setDoc] = useState<Doc>(initial)
  const past = useRef<Doc[]>([])
  const future = useRef<Doc[]>([])
  const liveStart = useRef<Doc | null>(null)

  const pushHistory = useCallback((previous: Doc) => {
    past.current.push(previous)
    if (past.current.length > HISTORY_LIMIT) past.current.shift()
    future.current = []
  }, [])

  const commit = useCallback(
    (updater: (doc: Doc) => Doc) => {
      setDoc((previous) => {
        const next = updater(previous)
        if (next === previous) return previous
        pushHistory(previous)
        return next
      })
    },
    [pushHistory]
  )

  const beginLive = useCallback(() => {
    setDoc((previous) => {
      liveStart.current = previous
      return previous
    })
  }, [])

  const live = useCallback((updater: (doc: Doc) => Doc) => {
    setDoc((previous) => updater(previous))
  }, [])

  const endLive = useCallback(() => {
    const start = liveStart.current
    liveStart.current = null
    if (!start) return
    setDoc((previous) => {
      if (previous !== start) pushHistory(start)
      return previous
    })
  }, [pushHistory])

  const undo = useCallback(() => {
    setDoc((previous) => {
      const target = past.current.pop()
      if (!target) return previous
      future.current.push(previous)
      return target
    })
  }, [])

  const redo = useCallback(() => {
    setDoc((previous) => {
      const target = future.current.pop()
      if (!target) return previous
      past.current.push(previous)
      return target
    })
  }, [])

  return {
    doc,
    commit,
    beginLive,
    live,
    endLive,
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  }
}

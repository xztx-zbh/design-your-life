import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Camera, ChatMessage, Doc, Edge, IdeaNode, Point } from './types'
import { chatCompletion } from './ai/client'
import { parseSuggestionResponse } from './ai/parse'
import { buildChatMessages, buildSuggestionMessages, suppressedPairKeys } from './ai/prompts'
import {
  clearAiSettings,
  isConfigured,
  loadAiSettings,
  saveAiSettings,
  type AiSettings,
} from './ai/settings'
import { Canvas } from './canvas/Canvas'
import { findEdge, nodeById, pairKey, removeNode, updateEdge, updateNode } from './core/graph'
import { zoomAt } from './core/geometry'
import { mirrorReply } from './core/mirror'
import {
  createInitialDoc,
  loadCamera,
  loadChat,
  loadDoc,
  loadMutedPairs,
  newId,
  NODE_RADIUS,
  parseDoc,
  saveCamera,
  saveChat,
  saveDoc,
  saveMutedPairs,
  serializeDoc,
} from './core/storage'
import { generateSuggestions } from './core/suggestions'
import { useDocStore } from './core/useDocStore'
import { AiPanel } from './ui/AiPanel'
import { ChatPanel } from './ui/ChatPanel'
import { HelpDialog } from './ui/HelpDialog'
import { SettingsDialog } from './ui/SettingsDialog'
import { TopBar } from './ui/TopBar'

function initialCamera(): Camera {
  const saved = loadCamera()
  if (saved) return saved
  return { x: window.innerWidth / 2, y: window.innerHeight / 2, z: 1 }
}

export function App() {
  const [initialDoc] = useState<Doc>(() => loadDoc() ?? createInitialDoc())
  const store = useDocStore(initialDoc)
  const doc = store.doc
  const docRef = useRef(doc)
  docRef.current = doc

  const [camera, setCamera] = useState<Camera>(initialCamera)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [aiHint, setAiHint] = useState('')
  const [muted, setMuted] = useState<Set<string>>(() => new Set(loadMutedPairs()))
  const [rejected, setRejected] = useState<Set<string>>(() => new Set())
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(loadChat)
  const [helpOpen, setHelpOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [chatThinking, setChatThinking] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiSettings, setAiSettings] = useState<AiSettings | null>(() => loadAiSettings())
  const [aiSource, setAiSource] = useState(() => {
    const saved = loadAiSettings()
    return saved ? saved.model : '本地启发式'
  })

  const ideaCount = doc.nodes.filter((node) => node.kind === 'idea').length
  const pending = useMemo(
    () => doc.edges.filter((edge) => edge.kind === 'ai' && edge.status === 'pending'),
    [doc.edges]
  )
  const pendingSuggestion = pending[0] ?? null

  useEffect(() => {
    const timer = window.setTimeout(() => saveDoc(doc), 400)
    return () => window.clearTimeout(timer)
  }, [doc])

  useEffect(() => {
    const timer = window.setTimeout(() => saveCamera(camera), 250)
    return () => window.clearTimeout(timer)
  }, [camera])

  useEffect(() => {
    saveChat(messages)
  }, [messages])

  const centerView = useCallback((targetDoc: Doc) => {
    const anchor = targetDoc.nodes.find((node) => node.kind === 'anchor')
    const z = 1
    setCamera({
      x: window.innerWidth / 2 - (anchor?.x ?? 0) * z,
      y: window.innerHeight / 2 - (anchor?.y ?? 0) * z,
      z,
    })
  }, [])

  const resetView = useCallback(() => centerView(docRef.current), [centerView])

  const selectNode = useCallback((id: string | null) => {
    setSelectedId(id)
    setSelectedEdgeId(null)
  }, [])

  const selectEdge = useCallback((id: string | null) => {
    setSelectedEdgeId(id)
    if (id) setSelectedId(null)
  }, [])

  const addNode = useCallback(
    (point: Point) => {
      const anchor = doc.nodes.find((node) => node.kind === 'anchor')
      let { x, y } = point
      if (anchor) {
        const dx = x - anchor.x
        const dy = y - anchor.y
        const distance = Math.hypot(dx, dy)
        const minimum = anchor.r + NODE_RADIUS + 26
        if (distance < minimum) {
          const ux = distance < 1 ? 1 : dx / distance
          const uy = distance < 1 ? 0.35 : dy / distance
          x = anchor.x + ux * minimum
          y = anchor.y + uy * minimum
        }
      }

      // 简单避让：新圈不要直接压在已有圈上
      const others = doc.nodes.filter((node) => node.kind === 'idea')
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const hit = others.find(
          (node) => Math.hypot(x - node.x, y - node.y) < node.r + NODE_RADIUS + 14
        )
        if (!hit) break
        const dx = x - hit.x
        const dy = y - hit.y
        const distance = Math.hypot(dx, dy)
        const ux = distance < 1 ? 1 : dx / distance
        const uy = distance < 1 ? 0.35 : dy / distance
        const minimum = hit.r + NODE_RADIUS + 18
        x = hit.x + ux * minimum
        y = hit.y + uy * minimum
      }

      const node: IdeaNode = {
        id: newId('n'),
        x,
        y,
        r: NODE_RADIUS,
        text: '',
        kind: 'idea',
      }

      store.commit((current) => {
        const currentAnchor = current.nodes.find((item) => item.kind === 'anchor')
        const hasBranch = currentAnchor
          ? Boolean(findEdge(current, currentAnchor.id, node.id, 'user'))
          : true
        return {
          ...current,
          nodes: [...current.nodes, node],
          edges:
            currentAnchor && !hasBranch
              ? [
                  ...current.edges,
                  { id: newId('e'), from: currentAnchor.id, to: node.id, kind: 'user' as const },
                ]
              : current.edges,
        }
      })

      setSelectedId(node.id)
      setSelectedEdgeId(null)
      setEditingId(node.id)
      store.beginLive()
    },
    [doc.nodes, store]
  )

  const startEdit = useCallback(
    (id: string | null) => {
      if (editingId && editingId !== id) store.endLive()
      if (id) {
        store.beginLive()
        setSelectedId(id)
        setSelectedEdgeId(null)
      }
      setEditingId(id)
    },
    [editingId, store]
  )

  const commitText = useCallback(
    (id: string, text: string) => {
      const node = docRef.current.nodes.find((item) => item.id === id)
      if (node && node.text !== text) store.live((current) => updateNode(current, id, { text }))
      store.endLive()
      setEditingId(null)
    },
    [store]
  )

  const changeText = useCallback(
    (id: string, text: string) => {
      store.live((current) => updateNode(current, id, { text }))
    },
    [store]
  )

  const addEdge = useCallback(
    (from: string, to: string) => {
      store.commit((current) => {
        if (findEdge(current, from, to)) return current
        return {
          ...current,
          edges: [...current.edges, { id: newId('e'), from, to, kind: 'user' as const }],
        }
      })
    },
    [store]
  )

  const deleteSelected = useCallback(() => {
    if (selectedEdgeId) {
      store.commit((current) => ({
        ...current,
        edges: current.edges.filter((edge) => edge.id !== selectedEdgeId),
      }))
      setSelectedEdgeId(null)
      return
    }
    const id = selectedId
    if (!id || id === 'anchor') return
    store.commit((current) => removeNode(current, id))
    setSelectedId(null)
    setEditingId(null)
  }, [selectedEdgeId, selectedId, store])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (settingsOpen || helpOpen) {
        if (event.key === 'Escape') {
          setSettingsOpen(false)
          setHelpOpen(false)
        }
        return
      }
      const target = event.target
      const typing =
        target instanceof HTMLElement && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
      if (typing) return

      if (event.key === 'Escape' && chatOpen) {
        setChatOpen(false)
        return
      }

      const command = event.ctrlKey || event.metaKey
      if (command && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) store.redo()
        else store.undo()
        return
      }
      if (command && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        store.redo()
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedEdgeId || (selectedId && selectedId !== 'anchor')) {
          event.preventDefault()
          deleteSelected()
        }
        return
      }
      if (event.key === 'Escape') {
        setSelectedId(null)
        setSelectedEdgeId(null)
        setEditingId(null)
        return
      }
      if (event.key === 'Home') {
        event.preventDefault()
        resetView()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chatOpen, deleteSelected, helpOpen, resetView, selectedEdgeId, selectedId, settingsOpen, store])

  const runAi = useCallback(async () => {
    if (aiBusy) return
    if (pending.length > 0) {
      setAiHint('还有一条建议没看完，先不打扰你。')
      return
    }
    const ideas = doc.nodes.filter((node) => node.kind === 'idea' && node.text.trim().length > 0)
    if (ideas.length < 2) {
      setAiHint('先画两个写了文字的圈，AI 才有东西可看。')
      return
    }

    const suppressed = new Set([...muted, ...rejected])
    type Draft = {
      fromId: string
      toId: string
      reason: string
      comboName: string
      nextStep: string
      score?: number
    }
    const applyDrafts = (drafts: Draft[]) => {
      store.commit((current) => {
        const valid = drafts.filter((draft) => {
          const from = nodeById(current, draft.fromId)
          const to = nodeById(current, draft.toId)
          return (
            from?.kind === 'idea' &&
            to?.kind === 'idea' &&
            !findEdge(current, draft.fromId, draft.toId)
          )
        })
        if (valid.length === 0) return current
        return {
          ...current,
          edges: [
            ...current.edges,
            ...valid.map((draft) => ({
              id: newId('ai'),
              from: draft.fromId,
              to: draft.toId,
              kind: 'ai' as const,
              status: 'pending' as const,
              reason: draft.reason,
              comboName: draft.comboName,
              nextStep: draft.nextStep,
              score: draft.score,
            })),
          ],
        }
      })
    }

    const settings = aiSettings
    if (!isConfigured(settings)) {
      const drafts = generateSuggestions(doc, suppressed, 2)
      setAiSource('本地启发式')
      if (drafts.length === 0) {
        setAiHint('暂时没有新的相关性可提，继续画就好。')
        return
      }
      applyDrafts(drafts)
      setAiHint('')
      return
    }

    setAiBusy(true)
    setAiHint('AI 正在看你的画布…')
    try {
      const promptSuppressed = suppressedPairKeys(doc, suppressed)
      const raw = await chatCompletion(settings, buildSuggestionMessages(doc, promptSuppressed), {
        timeoutMs: 60000,
      })
      const parsed = parseSuggestionResponse(raw, doc, promptSuppressed)
      setAiSource(settings.model)
      if (parsed.length === 0) {
        setAiHint('AI 暂时没有看到新的相关性，继续画就好。')
        return
      }
      applyDrafts(parsed)
      setAiHint('')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      const drafts = generateSuggestions(doc, suppressed, 2)
      setAiSource('本地启发式')
      if (drafts.length > 0) {
        applyDrafts(drafts)
        setAiHint(`模型请求失败（${message}），已先用本地启发式。`)
      } else {
        setAiHint(`模型请求失败：${message}`)
      }
    } finally {
      setAiBusy(false)
    }
  }, [aiBusy, aiSettings, doc, muted, pending.length, rejected, store])

  const acceptSuggestion = (edge: Edge) => {
    store.commit((current) => updateEdge(current, edge.id, { status: 'accepted' }))
    setAiHint('')
  }

  const rejectSuggestion = (edge: Edge) => {
    const key = pairKey(edge.from, edge.to)
    setRejected((current) => new Set(current).add(key))
    store.commit((current) => ({
      ...current,
      edges: current.edges.filter((item) => item.id !== edge.id),
    }))
    setAiHint('')
  }

  const muteSuggestion = (edge: Edge) => {
    const key = pairKey(edge.from, edge.to)
    setMuted((current) => {
      const next = new Set(current).add(key)
      saveMutedPairs([...next])
      return next
    })
    store.commit((current) => ({
      ...current,
      edges: current.edges.filter((item) => item.id !== edge.id),
    }))
    setAiHint('')
  }

  const sendMessage = async (text: string) => {
    const message: ChatMessage = {
      id: newId('m'),
      role: 'user',
      text,
      createdAt: Date.now(),
    }
    const history = messages
    setMessages((current) => [...current, message])

    const settings = aiSettings
    if (!isConfigured(settings)) {
      window.setTimeout(() => {
        setMessages((current) => [
          ...current,
          {
            id: newId('m'),
            role: 'ai',
            text: mirrorReply(docRef.current, text),
            createdAt: Date.now(),
          },
        ])
      }, 420)
      return
    }

    setChatThinking(true)
    try {
      const reply = await chatCompletion(
        settings,
        buildChatMessages(docRef.current, history, text),
        { timeoutMs: 60000 }
      )
      setMessages((current) => [
        ...current,
        { id: newId('m'), role: 'ai', text: reply, createdAt: Date.now() },
      ])
    } catch (error) {
      const detail = error instanceof Error ? error.message : '未知错误'
      setMessages((current) => [
        ...current,
        {
          id: newId('m'),
          role: 'ai',
          text: `暂时连不上模型（${detail}）。\n\n${mirrorReply(docRef.current, text)}`,
          createdAt: Date.now(),
        },
      ])
    } finally {
      setChatThinking(false)
    }
  }

  const handleSaveSettings = (next: AiSettings) => {
    saveAiSettings(next)
    setAiSettings(next)
    setAiSource(next.model)
    setSettingsOpen(false)
    setAiHint(`已接入 ${next.model}，可以点“让 AI 看看”试试。`)
  }

  const handleClearSettings = () => {
    clearAiSettings()
    setAiSettings(null)
    setAiSource('本地启发式')
    setSettingsOpen(false)
    setAiHint('已清除 API Key，AI 回到本地规则。')
  }

  const exportDoc = () => {
    const blob = new Blob([serializeDoc(doc)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `design-your-life-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importDoc = async (file: File) => {
    const text = await file.text()
    const parsed = parseDoc(text)
    if (!parsed) {
      window.alert('这个文件读不出来，确认是 Design Your Life 导出的 JSON 吗？')
      return
    }
    store.commit(() => parsed)
    setSelectedId(null)
    setSelectedEdgeId(null)
    setEditingId(null)
    setAiHint('')
    centerView(parsed)
  }

  const zoomBy = (factor: number) => {
    setCamera((current) =>
      zoomAt(current, { x: window.innerWidth / 2, y: window.innerHeight / 2 }, current.z * factor)
    )
  }

  return (
    <div className={`app${chatOpen ? ' app--chat-open' : ''}`}>
      <Canvas
        doc={doc}
        camera={camera}
        setCamera={setCamera}
        selectedId={selectedId}
        editingId={editingId}
        selectedEdgeId={selectedEdgeId}
        onSelect={selectNode}
        onSelectEdge={selectEdge}
        onEdit={startEdit}
        onAddNode={addNode}
        onBeginDrag={store.beginLive}
        onDrag={(id, x, y) => store.live((current) => updateNode(current, id, { x, y }))}
        onEndDrag={store.endLive}
        onAddEdge={addEdge}
        onTextChange={changeText}
        onTextCommit={commitText}
        onResetView={resetView}
      />

      <TopBar
        chatOpen={chatOpen}
        aiBusy={aiBusy}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        onRunAi={runAi}
        onToggleChat={() => setChatOpen((open) => !open)}
        onExport={exportDoc}
        onImport={importDoc}
        onUndo={store.undo}
        onRedo={store.redo}
        onResetView={resetView}
        onHelp={() => setHelpOpen(true)}
        onSettings={() => setSettingsOpen(true)}
      />

      <ChatPanel
        open={chatOpen}
        messages={messages}
        thinking={chatThinking}
        sourceLabel={isConfigured(aiSettings) ? aiSettings.model : '本地规则'}
        onSend={sendMessage}
        onClose={() => setChatOpen(false)}
        onLookAtCanvas={runAi}
      />

      <AiPanel
        suggestion={pendingSuggestion}
        hint={aiHint}
        busy={aiBusy}
        sourceLabel={aiSource}
        onAccept={acceptSuggestion}
        onReject={rejectSuggestion}
        onMute={muteSuggestion}
      />

      {ideaCount === 0 && (
        <div className="onboarding">
          <strong>双击空白处，画下第一个圈</strong>
          <span>写一个你最近反复想到的词就好，不用组织语言。</span>
        </div>
      )}

      <div className="footer-bar">
        <div className="zoom-bar">
          <button type="button" className="btn btn--icon" onClick={() => zoomBy(0.85)} title="缩小">
            −
          </button>
          <span>{Math.round(camera.z * 100)}%</span>
          <button type="button" className="btn btn--icon" onClick={() => zoomBy(1.15)} title="放大">
            +
          </button>
        </div>
        <div className="legend">
          <span className="legend__item">
            <span className="legend__line legend__line--user" />
            你的线
          </span>
          <span className="legend__item">
            <span className="legend__line legend__line--ai" />
            AI 线
          </span>
        </div>
      </div>

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SettingsDialog
        open={settingsOpen}
        settings={aiSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onClear={handleClearSettings}
      />
    </div>
  )
}

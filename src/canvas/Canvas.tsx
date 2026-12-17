import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { Camera, Doc, Point } from '../types'
import { screenToWorld, zoomAt } from '../core/geometry'
import { findEdge, linkCounts } from '../core/graph'
import { EdgeLayer } from './EdgeLayer'
import { NodeView } from './NodeView'

interface Props {
  doc: Doc
  camera: Camera
  setCamera: (updater: (camera: Camera) => Camera) => void
  selectedId: string | null
  editingId: string | null
  selectedEdgeId: string | null
  onSelect: (id: string | null) => void
  onSelectEdge: (id: string | null) => void
  onEdit: (id: string | null) => void
  onAddNode: (point: Point) => void
  onBeginDrag: () => void
  onDrag: (id: string, x: number, y: number) => void
  onEndDrag: () => void
  onAddEdge: (from: string, to: string) => void
  onTextChange: (id: string, text: string) => void
  onTextCommit: (id: string, text: string) => void
  onResetView: () => void
}

interface PanState {
  pointerX: number
  pointerY: number
  cameraX: number
  cameraY: number
  moved: boolean
}

export function Canvas({
  doc,
  camera,
  setCamera,
  selectedId,
  editingId,
  selectedEdgeId,
  onSelect,
  onSelectEdge,
  onEdit,
  onAddNode,
  onBeginDrag,
  onDrag,
  onEndDrag,
  onAddEdge,
  onTextChange,
  onTextCommit,
  onResetView,
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const cameraRef = useRef(camera)
  cameraRef.current = camera
  const docRef = useRef(doc)
  docRef.current = doc
  const addEdgeRef = useRef(onAddEdge)
  addEdgeRef.current = onAddEdge

  const pan = useRef<PanState | null>(null)
  const [link, setLink] = useState<{ fromId: string; to: Point } | null>(null)
  const linkRef = useRef(link)
  linkRef.current = link

  const counts = useMemo(() => linkCounts(doc), [doc])

  const toWorld = (clientX: number, clientY: number): Point => {
    const rect = rootRef.current?.getBoundingClientRect()
    return screenToWorld(
      { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) },
      cameraRef.current
    )
  }

  useEffect(() => {
    const element = rootRef.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      const factor = Math.exp(-event.deltaY * 0.0015)
      setCamera((current) => zoomAt(current, point, current.z * factor))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [setCamera])

  useEffect(() => {
    if (!link) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLink(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [link?.fromId])

  useEffect(() => {
    if (!link) return
    const onPointerMove = (event: globalThis.PointerEvent) => {
      const point = toWorld(event.clientX, event.clientY)
      setLink((current) => (current ? { ...current, to: point } : current))
    }
    const finish = (event: globalThis.PointerEvent) => {
      const point = toWorld(event.clientX, event.clientY)
      const target = [...docRef.current.nodes]
        .reverse()
        .find((node) => Math.hypot(point.x - node.x, point.y - node.y) <= node.r)
      const current = linkRef.current
      if (current && target && target.id !== current.fromId) {
        if (!findEdge(docRef.current, current.fromId, target.id, 'user')) {
          addEdgeRef.current(current.fromId, target.id)
        }
      }
      setLink(null)
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }
  }, [link?.fromId])

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    if (editingId) {
      onEdit(null)
      return
    }
    pan.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      cameraX: camera.x,
      cameraY: camera.y,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = pan.current
    if (!state) return
    const dx = event.clientX - state.pointerX
    const dy = event.clientY - state.pointerY
    if (!state.moved && Math.hypot(dx, dy) < 3) return
    state.moved = true
    setCamera((current) => ({ ...current, x: state.cameraX + dx, y: state.cameraY + dy }))
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = pan.current
    pan.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (state && !state.moved) onSelect(null)
  }

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (
      event.target instanceof Element &&
      (event.target.closest('.node') || event.target.closest('.edge'))
    ) {
      return
    }
    const point = toWorld(event.clientX, event.clientY)
    const insideNode = docRef.current.nodes.some(
      (node) => Math.hypot(point.x - node.x, point.y - node.y) <= node.r + 6
    )
    if (insideNode) return
    onAddNode(point)
  }

  const handleStartLink = (fromId: string, clientX: number, clientY: number) => {
    setLink({ fromId, to: toWorld(clientX, clientY) })
  }

  return (
    <div
      ref={rootRef}
      className={`canvas${link ? ' is-linking' : ''}`}
      style={{
        backgroundSize: `${28 * camera.z}px ${28 * camera.z}px`,
        backgroundPosition: `${camera.x}px ${camera.y}px`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDoubleClick={handleDoubleClick}
    >
      <div
        className="world"
        style={{
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`,
        }}
      >
        <EdgeLayer
          doc={doc}
          preview={link}
          selectedEdgeId={selectedEdgeId}
          onSelectEdge={onSelectEdge}
        />
        {doc.nodes.map((node) => (
          <NodeView
            key={node.id}
            node={node}
            linkCount={counts[node.id] ?? 0}
            selected={selectedId === node.id}
            editing={editingId === node.id}
            zoom={camera.z}
            onSelect={onSelect}
            onEdit={onEdit}
            onStartDrag={onBeginDrag}
            onDrag={onDrag}
            onEndDrag={onEndDrag}
            onStartLink={handleStartLink}
            onTextChange={onTextChange}
            onTextCommit={onTextCommit}
            onCancelEdit={() => onEdit(null)}
            onResetView={onResetView}
          />
        ))}
      </div>
    </div>
  )
}

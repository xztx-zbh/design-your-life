import {
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import type { IdeaNode } from '../types'
import { hashString, sketchCirclePath } from './sketch'

interface Props {
  node: IdeaNode
  linkCount: number
  selected: boolean
  editing: boolean
  zoom: number
  onSelect: (id: string) => void
  onEdit: (id: string) => void
  onStartDrag: () => void
  onDrag: (id: string, x: number, y: number) => void
  onEndDrag: () => void
  onStartLink: (id: string, clientX: number, clientY: number) => void
  onTextChange: (id: string, text: string) => void
  onTextCommit: (id: string, text: string) => void
  onCancelEdit: () => void
  onResetView: () => void
}

interface DragState {
  pointerX: number
  pointerY: number
  nodeX: number
  nodeY: number
  moved: boolean
}

export function NodeView({
  node,
  linkCount,
  selected,
  editing,
  zoom,
  onSelect,
  onEdit,
  onStartDrag,
  onDrag,
  onEndDrag,
  onStartLink,
  onTextChange,
  onTextCommit,
  onCancelEdit,
  onResetView,
}: Props) {
  const drag = useRef<DragState | null>(null)
  const originalText = useRef(node.text)
  const isAnchor = node.kind === 'anchor'

  useEffect(() => {
    if (editing) originalText.current = node.text
  }, [editing])

  const sketch = useMemo(() => {
    const seed = hashString(node.id)
    return {
      main: sketchCirclePath(node.r, node.r, node.r - 1.5, seed, 2.6),
      ghost: sketchCirclePath(node.r, node.r, node.r - 1.5, seed + 41, 3.4),
    }
  }, [node.id, node.r])

  const weight = 1.6 + Math.min(linkCount, 5) * 0.36

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (editing) return
    if (event.button !== 0) return
    event.stopPropagation()
    onSelect(node.id)
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      nodeX: node.x,
      nodeY: node.y,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state) return
    const dx = (event.clientX - state.pointerX) / zoom
    const dy = (event.clientY - state.pointerY) / zoom
    if (!state.moved && Math.hypot(dx, dy) * zoom < 3) return
    if (!state.moved) {
      state.moved = true
      onStartDrag()
    }
    onDrag(node.id, state.nodeX + dx, state.nodeY + dy)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    drag.current = null
    if (!state) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (state.moved) onEndDrag()
  }

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation()
    if (isAnchor) {
      onResetView()
      return
    }
    onEdit(node.id)
  }

  const commitText = () => {
    onTextCommit(node.id, node.text)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.blur()
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      onTextChange(node.id, originalText.current)
      onCancelEdit()
      event.currentTarget.blur()
    }
  }

  return (
    <div
      className={[
        'node',
        isAnchor ? 'node--anchor' : 'node--idea',
        selected ? 'is-selected' : '',
        editing ? 'is-editing' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        left: node.x - node.r,
        top: node.y - node.r,
        width: node.r * 2,
        height: node.r * 2,
      }}
      data-id={node.id}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      title={isAnchor ? '中心锚点：双击回到中心' : undefined}
    >
      <svg className="node__sketch" viewBox={`0 0 ${node.r * 2} ${node.r * 2}`} aria-hidden="true">
        <path
          d={sketch.ghost}
          className="node__stroke node__stroke--ghost"
          style={{ strokeWidth: weight + 0.6 }}
        />
        <path
          d={sketch.main}
          className="node__stroke node__stroke--main"
          style={{ strokeWidth: weight }}
        />
      </svg>

      {editing ? (
        <textarea
          className="node__editor"
          value={node.text}
          autoFocus
          placeholder="写下一个想法…"
          onChange={(event) => onTextChange(node.id, event.target.value)}
          onBlur={commitText}
          onKeyDown={handleKeyDown}
          onPointerDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
        />
      ) : (
        <div className="node__text">
          {node.text || <span className="node__placeholder">双击写想法</span>}
        </div>
      )}

      {!isAnchor && linkCount > 0 && (
        <span
          className="node__badge"
          title="被关联的次数越多，说明这件事在你脑子里反复出现，值得多看一眼。"
        >
          关联 {linkCount}
        </span>
      )}

      {!isAnchor && !editing && (
        <button
          type="button"
          className="node__handle"
          title="从这里拖出一条线，连到另一个圈"
          aria-label="拖出连线"
          onPointerDown={(event) => {
            event.stopPropagation()
            event.preventDefault()
            onStartLink(node.id, event.clientX, event.clientY)
          }}
          onDoubleClick={(event) => event.stopPropagation()}
        />
      )}
    </div>
  )
}

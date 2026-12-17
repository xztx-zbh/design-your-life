import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Doc, Point } from '../types'
import { circleSegment } from '../core/geometry'
import { nodeById } from '../core/graph'
import { hashString, sketchLinePath } from './sketch'

export interface LinkPreview {
  fromId: string
  to: Point
}

interface Props {
  doc: Doc
  preview: LinkPreview | null
  selectedEdgeId: string | null
  onSelectEdge: (id: string | null) => void
}

export function EdgeLayer({ doc, preview, selectedEdgeId, onSelectEdge }: Props) {
  const handleSelect = (event: ReactPointerEvent<SVGPathElement>, id: string) => {
    event.stopPropagation()
    onSelectEdge(id)
  }

  return (
    <svg className="edge-layer" width="1" height="1" aria-hidden="true">
      {doc.edges.map((edge) => {
        const from = nodeById(doc, edge.from)
        const to = nodeById(doc, edge.to)
        if (!from || !to) return null
        const segment = circleSegment(from, from.r, to, to.r)
        const seed = hashString(edge.id)
        const path = sketchLinePath(segment.start, segment.end, seed)
        const isAi = edge.kind === 'ai'
        const selected = selectedEdgeId === edge.id
        const className = [
          'edge',
          isAi ? 'edge--ai' : 'edge--user',
          isAi && edge.status === 'pending' ? 'edge--pending' : '',
          isAi && edge.status === 'accepted' ? 'edge--accepted' : '',
          selected ? 'edge--selected' : '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <g key={edge.id} className={className}>
            {selected && <path d={path} className="edge__halo" />}
            <path d={path} className="edge__main" />
            <path
              d={sketchLinePath(segment.start, segment.end, seed + 17, 3.2)}
              className="edge__ghost"
            />
            {!isAi && (
              <circle cx={segment.end.x} cy={segment.end.y} r={2.2} className="edge__dot" />
            )}
            {!isAi && (
              <path
                d={path}
                className="edge__hit"
                onPointerDown={(event) => handleSelect(event, edge.id)}
              />
            )}
          </g>
        )
      })}

      {preview &&
        (() => {
          const from = nodeById(doc, preview.fromId)
          if (!from) return null
          const segment = circleSegment(from, from.r, preview.to, 0)
          return (
            <g className="edge edge--preview">
              <path
                d={sketchLinePath(segment.start, segment.end, 11, 1.6)}
                className="edge__main"
              />
            </g>
          )
        })()}
    </svg>
  )
}

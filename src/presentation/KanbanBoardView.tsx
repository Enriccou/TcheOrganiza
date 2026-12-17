import { useState } from 'react'
import type { CardView, KanbanView } from '../application/queries/queries'
import type { Priority } from '../domain/card'

export const PRIORITY_LABEL: Record<Priority, string> = { high: 'Alta', medium: 'Média', low: 'Baixa' }
export const PRIORITY_COLOR: Record<Priority, string> = { high: '#ff6b6b', medium: '#f2c94c', low: '#6fa8ff' }
const PRIORITY_LEVEL: Record<Priority, number> = { high: 3, medium: 2, low: 1 }

/** Cada tag ganha sempre a mesma cor, calculada pelo texto. O brilho se ajusta ao tema no CSS. */
export function tagHue(tag: string): number {
  let h = 0
  for (const ch of tag) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 360
}

export function PriorityBars({ priority }: { priority: Priority }) {
  return (
    <span className="pri">
      <span className="bars" style={{ ['--c' as string]: PRIORITY_COLOR[priority] }}>
        {[1, 2, 3].map((i) => <i key={i} className={i <= PRIORITY_LEVEL[priority] ? 'on' : ''} />)}
      </span>
      {PRIORITY_LABEL[priority]}
    </span>
  )
}

interface Props {
  kanban: KanbanView
  selectedCardId: string | null
  onOpenCard: (id: string) => void
  onCreateCard: (columnId: string, title: string) => void
  onMoveCard: (cardId: string, toColumnId: string, position?: number) => void
}

export function KanbanBoardView({ kanban, selectedCardId, onOpenCard, onCreateCard, onMoveCard }: Props) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overColumn, setOverColumn] = useState<string | null>(null)
  const [addingIn, setAddingIn] = useState<string | null>(null)
  const [title, setTitle] = useState('')

  const submit = (columnId: string) => {
    if (title.trim()) onCreateCard(columnId, title)
    setTitle('')
    setAddingIn(null)
  }

  return (
    <div className="board">
      {kanban.columns.map((col) => (
        <section
          key={col.id}
          className={`col ${overColumn === col.id ? 'drop' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOverColumn(col.id) }}
          onDragLeave={() => setOverColumn((c) => (c === col.id ? null : c))}
          onDrop={() => {
            if (dragId) onMoveCard(dragId, col.id)
            setDragId(null)
            setOverColumn(null)
          }}
        >
          <div className="colh"><span className="dot" style={{ background: col.color }} />{col.name}<span className="c">{col.cards.length}</span></div>
          {col.cards.map((card, index) => (
            <CardItem
              key={card.id}
              card={card}
              selected={card.id === selectedCardId}
              dragging={card.id === dragId}
              onOpen={() => onOpenCard(card.id)}
              onDragStart={() => setDragId(card.id)}
              onDragEnd={() => { setDragId(null); setOverColumn(null) }}
              onDropOn={() => {
                if (dragId && dragId !== card.id) onMoveCard(dragId, col.id, index)
                setDragId(null)
                setOverColumn(null)
              }}
            />
          ))}
          {addingIn === col.id ? (
            <input
              className="inline-input"
              autoFocus
              placeholder="Título do card"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => submit(col.id)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(col.id); if (e.key === 'Escape') { setTitle(''); setAddingIn(null) } }}
            />
          ) : (
            <div className="addc" onClick={() => setAddingIn(col.id)}>+ Adicionar card</div>
          )}
        </section>
      ))}
    </div>
  )
}

interface CardItemProps {
  card: CardView
  selected: boolean
  dragging: boolean
  onOpen: () => void
  onDragStart: () => void
  onDragEnd: () => void
  onDropOn: () => void
}

function CardItem({ card, selected, dragging, onOpen, onDragStart, onDragEnd, onDropOn }: CardItemProps) {
  const { done, total } = card.progress
  return (
    <div
      className={`card ${selected ? 'sel' : ''} ${dragging ? 'dragging' : ''}`}
      draggable
      onClick={onOpen}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.stopPropagation(); onDropOn() }}
    >
      <div className="ct">{card.title}</div>
      {total > 0 && (
        <div className="mini"><span><i style={{ width: `${(done / total) * 100}%` }} /></span>{done}/{total}</div>
      )}
      <div className="foot">
        {card.tag ? <span className="chip tag" style={{ ['--h' as string]: tagHue(card.tag) }}>{card.tag}</span> : <span />}
        <PriorityBars priority={card.priority} />
        <span className="age">◷ {card.age}</span>
      </div>
    </div>
  )
}

import { useState } from 'react'
import type { CardView } from '../application/queries/queries'
import type { CardChanges, Priority } from '../domain/card'
import type { ChecklistItem } from '../domain/checklist'
import { PRIORITY_LABEL } from './KanbanBoardView'

interface Props {
  card: CardView
  columnName: string
  columnColor: string
  projectName: string
  onClose: () => void
  onUpdate: (changes: CardChanges) => void
  onToggle: (itemId: string) => void
  onAddItem: (text: string, parentItemId?: string) => void
  onDelete: () => void
}

export function CardPanel({ card, columnName, columnColor, projectName, onClose, onUpdate, onToggle, onAddItem, onDelete }: Props) {
  const [title, setTitle] = useState(card.title)
  const [description, setDescription] = useState(card.description)
  const [tag, setTag] = useState(card.tag)
  const { done, total } = card.progress
  const created = new Date(card.createdAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <section className="peek">
      <div className="ptop">
        <span className="status" style={{ color: `color-mix(in srgb, ${columnColor} 55%, var(--txt))`, background: `${columnColor}24` }}>● {columnName}</span>
        <div className="btns">
          <button title="Excluir card" onClick={onDelete}>🗑</button>
          <button title="Fechar" onClick={onClose}>✕</button>
        </div>
      </div>
      <input
        className="title-input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() ? title !== card.title && onUpdate({ title }) : setTitle(card.title)}
      />
      <div className="props">
        <label className="prop">Tag
          <input value={tag} placeholder="sem tag" onChange={(e) => setTag(e.target.value)} onBlur={() => tag !== card.tag && onUpdate({ tag })} />
        </label>
        <label className="prop">Prioridade
          <select value={card.priority} onChange={(e) => onUpdate({ priority: e.target.value as Priority })}>
            {(['high', 'medium', 'low'] as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
          </select>
        </label>
        <div className="prop">Criado <b>{created} · {card.age}</b></div>
        <div className="prop">Projeto <b>{projectName}</b></div>
      </div>
      <div className="box">
        <div className="sec">Descrição</div>
        <textarea
          value={description}
          placeholder="Descreva o que precisa ser feito…"
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => description !== card.description && onUpdate({ description })}
        />
      </div>
      <div className="box">
        <div className="sec">Checklist {total > 0 && <span className="acc">{done} de {total}</span>}</div>
        {total > 0 && <div className="pbar"><i style={{ width: `${(done / total) * 100}%` }} /></div>}
        <ChecklistTree items={card.checklist} depth={0} onToggle={onToggle} onAddItem={onAddItem} />
        <AddItem placeholder="+ Adicionar item" onAdd={(text) => onAddItem(text)} />
      </div>
    </section>
  )
}

function ChecklistTree({ items, depth, onToggle, onAddItem }: {
  items: ChecklistItem[]; depth: number; onToggle: (id: string) => void; onAddItem: (text: string, parent?: string) => void
}) {
  const [addingFor, setAddingFor] = useState<string | null>(null)
  return (
    <>
      {items.map((item) => (
        <div key={item.id}>
          <div className="t" style={{ paddingLeft: depth * 28 }}>
            <span className={`cb ${item.done ? 'ok' : ''}`} onClick={() => onToggle(item.id)}>{item.done ? '✓' : ''}</span>
            <span className={item.done ? 'done' : ''}>{item.text}</span>
            {depth === 0 && <button className="sub-add" title="Adicionar subitem" onClick={() => setAddingFor(item.id)}>+</button>}
          </div>
          {addingFor === item.id && (
            <div style={{ paddingLeft: 28 }}>
              <AddItem autoFocus placeholder="Subitem" onAdd={(text) => { onAddItem(text, item.id); setAddingFor(null) }} onCancel={() => setAddingFor(null)} />
            </div>
          )}
          <ChecklistTree items={item.children} depth={depth + 1} onToggle={onToggle} onAddItem={onAddItem} />
        </div>
      ))}
    </>
  )
}

function AddItem({ placeholder, onAdd, onCancel, autoFocus }: { placeholder: string; onAdd: (text: string) => void; onCancel?: () => void; autoFocus?: boolean }) {
  const [text, setText] = useState('')
  return (
    <input
      className="add-input"
      autoFocus={autoFocus}
      value={text}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => onCancel?.()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && text.trim()) { onAdd(text); setText('') }
        if (e.key === 'Escape') { setText(''); onCancel?.() }
      }}
    />
  )
}

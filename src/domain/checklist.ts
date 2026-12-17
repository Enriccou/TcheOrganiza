import { DomainError } from './errors'

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
  children: ChecklistItem[]
}

export interface ChecklistProgress {
  done: number
  total: number
}

export function newChecklistItem(id: string, text: string): ChecklistItem {
  const clean = text.trim()
  if (!clean) throw new DomainError('O item da checklist precisa de um texto.')
  return { id, text: clean, done: false, children: [] }
}

export function checklistProgress(items: ChecklistItem[]): ChecklistProgress {
  let done = 0
  let total = 0
  for (const item of items) {
    total += 1
    if (item.done) done += 1
    const sub = checklistProgress(item.children)
    done += sub.done
    total += sub.total
  }
  return { done, total }
}

function mapItems(
  items: ChecklistItem[],
  id: string,
  fn: (item: ChecklistItem) => ChecklistItem,
): { items: ChecklistItem[]; found: boolean } {
  let found = false
  const result = items.map((item) => {
    if (item.id === id) {
      found = true
      return fn(item)
    }
    const sub = mapItems(item.children, id, fn)
    if (sub.found) {
      found = true
      return { ...item, children: sub.items }
    }
    return item
  })
  return { items: result, found }
}

export function toggleItem(items: ChecklistItem[], id: string): ChecklistItem[] {
  const r = mapItems(items, id, (i) => ({ ...i, done: !i.done }))
  if (!r.found) throw new DomainError('Item da checklist não encontrado.')
  return r.items
}

/** parentId nulo adiciona no nível principal; caso contrário, como subitem. */
export function addItem(
  items: ChecklistItem[],
  item: ChecklistItem,
  parentId: string | null,
): ChecklistItem[] {
  if (parentId === null) return [...items, item]
  const r = mapItems(items, parentId, (p) => ({ ...p, children: [...p.children, item] }))
  if (!r.found) throw new DomainError('Item pai não encontrado.')
  return r.items
}

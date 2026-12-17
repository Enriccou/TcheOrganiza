import { DomainError } from './errors'
import { type ChecklistItem, addItem, checklistProgress, newChecklistItem, toggleItem } from './checklist'

export type Priority = 'high' | 'medium' | 'low'
export const PRIORITIES: Priority[] = ['high', 'medium', 'low']

export interface Card {
  id: string
  title: string
  description: string
  tag: string
  priority: Priority
  createdAt: string
  updatedAt: string
  /** Exclusão lógica: o card continua no arquivo, só some das telas. Arquivos antigos não têm o campo. */
  deletedAt?: string | null
  checklist: ChecklistItem[]
}

export function createCard(
  input: { id: string; title: string; tag?: string; priority?: Priority; description?: string },
  now: Date,
): Card {
  const title = input.title.trim()
  if (!title) throw new DomainError('O card precisa de um título.')
  const iso = now.toISOString()
  return {
    id: input.id,
    title,
    description: input.description ?? '',
    tag: (input.tag ?? '').trim(),
    priority: input.priority ?? 'medium',
    createdAt: iso,
    updatedAt: iso,
    deletedAt: null,
    checklist: [],
  }
}

export interface CardChanges {
  title?: string
  description?: string
  tag?: string
  priority?: Priority
}

export function updateCard(card: Card, changes: CardChanges, now: Date): Card {
  const title = changes.title === undefined ? card.title : changes.title.trim()
  if (!title) throw new DomainError('O card precisa de um título.')
  return {
    ...card,
    title,
    description: changes.description ?? card.description,
    tag: changes.tag === undefined ? card.tag : changes.tag.trim(),
    priority: changes.priority ?? card.priority,
    updatedAt: now.toISOString(),
  }
}

export function toggleChecklistItem(card: Card, itemId: string, now: Date): Card {
  return { ...card, checklist: toggleItem(card.checklist, itemId), updatedAt: now.toISOString() }
}

export function addChecklistItem(
  card: Card,
  itemId: string,
  text: string,
  parentId: string | null,
  now: Date,
): Card {
  const item = newChecklistItem(itemId, text)
  return { ...card, checklist: addItem(card.checklist, item, parentId), updatedAt: now.toISOString() }
}

export function cardProgress(card: Card) {
  return checklistProgress(card.checklist)
}

/** Tempo desde a criação, em português. Calculado, nunca gravado. */
export function cardAge(card: Card, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(card.createdAt).getTime()) / 60000))
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'há 1 dia' : `há ${days} dias`
  const months = Math.floor(days / 30)
  if (months < 12) return months === 1 ? 'há 1 mês' : `há ${months} meses`
  const years = Math.floor(months / 12)
  return years === 1 ? 'há 1 ano' : `há ${years} anos`
}

export function trashCard(card: Card, now: Date): Card {
  if (card.deletedAt) throw new DomainError('O card já está na lixeira.')
  return { ...card, deletedAt: now.toISOString(), updatedAt: now.toISOString() }
}

export function restoreCard(card: Card, now: Date): Card {
  if (!card.deletedAt) throw new DomainError('O card não está na lixeira.')
  return { ...card, deletedAt: null, updatedAt: now.toISOString() }
}

import { DomainError } from './errors'
import type { Card } from './card'

export interface Column {
  id: string
  name: string
  color: string
  cardOrder: string[]
}

export interface KanbanBoard {
  columns: Column[]
  cards: Record<string, Card>
}

export function defaultColumns(ids: [string, string, string]): Column[] {
  return [
    { id: ids[0], name: 'A fazer', color: '#8b939d', cardOrder: [] },
    { id: ids[1], name: 'Em andamento', color: '#f2c94c', cardOrder: [] },
    { id: ids[2], name: 'Concluído', color: '#3ddc97', cardOrder: [] },
  ]
}

export function createBoard(ids: [string, string, string]): KanbanBoard {
  return { columns: defaultColumns(ids), cards: {} }
}

function findColumn(board: KanbanBoard, columnId: string): Column {
  const col = board.columns.find((c) => c.id === columnId)
  if (!col) throw new DomainError('Coluna não encontrada.')
  return col
}

export function columnOfCard(board: KanbanBoard, cardId: string): Column | undefined {
  return board.columns.find((c) => c.cardOrder.includes(cardId))
}

export function addCard(board: KanbanBoard, columnId: string, card: Card): KanbanBoard {
  findColumn(board, columnId)
  return {
    cards: { ...board.cards, [card.id]: card },
    columns: board.columns.map((c) =>
      c.id === columnId ? { ...c, cardOrder: [...c.cardOrder, card.id] } : c,
    ),
  }
}

/** Move o card para a coluna de destino, na posição indicada (fim da coluna se omitida). */
export function moveCard(
  board: KanbanBoard,
  cardId: string,
  toColumnId: string,
  position?: number,
): KanbanBoard {
  if (!board.cards[cardId]) throw new DomainError('Card não encontrado.')
  findColumn(board, toColumnId)
  const without = board.columns.map((c) => ({ ...c, cardOrder: c.cardOrder.filter((id) => id !== cardId) }))
  return {
    cards: board.cards,
    columns: without.map((c) => {
      if (c.id !== toColumnId) return c
      const order = [...c.cardOrder]
      const index = position === undefined ? order.length : Math.min(Math.max(position, 0), order.length)
      order.splice(index, 0, cardId)
      return { ...c, cardOrder: order }
    }),
  }
}

export function replaceCard(board: KanbanBoard, card: Card): KanbanBoard {
  if (!board.cards[card.id]) throw new DomainError('Card não encontrado.')
  return { ...board, cards: { ...board.cards, [card.id]: card } }
}

export function countCards(board: KanbanBoard): number {
  return Object.values(board.cards).filter((c) => !c.deletedAt).length
}

/** Acha a coluna pelo nome (sem diferenciar maiúsculas). */
export function columnByName(board: KanbanBoard, name: string): Column {
  const col = board.columns.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())
  if (!col) throw new DomainError(`Coluna "${name}" não existe. Use: ${board.columns.map((c) => c.name).join(', ')}.`)
  return col
}

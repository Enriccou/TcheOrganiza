import { DomainError } from '../../domain/errors'
import {
  type CardChanges, type Priority,
  addChecklistItem, createCard, restoreCard, toggleChecklistItem, trashCard, updateCard,
} from '../../domain/card'
import { addCard, moveCard, replaceCard } from '../../domain/kanban'
import type { Dependencies } from '../ports/repositories'
import { requireBoard } from '../not-found'

export interface CreateCard { projectId: string; columnId: string; title: string; tag?: string; priority?: Priority; description?: string }
export interface UpdateCard { projectId: string; cardId: string; changes: CardChanges }
export interface MoveCard { projectId: string; cardId: string; toColumnId: string; position?: number }
export interface DeleteCard { projectId: string; cardId: string }
export interface RestoreCard { projectId: string; cardId: string }
export interface ToggleChecklistItem { projectId: string; cardId: string; itemId: string }
export interface AddChecklistItem { projectId: string; cardId: string; text: string; parentItemId?: string }

function cardOf(board: Awaited<ReturnType<typeof requireBoard>>, cardId: string) {
  const card = board.cards[cardId]
  if (!card) throw new DomainError('Card não encontrado.')
  return card
}

export const createCardHandler = (d: Dependencies) => async (cmd: CreateCard): Promise<string> => {
  const board = await requireBoard(d, cmd.projectId)
  const card = createCard({ id: d.ids.next(), ...cmd }, d.clock.now())
  await d.kanbans.save(cmd.projectId, addCard(board, cmd.columnId, card))
  return card.id
}

export const updateCardHandler = (d: Dependencies) => async (cmd: UpdateCard): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  const card = updateCard(cardOf(board, cmd.cardId), cmd.changes, d.clock.now())
  await d.kanbans.save(cmd.projectId, replaceCard(board, card))
}

export const moveCardHandler = (d: Dependencies) => async (cmd: MoveCard): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  await d.kanbans.save(cmd.projectId, moveCard(board, cmd.cardId, cmd.toColumnId, cmd.position))
}

export const deleteCardHandler = (d: Dependencies) => async (cmd: DeleteCard): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  await d.kanbans.save(cmd.projectId, replaceCard(board, trashCard(cardOf(board, cmd.cardId), d.clock.now())))
}

export const restoreCardHandler = (d: Dependencies) => async (cmd: RestoreCard): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  await d.kanbans.save(cmd.projectId, replaceCard(board, restoreCard(cardOf(board, cmd.cardId), d.clock.now())))
}

export const toggleChecklistItemHandler = (d: Dependencies) => async (cmd: ToggleChecklistItem): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  const card = toggleChecklistItem(cardOf(board, cmd.cardId), cmd.itemId, d.clock.now())
  await d.kanbans.save(cmd.projectId, replaceCard(board, card))
}

export const addChecklistItemHandler = (d: Dependencies) => async (cmd: AddChecklistItem): Promise<void> => {
  const board = await requireBoard(d, cmd.projectId)
  const card = addChecklistItem(cardOf(board, cmd.cardId), d.ids.next(), cmd.text, cmd.parentItemId ?? null, d.clock.now())
  await d.kanbans.save(cmd.projectId, replaceCard(board, card))
}

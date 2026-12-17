import { DomainError } from '../../domain/errors'
import { type Card, cardAge, cardProgress } from '../../domain/card'
import { countCards } from '../../domain/kanban'
import type { Page, Project } from '../../domain/project'
import type { Settings } from '../../domain/settings'
import type { Dependencies } from '../ports/repositories'
import { requireBoard, requireProject } from '../not-found'

export interface ProjectSummary { id: string; name: string; color: string; cardCount: number; pages: { id: string; title: string }[]; deletedAt: string | null }
export interface CardView extends Card { age: string; progress: { done: number; total: number } }
export interface ColumnView { id: string; name: string; color: string; cards: CardView[] }
export interface KanbanView { projectId: string; columns: ColumnView[] }

async function summarize(d: Dependencies, p: Project): Promise<ProjectSummary> {
  const board = await d.kanbans.get(p.id)
  const pages: { id: string; title: string }[] = []
  for (const pageId of p.pageOrder) {
    const page = await d.pages.get(p.id, pageId)
    if (page && !page.deletedAt) pages.push({ id: page.id, title: page.title })
  }
  return { id: p.id, name: p.name, color: p.color, cardCount: board ? countCards(board) : 0, pages, deletedAt: p.deletedAt }
}

export const listProjectsQuery = (d: Dependencies) => async (): Promise<ProjectSummary[]> => {
  const all = await d.projects.list()
  return Promise.all(all.filter((p) => !p.deleted).map((p) => summarize(d, p)))
}

export const listDeletedProjectsQuery = (d: Dependencies) => async (): Promise<ProjectSummary[]> => {
  const all = await d.projects.list()
  return Promise.all(all.filter((p) => p.deleted).map((p) => summarize(d, p)))
}

export const getKanbanQuery = (d: Dependencies) => async (projectId: string): Promise<KanbanView> => {
  await requireProject(d, projectId)
  const board = await requireBoard(d, projectId)
  const now = d.clock.now()
  return {
    projectId,
    columns: board.columns.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      cards: c.cardOrder
        .map((id) => board.cards[id])
        .filter((card): card is Card => Boolean(card) && !card!.deletedAt)
        .map((card) => ({ ...card, age: cardAge(card, now), progress: cardProgress(card) })),
    })),
  }
}

export const getPageQuery = (d: Dependencies) => async (projectId: string, pageId: string): Promise<Page> => {
  const page = await d.pages.get(projectId, pageId)
  if (!page) throw new DomainError('Página não encontrada.')
  return page
}

export interface TrashView {
  cards: { id: string; title: string; deletedAt: string }[]
  pages: { id: string; title: string; deletedAt: string }[]
}

/** Cards e páginas excluídos de um projeto, para poderem ser restaurados. */
export const getTrashQuery = (d: Dependencies) => async (projectId: string): Promise<TrashView> => {
  const project = await requireProject(d, projectId)
  const board = await requireBoard(d, projectId)
  const pages: TrashView['pages'] = []
  for (const id of project.pageOrder) {
    const page = await d.pages.get(projectId, id)
    if (page?.deletedAt) pages.push({ id, title: page.title, deletedAt: page.deletedAt })
  }
  return {
    cards: Object.values(board.cards).flatMap((c) => (c.deletedAt ? [{ id: c.id, title: c.title, deletedAt: c.deletedAt }] : [])),
    pages,
  }
}

export interface SettingsView { settings: Settings; dataFolderPath: string }

export const getSettingsQuery = (d: Dependencies) => async (): Promise<SettingsView> => ({
  settings: await d.settings.get(),
  dataFolderPath: d.dataFolder.currentPath(),
})

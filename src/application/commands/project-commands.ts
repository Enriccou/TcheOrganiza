import { type Priority, addChecklistItem, createCard } from '../../domain/card'
import { addCard, columnByName, createBoard } from '../../domain/kanban'
import { addPageToProject, createPage, createProject, deleteProject, restoreProject, updateProject } from '../../domain/project'
import type { Dependencies } from '../ports/repositories'
import { requireProject } from '../not-found'

export interface CreateProject { name: string; color?: string }
export interface UpdateProject { projectId: string; name?: string; color?: string }
export interface ChecklistInput { text: string; children?: ChecklistInput[] }
export interface CreateProjectWithContent {
  name: string
  color?: string
  /** column é o nome de uma das colunas do kanban; sem ele o card vai para a primeira. */
  cards?: { column?: string; title: string; description?: string; tag?: string; priority?: Priority; checklist?: ChecklistInput[] }[]
  pages?: { title?: string; content?: string }[]
}
export interface DeleteProject { projectId: string }
export interface RestoreProject { projectId: string }

export const createProjectHandler = (d: Dependencies) => async (cmd: CreateProject): Promise<string> => {
  const project = createProject({ id: d.ids.next(), name: cmd.name, color: cmd.color }, d.clock.now())
  // Todo projeto nasce com seu kanban fixo.
  const board = createBoard([d.ids.next(), d.ids.next(), d.ids.next()])
  await d.kanbans.save(project.id, board)
  await d.projects.save(project)
  return project.id
}

export const deleteProjectHandler = (d: Dependencies) => async (cmd: DeleteProject): Promise<void> => {
  const project = await requireProject(d, cmd.projectId)
  await d.projects.save(deleteProject(project, d.clock.now()))
}

export const restoreProjectHandler = (d: Dependencies) => async (cmd: RestoreProject): Promise<void> => {
  const project = await requireProject(d, cmd.projectId)
  await d.projects.save(restoreProject(project))
}

export const updateProjectHandler = (d: Dependencies) => async (cmd: UpdateProject): Promise<void> => {
  const project = await requireProject(d, cmd.projectId)
  await d.projects.save(updateProject(project, cmd))
}

/** Cria o projeto inteiro de uma vez. Tudo é montado e validado antes de gravar: se algo for inválido, nada é criado. */
export const createProjectWithContentHandler = (d: Dependencies) => async (cmd: CreateProjectWithContent): Promise<string> => {
  const now = d.clock.now()
  let project = createProject({ id: d.ids.next(), name: cmd.name, color: cmd.color }, now)
  let board = createBoard([d.ids.next(), d.ids.next(), d.ids.next()])
  for (const input of cmd.cards ?? []) {
    const column = input.column === undefined ? board.columns[0] : columnByName(board, input.column)
    let card = createCard({ id: d.ids.next(), ...input }, now)
    const addItems = (items: ChecklistInput[], parentId: string | null) => {
      for (const item of items) {
        const id = d.ids.next()
        card = addChecklistItem(card, id, item.text, parentId, now)
        addItems(item.children ?? [], id)
      }
    }
    addItems(input.checklist ?? [], null)
    board = addCard(board, column.id, card)
  }
  const pages = (cmd.pages ?? []).map((p) => createPage({ id: d.ids.next(), ...p }, now))
  for (const page of pages) project = addPageToProject(project, page.id)
  await d.kanbans.save(project.id, board)
  for (const page of pages) await d.pages.save(project.id, page)
  await d.projects.save(project)
  return project.id
}

import { createBoard } from '../../domain/kanban'
import { createProject, deleteProject, restoreProject } from '../../domain/project'
import type { Dependencies } from '../ports/repositories'
import { requireProject } from '../not-found'

export interface CreateProject { name: string; color?: string }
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

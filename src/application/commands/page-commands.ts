import { DomainError } from '../../domain/errors'
import { addPageToProject, createPage } from '../../domain/project'
import type { Dependencies } from '../ports/repositories'
import { requireProject } from '../not-found'

export interface CreatePage { projectId: string; title?: string; content?: string }
export interface UpdatePage { projectId: string; pageId: string; title?: string; content?: string }

export const createPageHandler = (d: Dependencies) => async (cmd: CreatePage): Promise<string> => {
  const project = await requireProject(d, cmd.projectId)
  const page = createPage({ id: d.ids.next(), title: cmd.title, content: cmd.content }, d.clock.now())
  await d.pages.save(project.id, page)
  await d.projects.save(addPageToProject(project, page.id))
  return page.id
}

export const updatePageHandler = (d: Dependencies) => async (cmd: UpdatePage): Promise<void> => {
  const page = await d.pages.get(cmd.projectId, cmd.pageId)
  if (!page) throw new DomainError('Página não encontrada.')
  await d.pages.save(cmd.projectId, {
    ...page,
    title: cmd.title?.trim() || page.title,
    content: cmd.content ?? page.content,
    updatedAt: d.clock.now().toISOString(),
  })
}

import { DomainError } from './errors'

export interface Project {
  id: string
  name: string
  color: string
  createdAt: string
  deleted: boolean
  deletedAt: string | null
  pageOrder: string[]
}

export interface Page {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  /** Exclusão lógica. Arquivos antigos não têm o campo. */
  deletedAt?: string | null
}

export const PROJECT_COLORS = ['#3ddc97', '#f2a65a', '#7aa2ff', '#e879a6', '#b9a5fb', '#f2c94c']

export function createProject(input: { id: string; name: string; color?: string }, now: Date): Project {
  const name = input.name.trim()
  if (!name) throw new DomainError('O projeto precisa de um nome.')
  return {
    id: input.id,
    name,
    color: input.color ?? PROJECT_COLORS[0],
    createdAt: now.toISOString(),
    deleted: false,
    deletedAt: null,
    pageOrder: [],
  }
}

/** Exclusão lógica: nada é apagado do disco. */
export function deleteProject(project: Project, now: Date): Project {
  if (project.deleted) throw new DomainError('O projeto já está na lixeira.')
  return { ...project, deleted: true, deletedAt: now.toISOString() }
}

export function restoreProject(project: Project): Project {
  if (!project.deleted) throw new DomainError('O projeto não está na lixeira.')
  return { ...project, deleted: false, deletedAt: null }
}

export function createPage(input: { id: string; title?: string; content?: string }, now: Date): Page {
  const iso = now.toISOString()
  return { id: input.id, title: input.title?.trim() || 'Sem título', content: input.content ?? '', createdAt: iso, updatedAt: iso, deletedAt: null }
}

export function addPageToProject(project: Project, pageId: string): Project {
  return { ...project, pageOrder: [...project.pageOrder, pageId] }
}

export function updateProject(project: Project, changes: { name?: string; color?: string }): Project {
  const name = changes.name === undefined ? project.name : changes.name.trim()
  if (!name) throw new DomainError('O projeto precisa de um nome.')
  return { ...project, name, color: changes.color ?? project.color }
}

export function trashPage(page: Page, now: Date): Page {
  if (page.deletedAt) throw new DomainError('A página já está na lixeira.')
  return { ...page, deletedAt: now.toISOString(), updatedAt: now.toISOString() }
}

export function restorePage(page: Page, now: Date): Page {
  if (!page.deletedAt) throw new DomainError('A página não está na lixeira.')
  return { ...page, deletedAt: null, updatedAt: now.toISOString() }
}

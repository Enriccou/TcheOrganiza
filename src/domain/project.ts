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
  return { id: input.id, title: input.title?.trim() || 'Sem título', content: input.content ?? '', createdAt: iso, updatedAt: iso }
}

export function addPageToProject(project: Project, pageId: string): Project {
  return { ...project, pageOrder: [...project.pageOrder, pageId] }
}

import { DomainError } from '../domain/errors'
import type { Dependencies } from './ports/repositories'

export async function requireProject(d: Dependencies, id: string) {
  const p = await d.projects.get(id)
  if (!p) throw new DomainError('Projeto não encontrado.')
  return p
}

export async function requireBoard(d: Dependencies, projectId: string) {
  const b = await d.kanbans.get(projectId)
  if (!b) throw new DomainError('Kanban do projeto não encontrado.')
  return b
}

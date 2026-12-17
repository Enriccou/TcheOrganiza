import type { KanbanBoard } from '../../domain/kanban'
import type { Page, Project } from '../../domain/project'
import type { Settings } from '../../domain/settings'

export interface ProjectRepository {
  /** Todos os projetos (inclusive excluídos), na ordem do workspace. */
  list(): Promise<Project[]>
  get(id: string): Promise<Project | null>
  save(project: Project): Promise<void>
}

export interface KanbanRepository {
  get(projectId: string): Promise<KanbanBoard | null>
  save(projectId: string, board: KanbanBoard): Promise<void>
}

export interface PageRepository {
  get(projectId: string, pageId: string): Promise<Page | null>
  save(projectId: string, page: Page): Promise<void>
}

export interface SettingsRepository {
  get(): Promise<Settings>
  save(settings: Settings): Promise<void>
}

/** Onde ficam os JSON dos projetos. Mudar a pasta pode copiar os dados atuais para a nova. */
export interface DataFolder {
  /** Caminho da pasta que o app está usando agora. */
  currentPath(): string
  /** A pasta já tem dados do TcheOrganiza? */
  hasData(path: string): Promise<boolean>
  /** Copia todos os dados atuais para a pasta indicada. */
  copyTo(path: string): Promise<void>
}

export interface IdGenerator {
  next(): string
}

export interface Clock {
  now(): Date
}

export interface Dependencies {
  projects: ProjectRepository
  kanbans: KanbanRepository
  pages: PageRepository
  settings: SettingsRepository
  dataFolder: DataFolder
  ids: IdGenerator
  clock: Clock
}

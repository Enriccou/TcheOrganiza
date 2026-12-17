import type { KanbanRepository, PageRepository, ProjectRepository } from '../application/ports/repositories'
import type { KanbanBoard } from '../domain/kanban'
import type { Page, Project } from '../domain/project'
import type { FileStore } from './file-store'

export const SCHEMA_VERSION = 1

interface Versioned { schemaVersion: number }

async function readJson<T>(store: FileStore, path: string): Promise<T | null> {
  const text = await store.readText(path)
  if (text === null) return null
  const data = JSON.parse(text) as T & Versioned
  if (data.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Versão de formato não suportada em ${path}: ${data.schemaVersion}`)
  }
  return data
}

function writeJson(store: FileStore, path: string, data: object) {
  return store.writeText(path, JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...data }, null, 2))
}

const WORKSPACE = 'workspace.json'
const projectPath = (id: string) => `projects/${id}/project.json`
const kanbanPath = (id: string) => `projects/${id}/kanban.json`
const pagePath = (projectId: string, pageId: string) => `projects/${projectId}/pages/${pageId}.json`

interface WorkspaceFile extends Versioned { projectOrder: string[] }
type ProjectFile = Project & Versioned
type KanbanFile = KanbanBoard & Versioned
type PageFile = Page & Versioned

function strip<T extends Versioned>({ schemaVersion: _v, ...rest }: T): Omit<T, 'schemaVersion'> {
  return rest
}

export class JsonProjectRepository implements ProjectRepository {
  constructor(private readonly store: FileStore) {}

  async list(): Promise<Project[]> {
    const ws = await readJson<WorkspaceFile>(this.store, WORKSPACE)
    const result: Project[] = []
    for (const id of ws?.projectOrder ?? []) {
      const p = await this.get(id)
      if (p) result.push(p)
    }
    return result
  }

  async get(id: string): Promise<Project | null> {
    const file = await readJson<ProjectFile>(this.store, projectPath(id))
    return file ? (strip(file) as Project) : null
  }

  async save(project: Project): Promise<void> {
    await writeJson(this.store, projectPath(project.id), project)
    const ws = await readJson<WorkspaceFile>(this.store, WORKSPACE)
    const order = ws?.projectOrder ?? []
    if (!order.includes(project.id)) await writeJson(this.store, WORKSPACE, { projectOrder: [...order, project.id] })
  }
}

export class JsonKanbanRepository implements KanbanRepository {
  constructor(private readonly store: FileStore) {}

  async get(projectId: string): Promise<KanbanBoard | null> {
    const file = await readJson<KanbanFile>(this.store, kanbanPath(projectId))
    return file ? (strip(file) as KanbanBoard) : null
  }

  save(projectId: string, board: KanbanBoard): Promise<void> {
    return writeJson(this.store, kanbanPath(projectId), board)
  }
}

export class JsonPageRepository implements PageRepository {
  constructor(private readonly store: FileStore) {}

  async get(projectId: string, pageId: string): Promise<Page | null> {
    const file = await readJson<PageFile>(this.store, pagePath(projectId, pageId))
    return file ? (strip(file) as Page) : null
  }

  save(projectId: string, page: Page): Promise<void> {
    return writeJson(this.store, pagePath(projectId, page.id), page)
  }
}

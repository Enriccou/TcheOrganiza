import { beforeEach, describe, expect, it } from 'vitest'
import type { InMemoryFileStore } from '../src/infrastructure/file-store'
import { createTestApp } from './helpers'
import { DomainError } from '../src/domain/errors'
import { cardAge } from '../src/domain/card'

let store: InMemoryFileStore
let app: Awaited<ReturnType<typeof createTestApp>>['app']

beforeEach(async () => {
  ;({ app, store } = await createTestApp())
})

async function projectWithCard() {
  const projectId = await app.commands.createProject({ name: 'App' })
  const kanban = await app.queries.getKanban(projectId)
  const cardId = await app.commands.createCard({
    projectId, columnId: kanban.columns[0].id, title: 'Arrastar cards', tag: 'Feature', priority: 'high',
  })
  return { projectId, cardId, columns: kanban.columns }
}

describe('projetos', () => {
  it('todo projeto nasce com kanban de 3 colunas', async () => {
    const id = await app.commands.createProject({ name: 'Reforma' })
    const kanban = await app.queries.getKanban(id)
    expect(kanban.columns.map((c) => c.name)).toEqual(['A fazer', 'Em andamento', 'Concluído'])
  })

  it('recusa projeto sem nome', async () => {
    await expect(app.commands.createProject({ name: '  ' })).rejects.toBeInstanceOf(DomainError)
  })

  it('exclusão é lógica: some da lista, vai para a lixeira e a pasta fica', async () => {
    const id = await app.commands.createProject({ name: 'Freelas' })
    await app.commands.deleteProject({ projectId: id })
    expect(await app.queries.listProjects()).toHaveLength(0)
    expect((await app.queries.listDeletedProjects()).map((p) => p.id)).toEqual([id])
    expect(store.files.has(`projects/${id}/project.json`)).toBe(true)
    expect(store.files.has(`projects/${id}/kanban.json`)).toBe(true)
    await app.commands.restoreProject({ projectId: id })
    expect(await app.queries.listProjects()).toHaveLength(1)
    expect(await app.queries.listDeletedProjects()).toHaveLength(0)
  })
})

describe('cards', () => {
  it('move entre colunas e reordena na mesma coluna', async () => {
    const { projectId, cardId, columns } = await projectWithCard()
    const second = await app.commands.createCard({ projectId, columnId: columns[0].id, title: 'Outro' })
    await app.commands.moveCard({ projectId, cardId, toColumnId: columns[1].id })
    let k = await app.queries.getKanban(projectId)
    expect(k.columns[0].cards.map((c) => c.id)).toEqual([second])
    expect(k.columns[1].cards.map((c) => c.id)).toEqual([cardId])
    await app.commands.moveCard({ projectId, cardId: second, toColumnId: columns[1].id, position: 0 })
    k = await app.queries.getKanban(projectId)
    expect(k.columns[1].cards.map((c) => c.id)).toEqual([second, cardId])
  })

  it('checklist com subitens calcula o progresso', async () => {
    const { projectId, cardId } = await projectWithCard()
    await app.commands.addChecklistItem({ projectId, cardId, text: 'Reordenar' })
    let k = await app.queries.getKanban(projectId)
    const parent = k.columns[0].cards[0].checklist[0]
    await app.commands.addChecklistItem({ projectId, cardId, text: 'Calcular posição', parentItemId: parent.id })
    k = await app.queries.getKanban(projectId)
    const child = k.columns[0].cards[0].checklist[0].children[0]
    await app.commands.toggleChecklistItem({ projectId, cardId, itemId: child.id })
    k = await app.queries.getKanban(projectId)
    expect(k.columns[0].cards[0].progress).toEqual({ done: 1, total: 2 })
  })

  it('atualiza prioridade e tag', async () => {
    const { projectId, cardId } = await projectWithCard()
    await app.commands.updateCard({ projectId, cardId, changes: { priority: 'low', tag: ' Bug ' } })
    const card = (await app.queries.getKanban(projectId)).columns[0].cards[0]
    expect(card.priority).toBe('low')
    expect(card.tag).toBe('Bug')
  })

  it('excluir card só o esconde (exclusão lógica)', async () => {
    const { projectId, cardId } = await projectWithCard()
    await app.commands.deleteCard({ projectId, cardId })
    expect((await app.queries.getKanban(projectId)).columns[0].cards).toHaveLength(0)
    expect(store.files.get(`projects/${projectId}/kanban.json`)).toContain('Arrastar cards')
  })

  it('idade do card é calculada, não gravada', async () => {
    const { projectId } = await projectWithCard()
    const raw = store.files.get(`projects/${projectId}/kanban.json`)!
    expect(raw).not.toContain('"age"')
    const card = (await app.queries.getKanban(projectId)).columns[0].cards[0]
    const later = new Date(new Date(card.createdAt).getTime() + 5 * 86400000)
    expect(cardAge(card, later)).toBe('há 5 dias')
  })
})

describe('páginas e persistência', () => {
  it('cria e edita página de anotação', async () => {
    const projectId = await app.commands.createProject({ name: 'App' })
    const pageId = await app.commands.createPage({ projectId, title: 'Ideias' })
    await app.commands.updatePage({ projectId, pageId, content: '# oi' })
    expect((await app.queries.getPage(projectId, pageId)).content).toBe('# oi')
    expect((await app.queries.listProjects())[0].pages.map((p) => p.title)).toEqual(['Ideias'])
  })

  it('cria página já com conteúdo', async () => {
    const projectId = await app.commands.createProject({ name: 'App' })
    const pageId = await app.commands.createPage({ projectId, title: 'Nota', content: 'texto inicial' })
    expect((await app.queries.getPage(projectId, pageId)).content).toBe('texto inicial')
  })

  it('grava o formato do documento (schemaVersion e workspace)', async () => {
    const { projectId } = await projectWithCard()
    expect(JSON.parse(store.files.get('workspace.json')!)).toEqual({ schemaVersion: 1, projectOrder: [projectId] })
    expect(JSON.parse(store.files.get(`projects/${projectId}/kanban.json`)!).schemaVersion).toBe(1)
  })

  it('recusa versão de formato desconhecida', async () => {
    const { projectId } = await projectWithCard()
    store.files.set(`projects/${projectId}/kanban.json`, JSON.stringify({ schemaVersion: 99 }))
    await expect(app.queries.getKanban(projectId)).rejects.toThrow(/Versão de formato/)
  })
})

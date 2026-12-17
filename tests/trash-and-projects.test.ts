import { beforeEach, describe, expect, it } from 'vitest'
import { DomainError } from '../src/domain/errors'
import { createTestApp } from './helpers'

let app: Awaited<ReturnType<typeof createTestApp>>['app']
let store: Awaited<ReturnType<typeof createTestApp>>['store']
beforeEach(async () => {
  ;({ app, store } = await createTestApp())
})

describe('exclusão lógica de cards e páginas', () => {
  it('card excluído some do kanban e volta ao restaurar, no mesmo lugar', async () => {
    const projectId = await app.commands.createProject({ name: 'App' })
    const col = (await app.queries.getKanban(projectId)).columns[0].id
    const a = await app.commands.createCard({ projectId, columnId: col, title: 'A' })
    await app.commands.createCard({ projectId, columnId: col, title: 'B' })
    await app.commands.deleteCard({ projectId, cardId: a })
    expect((await app.queries.getKanban(projectId)).columns[0].cards.map((c) => c.title)).toEqual(['B'])
    expect((await app.queries.listProjects())[0].cardCount).toBe(1)
    expect((await app.queries.getTrash(projectId)).cards.map((c) => c.title)).toEqual(['A'])
    await expect(app.commands.deleteCard({ projectId, cardId: a })).rejects.toBeInstanceOf(DomainError)
    await app.commands.restoreCard({ projectId, cardId: a })
    expect((await app.queries.getKanban(projectId)).columns[0].cards.map((c) => c.title)).toEqual(['A', 'B'])
    await expect(app.commands.restoreCard({ projectId, cardId: a })).rejects.toBeInstanceOf(DomainError)
  })

  it('página excluída some do projeto e volta ao restaurar', async () => {
    const projectId = await app.commands.createProject({ name: 'App' })
    const pageId = await app.commands.createPage({ projectId, title: 'Nota' })
    await app.commands.deletePage({ projectId, pageId })
    expect((await app.queries.listProjects())[0].pages).toEqual([])
    expect((await app.queries.getTrash(projectId)).pages.map((p) => p.title)).toEqual(['Nota'])
    expect(store.files.has(`projects/${projectId}/pages/${pageId}.json`)).toBe(true)
    await app.commands.restorePage({ projectId, pageId })
    expect((await app.queries.listProjects())[0].pages.map((p) => p.title)).toEqual(['Nota'])
  })

  it('card de arquivo antigo (sem deletedAt) continua aparecendo', async () => {
    const projectId = await app.commands.createProject({ name: 'App' })
    const col = (await app.queries.getKanban(projectId)).columns[0].id
    const id = await app.commands.createCard({ projectId, columnId: col, title: 'Velho' })
    const path = `projects/${projectId}/kanban.json`
    const board = JSON.parse(store.files.get(path)!)
    delete board.cards[id].deletedAt
    store.files.set(path, JSON.stringify(board))
    expect((await app.queries.getKanban(projectId)).columns[0].cards).toHaveLength(1)
  })
})

describe('editar e criar projetos', () => {
  it('renomeia e muda a cor, recusando nome vazio', async () => {
    const projectId = await app.commands.createProject({ name: 'Velho' })
    await app.commands.updateProject({ projectId, name: ' Novo ', color: '#e879a6' })
    expect((await app.queries.listProjects())[0]).toMatchObject({ name: 'Novo', color: '#e879a6' })
    await expect(app.commands.updateProject({ projectId, name: ' ' })).rejects.toBeInstanceOf(DomainError)
  })

  it('cria projeto completo: cards com checklist aninhada e páginas', async () => {
    const projectId = await app.commands.createProjectWithContent({
      name: 'Casa',
      cards: [
        { title: 'Pintar', checklist: [{ text: 'Comprar tinta', children: [{ text: 'Branca' }] }] },
        { title: 'Feito', column: 'concluído', priority: 'low' },
      ],
      pages: [{ title: 'Ideias', content: 'cores' }],
    })
    const k = await app.queries.getKanban(projectId)
    expect(k.columns.map((c) => c.cards.map((x) => x.title))).toEqual([['Pintar'], [], ['Feito']])
    expect(k.columns[0].cards[0].progress).toEqual({ done: 0, total: 2 })
    const page = (await app.queries.listProjects())[0].pages[0]
    expect((await app.queries.getPage(projectId, page.id)).content).toBe('cores')
  })

  it('não grava nada se algum card for inválido', async () => {
    await expect(app.commands.createProjectWithContent({ name: 'X', cards: [{ title: 'ok' }, { title: 'y', column: 'Inexistente' }] })).rejects.toThrow(/Coluna/)
    await expect(app.commands.createProjectWithContent({ name: 'X', cards: [{ title: ' ' }] })).rejects.toBeInstanceOf(DomainError)
    expect(await app.queries.listProjects()).toEqual([])
    expect([...store.files.keys()]).toEqual([])
  })
})

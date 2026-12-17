import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { afterEach, describe, expect, it } from 'vitest'
import { composeApp } from '../src/infrastructure/composition'
import { NodeFileStore, createNodePlatform } from '../src/infrastructure/node-platform'
import { createMcpServer } from '../src/mcp/server'

const dirs: string[] = []
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })))
})

/** Servidor MCP ligado a uma pasta de verdade, como o executável faz. */
async function connect() {
  const base = await mkdtemp(join(tmpdir(), 'tche-'))
  dirs.push(base)
  const platform = createNodePlatform({ configDir: join(base, 'config'), defaultDataFolder: join(base, 'dados') })
  const client = new Client({ name: 'teste', version: '1' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  await Promise.all([createMcpServer(async () => (await composeApp(platform)).app).connect(a), client.connect(b)])
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const res = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] }
    return { error: res.isError ?? false, data: res.content[0].text.startsWith('{') || res.content[0].text.startsWith('[') ? JSON.parse(res.content[0].text) : res.content[0].text }
  }
  return { base, call, app: (await composeApp(platform)).app }
}

describe('servidor MCP', () => {
  it('lê e escreve na pasta de dados pelos commands e queries do app', async () => {
    const { base, call, app } = await connect()
    const projectId = await app.commands.createProject({ name: 'Site' })
    expect((await call('listar_projetos')).data[0].name).toBe('Site')

    const columns = (await call('ler_kanban', { projectId })).data.columns
    const created = await call('criar_card', { projectId, columnId: columns[0].id, title: 'Feito pela IA', priority: 'high' })
    const { cardId } = created.data

    await call('editar_card', { projectId, cardId, description: 'detalhes' })
    await call('mover_card', { projectId, cardId, toColumnId: columns[1].id })
    await call('adicionar_item_checklist', { projectId, cardId, text: 'passo 1' })
    const card = (await call('ler_kanban', { projectId })).data.columns[1].cards[0]
    expect(card).toMatchObject({ title: 'Feito pela IA', description: 'detalhes', priority: 'high' })
    await call('alternar_item_checklist', { projectId, cardId, itemId: card.checklist[0].id })
    expect((await app.queries.getKanban(projectId)).columns[1].cards[0].progress).toEqual({ done: 1, total: 1 })

    const { data: page } = await call('criar_pagina', { projectId, title: 'Notas', content: 'oi' })
    expect((await call('ler_pagina', { projectId, pageId: page.pageId })).data.content).toBe('oi')
    expect(JSON.parse(await readFile(join(base, 'dados', 'workspace.json'), 'utf8')).projectOrder).toEqual([projectId])
  })

  it('devolve erro de domínio em texto, sem derrubar o servidor', async () => {
    const { call } = await connect()
    expect(await call('ler_kanban', { projectId: 'nao-existe' })).toEqual({ error: true, data: 'Projeto não encontrado.' })
    expect((await call('listar_projetos')).error).toBe(false)
  })

  it('cria projeto completo, edita projeto e página existente', async () => {
    const { call, app } = await connect()
    const { projectId } = (await call('criar_projeto_completo', {
      name: 'Casa',
      cards: [{ title: 'Pintar', column: 'A fazer', checklist: [{ text: 'Tinta', children: [{ text: 'Branca' }] }] }],
      pages: [{ title: 'Ideias', content: 'v1' }],
    })).data
    expect((await call('ler_kanban', { projectId })).data.columns[0].cards[0].progress).toEqual({ done: 0, total: 2 })
    await call('editar_projeto', { projectId, name: 'Casa nova' })
    expect((await app.queries.listProjects())[0].name).toBe('Casa nova')
    const pageId = (await app.queries.listProjects())[0].pages[0].id
    await call('editar_pagina', { projectId, pageId, content: 'v2' })
    expect((await call('ler_pagina', { projectId, pageId })).data.content).toBe('v2')
    expect((await call('criar_projeto_completo', { name: 'X', cards: [{ title: 'a', column: 'nada' }] })).error).toBe(true)
  })

  it('exclui e restaura só de forma lógica, sem ferramenta que apague arquivo', async () => {
    const { call, app, base } = await connect()
    const projectId = await app.commands.createProject({ name: 'P' })
    const columnId = (await app.queries.getKanban(projectId)).columns[0].id
    const { cardId } = (await call('criar_card', { projectId, columnId, title: 'C' })).data
    const { pageId } = (await call('criar_pagina', { projectId, title: 'N' })).data
    await call('excluir_card', { projectId, cardId })
    await call('excluir_pagina', { projectId, pageId })
    await call('excluir_projeto', { projectId })
    const trash = (await call('listar_lixeira', { projectId })).data
    expect([trash.projetos.length, trash.cards.length, trash.pages.length]).toEqual([1, 1, 1])
    expect((await call('listar_projetos')).data).toEqual([])
    await call('restaurar_projeto', { projectId })
    await call('restaurar_card', { projectId, cardId })
    await call('restaurar_pagina', { projectId, pageId })
    expect((await call('ler_kanban', { projectId })).data.columns[0].cards).toHaveLength(1)
    expect(await readFile(join(base, 'dados', 'projects', projectId, 'pages', `${pageId}.json`), 'utf8')).toContain('"deletedAt": null')
    expect((await call('apagar_card')).error).toBe(true)
  })
})

describe('NodeFileStore', () => {
  it('nunca sai da pasta de dados', async () => {
    const base = await mkdtemp(join(tmpdir(), 'tche-'))
    dirs.push(base)
    const store = new NodeFileStore(join(base, 'dados'))
    await expect(store.readText('../fora.json')).rejects.toThrow(/fora da pasta/)
    await expect(store.writeText('projects/../../fora.json', 'x')).rejects.toThrow(/fora da pasta/)
    await store.writeText('a/b.json', '{}')
    expect(await store.readText('a/b.json')).toBe('{}')
    expect(await store.readText('nada.json')).toBeNull()
  })
})

describe('Conectar com IA', () => {
  it('monta o trecho mcpServers com o executável e os argumentos', async () => {
    const { buildAiConfig } = await import('../src/presentation/ai-config')
    expect(JSON.parse(buildAiConfig({ command: 'C:\\App\\tcheorganiza-mcp.exe', args: ['--config-dir', 'C:\\cfg'] }))).toEqual({
      mcpServers: { tcheorganiza: { command: 'C:\\App\\tcheorganiza-mcp.exe', args: ['--config-dir', 'C:\\cfg'] } },
    })
  })
})

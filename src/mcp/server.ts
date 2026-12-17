import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { App } from '../application/app'
import { DomainError } from '../domain/errors'
import { PRIORITIES } from '../domain/card'

/**
 * Borda do servidor MCP: só traduz chamadas de ferramenta em app.commands.* / app.queries.*.
 * Nenhuma regra de negócio aqui. Sem ferramenta de exclusão: a IA lê, cria e edita, nunca apaga.
 * `getApp` é chamado a cada ferramenta para sempre usar a pasta de dados configurada no momento.
 */
export function createMcpServer(getApp: () => Promise<App>) {
  const server = new McpServer({ name: 'tcheorganiza', version: '0.1.0' })
  // Um pedido por vez: cada pedido monta o app de novo, então a fila do app não basta.
  let tail: Promise<unknown> = Promise.resolve()

  const tool = <S extends z.ZodRawShape>(
    name: string,
    description: string,
    shape: S,
    run: (app: App, args: z.infer<z.ZodObject<S>>) => Promise<unknown>,
  ) =>
    server.registerTool(name, { description, inputSchema: shape }, (async (args: z.infer<z.ZodObject<S>>) => {
      try {
        const job = tail.then(async () => run(await getApp(), args))
        tail = job.catch(() => undefined)
        const result = await job
        return { content: [{ type: 'text', text: JSON.stringify(result ?? { ok: true }, null, 2) }] }
      } catch (e) {
        const message = e instanceof DomainError ? e.message : `Erro inesperado: ${e instanceof Error ? e.message : String(e)}`
        return { isError: true, content: [{ type: 'text', text: message }] }
      }
    }) as never)

  const projectId = z.string().describe('Id do projeto (veja listar_projetos).')
  const cardId = z.string().describe('Id do card (veja ler_kanban).')

  tool('listar_projetos', 'Lista os projetos (id, nome, quantidade de cards e páginas de anotação).', {}, (app) => app.queries.listProjects())

  tool('ler_kanban', 'Lê o kanban de um projeto: colunas e seus cards, com checklist.', { projectId }, (app, a) => app.queries.getKanban(a.projectId))

  tool(
    'criar_card',
    'Cria um card no fim de uma coluna.',
    {
      projectId,
      columnId: z.string().describe('Id da coluna (veja ler_kanban).'),
      title: z.string(),
      description: z.string().optional(),
      tag: z.string().optional(),
      priority: z.enum(PRIORITIES as [string, ...string[]]).optional().describe('high, medium ou low.'),
    },
    async (app, a) => ({ cardId: await app.commands.createCard(a as never) }),
  )

  tool(
    'editar_card',
    'Altera título, descrição, tag e/ou prioridade de um card. Só os campos enviados mudam.',
    {
      projectId,
      cardId,
      title: z.string().optional(),
      description: z.string().optional(),
      tag: z.string().optional(),
      priority: z.enum(PRIORITIES as [string, ...string[]]).optional().describe('high, medium ou low.'),
    },
    (app, { projectId, cardId, ...changes }) => app.commands.updateCard({ projectId, cardId, changes: changes as never }),
  )

  tool(
    'mover_card',
    'Move um card para outra coluna (ou reordena na mesma).',
    { projectId, cardId, toColumnId: z.string(), position: z.number().int().min(0).optional().describe('Posição na coluna, começando em 0. Sem valor, vai para o fim.') },
    (app, a) => app.commands.moveCard(a),
  )

  tool(
    'alternar_item_checklist',
    'Marca como feito (ou desfaz) um item do checklist de um card.',
    { projectId, cardId, itemId: z.string().describe('Id do item (veja ler_kanban).') },
    (app, a) => app.commands.toggleChecklistItem(a),
  )

  tool(
    'adicionar_item_checklist',
    'Adiciona um item ao checklist de um card (ou um subitem, com parentItemId).',
    { projectId, cardId, text: z.string(), parentItemId: z.string().optional() },
    (app, a) => app.commands.addChecklistItem(a),
  )

  tool(
    'criar_pagina',
    'Cria uma página de anotação em um projeto.',
    { projectId, title: z.string().optional(), content: z.string().optional().describe('Texto da página.') },
    async (app, a) => ({ pageId: await app.commands.createPage(a) }),
  )

  tool('ler_pagina', 'Lê uma página de anotação.', { projectId, pageId: z.string() }, (app, a) => app.queries.getPage(a.projectId, a.pageId))

  return server
}

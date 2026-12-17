import type { App } from '../application/app'

export async function seedDemo(app: App) {
  const { commands: c, queries: q } = app
  const p1 = await c.createProject({ name: 'App TcheOrganiza', color: '#3ddc97' })
  await c.createProject({ name: 'Reforma do apê', color: '#f2a65a' })
  await c.createProject({ name: 'Estudos 2027', color: '#7aa2ff' })
  await c.createProject({ name: 'Freelas', color: '#e879a6' })
  await c.createPage({ projectId: p1, title: 'Ideias de layout' })
  await c.createPage({ projectId: p1, title: 'Formato dos JSON' })
  const [todo, doing] = (await q.getKanban(p1)).columns
  await c.createCard({ projectId: p1, columnId: todo.id, title: 'Tela de configurações', tag: 'UI', priority: 'low' })
  await c.createCard({ projectId: p1, columnId: todo.id, title: 'Busca global por projetos e cards', tag: 'Feature' })
  const drag = await c.createCard({
    projectId: p1, columnId: doing.id, title: 'Arrastar cards entre colunas', tag: 'Feature', priority: 'high',
    description: 'Permitir mover os cards entre as colunas do kanban com arrastar e soltar. Ao soltar, o status do card muda e o arquivo JSON do projeto é salvo na hora.',
  })
  for (const text of ['Definir eventos de drag and drop', 'Destacar coluna de destino', 'Reordenar cards na mesma coluna', 'Salvar alteração no JSON']) {
    await c.addChecklistItem({ projectId: p1, cardId: drag, text })
  }
  const items = (await q.getKanban(p1)).columns[1].cards[0].checklist
  await c.toggleChecklistItem({ projectId: p1, cardId: drag, itemId: items[0].id })
  await c.toggleChecklistItem({ projectId: p1, cardId: drag, itemId: items[1].id })
  await c.addChecklistItem({ projectId: p1, cardId: drag, text: 'Calcular nova posição', parentItemId: items[2].id })
  await c.addChecklistItem({ projectId: p1, cardId: drag, text: 'Animação suave ao soltar', parentItemId: items[2].id })
}

import type { Dependencies } from './ports/repositories'
import * as proj from './commands/project-commands'
import * as card from './commands/card-commands'
import * as page from './commands/page-commands'
import * as settings from './commands/settings-commands'
import * as q from './queries/queries'

/**
 * Commands rodam um de cada vez, na ordem em que chegam. Sem isso, dois commands seguidos
 * (ex.: arrastar o controle de tamanho da fonte) leem e gravam o mesmo arquivo ao mesmo tempo,
 * perdem alterações e chegam a quebrar a gravação.
 */
function createQueue() {
  let tail: Promise<unknown> = Promise.resolve()
  return <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    (...args: A): Promise<R> => {
      const run = tail.then(() => fn(...args))
      tail = run.catch(() => undefined)
      return run
    }
}

/** Ponto único de entrada da camada de apresentação: só commands e queries. */
export function createApp(d: Dependencies) {
  const inOrder = createQueue()
  return {
    commands: {
      createProject: inOrder(proj.createProjectHandler(d)),
      updateProject: inOrder(proj.updateProjectHandler(d)),
      createProjectWithContent: inOrder(proj.createProjectWithContentHandler(d)),
      deleteProject: inOrder(proj.deleteProjectHandler(d)),
      restoreProject: inOrder(proj.restoreProjectHandler(d)),
      createCard: inOrder(card.createCardHandler(d)),
      updateCard: inOrder(card.updateCardHandler(d)),
      moveCard: inOrder(card.moveCardHandler(d)),
      deleteCard: inOrder(card.deleteCardHandler(d)),
      restoreCard: inOrder(card.restoreCardHandler(d)),
      toggleChecklistItem: inOrder(card.toggleChecklistItemHandler(d)),
      addChecklistItem: inOrder(card.addChecklistItemHandler(d)),
      createPage: inOrder(page.createPageHandler(d)),
      updatePage: inOrder(page.updatePageHandler(d)),
      deletePage: inOrder(page.deletePageHandler(d)),
      restorePage: inOrder(page.restorePageHandler(d)),
      updateAppearance: inOrder(settings.updateAppearanceHandler(d)),
      changeDataFolder: inOrder(settings.changeDataFolderHandler(d)),
    },
    queries: {
      listProjects: q.listProjectsQuery(d),
      listDeletedProjects: q.listDeletedProjectsQuery(d),
      getKanban: q.getKanbanQuery(d),
      getTrash: q.getTrashQuery(d),
      getPage: q.getPageQuery(d),
      getSettings: q.getSettingsQuery(d),
    },
  }
}

export type App = ReturnType<typeof createApp>

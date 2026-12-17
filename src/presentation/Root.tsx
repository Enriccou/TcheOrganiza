import { useCallback, useEffect, useState } from 'react'
import type { App } from '../application/app'
import type { KanbanView, ProjectSummary, SettingsView as SettingsData } from '../application/queries/queries'
import type { AppearanceChanges } from '../domain/settings'
import type { Platform } from '../infrastructure/platform'
import { applyAppearance } from './appearance'
import { SettingsView } from './SettingsView'
import { Sidebar } from './Sidebar'
import { KanbanBoardView } from './KanbanBoardView'
import { CardPanel } from './CardPanel'
import { PageEditor } from './PageEditor'
import { Trash } from './Trash'

export type View = { kind: 'kanban'; projectId: string } | { kind: 'page'; projectId: string; pageId: string } | { kind: 'trash' } | { kind: 'settings' } | { kind: 'empty' }

export function Root({ app, platform, onRestart }: { app: App; platform: Platform; onRestart: () => void }) {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [deleted, setDeleted] = useState<ProjectSummary[]>([])
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [kanban, setKanban] = useState<KanbanView | null>(null)
  const [openCardId, setOpenCardId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [settings, setSettings] = useState<SettingsData | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const reload = useCallback(async (v: View) => {
    const [p, d] = await Promise.all([app.queries.listProjects(), app.queries.listDeletedProjects()])
    setProjects(p)
    setDeleted(d)
    setSettings(await app.queries.getSettings())
    setKanban(v.kind === 'kanban' ? await app.queries.getKanban(v.projectId) : null)
  }, [app])

  /** Executa um command e recarrega as queries; erros de domínio viram aviso na tela. */
  const run = useCallback(async <T,>(action: () => Promise<T>, nextView?: View): Promise<T | undefined> => {
    try {
      setError(null)
      const result = await action()
      const v = nextView ?? view
      if (nextView) setView(nextView)
      await reload(v)
      return result
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return undefined
    }
  }, [reload, view])

  useEffect(() => {
    void (async () => {
      const first = (await app.queries.listProjects())[0]
      const v: View = first ? { kind: 'kanban', projectId: first.id } : { kind: 'empty' }
      setView(v)
      await reload(v)
    })()
  }, [app, reload])

  const select = (v: View) => {
    setOpenCardId(null)
    setView(v)
    void reload(v)
  }

  const changeAppearance = async (changes: AppearanceChanges) => {
    const ok = await run(async () => {
      await app.commands.updateAppearance({ changes })
      return true
    })
    if (ok) {
      const fresh = await app.queries.getSettings()
      setSettings(fresh)
      applyAppearance(fresh.settings, platform)
    }
  }

  const changeDataFolder = async () => {
    if (!platform.pickFolder || !settings) return
    const chosen = await platform.pickFolder(settings.dataFolderPath)
    if (!chosen) return
    const result = await run(() => app.commands.changeDataFolder({ path: chosen }))
    if (result) {
      setNotice(result.copied ? 'Pronto! Copiei seus dados para a nova pasta.' : 'Pronto! Estou usando os dados que já estavam nessa pasta.')
      onRestart()
    }
  }

  const openCard = kanban?.columns.flatMap((c) => c.cards.map((card) => ({ card, column: c }))).find((x) => x.card.id === openCardId)

  return (
    <div className="shell">
      <Sidebar
        projects={projects}
        view={view}
        trashCount={deleted.length}
        onSelect={select}
        onCreateProject={async (name) => {
          const id = await run(() => app.commands.createProject({ name }))
          if (id) select({ kind: 'kanban', projectId: id })
        }}
        onCreatePage={async (projectId) => {
          const pageId = await run(() => app.commands.createPage({ projectId }))
          if (pageId) select({ kind: 'page', projectId, pageId })
        }}
        onDeleteProject={async (projectId) => {
          await run(() => app.commands.deleteProject({ projectId }), { kind: 'empty' })
          select({ kind: 'empty' })
        }}
      />
      <main className="main">
        {error && <div className="toast" onClick={() => setError(null)}>{error}</div>}
        {view.kind === 'kanban' && kanban && (
          <KanbanBoardView
            kanban={kanban}
            selectedCardId={openCardId}
            onOpenCard={setOpenCardId}
            onCreateCard={(columnId, title) => run(() => app.commands.createCard({ projectId: view.projectId, columnId, title }))}
            onMoveCard={(cardId, toColumnId, position) => run(() => app.commands.moveCard({ projectId: view.projectId, cardId, toColumnId, position }))}
          />
        )}
        {view.kind === 'page' && <PageEditor key={view.pageId} app={app} projectId={view.projectId} pageId={view.pageId} onSaved={() => reload(view)} />}
        {view.kind === 'trash' && (
          <Trash
            projects={deleted}
            onRestore={(projectId) => run(() => app.commands.restoreProject({ projectId }))}
          />
        )}
        {view.kind === 'settings' && settings && (
          <SettingsView
            data={settings}
            canPickFolder={Boolean(platform.pickFolder)}
            notice={notice}
            onChangeAppearance={changeAppearance}
            onChangeDataFolder={changeDataFolder}
          />
        )}
        {view.kind === 'empty' && <div className="hint">Crie um projeto no menu lateral para começar.</div>}
      </main>
      {view.kind === 'kanban' && openCard && (
        <CardPanel
          key={openCard.card.id}
          card={openCard.card}
          columnName={openCard.column.name}
          columnColor={openCard.column.color}
          projectName={projects.find((p) => p.id === view.projectId)?.name ?? ''}
          onClose={() => setOpenCardId(null)}
          onUpdate={(changes) => run(() => app.commands.updateCard({ projectId: view.projectId, cardId: openCard.card.id, changes }))}
          onToggle={(itemId) => run(() => app.commands.toggleChecklistItem({ projectId: view.projectId, cardId: openCard.card.id, itemId }))}
          onAddItem={(text, parentItemId) => run(() => app.commands.addChecklistItem({ projectId: view.projectId, cardId: openCard.card.id, text, parentItemId }))}
          onDelete={async () => {
            await run(() => app.commands.deleteCard({ projectId: view.projectId, cardId: openCard.card.id }))
            setOpenCardId(null)
          }}
        />
      )}
    </div>
  )
}

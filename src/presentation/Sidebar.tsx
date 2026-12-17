import { useState } from 'react'
import type { ProjectSummary } from '../application/queries/queries'
import type { View } from './Root'

interface Props {
  projects: ProjectSummary[]
  view: View
  trashCount: number
  onSelect: (v: View) => void
  onCreateProject: (name: string) => void
  onCreatePage: (projectId: string) => void
  onDeleteProject: (projectId: string) => void
}

export function Sidebar({ projects, view, trashCount, onSelect, onCreateProject, onCreatePage, onDeleteProject }: Props) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const currentProject = view.kind === 'kanban' || view.kind === 'page' ? view.projectId : null

  const submit = () => {
    if (name.trim()) onCreateProject(name)
    setName('')
    setAdding(false)
  }

  return (
    <aside className="side">
      <div className="cap">
        Projetos
        <button className="plus" title="Novo projeto" onClick={() => setAdding(true)}>+</button>
      </div>
      {adding && (
        <input
          className="inline-input"
          autoFocus
          placeholder="Nome do projeto"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={submit}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { setName(''); setAdding(false) } }}
        />
      )}
      <nav className="projects">
        {projects.map((p) => {
          const open = currentProject === p.id
          return (
            <div key={p.id}>
              <div className={`proj ${open ? 'open' : ''}`} onClick={() => onSelect({ kind: 'kanban', projectId: p.id })}>
                <span className="dot" style={{ background: p.color }} />
                <span className="proj-name">{p.name}</span>
                <span className="n">{p.cardCount}</span>
                <button
                  className="del"
                  title="Mover para a lixeira"
                  onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id) }}
                >×</button>
              </div>
              {open && (
                <div className="subs">
                  <div className={`s ${view.kind === 'kanban' ? 'on' : ''}`} onClick={() => onSelect({ kind: 'kanban', projectId: p.id })}>▦ &nbsp;Kanban</div>
                  {p.pages.map((pg) => (
                    <div
                      key={pg.id}
                      className={`s ${view.kind === 'page' && view.pageId === pg.id ? 'on' : ''}`}
                      onClick={() => onSelect({ kind: 'page', projectId: p.id, pageId: pg.id })}
                    >✎ &nbsp;{pg.title}</div>
                  ))}
                  <div className="s add" onClick={() => onCreatePage(p.id)}>+ &nbsp;Nova página</div>
                </div>
              )}
            </div>
          )
        })}
      </nav>
      <div className="grow" />
      <div className="foot-menu">
        <div className={`cfg ${view.kind === 'trash' ? 'on' : ''}`} onClick={() => onSelect({ kind: 'trash' })}>
          🗑 &nbsp;Lixeira{trashCount > 0 && <span className="n">{trashCount}</span>}
        </div>
        <div className={`cfg ${view.kind === 'settings' ? 'on' : ''}`} onClick={() => onSelect({ kind: 'settings' })}>⚙ &nbsp;Configurações</div>
      </div>
    </aside>
  )
}

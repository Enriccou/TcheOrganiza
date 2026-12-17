import type { ProjectSummary } from '../application/queries/queries'

export function Trash({ projects, onRestore }: { projects: ProjectSummary[]; onRestore: (projectId: string) => void }) {
  return (
    <div className="page">
      <h1 className="page-title static">Lixeira</h1>
      <p className="hint-left">Projetos excluídos ficam só ocultos: a pasta continua no disco e você pode recuperá-los.</p>
      {projects.length === 0 && <p className="hint-left">Nenhum projeto na lixeira.</p>}
      {projects.map((p) => (
        <div key={p.id} className="trash-row">
          <span className="dot" style={{ background: p.color }} />
          <span className="grow">{p.name}</span>
          <span className="n">{p.cardCount} cards</span>
          <button className="restore" onClick={() => onRestore(p.id)}>Recuperar</button>
        </div>
      ))}
    </div>
  )
}

import { useEffect, useState } from 'react'
import type { App } from '../application/app'

export function PageEditor({ app, projectId, pageId, onSaved }: { app: App; projectId: string; pageId: string; onSaved: () => void }) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void app.queries.getPage(projectId, pageId).then((p) => {
      setTitle(p.title)
      setContent(p.content)
      setLoaded(true)
    })
  }, [app, projectId, pageId])

  const save = async () => {
    await app.commands.updatePage({ projectId, pageId, title, content })
    onSaved()
  }

  if (!loaded) return null
  return (
    <div className="page">
      <input className="page-title" value={title} placeholder="Sem título" onChange={(e) => setTitle(e.target.value)} onBlur={save} />
      <textarea className="page-body" value={content} placeholder="Escreva suas anotações…" onChange={(e) => setContent(e.target.value)} onBlur={save} />
    </div>
  )
}

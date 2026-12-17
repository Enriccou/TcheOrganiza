export interface FileEntry {
  name: string
  isDirectory: boolean
}

/** Porta de acesso aos arquivos de uma pasta raiz. Caminhos relativos à raiz, com "/". */
export interface FileStore {
  readText(path: string): Promise<string | null>
  /** Gravação atômica: escreve em .tmp e renomeia. */
  writeText(path: string, content: string): Promise<void>
  /** Lista o conteúdo de uma pasta ("" = raiz). Pasta que não existe devolve lista vazia. */
  list(dir: string): Promise<FileEntry[]>
}

export class InMemoryFileStore implements FileStore {
  readonly files = new Map<string, string>()
  async readText(path: string) {
    return this.files.get(path) ?? null
  }
  async writeText(path: string, content: string) {
    this.files.set(path, content)
  }
  async list(dir: string): Promise<FileEntry[]> {
    const prefix = dir ? `${dir}/` : ''
    const seen = new Map<string, boolean>()
    for (const key of this.files.keys()) {
      if (!key.startsWith(prefix)) continue
      const rest = key.slice(prefix.length)
      const slash = rest.indexOf('/')
      if (slash < 0) seen.set(rest, false)
      else seen.set(rest.slice(0, slash), true)
    }
    return [...seen].map(([name, isDirectory]) => ({ name, isDirectory }))
  }
}

/** Guarda os arquivos no localStorage (só para o modo navegador de desenvolvimento). */
export class LocalStorageFileStore extends InMemoryFileStore {
  constructor(private readonly prefix: string) {
    super()
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) this.files.set(key.slice(prefix.length), localStorage.getItem(key)!)
    }
  }
  override async writeText(path: string, content: string) {
    await super.writeText(path, content)
    localStorage.setItem(this.prefix + path, content)
  }
}

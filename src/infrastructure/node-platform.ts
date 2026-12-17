import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import type { FileEntry, FileStore } from './file-store'
import type { Platform } from './platform'

/** Arquivos de uma pasta do disco, via Node. Nunca sai da pasta raiz, mesmo com caminho malicioso. */
export class NodeFileStore implements FileStore {
  private readonly root: string
  constructor(root: string) {
    this.root = resolve(root)
  }

  private resolve(path: string) {
    const full = resolve(this.root, ...path.split('/').filter(Boolean))
    if (full !== this.root && !full.startsWith(this.root + sep)) throw new Error('Caminho fora da pasta de dados.')
    return full
  }

  async readText(path: string) {
    try {
      return await readFile(this.resolve(path), 'utf8')
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw e
    }
  }

  async writeText(path: string, content: string) {
    const full = this.resolve(path)
    await mkdir(dirname(full), { recursive: true })
    const tmp = `${full}.tmp`
    await writeFile(tmp, content, 'utf8')
    await rename(tmp, full)
  }

  async list(dir: string): Promise<FileEntry[]> {
    try {
      return (await readdir(this.resolve(dir), { withFileTypes: true })).map((e) => ({ name: e.name, isDirectory: e.isDirectory() }))
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw e
    }
  }
}

/** Plataforma do servidor MCP (sem janela): as mesmas pastas que o app Tauri usa. */
export function createNodePlatform(o: { configDir: string; defaultDataFolder: string }): Platform {
  return {
    configStore: new NodeFileStore(o.configDir),
    defaultDataFolder: async () => o.defaultDataFolder,
    openDataStore: async (path) => new NodeFileStore(path),
  }
}

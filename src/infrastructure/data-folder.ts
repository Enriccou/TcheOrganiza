import type { DataFolder } from '../application/ports/repositories'
import type { FileStore } from './file-store'
import type { Platform } from './platform'

export class FileStoreDataFolder implements DataFolder {
  constructor(
    private readonly platform: Platform,
    private readonly path: string,
    private readonly current: FileStore,
  ) {}

  currentPath() {
    return this.path
  }

  async hasData(path: string) {
    const store = await this.platform.openDataStore(path)
    return (await store.readText('workspace.json')) !== null
  }

  async copyTo(path: string) {
    const target = await this.platform.openDataStore(path)
    await copyTree(this.current, target, '')
  }
}

async function copyTree(from: FileStore, to: FileStore, dir: string): Promise<void> {
  for (const entry of await from.list(dir)) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name
    if (entry.isDirectory) {
      await copyTree(from, to, rel)
    } else if (!entry.name.endsWith('.tmp')) {
      const text = await from.readText(rel)
      if (text !== null) await to.writeText(rel, text)
    }
  }
}

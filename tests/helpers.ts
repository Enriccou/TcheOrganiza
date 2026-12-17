import { composeApp } from '../src/infrastructure/composition'
import { InMemoryFileStore } from '../src/infrastructure/file-store'
import type { Platform } from '../src/infrastructure/platform'

/** Plataforma falsa: cada "pasta" é um armazenamento em memória. */
export class TestPlatform implements Platform {
  configStore = new InMemoryFileStore()
  folders = new Map<string, InMemoryFileStore>()
  defaultPath = 'C:/Docs/TcheOrganiza'

  async defaultDataFolder() {
    return this.defaultPath
  }
  async openDataStore(path: string) {
    return this.folder(path)
  }
  folder(path: string) {
    if (!this.folders.has(path)) this.folders.set(path, new InMemoryFileStore())
    return this.folders.get(path)!
  }
}

export async function createTestApp(platform = new TestPlatform()) {
  const { app } = await composeApp(platform)
  return { app, platform, store: platform.folder(platform.defaultPath) }
}

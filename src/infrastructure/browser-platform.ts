import { InMemoryFileStore, LocalStorageFileStore } from './file-store'
import type { Platform } from './platform'

/** Só para desenvolver no navegador: configurações no localStorage e dados em memória. */
export function createBrowserPlatform(): Platform {
  const folders = new Map<string, InMemoryFileStore>()
  return {
    configStore: new LocalStorageFileStore('tche-config:'),
    defaultDataFolder: async () => 'Navegador (dados de demonstração)',
    openDataStore: async (path) => {
      if (!folders.has(path)) folders.set(path, new InMemoryFileStore())
      return folders.get(path)!
    },
  }
}

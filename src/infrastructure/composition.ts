import { createApp } from '../application/app'
import type { Settings } from '../domain/settings'
import { FileStoreDataFolder } from './data-folder'
import { JsonKanbanRepository, JsonPageRepository, JsonProjectRepository } from './json-repositories'
import { JsonSettingsRepository } from './json-settings-repository'
import type { Platform } from './platform'

/**
 * Raiz de composição: lê as configurações, abre a pasta de dados escolhida
 * e monta o app com os repositórios JSON.
 */
export async function composeApp(platform: Platform) {
  const settingsRepo = new JsonSettingsRepository(platform.configStore)
  const settings: Settings = await settingsRepo.get()
  const dataPath = settings.dataFolder ?? (await platform.defaultDataFolder())
  const store = await platform.openDataStore(dataPath)
  const app = createApp({
    projects: new JsonProjectRepository(store),
    kanbans: new JsonKanbanRepository(store),
    pages: new JsonPageRepository(store),
    settings: settingsRepo,
    dataFolder: new FileStoreDataFolder(platform, dataPath, store),
    ids: { next: () => crypto.randomUUID() },
    clock: { now: () => new Date() },
  })
  return { app, store }
}

import type { SettingsRepository } from '../application/ports/repositories'
import { type Settings, normalizeSettings } from '../domain/settings'
import type { FileStore } from './file-store'

const PATH = 'settings.json'

export class JsonSettingsRepository implements SettingsRepository {
  constructor(private readonly store: FileStore) {}

  async get(): Promise<Settings> {
    const text = await this.store.readText(PATH)
    if (text === null) return normalizeSettings(null)
    try {
      return normalizeSettings(JSON.parse(text) as Partial<Settings>)
    } catch {
      return normalizeSettings(null)
    }
  }

  save(settings: Settings): Promise<void> {
    return this.store.writeText(PATH, JSON.stringify({ schemaVersion: 1, ...settings }, null, 2))
  }
}

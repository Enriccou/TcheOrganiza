import { invoke } from '@tauri-apps/api/core'
import { appConfigDir, dirname, documentDir, join } from '@tauri-apps/api/path'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { open } from '@tauri-apps/plugin-dialog'
import { exists, mkdir, readDir, readTextFile, rename, watch, writeTextFile } from '@tauri-apps/plugin-fs'
import type { LogoVariant } from '../domain/settings'
import type { FileEntry, FileStore } from './file-store'
import type { Platform } from './platform'

/** Arquivos de uma pasta do disco. Usa caminhos nativos do Windows. */
class TauriFileStore implements FileStore {
  constructor(private readonly root: string) {}

  private resolve(path: string) {
    return join(this.root, ...path.split('/').filter(Boolean))
  }

  async readText(path: string) {
    const full = await this.resolve(path)
    if (!(await exists(full))) return null
    return readTextFile(full)
  }

  async writeText(path: string, content: string) {
    const full = await this.resolve(path)
    await mkdir(await dirname(full), { recursive: true })
    const tmp = `${full}.tmp`
    await writeTextFile(tmp, content)
    await rename(tmp, full)
  }

  async list(dir: string): Promise<FileEntry[]> {
    const full = await this.resolve(dir)
    if (!(await exists(full))) return []
    return (await readDir(full)).map((e) => ({ name: e.name, isDirectory: e.isDirectory }))
  }
}

async function iconBytes(variant: LogoVariant) {
  const res = await fetch(`/logo-${variant}.png`)
  return new Uint8Array(await res.arrayBuffer())
}

export async function createTauriPlatform(): Promise<Platform> {
  const configStore = new TauriFileStore(await appConfigDir())
  return {
    configStore,
    defaultDataFolder: async () => join(await documentDir(), 'TcheOrganiza'),
    openDataStore: async (path) => new TauriFileStore(path),
    pickFolder: async (startAt) => {
      const chosen = await open({ directory: true, recursive: true, multiple: false, defaultPath: startAt, title: 'Escolha a pasta dos dados' })
      return typeof chosen === 'string' ? chosen : null
    },
    watchDataFolder: (path, onChange) => watch(path, onChange, { recursive: true, delayMs: 300 }),
    aiConnection: async () => ({
      command: await invoke<string>('mcp_server_path'),
      args: ['--config-dir', await appConfigDir(), '--default-data-folder', await join(await documentDir(), 'TcheOrganiza')],
    }),
    setWindowTheme: async (theme) => {
      await getCurrentWindow().setTheme(theme)
    },
    setWindowIcon: async (variant) => {
      await getCurrentWindow().setIcon(await iconBytes(variant))
    },
  }
}

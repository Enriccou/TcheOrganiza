import type { LogoVariant, Theme } from '../domain/settings'
import type { FileStore } from './file-store'

/** O que muda entre o app de verdade (Tauri) e o navegador de desenvolvimento. */
export interface Platform {
  /** Onde ficam as configurações (sempre fora da pasta de dados, para poder escolher a pasta). */
  configStore: FileStore
  /** Pasta de dados padrão. */
  defaultDataFolder(): Promise<string>
  /** Abre o armazenamento de uma pasta de dados. */
  openDataStore(path: string): Promise<FileStore>
  /** Abre o seletor de pasta do Windows. Ausente no navegador. */
  pickFolder?(startAt: string): Promise<string | null>
  /** Faz a barra de título da janela seguir o tema do app. Ausente no navegador. */
  setWindowTheme?(theme: Theme): Promise<void>
  /** Avisa quando algo muda na pasta de dados (ex.: a IA gravou via MCP). Devolve a função que para de vigiar. Ausente no navegador. */
  watchDataFolder?(path: string, onChange: () => void): Promise<() => void>
  /** Como um cliente de IA inicia o servidor MCP. Ausente no navegador. */
  aiConnection?(): Promise<{ command: string; args: string[] }>
  /** Troca o ícone da janela. Ausente no navegador. */
  setWindowIcon?(variant: LogoVariant): Promise<void>
}

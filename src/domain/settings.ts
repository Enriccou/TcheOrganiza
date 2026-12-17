import { DomainError } from './errors'

export type Theme = 'dark' | 'light'
export const THEMES: Theme[] = ['dark', 'light']

export interface FontFamilyOption {
  id: string
  label: string
}

/** As 5 fontes oferecidas. Todas já vêm instaladas no Windows, então funcionam offline. */
export const FONT_FAMILIES: FontFamilyOption[] = [
  { id: 'segoe', label: 'Segoe UI' },
  { id: 'calibri', label: 'Calibri' },
  { id: 'verdana', label: 'Verdana' },
  { id: 'georgia', label: 'Georgia' },
  { id: 'consolas', label: 'Consolas' },
]

export const FONT_SIZE = { min: 12, max: 20, default: 14 } as const

export interface Settings {
  theme: Theme
  fontFamily: string
  fontSize: number
  /** Pasta escolhida para os JSON. Nulo = pasta padrão do app. */
  dataFolder: string | null
}

export const defaultSettings: Settings = {
  theme: 'dark',
  fontFamily: FONT_FAMILIES[0].id,
  fontSize: FONT_SIZE.default,
  dataFolder: null,
}

export interface AppearanceChanges {
  theme?: Theme
  fontFamily?: string
  fontSize?: number
}

export function updateAppearance(settings: Settings, changes: AppearanceChanges): Settings {
  if (changes.theme !== undefined && !THEMES.includes(changes.theme)) {
    throw new DomainError('Tema inválido.')
  }
  if (changes.fontFamily !== undefined && !FONT_FAMILIES.some((f) => f.id === changes.fontFamily)) {
    throw new DomainError('Fonte inválida.')
  }
  if (changes.fontSize !== undefined) {
    const s = changes.fontSize
    if (!Number.isInteger(s) || s < FONT_SIZE.min || s > FONT_SIZE.max) {
      throw new DomainError(`O tamanho da fonte deve estar entre ${FONT_SIZE.min} e ${FONT_SIZE.max}.`)
    }
  }
  return {
    ...settings,
    theme: changes.theme ?? settings.theme,
    fontFamily: changes.fontFamily ?? settings.fontFamily,
    fontSize: changes.fontSize ?? settings.fontSize,
  }
}

export function setDataFolder(settings: Settings, path: string): Settings {
  const clean = path.trim()
  if (!clean) throw new DomainError('Escolha uma pasta para os dados.')
  return { ...settings, dataFolder: clean }
}

export type LogoVariant = 'dark' | 'light'

/** O fundo do logo acompanha o tema do app. */
export function logoVariantFor(theme: Theme): LogoVariant {
  return theme === 'dark' ? 'dark' : 'light'
}

/** Completa configurações antigas ou incompletas lidas do disco, sem perder o que já está certo. */
export function normalizeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const base = { ...defaultSettings, ...(raw ?? {}) }
  const validTheme = THEMES.includes(base.theme) ? base.theme : defaultSettings.theme
  const validFont = FONT_FAMILIES.some((f) => f.id === base.fontFamily) ? base.fontFamily : defaultSettings.fontFamily
  const size = Number.isInteger(base.fontSize) ? Math.min(FONT_SIZE.max, Math.max(FONT_SIZE.min, base.fontSize)) : FONT_SIZE.default
  return {
    theme: validTheme,
    fontFamily: validFont,
    fontSize: size,
    dataFolder: typeof base.dataFolder === 'string' && base.dataFolder.trim() ? base.dataFolder : null,
  }
}

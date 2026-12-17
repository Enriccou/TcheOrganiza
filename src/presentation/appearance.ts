import { type Settings, logoVariantFor } from '../domain/settings'
import type { Platform } from '../infrastructure/platform'

export const FONT_STACKS: Record<string, string> = {
  segoe: "'Segoe UI', system-ui, -apple-system, sans-serif",
  calibri: "Calibri, 'Segoe UI', sans-serif",
  verdana: "Verdana, Geneva, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
  consolas: "Consolas, 'Cascadia Mono', 'Courier New', monospace",
}

/** Aplica tema, fonte e tamanho na tela e troca o ícone da janela para combinar com o tema. */
export function applyAppearance(settings: Settings, platform: Pick<Platform, 'setWindowIcon' | 'setWindowTheme'>) {
  const root = document.documentElement
  root.dataset.theme = settings.theme
  root.style.setProperty('--font', FONT_STACKS[settings.fontFamily] ?? FONT_STACKS.segoe)
  root.style.setProperty('--fs', `${settings.fontSize}px`)
  void platform.setWindowTheme?.(settings.theme).catch(() => {})
  void platform.setWindowIcon?.(logoVariantFor(settings.theme)).catch(() => {
    /* trocar o ícone nunca deve quebrar o app */
  })
}

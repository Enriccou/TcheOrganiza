import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserPlatform } from './infrastructure/browser-platform'
import { composeApp } from './infrastructure/composition'
import type { Platform } from './infrastructure/platform'
import { createTauriPlatform } from './infrastructure/tauri-platform'
import { applyAppearance } from './presentation/appearance'
import { seedDemo } from './presentation/demo-seed'
import { Root } from './presentation/Root'
import './presentation/styles.css'

const inTauri = '__TAURI_INTERNALS__' in window
const container = createRoot(document.getElementById('root')!)

/** Monta o app com as configurações salvas e mostra a tela. Roda de novo ao trocar a pasta dos dados. */
async function start(platform: Platform) {
  const { app } = await composeApp(platform)
  // Fora do Tauri (só navegador, para desenvolvimento) usa dados de demonstração.
  if (!inTauri && (await app.queries.listProjects()).length === 0) await seedDemo(app)
  const { settings } = await app.queries.getSettings()
  applyAppearance(settings, platform)
  container.render(
    <StrictMode>
      <Root key={Date.now()} app={app} platform={platform} onRestart={() => start(platform)} />
    </StrictMode>,
  )
}

void (async () => {
  const platform = inTauri ? await createTauriPlatform() : createBrowserPlatform()
  await start(platform)
})()

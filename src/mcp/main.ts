import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { composeApp } from '../infrastructure/composition'
import { createNodePlatform } from '../infrastructure/node-platform'
import { createMcpServer } from './server'

/** Lê "--nome valor" da linha de comando. */
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}

// O app passa estes dois caminhos no trecho "Conectar com IA"; os padrões valem só se faltarem.
const platform = createNodePlatform({
  configDir: arg('config-dir') ?? join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'com.tcheorganiza.app'),
  defaultDataFolder: arg('default-data-folder') ?? join(homedir(), 'Documents', 'TcheOrganiza'),
})

await createMcpServer(async () => (await composeApp(platform)).app).connect(new StdioServerTransport())

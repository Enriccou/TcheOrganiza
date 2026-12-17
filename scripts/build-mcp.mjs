// Gera o executável do servidor MCP (Node SEA, sem exigir Node instalado) como sidecar do Tauri.
// Uso: node scripts/build-mcp.mjs [--if-missing]
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const triple = execFileSync('rustc', ['-vV'], { encoding: 'utf8' }).match(/host: (\S+)/)[1]
const out = `src-tauri/binaries/tcheorganiza-mcp-${triple}.exe`
if (process.argv.includes('--if-missing') && existsSync(out)) process.exit(0)

mkdirSync('src-tauri/binaries', { recursive: true })
mkdirSync('dist-mcp', { recursive: true })
await build({ entryPoints: ['src/mcp/main.ts'], bundle: true, platform: 'node', format: 'cjs', target: 'node22', outfile: 'dist-mcp/server.cjs', logLevel: 'warning' })
writeFileSync('dist-mcp/sea.json', JSON.stringify({ main: 'dist-mcp/server.cjs', output: out, disableExperimentalSEAWarning: true }))
execFileSync(process.execPath, ['--build-sea', 'dist-mcp/sea.json'], { stdio: 'inherit' })
console.log(`MCP: ${out}`)

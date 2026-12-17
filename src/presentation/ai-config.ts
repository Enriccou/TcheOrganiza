/** Trecho de configuração do servidor MCP, no formato que Claude Desktop e outros clientes aceitam. */
export function buildAiConfig(connection: { command: string; args: string[] }): string {
  return JSON.stringify({ mcpServers: { tcheorganiza: connection } }, null, 2)
}

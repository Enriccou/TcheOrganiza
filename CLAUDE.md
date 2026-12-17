# TcheOrganiza

App Windows offline (Tauri + React + TypeScript). Dados: pasta de JSON (spec em `docs/formato-json.md`).

## Regras obrigatórias
- Clean Architecture + CQRS. Camadas: `src/domain` → `src/application` → `src/infrastructure` → `src/presentation`.
- Dependências só apontam para dentro. Domain não conhece nada de fora; application só conhece domain e as portas.
- Nenhuma regra de negócio na UI (React) nem na infraestrutura (arquivos/JSON/Tauri). A UI só chama `app.commands.*` e `app.queries.*`.
- Escrita = command (muda estado), leitura = query (não muda nada, devolve view models).
- Todo comportamento novo de domínio ou application leva teste em `tests/`.
- Modelos: Sonnet como principal, Haiku para subagentes.

## Comandos
- `npm test` (vitest), `npm run build` (tsc + vite), `npm run dev` (navegador com dados de demonstração em memória), `npm run tauri dev` / `npm run tauri build` (app Windows).

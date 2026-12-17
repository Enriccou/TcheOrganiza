<p align="center">
  <img src="docs/img/logo.png" width="120" alt="TcheOrganiza">
</p>

<h1 align="center">TcheOrganiza</h1>

<p align="center">
  Organizador offline para Windows: projetos, kanban e páginas de anotação.<br>
  Seus dados ficam numa pasta de arquivos JSON. Sem conta, sem nuvem.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&logoColor=white" alt="Windows">
  <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/offline-100%25-3ddc97" alt="Offline">
</p>

## Recursos

- **Projetos** com cor própria e um kanban fixo cada
- **Cards** com prioridade, checklist e tempo de criação
- **Páginas** de anotação por projeto
- **Tema escuro**, aparência e fonte ajustáveis
- **Lixeira** com restauração de projetos
- **Dados abertos**: uma pasta de JSON, fácil de copiar e sincronizar ([formato](docs/formato-json.md))

## Instalar

Gere o instalador (veja abaixo) e execute `TcheOrganiza_0.1.0_x64-setup.exe`.
Os dados ficam em `Documentos\TcheOrganiza` e a pasta pode ser trocada nas configurações.

## Desenvolver

Requisitos: Node 20+, Rust (rustup) e WebView2 (já incluso no Windows 11).

```powershell
npm install
npm test               # testes (vitest)
npm run dev            # navegador, com dados de demonstração em memória
npm run tauri dev      # app Windows de verdade
npm run tauri build    # instalador em src-tauri/target/release/bundle/nsis
```

## Arquitetura

Clean Architecture com CQRS. As dependências só apontam para dentro:

```
presentation  →  infrastructure  →  application  →  domain
   (React)       (JSON, Tauri)     commands/queries   regras de negócio
```

A UI só chama `app.commands.*` e `app.queries.*`; nenhuma regra de negócio vive nela nem nos arquivos.

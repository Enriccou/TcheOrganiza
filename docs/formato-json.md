# TcheOrganiza: formato da pasta de dados (JSON)

Versão do formato: `schemaVersion: 1`

## Princípios
- A pasta de dados é o banco. Um arquivo por entidade grande, para facilitar backup, sincronização (OneDrive) e edição manual.
- Todo arquivo tem `schemaVersion`, para permitir migrações futuras.
- IDs são UUID v4 (strings). Datas em ISO 8601 UTC (`2026-12-12T14:30:00Z`).
- O "tempo de criação" mostrado no card (ex.: "há 5 dias") é calculado a partir de `createdAt`. Nunca é gravado.
- Escrita atômica: gravar em `arquivo.json.tmp` e renomear, para não corromper o arquivo se o app fechar no meio.

## Estrutura de pastas

```
tcheorganiza/
├── workspace.json            # índice e ordem dos projetos
└── projects/
    └── <projectId>/
        ├── project.json      # metadados do projeto
        ├── kanban.json       # colunas e cards (um kanban fixo por projeto)
        └── pages/
            └── <pageId>.json # páginas de anotação
```

## workspace.json
```json
{
  "schemaVersion": 1,
  "projectOrder": ["<projectId>", "<projectId>"]
}
```

## project.json
```json
{
  "schemaVersion": 1,
  "id": "<uuid>",
  "name": "App TcheOrganiza",
  "color": "#3ddc97",
  "createdAt": "2026-12-01T10:00:00Z",
  "deleted": false,
  "deletedAt": null,
  "pageOrder": ["<pageId>"]
}
```
Excluir um projeto só marca `deleted: true` e grava `deletedAt`. A pasta e os arquivos nunca são apagados. Projetos com `deleted: true` não aparecem no menu lateral e ficam na lixeira, de onde podem ser recuperados (volta `deleted: false`, `deletedAt: null`).

A cor identifica o projeto no menu lateral. O contador ao lado do nome é calculado (total de cards).

## kanban.json
Criado automaticamente junto com o projeto, com as colunas padrão "A fazer", "Em andamento" e "Concluído".

```json
{
  "schemaVersion": 1,
  "columns": [
    {
      "id": "<uuid>",
      "name": "Em andamento",
      "color": "#f2c94c",
      "cardOrder": ["<cardId>"]
    }
  ],
  "cards": {
    "<cardId>": {
      "id": "<uuid>",
      "title": "Arrastar cards entre colunas",
      "description": "Texto livre.",
      "tag": "Feature",
      "priority": "high",
      "createdAt": "2026-12-12T14:30:00Z",
      "updatedAt": "2026-12-15T09:10:00Z",
      "deletedAt": null,
      "checklist": [
        {
          "id": "<uuid>",
          "text": "Reordenar cards na mesma coluna",
          "done": false,
          "children": [
            { "id": "<uuid>", "text": "Calcular nova posição", "done": true, "children": [] }
          ]
        }
      ]
    }
  }
}
```

Regras:
- `priority`: `"high" | "medium" | "low"` (Alta, Média, Baixa).
- `tag`: texto curto; a cor da tag é definida pelo app.
- A coluna do card é definida por qual `cardOrder` o contém. Mover um card é remover o id de uma lista e inseri-lo em outra, na posição desejada, tudo num único salvamento.
- `deletedAt`: nulo (ou ausente, em arquivos antigos) = card ativo. Com data, o card está na lixeira: continua no arquivo e na `cardOrder`, mas não aparece no kanban nem na contagem.
- A checklist aceita subitens (`children`). O progresso do card ("3/6") é calculado no domínio contando os itens marcados.

## pages/<pageId>.json
```json
{
  "schemaVersion": 1,
  "id": "<uuid>",
  "title": "Ideias de layout",
  "content": "Texto em Markdown.",
  "createdAt": "2026-12-03T18:00:00Z",
  "updatedAt": "2026-12-10T12:00:00Z",
  "deletedAt": null
}
```
`deletedAt` funciona como no card: com data, a página está na lixeira e some da lista do projeto.

Na v1 o conteúdo da página é um texto em Markdown. Blocos estilo Notion ficam para uma versão futura.

## Mapeamento para a Clean Architecture
- **Domain:** entidades `Project`, `KanbanBoard`, `Column`, `Card`, `ChecklistItem`, `Page`, e a regra de prioridade e de progresso. Não conhecem JSON.
- **Application:** interfaces `ProjectRepository`, `KanbanRepository`, `PageRepository`. Commands: `CreateProject`, `CreateCard`, `MoveCard`, `UpdateCard`, `ToggleChecklistItem`, `CreatePage`, `UpdatePage`, `UpdateProject`, `CreateProjectWithContent`, `DeleteProject`/`DeleteCard`/`DeletePage` (exclusão lógica) e os respectivos `Restore…`. Queries: `ListProjects`, `ListDeletedProjects`, `GetKanban`, `GetTrash`, `GetPage`.
- **Infrastructure:** implementações dos repositórios que leem e gravam os arquivos acima, com os mapeadores entre JSON e entidades e a validação de `schemaVersion`.
- **Presentation:** React, só dispara commands e queries.

## Decisões tomadas
1. Um kanban fixo por projeto, sem criar outros.
2. Tags livres (texto), sem lista fixa.
3. Exclusão lógica: `deleted` no `project.json`, com lixeira na interface para recuperar. Nada é apagado do disco.

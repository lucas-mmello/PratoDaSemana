# Prato da Semana

Aplicação web mobile-first para organizar receitas, refeições, despensa e compras. Os dados ficam no dispositivo, sem backend ou autenticação.

## Desenvolvimento

Requer Node.js 20.11 ou superior.

```sh
npm install
npm run dev
```

Todos os arquivos de migration ficam diretamente em `src/backend/database/migrations/`, sem subpastas. Cada arquivo deve representar uma ação: criar uma tabela, alterar os índices de uma tabela ou transformar dados de uma tabela. O comando cria o arquivo direcionado à tabela, atribui a próxima versão Dexie e o registra no índice:

```sh
npm run migration:make -- pantryItems add_expiry_index
```

Em `schemaChanges`, declare apenas essa tabela; use `null` para removê-la. Ao alterar índices, repita a definição completa da tabela, porque índices omitidos nela são removidos. Para várias tabelas ou ações, gere arquivos separados. IndexedDB não tem colunas declaradas como SQL: novos campos no objeto podem ser escritos sem mudar o schema; use `.upgrade()` para preencher dados antigos ou `schemaChanges` quando adicionar/remover tabela ou índice.

Migrations do IndexedDB são somente `up`: se um upgrade falha, a transação aborta e a abertura do banco falha; não existe um `down` geral que recupere com segurança dados ou stores removidos. Para corrigir mudanças já distribuídas, crie outra migration. Seeders idempotentes rodam depois de `db.open()`, portanto depois da aplicação das migrations.

## Arquitetura

- React + TypeScript + Vite para a aplicação.
- Dexie sobre IndexedDB para persistência local, com schema versionado.
- Camadas separadas em `src/frontend` e `src/backend`; o backend é local ao navegador, sem servidor remoto.
- Models por entidade, classe base abstrata `Model`, contratos de repository, serviços orientados a objetos e controllers somente para fluxos que precisem de coordenação.
- PWA com precache do app para carregamento offline após a primeira visita.

## Documentação

- [CI/CD com GitHub Actions e Vercel](docs/ci-cd.md): validações, secrets e proteção da branch.

- [Publicação e instalação PWA](docs/publicacao-pwa.md): Vercel, uso offline e dados locais.
- [Backup e restauração](docs/backup.md): formato ZIP, conflitos e limites.
- [Manual de uso ilustrado](docs/manual/README.md): telas reais e instruções para cada fluxo.
- [Arquitetura](docs/architecture.md): módulos e dependências.
- [Guia do banco local](docs/database-guide.md): tabelas, campos, índices, migrations, seeders e ordem de abertura.
- [Estratégia de testes](docs/testing.md): comandos, camadas e cobertura atual/próxima.
- [Modelo de dados](docs/data-model.md): tabelas, UUIDs, relações, índices e regras.
- [Decisões (ADRs)](docs/decisions.md): decisões aceitas, propostas e pendências.
- [Roadmap](docs/roadmap.md): entregas por etapa.
- [Direção visual e UX](docs/ui-ux.md): padrões visuais e escolha da paleta B.
- [Proposta de dashboard](docs/dashboard-proposal.md): indicadores, gráficos, filtros e regras de contagem.

## Estado do projeto

Estrutura local-first em evolução. A paleta B, as fontes Inter/Lora e ilustrações SVG próprias estão no app.

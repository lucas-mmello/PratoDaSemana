# Arquitetura do Prato da Semana

## Princípios

- **Local-first:** IndexedDB é a fonte primária dos dados; não há servidor remoto nem autenticação. `backend/` significa a camada de dados e regras executada localmente no navegador.
- **Fronteira clara:** telas e componentes ficam em `src/frontend`; banco, domínio, persistência e regras ficam em `src/backend`; utilitários realmente compartilhados ficam em `src/shared`.
- **Organização pragmática:** repositories, services e controllers são classes com interfaces quando ajudam a definir contratos e isolar dependências. Controllers entram quando coordenam mais de um serviço ou dados relacionados; não são obrigatórios para cada tela.
- **Models reutilizáveis:** cada entidade tem arquivo próprio em `src/backend/models`; classes de domínio herdam de `Model<TRecord>`, que oferece `touch()` e `toRecord()`. O contrato `TRecord` descreve o formato simples salvo no IndexedDB, evitando depender de instâncias de classe depois da leitura.
- **Persistência encapsulada:** telas chamam controllers ou services; services recebem contratos de repositório; implementações Dexie concentram consultas e gravações.
- **Migrations explícitas:** cada versão do esquema do IndexedDB fica em um arquivo de `src/backend/database/migrations/`; uma migration publicada não deve ser reescrita.
- **Seeders após upgrade:** a inicialização abre o banco (executando migrations) e então roda seeders idempotentes em `src/backend/database/seeders`.
- **Histórico preservado:** refeições guardam snapshots dos dados necessários para continuar compreensíveis depois que uma receita for editada ou arquivada.
- **Dados portáveis:** registros de domínio usam UUIDs para evitar colisões ao importar e mesclar backups.

Ao salvar uma receita, a tela consulta a preferência e `RecipeController` coordena o serviço de atualização dos snapshots futuros. Somente refeições com data posterior ao dia atual e status planejado podem ser atualizadas. `ShoppingGenerationService` reúne snapshots planejados, estoque e itens da lista para produzir uma prévia; itens manuais são preservados e conflitos de itens comprados ou editados exigem escolha antes da gravação.

`DatabaseBootstrap` abre o banco e executa os seeders antes de exibir as rotas. Em caso de falha, apresenta a recuperação por nova tentativa. `BackupService` lê e grava por `BackupRepository` em transações Dexie. O módulo de backup valida o ZIP e compara registros antes de mesclar. O service worker guarda os arquivos da interface para uso offline após a primeira abertura.

## Módulos previstos

- **recipes:** cadastro, busca, favoritos e arquivamento de receitas.
- **ingredients:** catálogo local e nomes normalizados.
- **meal-planning:** planejamento por data e categoria, com várias receitas por refeição.
- **pantry:** estoque local e atualização após confirmação do usuário.
- **shopping:** listas manuais, geração por período, desconto da despensa e revisão de conflitos.
- **dashboard:** resumos e análises derivados do planejamento e do histórico.
- **settings:** preferências, backup, restauração e limpeza confirmada.
- **whatsapp:** contatos locais, preparação de cardápios, formatação de listas e links Click to Chat. A área de transferência é usada pela interface de compras.

O compartilhamento prepara texto no dispositivo. Ao abrir o link `wa.me`, o navegador encaminha número e mensagem ao WhatsApp. A pessoa confirma o envio na conversa. Os contatos são armazenados na tabela de preferências e acompanham o backup ZIP. Consulte o [guia de compartilhamento](compartilhamento-whatsapp.md).

O catálogo de ingredientes fica em `/ingredientes`, acessível pelo catálogo de receitas. Ao preencher ingredientes de uma receita, sugestões do catálogo permitem salvar a referência `ingredientId`; nomes livres continuam aceitos.

## Estrutura de pastas

```text
src/
  backend/
    controllers/       # coordenação de casos de uso com mais de uma dependência
    database/          # Dexie e migrations
    models/            # Model abstrato e um arquivo por entidade/objeto de domínio
    repositories/      # contratos e adaptadores Dexie
    services/          # regras de negócio em classes injetáveis
  frontend/
    app/               # rotas e shell
    features/          # páginas e componentes de interface por funcionalidade
    styles.css
  shared/              # funções sem dependência de UI ou persistência
  main.tsx             # inicialização do React
```

Os aliases `@backend`, `@frontend` e `@shared` evitam imports relativos longos e tornam a fronteira entre camadas visível no código.

Todos os arquivos da pasta `src/backend/database/migrations/` ficam no mesmo nível e usam nomes `YYYYMMDDHHmmss_acao_tabela.ts`. Cada migration futura representa uma ação concreta em uma tabela. O comando `npm run migration:make -- nomeDaTabela descricao_da_acao` cria e registra o próximo arquivo/versionamento. Para alterar índices, declare todos os índices que a tabela deve ter depois da migration; remoção de tabela é explícita com `null`. IndexedDB não declara colunas SQL: propriedades podem ser incluídas nos registros sem alterar o schema, enquanto `.upgrade()` serve para preencher/transformar registros antigos e `schemaChanges` para tabelas e índices. Dexie aplica `.upgrade()` em transação durante a abertura; o runner valida ordem e lacunas. Os arquivos v1/v2 atuais mantêm a definição histórica de batch, mas cada ação de schema (criação/alteração por tabela) tem arquivo próprio. A transformação de dados cruzada da v2 permanece atômica.

IndexedDB/Dexie não oferece um rollback `down` seguro equivalente ao de alguns bancos SQL; além disso, abrir uma base em versão inferior à já gravada pode falhar. Se uma função de upgrade falhar, a transação de upgrade é revertida e `db.open()` falha. Por isso, migrations são forward-only: corrigir uma migration aplicada com outra migration nova. Para dados do usuário, a recuperação é feita por backup/restauração explícita. Seeders executam somente depois que `db.open()` conclui as migrations e podem rodar novamente sem duplicar dados.

## Fluxo de dependências

```mermaid
flowchart TD
  UI[Telas e componentes] --> C[Controllers quando coordenam fluxos]
  C --> S[Services]
  UI --> S
  S --> RI[Interfaces de repository]
  RI --> R[Adaptadores Dexie]
  R --> DB[IndexedDB]
  S --> B[Backup e validação ZIP]
  B --> RI
  SW[Service worker] --> CACHE[Cache da interface]
  S --> M[Models e regras de domínio]
  R --> DTO[Records simples]
```

O fluxo `UI → Service` é adequado para uma operação simples; usar controller só para acrescentar uma camada sem coordenação não traz benefício. `DexieRepository<TEntity, Key>` fornece operações CRUD comuns, enquanto cada repository concreto mantém consultas específicas do domínio.

## Execução na web

```mermaid
flowchart LR
  H[Vercel: arquivos publicados] --> B[Navegador]
  B --> A[React e serviços locais]
  A --> D[IndexedDB: registros e imagens]
  B --> W[Service worker]
  W --> C[Cache Storage: interface]
  D --> Z[Backup ZIP exportado pelo usuário]
```

O navegador mantém os dados por origem e contexto de armazenamento. A aplicação não possui sincronização remota nesta versão. O service worker permite abrir a interface em cache após a primeira visita concluída.

## Documentos relacionados

- [Diagramas UML](uml/README.md): casos de uso, classes e sequências dos fluxos principais.

- [Modelo de dados](data-model.md): entidades, campos, chaves, índices e regras.
- [Guia do banco local](database-guide.md): como criar e evoluir tabelas, campos, migrations e seeders.
- [Registro de decisões](decisions.md): escolhas aceitas, propostas e pendências.
- [Roadmap](roadmap.md): etapas de desenvolvimento.
- [Direção visual e UX](ui-ux.md): princípios de interface e paleta escolhida.
- [Publicação e armazenamento](publicacao-pwa.md): funcionamento na web, instalação, cache e limites da persistência local.

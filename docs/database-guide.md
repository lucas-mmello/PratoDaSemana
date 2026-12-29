# Banco local: tabelas, migrations e seeders

Este documento descreve como o Prato da Semana organiza e inicializa seus dados locais. O banco é IndexedDB, acessado pela biblioteca Dexie; não há servidor de banco de dados.

## Conceitos: IndexedDB e SQL

| Neste projeto | Conceito aproximado em SQL | Para que serve |
| --- | --- | --- |
| Banco IndexedDB `prato-da-semana` | Database | Contêiner local persistido pelo navegador e pela origem do app. |
| Object store, como `recipes` | Tabela | Guarda registros de um tipo. |
| Registro `{ id, name, ... }` | Linha | Objeto JavaScript salvo no object store. |
| Propriedade `name` ou `servings` | Coluna/campo | Valor do objeto; não precisa ser declarada no schema IndexedDB. |
| Índice Dexie, como `name` | Índice SQL | Permite buscar/ordenar sem percorrer todos os registros. |
| Chave primária (`id`) | Primary key | Identifica unicamente um registro. |

IndexedDB não é relacional. Não há `ALTER TABLE ADD COLUMN` para uma propriedade comum: um registro pode ganhar uma propriedade nova quando for salvo. Uma migration é necessária quando dados antigos precisam ser preenchidos/transformados, quando uma tabela é criada/removida, ou quando se adiciona/remove/altera um índice usado em consultas. Se um campo virar índice, é preciso atualizar o schema e normalmente o IndexedDB constrói o índice percorrendo os registros existentes.

## Onde cada parte vive

- [db.ts](../src/backend/database/db.ts) declara a classe Dexie, os nomes dos object stores disponíveis no TypeScript e os tipos dos registros. Os campos `EntityTable<Recipe, 'id'>` são verificação estática; não criam tabela no navegador.
- [migrations/index.ts](../src/backend/database/migrations/index.ts) importa os batches/versionamentos e registra cada versão no Dexie.
- `src/backend/database/migrations/` guarda as migrations e as definições de ações de schema. Os arquivos de ação ficam no mesmo nível, com timestamp e nome do que fazem.
- `src/backend/database/seeders/` contém dados padrão que devem existir para o app funcionar, não mudanças de schema.
- [main.tsx](../src/main.tsx) determina a ordem de inicialização da aplicação.

## Como ler o schema Dexie

Uma declaração Dexie lista a chave primária primeiro e depois os índices secundários. Exemplo:

```ts
recipes: 'id, name, favorite, updatedAt'
```

Isso significa chave primária `id`, e índices consultáveis em `name`, `favorite` e `updatedAt`. `description`, `servings`, `steps` e outros campos podem existir no objeto sem aparecer nessa lista.

Sintaxe usada com frequência:

| Sintaxe | Significado |
| --- | --- |
| `id` | Chave primária fornecida pela aplicação; neste projeto normalmente UUID string. |
| `++id` | Chave primária numérica autoincrementada pelo IndexedDB. |
| `&normalizedName` | Índice único: não aceita dois registros com o mesmo valor indexado. |
| `*normalizedAliases` | Índice multi-entry: permite procurar cada valor de um array. |
| `[date+categoryId]` | Índice composto por mais de uma propriedade. |
| `null` no lugar do schema de uma tabela | Remoção explícita da tabela naquela versão. |

Não crie índice para todo campo. Índices ocupam espaço e tornam gravações mais caras; declare apenas os que apoiam buscas, ordenações ou restrições reais. Ao alterar os índices de uma tabela, escreva a lista completa de índices desejada para essa tabela. Tabelas não mencionadas permanecem com seus índices anteriores.

## Schema atual

O schema atual é a versão Dexie 2. A declaração executável completa se forma pela versão inicial e pelas alterações da versão 2. As definições de ações estão em arquivos como:

- `20261217080002_create_recipes_table.ts`
- `20261217090002_create_recipe_images_table.ts`
- `20261217090004_update_meal_plans_indexes.ts`

`initial_schema.ts` e `add_current_schema.ts` coordenam as versões históricas. A segunda também transforma dados antigos que têm referências cruzadas; ela permanece uma transação de upgrade única, para não deixar receitas, refeições, despensa e compras em formatos incompatíveis caso ocorra falha.

## Como funciona uma migration

Uma migration representa uma mudança persistente de schema ou de dados. Os arquivos usam timestamp `YYYYMMDDHHmmss`, mas quem controla a compatibilidade do Dexie é a versão inteira sequencial: `version: 1`, `version: 2`, depois `version: 3` etc. Timestamp facilita leitura e ordenação; não substitui a versão Dexie.

Crie uma migration com:

```sh
npm run migration:make -- recipes add_search_index
```

O gerador cria um arquivo na pasta plana, calcula timestamp e próxima versão, importa a migration no registro e a adiciona à lista. Revise o arquivo antes de abrir o app. O template é deliberadamente incompleto para evitar que uma alteração de schema seja aplicada sem revisão.

### Criar uma tabela

1. Gere a migration usando o nome futuro do object store.
2. Em `schemaChanges`, declare a tabela e sua chave primária. Exemplo: `recipes: 'id, name, updatedAt'`.
3. Adicione o mesmo object store à classe `PratoDatabase` em `db.ts`, com o tipo de chave correto.
4. Crie/atualize o model e o repository que usarão os registros.
5. Se a tabela precisar de valores iniciais, crie um seeder idempotente em vez de misturar defaults à migration.

### Adicionar uma propriedade aos registros

Se somente os registros novos precisam do campo, atualize o model/serviço que grava o objeto. IndexedDB aceita propriedades extras sem mudança de schema.

Se os registros antigos também precisam receber valor, implemente no `.upgrade(transaction)` algo como `transaction.table('recipes').toCollection().modify(recipe => { recipe.newField ??= defaultValue })`. Prefira valores determinísticos e preserve valores já preenchidos. Não declare essa propriedade em `schemaChanges` a menos que ela também vá ser indexada.

### Adicionar ou alterar um índice

Declare a tabela em `schemaChanges` com a definição completa dos índices que ela deverá ter após a migration. Por exemplo, se `recipes` tinha `id, name, updatedAt` e agora precisa de `favorite`, use `id, name, favorite, updatedAt`. Índices omitidos na definição da tabela deixam de existir.

### Alterar várias tabelas

Crie arquivos separados para cada ação/tabela e versões sequenciais. Uma ação de dados que dependa de várias tabelas deve ficar numa transação coordenada única; a migration v2 é o exemplo histórico. Nunca altere uma migration já distribuída: acrescente uma versão nova.

### O que acontece na abertura

1. `db.open()` pede ao IndexedDB para abrir o banco na versão atual declarada pelo código.
2. Banco novo recebe diretamente o schema mais recente; callbacks de upgrade são para bancos existentes que precisam avançar de uma versão antiga.
3. Banco antigo executa, em ordem, os callbacks das versões que ainda não aplicou.
4. Cada callback de upgrade recebe uma transação Dexie. Se ela rejeitar/falhar, a transação aborta e a abertura do banco falha; não se deve renderizar a aplicação como se os dados estivessem prontos.
5. Depois que `db.open()` conclui, o app executa os seeders.

### Reversão e segurança dos dados

O projeto usa migrations somente `up`. Não existe uma reversão geral segura que reconstrua valores ou tabelas removidos; reduzir a versão de um banco IndexedDB já atualizado também não é um fluxo normal de recuperação. Se uma migration distribuída tiver um erro, publique uma migration posterior que repare o estado. Antes de operações destrutivas, a aplicação deverá contar com backup/exportação; não use `clear()` como substituto de rollback.

## Como funcionam os seeders

Seeder insere dados padrão necessários ao funcionamento inicial, depois que as tabelas já existem. Não cria tabela nem índice, não substitui migration e não deve sobrescrever escolhas do usuário.

- O contrato [Seeder.ts](../src/backend/database/seeders/Seeder.ts) define `run(database)`.
- [DatabaseSeeder.ts](../src/backend/database/seeders/DatabaseSeeder.ts) executa os seeders em sequência.
- `DefaultMealCategoriesSeeder` garante categorias padrão sem duplicar categoria existente por ID ou nome normalizado.
- `DefaultPreferencesSeeder` insere `plannedRecipeEditBehavior = 'ask'` somente se a pessoa ainda não tiver preferência salva.
- `DefaultIngredientCatalogSeeder` instala os lotes posteriores à versão registrada em `defaultIngredientCatalogVersion` nas preferências. Preserva cadastros existentes por ID ou nome normalizado e marca. Lotes antigos não são reaplicados, inclusive após remoções. Inserções e avanço da versão ocorrem na mesma transação. Veja [como ampliar o catálogo](../scripts/data/README.md).
- `whatsappContacts` é gravada sob demanda ao cadastrar um contato. Usa a tabela `preferences` existente, sem migration adicional ou dados pessoais no seeder.

Seeders devem ser idempotentes: rodar mais de uma vez produz o mesmo estado efetivo. Verifique existência por uma chave estável, use transação se houver várias operações que precisam ocorrer juntas e não use IDs aleatórios para valores que devem continuar sendo os mesmos em todas as inicializações.

## Ordem real de inicialização

```text
main.tsx
  └─ db.open()
       └─ Dexie aplica migrations necessárias
  └─ DatabaseSeeder.run()
       ├─ DefaultMealCategoriesSeeder
       ├─ DefaultPreferencesSeeder
       └─ DefaultIngredientCatalogSeeder
  └─ renderiza o React Router e o app
```

Se abrir o banco ou executar os seeders falhar, a tela de inicialização mostra um erro e não abre as telas que dependem dos dados.

## Checklist ao alterar o banco

- [ ] Essa mudança é realmente de schema/dados persistidos, ou basta ajustar model/serviço?
- [ ] Defini a chave primária e apenas os índices necessários?
- [ ] Atualizei `db.ts`, models, repositories e serviços junto da migration?
- [ ] Registrei a próxima versão Dexie e mantive todas as versões anteriores?
- [ ] A transformação preserva registros e é idempotente quando aplicável?
- [ ] Operações que dependem umas das outras estão na mesma transação?
- [ ] Defaults pertencem a seeder em vez de migration?
- [ ] Atualizei `data-model.md` e ADRs se a regra de dados mudou?

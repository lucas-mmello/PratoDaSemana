# Modelo de dados

Este documento descreve o esquema Dexie/IndexedDB atual e recomendações que ainda dependem de validação do produto.

O catálogo contém 371 ingredientes genéricos em dois lotes, incluindo 115 opções brasileiras e regionais. Seus IDs são UUID v5 estáveis e seus registros seguem o mesmo modelo dos ingredientes cadastrados pela pessoa. A preferência `defaultIngredientCatalogVersion` controla a aplicação incremental. Veja [ADR-025](decisions.md).

## Identificadores

`Id` é um UUID representado como string, por exemplo `c33d8e3f-1f49-4a6e-a92d-90a781b742df`. Registros criados pelo usuário usam UUID v4 por `createId()`; os IDs fixos das quatro categorias iniciais são UUID v5 para permanecer iguais em todos os dispositivos e backups. O tipo aparece como `UUID` no diagrama para distingui-lo de texto livre.

String é um tipo válido de chave do IndexedDB; ele também aceita números, datas, dados binários e arrays ([MDN: chaves do IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology)). UUID foi escolhido porque backups independentes podem conter registros com chaves numéricas repetidas. Um contador numérico funciona em um único banco, mas duas bases poderiam atribuir o mesmo número a registros diferentes ao mesclar dados.

No Dexie, `id` é a chave primária inline, fornecida pelo app; a sintaxe `++id` habilitaria uma chave numérica autoincremental ([Dexie: Version.stores](https://dexie.org/docs/Version/Version.stores%28%29)). Os outros campos listados em `stores()` são índices consultáveis. Preferências usam nomes fixos como chave, não UUID.

## Diagrama ER conceitual

Coleções embutidas aparecem como campos JSON porque são arrays dentro de um registro IndexedDB, não tabelas independentes.

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "background": "#ffffff",
    "primaryColor": "#ffffff",
    "primaryTextColor": "#26342d",
    "primaryBorderColor": "#cbd5cc",
    "textColor": "#26342d",
    "lineColor": "#758579",
    "fontFamily": "Inter, Arial, sans-serif",
    "fontSize": "15px",
    "attributeBackgroundColorOdd": "#ffffff",
    "attributeBackgroundColorEven": "#ffffff"
  },
  "er": { "theme": "base", "fill": "#ffffff", "stroke": "#cbd5cc", "fontSize": 15 }
}}%%
erDiagram
  INGREDIENT o|--o{ PANTRY_ITEM : referenciado
  INGREDIENT o|--o{ SHOPPING_ITEM : referenciado
  RECIPE ||--o| RECIPE_IMAGE : possui
  MEAL_CATEGORY ||--o{ MEAL_PLAN : categoriza
  SHOPPING_LIST ||--o{ SHOPPING_ITEM : contem

  INGREDIENT {
    UUID id PK
    string name
    string normalizedName
    string brand
    string normalizedBrand
    string aliases_JSON
    string normalizedAliases_JSON
    string category
    datetime createdAt
    datetime updatedAt
  }
  RECIPE {
    UUID id PK
    string name
    string description
    number servings
    string ingredients_JSON
    string steps_JSON
    boolean favorite
    datetime archivedAt
    datetime createdAt
    datetime updatedAt
  }
  RECIPE_IMAGE {
    UUID recipeId PK
    Blob blob
    string mimeType
    number width
    number height
    number byteSize
  }
  MEAL_PLAN {
    UUID id PK
    date localDate
    UUID categoryId FK
    string categoryNameSnapshot
    number occurrence
    string label
    string status
    string itemsWithSnapshots_JSON
    string actualItems_JSON
    datetime completedAt
    string note
  }
  MEAL_CATEGORY {
    UUID id PK
    string name
    string normalizedName
    string iconKey
    number sortOrder
    boolean isDefault
    datetime archivedAt
  }
  PANTRY_ITEM {
    UUID id PK
    UUID ingredientId FK
    string ingredientName
    string brand
    string normalizedBrand
    number quantity
    string unit
    datetime updatedAt
  }
  SHOPPING_LIST {
    UUID id PK
    string name
    string status
    datetime createdAt
    datetime updatedAt
  }
  SHOPPING_ITEM {
    UUID id PK
    UUID listId FK
    UUID ingredientId FK
    string ingredientName
    string normalizedName
    number quantity
    string unit
    string brand
    string normalizedBrand
    boolean checked
    string source
    string sourceMealPlanIds_JSON
    boolean userEdited
  }
  APP_PREFERENCE {
    string key PK
    string value_JSON
    datetime updatedAt
  }
```

## Tabelas

### `ingredients`

- **Chave:** `id` UUID.
- **Campos:** `name`, `normalizedName`, `brand?`, `normalizedBrand`, `aliases[]`, `normalizedAliases[]`, `category?`, `createdAt`, `updatedAt`.
- **Índices:** nome normalizado, marca normalizada, chave composta única `[normalizedName+normalizedBrand]`, busca multi-entry em `normalizedAliases`, categoria.
- **Regra definida:** uma entrada sem marca por nome normalizado; variantes de marcas diferentes são registros distintos. Sinônimos são aliases da entrada e marca selecionadas, não novos ingredientes.
- Se um alias apontar para mais de uma marca, a busca mostra as opções para a pessoa escolher.
- **Uso:** catálogo de seleção para receitas, despensa e compras. A referência é opcional; nome e marca copiados no item mantêm os dados legíveis se o catálogo mudar.

### `recipes`

- **Chave:** `id` UUID.
- **Campos:** nome, descrição, categoria, tempo de preparo, porções, favorito, datas, arquivamento, `ingredients[]` e `steps[]`.
- Cada ingrediente guarda referência opcional ao catálogo, nome/marca usados, quantidade opcional, código de unidade opcional, dimensão e observação. Quantidade pode faltar em itens como “sal a gosto”.
- A imagem fica em `recipeImages`, com uma imagem por receita, para que consultas de listagem não carreguem os arquivos junto de cada receita.
- **Índices atuais:** nome, favorita, arquivamento e atualização.
- **Exclusão:** arquivar remove do catálogo ativo sem apagar snapshots de refeições antigas.

### `mealCategories`

- **Chave:** `id` UUID; nome normalizado único.
- **Campos:** nome, chave de ícone Lucide, ordem, `isDefault`, datas e arquivamento.
- **Categorias iniciais:** café da manhã, almoço, lanche e jantar, inseridas pelo `DefaultMealCategoriesSeeder` após as migrations. A pessoa pode criar novas e repetir qualquer categoria no dia; categorias em uso são arquivadas, não removidas.
- Ícones personalizados são escolhidos de uma lista fechada de Lucide; não há upload de ícone.

### `mealPlans`

- **Chave:** `id` UUID.
  - **Campos:** `date` como data local `YYYY-MM-DD`, `categoryId`, snapshot `categoryName`, `occurrence`, rótulo opcional, nota, `origin` opcional (`planned` ou `unplanned`), status (`planned`, `completed`, `skipped`), `items[]`, `actualItems[]?` e `completedAt?`.
- Cada item guarda `recipeId`, nome, porções e snapshot dos ingredientes. Isso preserva o estado planejado sem criar trilha de todas as edições da receita.
- **Regra definida:** o usuário pode planejar zero ou mais categorias no dia; cada categoria pode aparecer várias vezes, com várias receitas dentro de cada ocorrência. A chave `[date+categoryId+occurrence]` evita duplicar a mesma ocorrência, sem limitar quantas refeições daquela categoria cabem no dia.
- Sem rótulo próprio, a primeira ocorrência mostra o nome da categoria e as seguintes recebem número (ex.: “Lanche 2”). A pessoa pode usar um rótulo como “Lanche da tarde”.
  - Para marcar como realizada, os itens reais podem começar como cópia dos planejados e ser editados. Refeições fora do plano são registros concluídos com `origin: 'unplanned'`, `items: []` e `actualItems` preenchido; registros antigos sem `origin` são considerados planejados.
- **Índices:** data, categoria, status e combinação única data/categoria/ocorrência.

### `pantryItems`

- **Chave:** `id` UUID.
- **Campos:** referência opcional ao catálogo, nome normalizado, quantidade, código de unidade e atualização.
- **Índices atuais:** `normalizedName` e combinação de nome/marca/unidade.
- **Regra:** gerar lista não altera o estoque. A baixa só acontece depois de confirmação explícita.
- **Regra definida:** consolidar quantidade por ingrediente, marca e unidade compatível. Não haverá controle de lotes/validade nesta versão.

### `recipeImages`

- **Chave:** `recipeId` UUID, um registro por receita.
- **Campos:** `blob`, MIME, largura, altura, bytes e data de atualização.
- A imagem será reduzida no dispositivo antes de salvar e carregada sob demanda.

### `shoppingLists`

- **Chave:** `id` UUID.
- **Campos:** nome, estado (`active`/`archived`), datas e arquivamento opcional.
- **Regra definida:** o usuário pode manter várias listas independentes.

### `shoppingItems`

- **Chave:** `id` UUID.
- Cada item pertence a uma `shoppingList` por `listId`.
- **Campos:** referência e nome do ingrediente, quantidade/unidade opcionais, categoria, `checked`, origem (`manual` ou `planner`), refeições de origem, `generationKey` opcional para reconciliação, `userEdited` e atualização.
- **Índices atuais:** lista, ingrediente normalizado, estado de compra, origem e combinação lista/estado.
- **Regra aceita:** ao mudar o planejamento, recalcular preservando itens comprados/editados e avisando conflitos.

### `preferences`

- **Chave:** nome fixo de configuração `key`, não UUID.
- **Preferência inicial:** `plannedRecipeEditBehavior: 'ask'`, definida em `defaultPreferences.ts`.
- **Opções propostas:** perguntar (`ask`), atualizar planejamentos futuros automaticamente (`update-future`) ou preservar snapshots existentes (`keep-snapshot`).
- **Contatos:** `whatsappContacts` armazena uma lista de objetos com `id`, `name`, `countryCode`, `areaCode` e `number`. O serviço valida os dados e os inclui no backup pela tabela `preferences`.
- **Campos:** valor local validado por preferência e data de atualização.
- Preferências só serão adicionadas quando uma regra de personalização estiver definida; não guardar configurações arbitrárias sem schema.

## Unidades e consolidação

Unidades terão códigos estáveis descritos em catálogo estático no código, sem tabela no banco nesta versão. O padrão inicial será métrico (`g`, `kg`, `ml`, `l`, `un`); não haverá preferência editável de unidades na primeira versão. Converteremos apenas equivalências seguras na mesma dimensão, como `kg`/`g` e `l`/`ml`. Não converteremos massa em volume sem densidade conhecida do ingrediente. Xícaras e colheres serão aceitas, mas permanecerão separadas de `ml` e entre si até existir uma regra explícita validada.

Ingredientes repetidos serão comparados por `ingredientId`; itens sem referência usam nome normalizado. Quantidades só serão somadas quando as unidades forem convertíveis.

## Imagens e backup

O cadastro aceita JPEG/JPG, PNG e WebP com até 10 MiB de entrada. No dispositivo, a imagem é redimensionada (lado maior de até 1200 px) e convertida para WebP antes de ser salva como `Blob` em `recipeImages`, reduzindo espaço e mantendo transparência. O tamanho final tem limite de 300 KiB. A compressão tenta combinações graduais de qualidade e dimensão; se não alcançar o limite, mostra erro e mantém a imagem anterior sem alterá-la. O original não é mantido no banco; o backup ZIP conterá o WebP otimizado junto dos dados JSON. A biblioteca ZIP será escolhida na implementação do backup. A imagem não é obrigatória para usar receita; configurações poderão mostrar o espaço ocupado.

O limite se baseia em referências práticas para fotos de receitas: 1200 px e 200–300 KB em um guia de fotografia culinária, e 1200×800 px com compressão perto de qualidade 80 e arquivo abaixo de 1 MB em outro. Um produto de receitas aceita originais até 10 MB. São orientações de produtos diferentes, não um padrão universal. Para este app local, 300 KiB é o limite inicial; a conversão usa ajustes graduais e pode pedir uma foto menor se não conseguir respeitá-lo sem comprometer demais a qualidade. [Food Blogger Pro: checklist de tamanho](https://www.foodbloggerpro.com/downloads/food-blogger-pro-image-size-checklist.pdf), [Recipe Kit: guia de tamanho e upload](https://help.getrecipekit.com/article/849-recipe-kit-image-size-guide).

WebP é adequado porque os navegadores atuais amplamente o suportam, oferece compressão com ou sem perdas e mantém transparência. A conversão usa `canvas.toBlob()` e verifica o MIME produzido; alguns navegadores podem retornar PNG quando não suportam o formato solicitado, então o app não grava esse blob como se fosse WebP. [MDN: guia de formatos](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types), [MDN: `toBlob()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob), [web.dev: desempenho de imagens](https://web.dev/learn/performance/image-performance).

## Regra de consolidação da despensa

Exemplo: você tem 500 g de arroz e depois cadastra mais 300 g. O app mostra um saldo único de 800 g. Guardar duas entradas de 500 g e 300 g só seria necessário para controlar validade, localização ou embalagem, recursos fora do escopo atual. Marcas diferentes e unidades não conversíveis ficam separadas.

## Índices físicos

O registro executável fica em [migrations/index.ts](../src/backend/database/migrations/index.ts) e as ações de schema ficam em arquivos planos em `migrations/`, um por tabela/ação. A versão atual é 2. A migration v1→v2 converte refeições para referências de categoria e ocorrência, preserva fotos como blobs separados, adiciona snapshots de marca/aliases e reconcilia referências quando encontra ingredientes duplicados sem marca. Como envolve referências cruzadas, a transformação de dados continua no mesmo upgrade atômico. As categorias padrão e preferências são semeadas depois que o banco conclui o upgrade. Alterações futuras incrementam a versão Dexie e declaram apenas a tabela afetada em `schemaChanges`; ao alterar índices, informam o conjunto completo desejado para aquela tabela.

O planejamento semanal salva uma ocorrência por refeição e categoria, com `occurrence` permitindo repetir a mesma categoria no dia. Uma ocorrência guarda vários `items` planejados, cada um com receita, porções e snapshot de ingredientes. Ao marcar como realizada, esses itens são copiados para `actualItems`; a pessoa pode ajustar porções consumidas e quantidades de cada ingrediente, sem alterar o snapshot planejado. Refeições sem planejamento entram diretamente como concluídas no histórico, podem referenciar uma receita cadastrada ou receber um nome livre. O dashboard soma essas refeições no total realizado e as mostra em série própria, sem incluí-las no cálculo de aderência ao planejamento.

# Diagramas de classes

Os diagramas mostram uma seleção das classes e tipos relevantes. Os campos e métodos foram reduzidos para facilitar a leitura. Consulte `src/backend/models` e os serviços para as assinaturas completas.

## Modelos e objetos incorporados

```mermaid
classDiagram
  class Model {
    <<abstract>>
    +touch(at) Model
    +toRecord() TRecord
  }
  class RecipeModel {
    +id: Id
    +name: string
    +servings: number
    +favorite: boolean
  }
  class MealPlanModel {
    +id: Id
    +date: string
    +categoryId: Id
    +occurrence: number
    +status: string
  }
  class RecipeImageModel {
    +recipeId: Id
    +blob: Blob
  }
  class IngredientModel {
    +id: Id
    +name: string
  }
  class MealCategoryModel {
    +id: Id
    +name: string
  }
  class PantryItemModel {
    +id: Id
    +quantity: number
    +unit: string
  }
  class ShoppingListModel {
    +id: Id
    +name: string
  }
  class ShoppingItemModel {
    +id: Id
    +listId: Id
    +checked: boolean
  }
  class AppPreferenceModel {
    +key: string
    +value: unknown
  }
  class RecipeIngredient {
    <<interface>>
    +ingredientName: string
  }
  class RecipeStep {
    <<interface>>
    +order: number
    +instruction: string
  }
  class PlannedRecipe {
    <<interface>>
    +recipeId: Id
    +servings: number
  }
  class RealizedRecipe {
    <<interface>>
    +recipeId: Id
    +servings: number
  }
  Model <|-- RecipeModel
  Model <|-- MealPlanModel
  Model <|-- RecipeImageModel
  Model <|-- IngredientModel
  Model <|-- MealCategoryModel
  Model <|-- PantryItemModel
  Model <|-- ShoppingListModel
  Model <|-- ShoppingItemModel
  Model <|-- AppPreferenceModel
  RecipeModel *-- "0..*" RecipeIngredient : ingredients
  RecipeModel *-- "0..*" RecipeStep : steps
  MealPlanModel *-- "0..*" PlannedRecipe : items
  MealPlanModel *-- "0..*" RealizedRecipe : actualItems
  PlannedRecipe *-- "0..*" RecipeIngredient : ingredientSnapshot
  RealizedRecipe *-- "0..*" RecipeIngredient : ingredientSnapshot
  RecipeImageModel --> RecipeModel : recipeId
  ShoppingItemModel --> ShoppingListModel : listId
  MealPlanModel --> MealCategoryModel : categoryId
```

`Model` é genérico sobre o registro. As classes concretas fornecem o tipo de registro correspondente. As setas com IDs representam referências lógicas no IndexedDB. Os objetos incorporados são arrays nos registros, sem tabelas próprias.

## Exemplo de colaboração na edição de receitas

```mermaid
classDiagram
  class RecipeController {
    +loadEditor(id)
    +saveWithFutureChoice(draft, image, updateFuture)
  }
  class RecipeService {
    +save(draft, image)
    +findById(id)
  }
  class PlannedRecipeUpdateService {
    +futurePlans(recipeId, today)
    +updateFuture(recipe, today)
  }
  class RecipeRepositoryContract {
    <<interface>>
    +findById(id)
    +saveWithImage(recipe, image)
  }
  class DexieRecipeRepository {
    +saveWithImage(recipe, image)
  }
  class MealPlanRepositoryContract {
    <<interface>>
    +listRange(start, end)
    +save(plan)
  }
  RecipeController --> RecipeService
  RecipeController --> PlannedRecipeUpdateService
  RecipeService --> RecipeRepositoryContract
  DexieRecipeRepository ..|> RecipeRepositoryContract
  PlannedRecipeUpdateService --> MealPlanRepositoryContract
```

O repositório Dexie grava receita e imagem na mesma transação. A atualização dos planos futuros ocorre depois da gravação da receita.

## Compartilhamento

```mermaid
classDiagram
  class WhatsAppContactService {
    +list()
    +save(draft)
    +remove(id)
  }
  class PreferenceRepositoryContract {
    <<interface>>
    +get(key)
    +save(preference)
  }
  class DexiePreferenceRepository
  class MealMenuMessageService {
    +prepare(start, end, includeRecipes)
  }
  class MealPlanService {
    +listRange(start, end)
  }
  class RecipeService {
    +findById(id)
  }
  WhatsAppContactService --> PreferenceRepositoryContract
  DexiePreferenceRepository ..|> PreferenceRepositoryContract
  MealMenuMessageService --> MealPlanService
  MealMenuMessageService --> RecipeService
```

`formatShoppingList` transforma os itens em texto na interface de compras. O link `wa.me` é construído com `whatsAppUrl` a partir do contato e do texto revisado.

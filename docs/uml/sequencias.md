# Diagramas de sequência

Os fluxos abaixo resumem interações observáveis no código. As mensagens de interface foram abreviadas.

## Salvar receita e atualizar planos futuros

```mermaid
sequenceDiagram
  actor U as Pessoa usuária
  participant UI as Formulário
  participant C as RecipeController
  participant S as RecipeService
  participant R as DexieRecipeRepository
  participant P as PlannedRecipeUpdateService
  participant M as MealPlanRepository
  U->>UI: Salvar receita editada
  UI->>C: futurePlanDates(id)
  C->>P: futurePlans(id, hoje)
  P->>M: listRange(hoje, limite)
  M-->>P: Planos
  P-->>C: Planos futuros filtrados
  C-->>UI: Datas
  opt Há planos futuros e a preferência pede escolha
      UI-->>U: Perguntar sobre atualização
      U->>UI: Escolher opção
  end
  UI->>C: saveWithFutureChoice(draft, image, escolha)
  C->>S: save(draft, image)
  S->>R: saveWithImage(receita, imagem)
  R-->>S: Receita e imagem gravadas
  S-->>C: Receita
  opt Atualizar planos futuros
    C->>P: updateFuture(receita, hoje)
    P->>M: Consultar planos futuros e salvar snapshots
    M-->>P: Concluído
    P-->>C: Quantidade atualizada
  end
  C-->>UI: Receita salva
```

Planos passados e refeições concluídas preservam seus snapshots. A preferência também pode atualizar automaticamente ou manter o planejamento.

## Gerar lista a partir do planejamento

```mermaid
sequenceDiagram
  actor U as Pessoa usuária
  participant UI as Tela de compras
  participant G as ShoppingGenerationService
  participant S as ShoppingRepository
  participant M as MealPlanRepository
  participant P as PantryRepository
  U->>UI: Escolher lista e período
  UI->>G: preview(lista, início, fim)
  G->>S: Consultar lista e itens
  G->>M: listRange(início, fim)
  G->>P: list()
  G-->>UI: Necessidades e conflitos
  UI-->>U: Mostrar prévia
  U->>UI: Confirmar escolhas
  UI->>G: apply(lista, início, fim, escolhas)
  G->>G: Recalcular prévia e validar escolhas
  G->>S: Atualizar itens gerados
  G-->>UI: Concluído
```

A geração desconta quantidades compatíveis da despensa e preserva itens manuais. Conflitos com itens gerados já alterados ou comprados exigem escolha.

## Restaurar backup ZIP

```mermaid
sequenceDiagram
  actor U as Pessoa usuária
  participant UI as Configurações
  participant B as BackupService
  participant R as DexieBackupRepository
  U->>UI: Selecionar ZIP
  UI->>B: review(arquivo)
  B->>B: Validar arquivo e conteúdo
  B->>R: read()
  R-->>B: Dados locais
  B-->>UI: Prévia e conflitos
  UI-->>U: Mostrar versões e opções
  U->>UI: Confirmar restauração
  UI->>B: restore(tabelas, modo, escolhas)
  B->>B: Validar escolhas e unicidade
  B->>R: write(dados, substituir)
  R-->>B: Transação concluída
  B-->>UI: Concluído
```

Na mesclagem, o serviço confere os conflitos novamente antes de gravar. A substituição exige confirmação escrita na interface.

## Compartilhar cardápio ou lista

```mermaid
sequenceDiagram
  actor U as Pessoa usuária
  participant UI as Tela de compartilhamento
  participant C as WhatsAppContactService
  participant R as Preferências locais
  participant M as MealMenuMessageService
  participant W as WhatsApp
  UI->>C: list()
  C->>R: get(whatsappContacts)
  R-->>C: Preferência local
  C-->>UI: Contatos locais
  alt Cardápio
    U->>UI: Escolher período e opções
    UI->>M: prepare(início, fim, incluir receitas)
    M-->>UI: Texto do cardápio
  else Lista de compras
    UI->>UI: formatShoppingList(itens)
    opt Copiar lista
      U->>UI: Copiar texto
      UI->>UI: Clipboard API ou seleção manual
    end
  end
  U->>UI: Revisar texto e escolher contato
  U->>UI: Abrir no WhatsApp
  UI->>W: Abrir link wa.me com número e texto
  U->>W: Confirmar envio
```

O texto da lista pode incluir itens comprados por escolha da pessoa. O WhatsApp recebe número e texto quando o link é aberto.

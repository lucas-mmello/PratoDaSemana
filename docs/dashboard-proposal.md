# Proposta de dashboard

**Escopo aprovado pelo usuário para orientar a primeira implementação.** O dashboard deve responder rapidamente: **o que planejei, o que aconteceu e como isso mudou no período?**

## Filtros

- Período: esta semana, últimos 7 dias, este mês, últimos 30 dias, últimos 3 meses e intervalo personalizado.
- Navegação anterior/próximo período; padrão inicial: semana atual.
- Comparação opcional com o período imediatamente anterior, usando o mesmo número de dias.
- Os cartões e gráficos respeitam o mesmo período selecionado. Datas usam o calendário local.

## Primeira faixa de cartões

1. **Refeições planejadas** — quantidade de refeições planejadas no período.
2. **Realizadas** — quantidade marcada como realizada; exibir também `realizadas / planejadas`.
3. **Aderência ao planejamento** — realizadas ÷ planejadas. Refeições puladas aparecem separadas e não contam como realizadas.
4. **Porções registradas** — soma das porções nos itens realizados, se disponíveis; caso contrário, mostrar um estado “sem dados de porções” em vez de zero.

Cada cartão pode mostrar a variação frente ao período anterior, com rótulo explícito (por exemplo, “+3 vs. período anterior”). A cor não deve ser a única forma de indicar aumento ou queda.

## Gráficos sugeridos

### 1. Planejadas x realizadas — barras por dia/semana

Gráfico principal. Duas séries mostram quantas refeições foram planejadas e quantas foram concluídas. Para períodos curtos, agrupar por dia; para períodos longos, por semana. Refeições fora do planejamento podem ser mostradas em terceira série discreta.

### 2. Situação das refeições — barra empilhada ou resumo

Distribuição de realizadas, pendentes e puladas. É mais legível que um gráfico de pizza e mostra claramente o que ainda não foi confirmado.

### 3. Refeições por categoria — barras horizontais

Quantidade realizada por categoria (incluindo categorias personalizadas), com seleção entre “planejadas” e “realizadas”. Usar barras horizontais para rótulos longos.

### 4. Receitas mais preparadas — lista ranqueada

Top 5 receitas realizadas no período, com contagem e porções registradas. Uma lista com barras pequenas tende a ser mais útil e acessível do que outro gráfico de rosca.

### 5. Ingredientes consumidos — opcional/futuro

Mostrar somente ingredientes cujas quantidades foram realmente informadas nos itens realizados. Somar apenas unidades compatíveis; manter unidades incompatíveis separadas. Não inferir consumo como “planejado = consumido”. Pode começar como tabela ordenável e filtro por ingrediente/unidade.

## Conteúdo contextual do dashboard

- **Hoje:** próximas refeições, status de realização e ação rápida para marcar como realizada ou pulada.
- **Próximas refeições:** próximos dias, com categoria, receitas e porções planejadas.
- **Compras pendentes:** contagem por lista ativa e atalho para a lista.
- **Sem planejamento no período:** estado vazio com ação para planejar, sem apresentar gráficos vazios como se fossem zeros reais.

## Layout e interação

- Cabeçalho com título, intervalo selecionado e controles de período.
- Linha de 3–4 cards no desktop; no celular, cards em grade de duas colunas ou lista compacta.
- Um gráfico principal largo; gráficos secundários em cartões lado a lado no desktop e empilhados no celular.
- Detalhes ao tocar/clicar em um ponto ou barra: abrir a lista de refeições correspondente.
- Legendas, rótulos textuais e tabelas acessíveis; cores da paleta B, com contraste e padrões além da cor.
- Permitir ocultar ou recolher cartões e gráficos menos relevantes em telas pequenas. Manter o dashboard inicial curto e deixar análises detalhadas em seção própria.

## Definições de contagem

- Uma refeição é uma ocorrência de categoria em uma data; várias receitas dentro dela continuam contando como uma refeição.
- Refeições marcadas como `skipped` não contam como realizadas.
- Refeição registrada fora do planejamento conta como realizada, mas fica identificada separadamente na comparação.
- Porções são a soma dos valores registrados nos itens realizados; não equivalem automaticamente a pessoas alimentadas.
- Consumo de ingredientes só é quantificável quando o realizado tiver ingredientes/quantidades ajustados e unidades compatíveis.

## Proposta para primeira entrega

Implementar filtros de período, cartões de planejadas/realizadas/aderência/porções, gráfico de barras planejadas x realizadas e ranking por categoria/receita. Adicionar consumo de ingredientes depois que o fluxo de registro do realizado permitir editar quantidades consumidas de forma clara.

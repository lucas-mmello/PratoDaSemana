# Diagramas UML

Os diagramas apresentam o comportamento e as relações principais do Prato da Semana. São visões selecionadas da implementação atual.

## Casos de uso

![Casos de uso do Prato da Semana](casos-de-uso.svg)

A pessoa usuária interage com os recursos locais. O limite do sistema agrupa os casos de uso. A [fonte PlantUML](casos-de-uso.puml) permite editar e gerar a imagem novamente.

## Classes

[Diagramas de classes](classes.md) mostram herança de `Model`, objetos incorporados, referências e colaboração entre controller, serviços e repositórios, incluindo o compartilhamento.

## Sequências

[Diagramas de sequência](sequencias.md) mostram a edição de receita com atualização de planos, a geração de compras, a restauração de backup e o compartilhamento.

Os diagramas de classes e sequência usam Mermaid e aparecem no GitHub. Ao alterar um fluxo, atualize o diagrama correspondente junto do código. Para regenerar a imagem de casos de uso com PlantUML, execute `plantuml -tsvg docs/uml/casos-de-uso.puml` e revise o resultado antes de substituir o SVG.

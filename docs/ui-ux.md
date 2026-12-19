# Direção visual e experiência

## Objetivo

Interface mobile-first com sensação de app pessoal de cozinha: acolhedora, simples e legível, sem aparência de painel administrativo.

## Propostas de paleta

![Comparação visual das paletas](palette-proposals.svg)

### A — Colheita calma

- Fundo `#F7F5ED`, superfície `#FFFFFF`.
- Verde principal `#355B45`, texto `#26342D`.
- Acento terracota `#D08B5C`, superfície verde suave `#E7EEE7`.
- Sensação: natural, acolhedora e próxima da interface já criada.

### B — Horta fresca · escolhida

- Fundo `#F6F8F3`, superfície `#FFFFFF`.
- Verde azulado `#3E7362`, texto `#24372E`.
- Acento dourado `#E2A64A`, superfície verde `#DFECE1`.
- Sensação: fresca, leve e um pouco mais viva.

### C — Forno e barro

- Fundo `#FBF4EC`, superfície `#FFFFFF`.
- Terracota `#8B4E3C`, texto `#352D28`.
- Acento âmbar `#D99A58`, superfície areia `#F0E1D3`.
- Sensação: artesanal e quente.

**Escolha atual:** B — Horta fresca. Usar o verde azulado em ações e o dourado em detalhes, manter texto de alto contraste e evitar texto pequeno sobre fotos.

## Tipografia

- **Escolha aplicada:** **Inter** para interface e **Lora** para títulos editoriais.
- Arquivos WOFF2 latinos estão empacotados no app e incluídos no cache offline; não há fonte em CDN.
- Hierarquia de leitura: corpo e rótulos próximos de 15–16 px, textos auxiliares geralmente em 14 px e títulos com Lora. Rótulos de gráficos e navegação compacta podem usar 12–13 px.
- Ações principais usam altura mínima de 44 px. Mantenha espaço entre explicações e botões e verifique a leitura em larguras pequenas.

## Ícones

- Usar Lucide React com estilo linear consistente, traço perto de 1.8 px.
- Ícones de navegação com 20–22 px; ações e detalhes com 16–18 px.
- Preferir nomes reconhecíveis como calendário, panela, lista, cesta, despensa e estrela.
- Categorias de refeição usam uma lista pequena de ícones Lucide selecionáveis.
- Evitar misturar emoji, ícones preenchidos e ícones lineares no mesmo conjunto.

## Ilustrações e imagens

- Ilustrações vetoriais SVG próprias estão em `public/illustrations/`: calendário da semana, caderno de receitas, cesta de compras e potes da despensa.
- Usar ilustração em estados vazios e boas-vindas, sem decorar cada cartão.
- Fotos de comida serão opcionais, escolhidas pelo usuário. O app reduzirá e converterá localmente a WebP antes de salvar.
- Cards sem foto usam ilustrações próprias locais em SVG, com quatro variações de pratos e sem dependência de rede.
- Estados de carregamento usarão skeletons com shimmer discreto; componentes reutilizáveis estão em `src/frontend/features/shared/components/LoadingSkeletons.tsx`.
- Evitar fotografias remotas como dependência da interface. O dashboard funciona sem nenhuma imagem cadastrada.

## Estado atual e padrões

- O dashboard, os metadados PWA e os ícones usam agora a paleta B; revisar contraste visual em telas reais durante o acabamento.
- Navegação inferior em telas estreitas e lateral no desktop.
- Confirmar contraste, foco, alvos de toque, formulários curtos e estados vazios em cada etapa.
- Indicador de conexão apenas quando orientar uma ação; os dados permanecem locais offline.
- Configurações incrementais: iniciar com “perguntar” para mudanças de receitas planejadas e incluir novas preferências conforme os fluxos forem feitos.

## Acessibilidade e telas estreitas

O app oferece um link para pular ao conteúdo, foco visível e navegação por teclado no diálogo de atualização de receitas. O diálogo fecha com Escape e devolve o foco ao controle anterior. A interface respeita a preferência de movimento reduzido. Entre 701 e 1000 px, a navegação lateral usa ícones com nomes acessíveis. No celular, a barra inferior considera a área segura do dispositivo.

Após `npm run build`, execute `npm run layout:verificar` para medir as rotas em 320, 375, 768, 1024 e 1440 px no Chrome. O comando verifica rolagem horizontal e a conversão de uma imagem PNG de teste para WebP em uma tela móvel simulada. A verificação visual e a instalação em aparelhos reais continuam importantes.

## Dashboard

A proposta inicial de cartões, indicadores, gráficos e filtros está em [dashboard-proposal.md](dashboard-proposal.md). O dashboard deve privilegiar a comparação entre planejado e realizado; só exibir métricas de consumo de ingredientes quando houver quantidades efetivamente registradas, sem estimar valores ausentes.

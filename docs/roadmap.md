# Roadmap

## Etapa 1 — Fundação (em andamento)

- [x] React, TypeScript, Vite e build de produção.
- [x] Navegação mobile-first e dashboard inicial.
- [x] Dexie/IndexedDB com schema v2 e migração de dados v1→v2.
- [x] Modelos de domínio e gerador de UUID.
- [x] README, arquitetura, modelo de dados, decisões e UX.
- [x] Validar regras de realização das refeições, listas múltiplas e consolidação da despensa.
- [x] Escolher paleta B para a interface.
- [x] Empacotar fontes locais Inter/Lora para uso offline.
- [x] Criar primeiras ilustrações SVG próprias e conectá-las às áreas vazias.
- [x] Criar serviço inicial para categorias personalizadas, aliases de ingredientes e ocorrências repetidas.
- [x] Separar `frontend/`, `backend/` e `shared/` com aliases de importação.
- [x] Criar models em arquivos individuais, classe abstrata `Model` e contratos/adaptadores base para repositories.
- [x] Converter serviços e repositories para classes; introduzir controller no fluxo de receitas.
- [x] Separar migrations por arquivo com timestamp e versão Dexie sequencial.
- [x] Criar comando `migration:make` e manter ações de schema separadas por operação/tabela na pasta plana de migrations.
- [x] Executar seeders idempotentes depois das migrations na inicialização.
- [x] Exibir erros de abertura do banco, espera e nova tentativa sem apagar dados.

## Etapa 2 — Ingredientes e receitas

- [x] Serviço inicial para identidade ingrediente/marca, aliases e busca normalizada.
- [x] Tela própria do catálogo de ingredientes, cadastro de marcas/sinônimos e associação de ingredientes cadastrados à receita.
- [x] Catálogo de receitas com busca, filtro de favoritas, cards, arquivamento e placeholders visuais sem foto.
- [x] Criar e editar receitas com imagem opcional, ingredientes, quantidades, porções, tempo e etapas.
- [x] Etapas de preparo e ingredientes “a gosto” com quantidade opcional.
- [x] Serviço de otimização local para JPG/PNG/WebP, com limite de entrada e saída de 300 KiB.
- [x] Componente reutilizável de seleção, prévia e remoção de imagem.
- [x] Skeletons reutilizáveis para dashboard, páginas, cards de receita e itens de lista.
- [x] Usar ilustrações SVG próprias nos cards de receita sem foto, conforme aprovado.
- [x] Integrar o campo de imagem ao formulário de receita.
- [ ] Testar o processamento de imagem em celulares reais.

## Etapa 3 — Planejamento e histórico

- [x] Navegação semanal e refeições por data/categoria.
- [x] Associar várias receitas por refeição.
- [x] Marcar uma refeição planejada como realizada (snapshot planejado inicial) ou pulada.
- [x] Ajustar porções e ingredientes realmente consumidos após marcar como realizada.
- [x] Registrar refeição realizada fora do planejamento.
- [x] Tratar alterações de receitas já planejadas conforme a preferência, com escolha para refeições futuras.

## Etapa 4 — Despensa e compras

- [x] Cadastro, consolidação e remoção de ingredientes na despensa.
- [x] Múltiplas listas manuais, inclusão/remoção de itens, marcação de comprado e arquivamento.
- [x] Conversões seguras e consolidação de ingredientes compatíveis na camada de serviço da despensa.
- [x] Geração pelo planejamento com desconto da despensa e revisão de conflitos de itens comprados/editados.

## Etapa 5 — Dashboard e configurações

- [x] Cards com planejadas, realizadas, aderência e porções registradas.
- [x] Gráfico planejadas x realizadas, situação, categorias e receitas mais preparadas.
- [x] Filtros de período e comparação com período anterior.
- [x] Atalhos de hoje, próximas refeições e compras pendentes.
- [x] Definir escopo inicial do dashboard: cards, gráficos, ranking e filtros de período.
- [x] Implementar dashboard que compare planejado e realizado por períodos, com gráficos e métricas.
- [x] Exportação/importação ZIP com JSON versionado, imagens e revisão de conflitos.
- [x] Confirmar alterações de preferência antes de salvar.
- [x] Mostrar estimativa de armazenamento e oferecer solicitação de persistência do navegador.
- [x] Limpeza local protegida por confirmação.
- [x] Preparar cardápio para WhatsApp com contatos locais, prévia editável e receitas opcionais.
- [x] Compartilhar listas de compras com contatos e copiar o texto, com inclusão opcional de itens comprados.

## Etapa 6 — PWA e acabamento

- [x] Validar atualização do service worker no Chrome local com dados preservados.
- [ ] Validar instalação em Android e iOS em aparelhos reais.
- [x] Verificação automatizada de cache e rota offline no Chrome local.
- [x] Ajustar foco, navegação por teclado, leitura, movimento reduzido e layouts responsivos. Verificar largura das rotas no Chrome.
- [x] Atualizar diagramas e ADRs conforme a implementação real.

## Catálogo inicial e navegação

- [x] Ampliar o catálogo com 115 ingredientes brasileiros e aplicar o lote incrementalmente.

- [x] Instalar catálogo local de 256 ingredientes genéricos sem duplicar cadastros existentes.
- [x] Criar receita diretamente de uma refeição planejada e retornar à semana.
- [x] Ajustar o botão do painel para exibir o texto completo em telas pequenas.

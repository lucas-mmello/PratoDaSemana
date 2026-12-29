# Registro de decisões

## Decisões aceitas pelo usuário

### ADR-001 — Aplicação local-first

- **Decisão:** React + TypeScript + Vite; sem backend, autenticação ou APIs externas na primeira versão.
- **Efeito:** dados ficam no dispositivo; backup e restauração são essenciais.

### ADR-002 — Persistência local

- **Decisão:** Dexie sobre IndexedDB como banco primário.
- **Efeito:** dados estruturados locais e schema versionado.

### ADR-003 — Organização pragmática

- **Decisão:** módulos por funcionalidade com models, repositories, services, controllers leves e migrations, sem Clean Architecture rígida.
- **Refinamento aprovado:** separar `frontend/` de `backend/`; guardar cada model em um arquivo próprio; usar uma classe abstrata `Model` e interfaces de repository com implementações Dexie reutilizáveis.
- **Efeito:** regras não ficam misturadas às telas nem ao acesso Dexie; controllers aparecem quando coordenam fluxos, sem obrigar uma camada por tela ou função.

### ADR-004 — Várias receitas por refeição

- **Decisão:** cada refeição pode agrupar várias receitas.
- **Efeito:** lista de compras agrega ingredientes dos componentes planejados.

### ADR-005 — Histórico e análise real

- **Decisão:** manter histórico de refeições e analisar tanto o planejado quanto o realizado; permitir marcar uma refeição como realizada.
- **Efeito:** salvar snapshots do planejado e do realizado para comparar frequência e aderência sem depender da versão atual da receita.

### ADR-006 — Catálogo com marca opcional

- **Decisão:** catálogo de ingredientes com quantidade opcional (“a gosto”). Mesmo nome com marcas diferentes é produto distinto; sinônimos são aliases vinculados ao ingrediente e marca escolhidos.
- **Efeito:** identidade lógica é nome normalizado + marca normalizada; marca vazia representa a opção genérica. Se um sinônimo encontrar variantes de várias marcas, a busca oferece as opções.

### ADR-007 — Atualização da lista

- **Decisão:** quando o planejamento mudar, recalcular preservando itens comprados/editados e avisando conflitos.
- **Efeito:** itens registram origem e edição manual.

### ADR-008 — Múltiplas listas de compras

- **Decisão:** a pessoa pode manter várias listas independentes.
- **Efeito:** lista passa a ser entidade própria; cada item pertence a uma lista.

### ADR-009 — Importação e conflitos

- **Decisão:** a cada importação, perguntar se substitui ou mescla; em conflitos de mesclagem, mostrar uma comparação visual e deixar a pessoa escolher.
- **Efeito:** importação valida tudo antes de gravar e não sobrescreve conflito silenciosamente.

### ADR-010 — Planejamento parcial

- **Decisão:** não obrigar a preencher todas as categorias ou dias; ao planejar, a pessoa escolhe quais categorias quer incluir.
- **Decisão complementar:** permitir categorias próprias e repetir a mesma categoria quantas vezes quiser no dia; cada ocorrência pode conter várias receitas.
- **Efeito:** categorias ficam em tabela editável; cada refeição salva a ocorrência e o nome da categoria daquele momento.
- **Apresentação:** a primeira ocorrência mostra o nome da categoria; as seguintes recebem sufixo numérico (ex.: “Lanche 2”), com opção de rótulo personalizado como “Lanche da tarde”.
- **Ícones:** categoria personalizada escolhe de um conjunto fixo Lucide; não aceita upload.

### ADR-011 — Estoque consolidado

- **Decisão:** consolidar quantidades do mesmo ingrediente e marca quando as unidades forem compatíveis.
- **Motivo:** o escopo atual não controla validade, lote ou localização; um saldo único simplifica a comparação com as compras.
- **Efeito:** unidades incompatíveis e marcas diferentes permanecem separadas. Lotes poderão ser reconsiderados se controle de validade for adicionado.

### ADR-012 — Configurações incrementais

- **Decisão:** padrões de configuração começam em “perguntar”; novas opções serão avaliadas conforme os fluxos forem feitos.
- **Efeito:** a preferência inicial para editar receita já planejada será perguntar; poderá ser trocada numa tela de configurações.

## Escolha visual confirmada

- **Paleta B — Horta fresca:** verde azulado, dourado e superfícies claras. Aplicada ao dashboard, aos metadados PWA e aos ícones.
- **Tipografia:** Inter para a interface e Lora para títulos; arquivos locais empacotados no app.
- **Ilustrações:** SVGs próprios e locais para planejamento, receitas, compras e despensa.

## Propostas técnicas para a primeira versão

### ADR-013 — UUIDs como chaves de domínio

- **Contexto:** backups independentes podem conter registros com IDs numéricos iguais.
- **Proposta:** UUID v4 em string para receitas, ingredientes, refeições, imagens, listas e itens; preferências usam chaves fixas.
- **Efeito:** IDs são mais longos, mas reduzem colisões na mesclagem.
- **Estado:** aplicado no modelo inicial; revisar antes do primeiro lançamento.

### ADR-014 — Snapshots de planejamento e realização

- **Contexto:** análise precisa refletir o que foi planejado e o que aconteceu, mesmo após alterações de receitas.
- **Proposta:** ao marcar como realizada, copiar os itens planejados para `actualItems`; permitir ajustar o que foi consumido. Refeição não planejada pode ser registrada diretamente como realizada.
- **Efeito:** mede refeições e ingredientes planejados/realizados. Calorias e nutrientes não serão estimados sem dados nutricionais confiáveis.

### ADR-015 — Unidades métricas e conversão restrita

- **Contexto:** somar unidades incompatíveis gera compras incorretas.
- **Decisão técnica:** unidades métricas por padrão, com catálogo estático e conversões explícitas dentro da mesma dimensão; sem preferência editável na primeira versão.
- **Efeito:** incompatibilidades permanecem em linhas separadas; preferências poderão surgir se o uso pedir.

### ADR-016 — Imagens otimizadas e exportáveis

- **Contexto:** imagens precisam funcionar offline, ocupar pouco espaço no celular e entrar no backup.
- **Decisão técnica:** aceitar JPEG/JPG, PNG e WebP; redimensionar e converter localmente para WebP, persistir como Blob em tabela separada e incluir o arquivo otimizado no ZIP de backup ao lado do JSON.
- **Parâmetros iniciais:** aceitar arquivos JPEG/JPG, PNG e WebP de até 10 MiB; lado maior da imagem otimizada até 1200 px; limite final de 300 KiB. O app reduz qualidade e dimensão gradualmente; se não atingir o limite, mantém a imagem atual e pede outro arquivo ou uma versão menor.
- **Efeito:** lista de receitas não carrega blobs desnecessários; transparência é preservada pelo WebP e o backup evita a expansão base64.
- **Pesquisa:** orientações para imagens de receitas variam: há recomendações de 1200 px/200–300 KB e também serviços que aceitam originais de 10 MB e recomendam saída abaixo de 1 MB. Não há uma qualidade única que sirva para todas as fotos; compressão precisa ser inspecionada visualmente.
- **Validação pendente:** experimentar fotos reais e celulares diferentes para ajustar dimensões e qualidade, mantendo 300 KiB como limite por enquanto.

### ADR-017 — Dashboard de planejamento e realização

- **Decisão:** o dashboard terá cards de refeições planejadas, realizadas, aderência e porções registradas; gráfico principal de planejadas versus realizadas; gráficos secundários de situação e refeições por categoria; ranking de receitas com contagem e porções; filtros de período com comparação opcional ao período anterior; atalhos para hoje, próximas refeições e compras pendentes.
- **Períodos:** esta semana, últimos 7 dias, este mês, últimos 30 dias, últimos 3 meses e intervalo personalizado.
- **Efeito:** cards e gráficos seguem o período selecionado. Consumo de ingredientes só será exibido quando estiver registrado, sem inferir consumo a partir do planejamento.
- **Estado:** aprovado pelo usuário para orientar o dashboard inicial.

### ADR-018 — Migrations cronológicas, versões sequenciais e seeders

- **Decisão:** migrations ficam em uma única pasta e cada arquivo futuro representa uma ação em uma tabela (criação, alteração de índices ou transformação de dados), com timestamp `YYYYMMDDHHmmss` e versão Dexie inteira sequencial. `npm run migration:make -- nomeDaTabela descricao` gera e registra um arquivo direcionado à tabela. Mudanças em várias tabelas/ações usam arquivos separados. As definições de criação/alteração de schema dos batches v1/v2 estão em arquivos individuais por tabela; a migração cruzada de dados v2 permanece atômica.
- **Regra Dexie:** tabelas não declaradas permanecem; exclusão é explícita por `null`. Ao mudar índices, declare o conjunto completo desejado para a tabela afetada.
- **Direção:** migrations são somente `up`; correções são novas migrations. Seeders idempotentes executam depois da abertura bem-sucedida e aplicação das migrations.
- **Motivo:** IndexedDB não tem downgrade confiável que reverta stores e dados do usuário; a restauração parte de backup, e mudanças de schema avançam para uma nova versão.

### ADR-019 — Publicação como PWA

- O app usa Vite na Vercel, com rotas direcionadas ao `index.html` e manifesto com ícones PNG e máscara.
- O service worker guarda a interface para uso offline após a primeira abertura. Os dados permanecem no IndexedDB de cada origem e dispositivo. A transferência usa o backup ZIP.
- A instalação em Android e iOS depende das opções oferecidas pelo navegador. A validação em aparelhos reais permanece pendente.

### ADR-020 — Recuperação e navegação acessível

- Falhas na abertura do banco oferecem uma nova tentativa e orientações conforme o erro. A tentativa preserva os dados locais.
- O diálogo de edição de receitas contém o foco e aceita Escape. A navegação oferece acesso direto ao conteúdo e respeita movimento reduzido.

### ADR-021 — Visibilidade do armazenamento local

- A tela de configurações consulta estimativas da Storage API quando disponíveis e oferece solicitação explícita de persistência.
- A concessão depende do navegador. A estimativa cobre a origem, incluindo banco e cache. Backups ZIP continuam disponíveis para recuperação e transferência.

### ADR-022 — Compartilhamento por link do WhatsApp

- O app prepara um link Click to Chat com número internacional e mensagem editável. A pessoa confirma o envio no WhatsApp.
- Contatos ficam nas preferências locais e entram no backup. O número e o texto são compartilhados com o WhatsApp ao abrir o link.
- Detalhes opcionais das receitas vêm do catálogo atual. O planejamento preserva nomes e porções registrados.
- Listas de compras podem ser compartilhadas com os mesmos contatos ou copiadas como texto editável. Itens comprados ficam de fora por padrão.

### ADR-023 — Catálogo inicial local de ingredientes

- O catálogo contém 256 nomes genéricos selecionados em português, com referências a registros do USDA FoodData Central SR Legacy, disponibilizados em domínio público.
- Os nomes são uma seleção editorial para uso culinário. O app não importa marcas, valores nutricionais ou alegações de equivalência nutricional.
- O seeder instala cada lote uma vez, preserva identidades existentes por nome e marca e registra a versão em `preferences`. O catálogo funciona offline e pode receber cadastros próprios.
- A lista e o gerador estão em [ingredient-terms.txt](../scripts/data/ingredient-terms.txt) e [generate-ingredient-catalog.py](../scripts/generate-ingredient-catalog.py). A fonte está em [FoodData Central](https://fdc.nal.usda.gov/download-datasets/).
- Criar uma receita a partir de uma refeição planejada retorna à semana original e tenta adicioná-la à refeição.

### ADR-024 — Atualização da PWA com confirmação

- A publicação disponibiliza os mesmos arquivos para a web e a PWA instalada. O service worker prepara a nova versão e aguarda a confirmação para ativá-la.
- O aplicativo instalado apresenta um aviso quando há atualização pronta. As configurações permitem verificar e aplicar manualmente. A verificação ocorre também na abertura e no retorno da conexão.
- A aplicação recarrega a interface e preserva o IndexedDB. A pessoa deve salvar formulários antes de atualizar.

### ADR-025 — Atualização incremental do catálogo

- O catálogo é dividido em lotes sequenciais imutáveis. A versão aplicada fica nas preferências locais.
- Apenas lotes novos são processados. IDs existentes e identidades por nome normalizado e marca são preservados. Produtos com marca permanecem distintos dos genéricos.
- A transação grava novos ingredientes e a versão juntos. A atualização nunca apaga ou sobrescreve registros da pessoa. Lotes antigos não são repetidos.

### ADR-026 — Lote editorial brasileiro

- O segundo lote inclui 115 ingredientes e preparações genéricas de uso no Brasil, selecionados editorialmente. Não contém marcas, valores nutricionais ou identificadores externos inventados.
- Nomes regionais equivalentes selecionados são registrados como sinônimos. O seeder preserva um cadastro existente quando o nome ou sinônimo coincide sem marca.
- A seleção consultou referências de contexto da [Embrapa](https://www.embrapa.br/web/hortalicas/hortalica-nao-e-so-salada/hortalicas-frutos-imaturos) e do [Ministério do Meio Ambiente](https://www.gov.br/icmbio/pt-br/centrais-de-conteudo/catalago-de-produtos-da-sociobiodiversidade-do-brasil-pdf/@@download/file). Não são importados dados nutricionais ou textos dessas fontes.

## Decisões pendentes

- **Imagens:** validar em fotos reais e celulares diferentes se o alvo de 300 KiB e o limite inicial de 1200 px mantêm qualidade suficiente.

# Histórico do projeto

Este registro resume a evolução do Prato da Semana para quem deseja conhecer as decisões e acompanhar as entregas. Os detalhes técnicos ficam nos [ADRs](decisions.md), no [roadmap](roadmap.md) e na [arquitetura](architecture.md).

## Fundação local

- **Entrega** — Aplicação React, TypeScript e Vite com dados locais em Dexie/IndexedDB.
- **Decisão** — Priorizar uso sem conta e acesso offline. A organização separa interface, serviços, modelos e repositórios.
- **Referências** — [ADR-001 a ADR-003](decisions.md), [guia do banco](database-guide.md).

## Planejamento e organização

- **Entrega** — Catálogo de receitas e ingredientes, refeições com múltiplas receitas, despensa e listas de compras.
- **Decisão** — Preservar snapshots do histórico e permitir categorias personalizadas e refeições repetidas. Ingredientes de marcas diferentes têm identidades distintas.
- **Referências** — [Modelo de dados](data-model.md), [decisões](decisions.md).

## Indicadores e portabilidade

- **Entrega** — Dashboard com filtros, comparação de planejado e realizado, ranking e porções. Backup ZIP com imagens e revisão de conflitos.
- **Decisão** — Converter fotos localmente para WebP com alvo máximo de 300 KiB. Transferência entre dispositivos acontece por backup manual.
- **Referências** — [Dashboard](dashboard-proposal.md), [backup](backup.md).

## PWA e qualidade

- **Entrega** — Manifesto, cache offline, tela de inicialização, testes automatizados e pipeline para Vercel.
- **Decisão** — Publicar após as verificações do pipeline. A instalação e a qualidade das imagens ainda precisam ser verificadas em celulares físicos.
- **Referências** — [Publicação](publicacao-pwa.md), [CI/CD](ci-cd.md), [testes](testing.md).

## Apresentação e legibilidade

- **Entrega** — README com capturas, histórico resumido, diagramas UML e revisão de tamanhos de texto e espaçamentos.
- **Decisão** — Manter a identidade visual e priorizar leitura de informações e uso dos controles em telas pequenas.

## Compartilhamento pelo WhatsApp

- **Entrega** — Cadastro local de contatos, seleção de período e prévia editável do cardápio com receitas opcionais.
- **Decisão** — Abrir a conversa por Click to Chat para confirmação do envio. [Guia](compartilhamento-whatsapp.md) e [ADR-022](decisions.md).
- **Ampliação** — Listas de compras também podem ser copiadas ou compartilhadas com contatos salvos.

## Catálogo inicial e planejamento

- **Entrega** — Catálogo local com 256 ingredientes genéricos, busca e exibição progressiva. Criação de receita a partir da refeição planejada e correção do botão do painel em telas pequenas.
- **Decisão** — Selecionar nomes com referência ao USDA FoodData Central e instalar uma vez, preservando os cadastros existentes. [ADR-023](decisions.md).

## Atualizações da PWA

- **Entrega** — Verificação na abertura e ao recuperar a conexão, aviso no app instalado e controle manual em Configurações.
- **Decisão** — Aplicar a atualização após confirmação, preservando o IndexedDB. [ADR-024](decisions.md) e [guia da PWA](publicacao-pwa.md).
- **Validação** — Teste automatizado no Chrome para ativação da versão nova e acesso offline aos dados. A validação em aparelhos físicos continua pendente.

## Catálogo incremental

- **Entrega** — Lotes versionados permitem ampliar o catálogo em instalações existentes, preservando registros locais.
- **Validação** — Testes cobrem versões intermediárias, duplicatas, marcas, remoções e rollback da transação. [Guia de expansão](../scripts/data/README.md).

## Ingredientes brasileiros

- **Entrega** — Segundo lote com 115 opções brasileiras e regionais, incluindo hortaliças, frutas, farinhas, temperos, laticínios e preparações.
- **Decisão** — Preservar cadastros existentes e reconhecer sinônimos regionais. O catálogo funciona offline. [ADR-026](decisions.md).

## Como registrar novas entregas

Adicione uma seção curta ao final com a data ou versão, o que mudou, a decisão principal e links para os detalhes. Registre mudanças de arquitetura nos ADRs e pendências no roadmap. Atualize este histórico junto da entrega correspondente.

<p align="center">
  <img src="docs/assets/prato-da-semana.svg" alt="Prato da Semana — receitas, refeições e compras" width="900" />
</p>

# Prato da Semana

Aplicativo web para planejar refeições, organizar receitas e acompanhar a despensa e as compras. Funciona no navegador e pode ser instalado como PWA. Os dados são armazenados no dispositivo.

**Tecnologias** · React · TypeScript · Vite · Dexie · IndexedDB · Vitest · GitHub Actions · Vercel

**Explore** · [Manual de uso ilustrado](docs/manual/README.md) · [Estudo de caso em PDF](docs/portfolio/prato-da-semana-apresentacao.pdf) · [Documentação técnica](#documentação)

## Visão do produto

![Dashboard com indicadores e gráficos de refeições](docs/manual/imagens/painel.png)

O painel reúne refeições planejadas e realizadas, aderência, porções e receitas mais preparadas. Os filtros permitem analisar períodos diferentes.

| Receitas | Planejamento |
| --- | --- |
| ![Catálogo de receitas](docs/manual/imagens/receitas.png) | ![Planejamento semanal](docs/manual/imagens/planejamento.png) |
| Despensa | Compras |
| ![Controle de despensa](docs/manual/imagens/despensa.png) | ![Listas de compras](docs/manual/imagens/compras.png) |

[Abrir o manual ilustrado](docs/manual/README.md)

### Catálogo brasileiro

![Catálogo filtrado por hortaliças e raízes brasileiras e regionais](docs/manual/imagens/ingredientes-brasileiros.png)

O catálogo inclui 371 ingredientes e preparações genéricas, com 115 opções brasileiras e regionais. A captura mostra a busca por categoria com dados de demonstração.

### Apresentação em vídeo

A demonstração apresenta o painel, o catálogo brasileiro, o planejamento e o compartilhamento. O vídeo usa capturas do aplicativo com dados fictícios, narração por IA em português brasileiro e legendas.

https://github.com/user-attachments/assets/90e50730-944b-4d22-b21f-e32b12d0880d

O [arquivo MP4](docs/media/prato-da-semana-demo.mp4) também está disponível no repositório.

O [guia de produção](docs/apresentacao-video.md) explica como atualizar as capturas e renderizar o vídeo.

## Funcionalidades

- Cadastro de receitas com ingredientes, etapas e fotos otimizadas.
- Planejamento por data e categoria, registro do consumo e histórico.
- Catálogo local com 371 ingredientes genéricos, incluindo 115 opções brasileiras e regionais. Marcas e sinônimos podem ser personalizados.
- Expansão incremental do catálogo em instalações existentes, com preservação dos cadastros locais.
- Criação de receitas diretamente a partir de uma refeição planejada.
- Despensa com consolidação de quantidades e listas de compras por período.
- Backup e restauração ZIP com revisão de conflitos.
- Compartilhamento de cardápios e listas de compras pelo WhatsApp, com texto editável e cópia de listas.
- Interface responsiva, cache offline e instalação como PWA.
- Verificação de novas versões da PWA com confirmação e opção de atualização nas configurações.

### Experiência no celular

| Painel | Planejamento | Configurações |
| --- | --- | --- |
| ![Painel em tela móvel](docs/manual/imagens/celular-painel.png) | ![Planejamento em tela móvel](docs/manual/imagens/celular-semana.png) | ![Configurações em tela móvel](docs/manual/imagens/celular-configuracoes.png) |

### Compartilhamento de compras

![Prévia editável da lista de compras com opções de cópia e WhatsApp](docs/manual/imagens/compras-compartilhar.png)

Selecione um contato para abrir a conversa ou copie o texto para outro aplicativo. Itens já comprados podem ser incluídos na prévia.

## Arquitetura

```mermaid
flowchart LR
  UI[React] --> S[Serviços e controllers]
  S --> R[Repositórios Dexie]
  R --> DB[(IndexedDB local)]
  V[Vercel] --> UI
  SW[Service worker] --> C[Cache da interface]
```

O código de dados e regras roda no navegador. A Vercel publica a interface. A sincronização automática entre dispositivos ainda não está disponível. O backup ZIP permite transferir os dados manualmente.

## Executar localmente

Requer Node.js 20.11 ou superior.

```sh
npm ci
npm run dev
```

Para validar a entrega

```sh
npm test
npm run build
```

Os comandos de verificação da PWA e dos layouts usam Chrome instalado. Veja a [estratégia de testes](docs/testing.md).

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [Manual de uso ilustrado](docs/manual/README.md) | Orientações por tela, com capturas e exemplos |
| [Estudo de caso em PDF](docs/portfolio/prato-da-semana-apresentacao.pdf) | Origem, funcionalidades, arquitetura e processo de desenvolvimento |
| [Guia da apresentação](docs/portfolio/README.md) | Fonte e geração do PDF de portfólio |
| [Histórico do projeto](docs/historico-projeto.md) | Entregas e decisões resumidas |
| [Arquitetura](docs/architecture.md) | Camadas e fluxo de dados |
| [Diagramas UML](docs/uml/README.md) | Casos de uso, classes e sequências |
| [Modelo de dados](docs/data-model.md) | Entidades e relações |
| [Guia do banco](docs/database-guide.md) | Migrations, campos e seeders |
| [Decisões técnicas](docs/decisions.md) | ADRs e justificativas |
| [CI/CD](docs/ci-cd.md) | Testes e publicação na Vercel |
| [PWA](docs/publicacao-pwa.md) | Instalação e armazenamento |
| [Backup](docs/backup.md) | Exportação e restauração |
| [WhatsApp](docs/compartilhamento-whatsapp.md) | Contatos, prévia e compartilhamento |
| [Roadmap](docs/roadmap.md) | Etapas e pendências |
| [Direção visual](docs/ui-ux.md) | Paleta, tipografia e ícones |
| [Dashboard](docs/dashboard-proposal.md) | Indicadores e regras |

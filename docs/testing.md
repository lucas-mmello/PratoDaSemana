# Estratégia de testes

Os testes usam Vitest, o runner alinhado ao Vite/TypeScript do app. A suíte cobre regras e efeitos observáveis, evitando testar detalhes privados de implementação.

## Comandos

```sh
npm test
npm run test:watch
npm run build
```

`npm test` executa a suíte uma vez; `test:watch` mantém o modo interativo para desenvolvimento. O build também compila os arquivos de teste pelo `tsconfig.app.json`, verificando os tipos.

## Camadas e ferramentas

- **Regras de serviço:** testes unitários com repositórios em memória para não depender do IndexedDB.
- **Banco e migrations:** `fake-indexeddb` cria um IndexedDB isolado em memória; os testes abrem uma base v1, deixam o Dexie aplicar v2 e verificam os dados transformados.
- **Seeders:** testes de integração executam `DatabaseSeeder` repetidamente e verificam que defaults não duplicam nem sobrescrevem preferências do usuário.
- **Interface React:** Testing Library com `jsdom` verifica textos, formulários e interações do ponto de vista da pessoa usuária; mocks isolam chamadas de serviços.
- **Gerador:** funções puras do gerador são testadas para slug, timestamp, próxima versão, template e registro no índice.

## O que a suíte cobre hoje

- Contatos do WhatsApp, validação do número, codificação do link, prévia de cardápio com receitas opcionais e formatação das listas de compras.
- Interface de compartilhamento, edição da prévia e cópia de listas para a área de transferência.

- Consulta de armazenamento com API indisponível, estimativas e solicitação explícita de persistência.

- Normalização de ingrediente, identidade por nome/marca e deduplicação de aliases; consolidação da despensa com conversões compatíveis.
- Validação e normalização de receitas, quantidades e etapas.
- Datas, ocorrências repetidas, várias receitas por refeição, snapshots planejado/realizado, ajuste do consumo, estado pulado e refeição realizada fora do plano.
- Conversões seguras de unidades, preferências com fallback e listas de compras múltiplas com estado manual/editado.
- Propagação de receitas apenas para planos futuros e geração de compras com desconto de estoque e resolução de conflitos.
- Backup ZIP com imagens, validação de versão e caminhos, escolha de conflitos e preservação de versões locais.
- Criação de banco v2, migração v1→v2, consolidação de ingredientes duplicados, preservação de imagem e remapeamento de referências.
- Idempotência dos seeders de categorias e preferências.
- Instalação idempotente do catálogo inicial e preservação de dados existentes.
- Aplicação de lotes incrementais, sinônimos regionais, versões puladas e rollback em falhas.
- Verificação manual da PWA, estado offline e confirmação de atualização nas configurações.
- Fluxos de cadastro de ingredientes, criação de ocorrências e refeições realizadas fora do plano, despensa e listas de compras.
- Geração/registro de migrations sem colisão de timestamp.

## Próximos cenários a acrescentar

Ao implementar uma funcionalidade, adicione os testes junto com o código. Amplie a cobertura da interface de importação e instalação e valide a instalação em celulares reais. O comando `npm run pwa:verificar` verifica o manifesto, o cache, uma rota e a persistência local no Chrome sem o servidor.

Use `fake-indexeddb` para provar migrações/consultas do repositório e teste de componente somente quando o comportamento visível importa. Não faça teste depender do horário real, da rede, de IDs aleatórios fixos ou da ordem entre arquivos.

## Verificação no navegador

```sh
npm run build
npm run pwa:verificar
npm run pwa:atualizacao
npm run layout:verificar
```

Os comandos abrem o Chrome em perfil temporário. A atualização é simulada localmente e a verificação de layout inclui o botão de planejamento em larguras móveis. A instalação em Android e iOS físicos permanece uma etapa de validação manual.

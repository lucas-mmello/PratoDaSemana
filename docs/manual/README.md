# Manual de uso — Prato da Semana

Em **Configurações → Atualizações do aplicativo**, consulte a versão instalada e verifique se há uma atualização. No app instalado, um aviso oferece **Atualizar agora** ou **Mais tarde** quando uma versão está pronta. Salve seus formulários antes de atualizar.

Para enviar um cardápio pelo WhatsApp, abra **Planejamento → Compartilhar cardápio no WhatsApp**. O [guia de compartilhamento](../compartilhamento-whatsapp.md) explica cadastro de contatos, prévia e envio.

Em **Compras → Compartilhar lista**, você também pode copiar o texto da lista ou abrir uma conversa no WhatsApp.

![Prévia de lista de compras para copiar ou enviar](imagens/compras-compartilhar.png)

![Tela de compartilhamento de cardápio](imagens/cardapio-compartilhar.png)

Este guia apresenta as telas principais. As capturas foram feitas no app com dados fictícios em um perfil temporário do navegador. Os nomes e datas são exemplos.

## 1. Painel

![Painel com indicadores e gráficos](imagens/painel.png)

Na página **Início**, escolha um período ou informe datas personalizadas. Os cards mostram refeições planejadas, realizadas, aderência e porções. Refeições fora do plano entram no total realizado; a aderência considera apenas o planejamento. Ative a comparação para ver a diferença em relação ao período anterior.

## 2. Receitas

![Catálogo de receitas](imagens/receitas.png)

Em **Receitas**, busque por nome ou ingrediente, filtre favoritas e selecione **Nova receita**. Os cards usam ilustrações quando não há foto.

![Formulário de nova receita](imagens/nova-receita.png)

Informe nome, porções, ingredientes e etapas. A foto é opcional; escolha JPG, JPEG, PNG ou WebP. O app otimiza a imagem localmente para armazenamento. Quantidades podem ficar vazias para ingredientes a gosto.

## 3. Ingredientes

![Catálogo de ingredientes](imagens/ingredientes.png)

![Busca por hortaliças e raízes no catálogo brasileiro](imagens/ingredientes-brasileiros.png)

O catálogo inclui ingredientes genéricos e opções brasileiras, como jiló, açaí, polvilho e queijo coalho. Busque por nome, marca ou sinônimo e use **Mostrar mais ingredientes** para navegar. Novos lotes são adicionados automaticamente sem substituir seus cadastros. Ao criar uma receita, selecione uma sugestão para vincular o ingrediente.

## 4. Semana e histórico

![Planejamento semanal](imagens/planejamento.png)

Em **Semana**, navegue pelas datas e escolha **Planejar refeição**. Selecione uma categoria e adicione uma ou mais receitas. É possível repetir categorias no mesmo dia. Marque a refeição como realizada ou pulada; após realizar, ajuste as porções e quantidades consumidas. Para uma refeição espontânea, use **Registrar realizada**.

Em uma refeição planejada, escolha **Criar receita** para abrir o cadastro. Ao salvar, a receita é adicionada à refeição e você volta à semana correspondente.

## 5. Despensa

![Itens da despensa](imagens/despensa.png)

Informe ingrediente, marca opcional, quantidade e unidade. Entradas com o mesmo nome e marca são somadas quando as unidades são compatíveis, como g e kg. Unidades incompatíveis permanecem separadas. Use o botão de remoção para retirar um registro.

## 6. Compras

![Lista de compras](imagens/compras.png)

Crie listas para diferentes ocasiões, selecione uma lista e adicione itens. Use o lápis para editar e marque a caixa quando comprar. Para gerar pelo planejamento, escolha o período e selecione **Revisar itens**. O app consolida unidades compatíveis e desconta a despensa. Revise os conflitos de itens comprados ou editados antes de confirmar. Arquivar retira a lista da seleção ativa.

## 7. Configurações

![Configurações](imagens/configuracoes.png)

Em **Configurações**, personalize categorias e escolha a preferência para alterações de receitas planejadas. A opção padrão é perguntar ao salvar. A atualização afeta somente refeições futuras ainda planejadas; o histórico permanece como foi registrado.

Em **Instalar no dispositivo**, use o botão quando disponível ou o menu do navegador. No Safari do iPhone, use **Compartilhar → Adicionar à Tela de Início**. Em **Backup e dados locais**, exporte o ZIP para guardar uma cópia ou importe um arquivo. Na mesclagem, escolha uma versão para cada conflito. A substituição e a limpeza exigem confirmação escrita.

Em **Armazenamento do navegador**, consulte o uso estimado do site e solicite persistência quando a opção estiver disponível. O navegador pode recusar a solicitação. Guarde backups para recuperar seus registros em caso de limpeza dos dados ou troca de dispositivo.

## Atualizar as capturas

### Uso no celular

![Painel no celular](imagens/celular-painel.png)

![Semana no celular](imagens/celular-semana.png)

Use a barra inferior para navegar. Abra Configurações pelo ícone no topo.

![Configurações no celular](imagens/celular-configuracoes.png)

Na raiz do projeto, execute `npm run manual:capturar`. O script inicia o Vite e o Chrome em um perfil temporário, cria dados fictícios e substitui as imagens desta pasta. Requer Chrome instalado; se necessário, defina `CHROME_PATH` com o caminho do executável. Usa Node 20 com WebSocket experimental. Revise as imagens e o texto quando uma tela mudar.

Para atualizar apenas as imagens de compartilhamento, execute `npm run manual:capturar:compartilhamento`.

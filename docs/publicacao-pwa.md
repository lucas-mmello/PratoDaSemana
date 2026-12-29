# Publicação e instalação

O Prato da Semana funciona no navegador e pode ser instalado como aplicativo web. O manifesto define o nome, os ícones e a janela independente. O service worker guarda os arquivos da interface para uso offline após a primeira abertura e conclusão da instalação do cache.

## Vercel

Importe o repositório na Vercel e selecione o projeto Vite. O arquivo `vercel.json` define `npm run build`, a saída `dist` e o retorno de `index.html` para as rotas do app. A instalação usa HTTPS no endereço publicado. Consulte [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite).

Abra o endereço publicado e teste uma rota direta, como `/receitas/nova`. Atualizações são disponibilizadas pelo service worker quando o navegador busca a nova versão. Uma aba já aberta pode precisar ser reaberta para usar os arquivos novos.

## Celular e computador

Ao abrir o app, uma tela com a marca aparece enquanto a interface e os dados locais são preparados. Ela é exibida também em uma aba e desaparece assim que o banco e os dados iniciais estiverem prontos. O sistema operacional pode mostrar sua própria tela de abertura antes dessa etapa. A animação respeita a preferência de movimento reduzido.

- Em **Configurações**, selecione **Instalar aplicativo**. Quando disponível, o navegador apresenta sua confirmação nativa.
- Se a instalação direta estiver indisponível, o app mostra uma orientação para procurar a instalação na barra de endereços ou no menu do navegador. Também permite copiar o endereço para abrir em outro navegador compatível.
- No computador, o site funciona em uma aba. No celular, a opção pode aparecer como **Adicionar à tela inicial**, conforme o navegador.

O navegador decide quando disponibilizar a confirmação nativa. O botão do app permanece visível fora do modo instalado, mas não pode forçar a instalação nem abrir o menu interno do navegador. Se a cópia automática não estiver disponível, o endereço pode ser selecionado manualmente. Veja [instalação de PWA](https://web.dev/learn/pwa/installation) e [Web Apps no WebKit](https://webkit.org/blog/17333/).

## Dados e uso offline

### Usar pelo endereço da Vercel

Ao abrir o endereço, o navegador executa o app e grava os registros no IndexedDB do próprio dispositivo. O service worker guarda os arquivos da interface em Cache Storage para permitir acesso offline após a primeira visita concluída. A Vercel entrega os arquivos publicados. O projeto atual não envia receitas, fotos ou planejamento a um banco na Vercel.

O armazenamento é separado por origem (protocolo, domínio e porta) e pelo contexto do navegador. Por exemplo, um endereço de prévia da Vercel e o domínio de produção podem ter bases diferentes. Outro celular, navegador ou perfil pode ter seus próprios dados. A instalação não cria sincronização. Algumas plataformas podem separar o app instalado da aba.

Em **Configurações → Armazenamento do navegador**, é possível consultar a estimativa de uso da origem e solicitar persistência quando a API estiver disponível. A decisão cabe ao navegador. Mesmo com persistência, limpar os dados do site ou apagar o perfil pode excluir os registros. O espaço e a política de remoção variam por navegador. Faça backups ZIP regularmente. Veja [cotas e remoção no MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

Receitas, imagens, planejamento e listas são armazenados no IndexedDB do dispositivo e da origem. Publicar na Vercel disponibiliza os arquivos do app. A sincronização entre dispositivos não está implementada. Use **Configurações → Backup e dados locais** para exportar um ZIP e importá-lo em outro dispositivo. O navegador pode separar o armazenamento do app instalado e do navegador, dependendo da plataforma.

Depois da primeira abertura online e da ativação do service worker, as telas e os dados locais podem funcionar offline. Limpar dados do site ou a remoção de armazenamento pelo navegador pode apagar os registros locais. Guarde cópias dos backups. Veja [armazenamento no navegador](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Client-side_APIs/Client-side_storage).

## Atualizações

A publicação na Vercel disponibiliza os arquivos novos para a aba e para o app instalado. O aplicativo verifica ao abrir e ao recuperar a conexão. No modo instalado, uma atualização pronta mostra as opções **Atualizar agora** e **Mais tarde**. Em **Configurações → Atualizações do aplicativo**, também é possível verificar e aplicar manualmente.

Salve os formulários antes de aplicar. A interface é recarregada e os dados permanecem no IndexedDB. O navegador pode aplicar uma versão pendente ao fechar e reabrir todas as janelas. A verificação depende de conexão e suporte a service workers. Em desenvolvimento, a atualização PWA fica desabilitada.

A implementação usa o [fluxo de confirmação do Vite PWA](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html).

## Verificação local

```sh
npm run build
npm run pwa:verificar
npm run pwa:atualizacao
```

O comando `pwa:verificar` abre o Chrome em um perfil temporário, verifica o cache e o banco local, encerra o servidor de prévia e abre uma rota direta. Requer Chrome instalado. Configure `CHROME_PATH` se o executável estiver em outro local. A instalação em celulares reais ainda precisa ser validada em Android e iOS.

O comando `pwa:atualizacao` simula uma mudança no service worker, verifica sua ativação e confirma a disponibilidade dos dados locais após a atualização.

# Demonstração do Prato da Semana

A [demonstração narrada](media/prato-da-semana-demo.mp4) apresenta o aplicativo em 45 segundos, com imagens reais da interface, voz sintética em português brasileiro e legendas incorporadas. O vídeo foi preparado para apresentação no LinkedIn.

## Conteúdo

- Painel e indicadores de refeições.
- Catálogo local e busca por ingredientes brasileiros.
- Planejamento, receitas, despensa e lista de compras.
- Prévia de compartilhamento pelo WhatsApp e cópia da lista.
- Interface móvel e instalação como PWA.

As capturas são feitas no Chrome com um perfil temporário e dados fictícios. O vídeo é uma montagem animada de telas e estados reais obtidos por automação. Ele não representa uma gravação contínua nem um teste em aparelho físico. Nenhuma mensagem é enviada ao WhatsApp durante a captura.

## Arquivos

- [Vídeo final](media/prato-da-semana-demo.mp4)
- [Narração gerada por IA](media/narracao-demo.mp3)
- [Legendas em formato SRT](media/legendas-demo.srt)
- [Roteiro e tempos das cenas](media/roteiro-temporizado.json)

## Atualizar a produção

Requer Node.js 20.11 ou superior, Chrome, Python e os pacotes Pillow e imageio-ffmpeg. Execute na raiz do projeto.

```sh
npm ci
python -m pip install Pillow imageio-ffmpeg
node --experimental-websocket scripts/capture-demo.mjs
python scripts/render-demo.py
```

O capturador procura o Chrome no caminho padrão do Windows. Use a variável `CHROME_PATH` para outro executável. A variável `DEMO_WORK` pode definir o diretório temporário das capturas para ambos os comandos. Por padrão, os arquivos ficam em uma pasta temporária do sistema.

O renderizador usa a narração e os tempos existentes. Se o texto mudar, gere uma nova narração e ajuste os tempos das cenas, o arquivo de legendas e o roteiro temporizado antes de renderizar. Revise o vídeo final, as legendas e os dados visíveis antes de publicar.

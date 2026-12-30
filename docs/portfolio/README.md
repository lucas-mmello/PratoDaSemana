# Apresentação de portfólio

O [estudo de caso em PDF](prato-da-semana-apresentacao.pdf) resume o problema, as funcionalidades, a arquitetura e a atuação no desenvolvimento. As capturas usam dados fictícios. O arquivo pode ser compartilhado no LinkedIn e consultado diretamente no GitHub.

Para instruções de operação, consulte o [manual ilustrado](../manual/README.md). Os detalhes de implementação ficam na [arquitetura](../architecture.md), no [modelo de dados](../data-model.md) e nos [diagramas UML](../uml/README.md).

## Atualizar a apresentação

Edite [apresentacao.html](apresentacao.html) e confira as capturas referenciadas em `docs/manual/imagens`. No Windows, com Microsoft Edge instalado, execute na raiz do projeto

```powershell
.\scripts\render-portfolio.ps1
```

O comando gera novamente o PDF. Confira a paginação, as imagens e os links antes de versionar o resultado. Se o Edge estiver em outro local, informe o caminho com `-EdgePath`.

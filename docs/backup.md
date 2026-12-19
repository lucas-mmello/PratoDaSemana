# Backup e restauração

Em **Configurações**, exporte um ZIP e guarde-o em um local seguro. O arquivo contém receitas, imagens, ingredientes, categorias, refeições, despensa, listas e preferências. O ZIP inclui `data.json` com a versão do formato e os arquivos de imagem separados. Os dados podem conter informações pessoais registradas pela pessoa usuária.

Os contatos do WhatsApp ficam na preferência `whatsappContacts` e entram no ZIP com nomes e telefones. Na mesclagem, um conflito nessa preferência oferece a escolha entre as listas completas de contatos local e importada. Guarde o arquivo em local seguro.

Ao importar, o app valida o formato e apresenta a opção de mesclar ou substituir. Na mesclagem, registros com o mesmo identificador e conteúdo diferente aparecem lado a lado. Escolha a versão de cada registro. A substituição exige digitar `SUBSTITUIR`. A limpeza exige `APAGAR` e recria as categorias e preferências iniciais.

O leitor aceita até 512 MiB de conteúdo e 20 mil arquivos. Versões desconhecidas, caminhos inesperados e chaves duplicadas são rejeitados antes da gravação. A gravação das tabelas usa uma transação IndexedDB. Se registros com identificadores diferentes violarem uma chave única, como ingrediente e marca iguais, a mesclagem é interrompida. Revise os dados de origem ou use a substituição completa quando ela corresponder ao resultado desejado.

Não há sincronização automática entre dispositivos. Exporte no dispositivo de origem e importe no destino. Guarde uma cópia antes de substituir ou limpar dados locais.

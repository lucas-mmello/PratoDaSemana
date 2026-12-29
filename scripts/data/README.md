# Catálogo inicial

O arquivo `ingredient-terms.txt` associa nomes culinários em português a prefixos de descrições do USDA FoodData Central SR Legacy. A seleção é editorial e não representa um ranking de consumo no Brasil.

Os dados de referência são de domínio público. Consulte [FoodData Central](https://fdc.nal.usda.gov/) e a [página de downloads](https://fdc.nal.usda.gov/download-datasets/).

## Regenerar

Baixe o arquivo **SR Legacy Foods, CSV, April 2018** na página de downloads. Com Python 3 disponível, execute na raiz do projeto

```sh
python scripts/generate-ingredient-catalog.py caminho/arquivo.zip
```

O gerador valida as correspondências e cria `src/backend/data/defaultIngredientCatalog.ts` com UUIDs determinísticos, categoria e FDC ID. O ZIP original não faz parte do aplicativo. O catálogo não contém dados nutricionais e funciona offline.

## Ampliar o catálogo

O lote brasileiro é editorial e usa `scripts/data/brazilian-ingredient-terms.txt`. Para regenerá-lo, execute `python scripts/generate-brazilian-catalog.py`. O arquivo não atribui IDs do USDA aos ingredientes brasileiros. Preserve os lotes publicados ao criar versões futuras.

1. Prepare um arquivo de termos contendo apenas os novos ingredientes. Gere um arquivo TypeScript separado com `--terms` e `--output`, sem substituir os lotes publicados.
2. Importe a constante gerada em `src/backend/data/ingredientCatalogVersions.ts` e acrescente um lote com a próxima versão sequencial.
3. Execute os testes e o build. O seeder valida IDs e nomes duplicados entre lotes.

Na abertura, o app aplica apenas os lotes posteriores à versão registrada. Ingredientes existentes com o mesmo nome normalizado e sem marca são preservados. Produtos com marca permanecem distintos. O cursor e as inserções são gravados na mesma transação. Lotes antigos não são reaplicados, inclusive quando um registro anterior foi removido.

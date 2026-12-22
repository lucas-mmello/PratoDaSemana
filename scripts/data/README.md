# Catálogo inicial

O arquivo `ingredient-terms.txt` associa nomes culinários em português a prefixos de descrições do USDA FoodData Central SR Legacy. A seleção é editorial e não representa um ranking de consumo no Brasil.

Os dados de referência são de domínio público. Consulte [FoodData Central](https://fdc.nal.usda.gov/) e a [página de downloads](https://fdc.nal.usda.gov/download-datasets/).

## Regenerar

Baixe o arquivo **SR Legacy Foods, CSV, April 2018** na página de downloads. Com Python 3 disponível, execute na raiz do projeto

```sh
python scripts/generate-ingredient-catalog.py caminho/arquivo.zip
```

O gerador valida as correspondências e cria `src/backend/data/defaultIngredientCatalog.ts` com UUIDs determinísticos, categoria e FDC ID. O ZIP original não faz parte do aplicativo. O catálogo não contém dados nutricionais e funciona offline.

Para futuras versões, revise os nomes e implemente uma estratégia explícita de atualização no seeder, preservando alterações da pessoa.

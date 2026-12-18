# CI/CD com GitHub Actions e Vercel

## Fluxo

Pull requests para `master` e pushes em `master` executam o job `verify`. Ele instala as dependências pelo lockfile, roda a suíte Vitest, compila o projeto e verifica PWA, atualização do service worker, layouts e processamento de imagem no Chrome.

Somente um push em `master` com `verify` concluído com sucesso pode executar `deploy-vercel`. O job confere se o commit ainda é o mais recente da branch e publica na produção pela CLI da Vercel. A configuração `git.deploymentEnabled: false` desativa os deploys automáticos da integração Git da Vercel para evitar uma publicação paralela sem validação.

## Configurar a Vercel

1. Crie ou selecione o projeto na Vercel com a integração Vite.
2. No GitHub, abra **Settings → Environments**, crie `production` e adicione os secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`.
3. Obtenha o token em **Vercel → Account Settings → Tokens**. Os IDs aparecem em `.vercel/project.json` após `vercel link` ou nas configurações do projeto. Use um token com acesso ao projeto. Guarde os valores nos secrets do GitHub.
4. Em **Settings → Rules → Rulesets**, proteja `master` exigindo o check `verify` antes de mesclar. Restrinja pushes diretos conforme a política desejada. O check aparece depois da primeira execução.
5. Faça um pull request e confira **Actions**. Após a aprovação e o merge, acompanhe o job de produção.

Se os secrets estiverem ausentes, o deploy falha explicitamente. O endereço de produção e o resultado do deploy ficam disponíveis nos logs da CLI. A proteção da branch depende da configuração do GitHub.

Consulte [configuração Git da Vercel](https://vercel.com/docs/project-configuration/git-configuration) e [CLI em fluxos personalizados](https://vercel.com/docs/cli/global-options).

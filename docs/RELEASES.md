# Versionamento e publicação

Este documento é a referência canônica para fechar uma entrega do SoulForge. Alterações comuns podem permanecer em desenvolvimento sem mudar a versão; a revisão da versão acontece somente quando o usuário solicitar explicitamente o comando **`versione`** ou pedir uma publicação equivalente.

## Toolchain de release

- Node.js 24 LTS (`24.19.0` no `.node-version`);
- pnpm 12.11.2, obtido pelo campo `packageManager`;
- a configuração de segurança e overrides transitivos pertence a `pnpm-workspace.yaml`; não a recrie em `package.json`.
- os overrides de `brace-expansion`, `fast-uri` e `glob` existem para corrigir avisos transitivos auditados; remova-os somente quando uma dependência direta já trouxer a versão corrigida.
- MSW 3 é mantido porque o adaptador Cloudflare o requer. A regra de peer do mocker opcional do Vitest não muda o runtime do aplicativo.

## Convenção de versão

O SoulForge utiliza Versionamento Semântico: `MAJOR.MINOR.PATCH`.

- `MAJOR`: mudança incompatível com dados, Packs ou fluxos públicos existentes;
- `MINOR`: nova funcionalidade compatível, como uma tela, fluxo ou CRUD;
- `PATCH`: correção, ajuste visual, documentação de entrega ou melhoria compatível sem novo escopo funcional relevante.

Enquanto o projeto estiver antes da versão `1.0.0`, mudanças experimentais ainda podem acontecer em versões `0.MINOR.PATCH`. Para um lote com impactos diferentes, prevalece o maior impacto. O número é calculado a partir da última versão publicada, considerando o conjunto completo de alterações da entrega.

Cada execução bem-sucedida de `versione` fecha uma entrega e incrementa a versão pelo menos como `PATCH`. Em caso de dúvida relevante entre níveis, a execução deve parar e pedir uma decisão ao usuário.

Alterações limitadas a arquivos `*.test.*`, `*.spec.*` e à infraestrutura em
`src/test/` não exigem, isoladamente, uma nova versão da aplicação. Alterações no
código executado em produção continuam sujeitas à revisão de versão no fechamento
da entrega.

## Fonte da versão

Em uma entrega, atualizar:

- `package.json`, fonte única da versão exibida pela aplicação;
- `CHANGELOG.md`, com uma seção correspondente à nova versão;
- `README.md` da raiz, que funciona como apresentação pública do projeto na
  página inicial do repositório no GitHub;
- referências documentais que exibam explicitamente a versão corrente.

Não deve existir uma segunda constante de versão no código.

## O comando `versione`

`versione` é uma instrução de fechamento e publicação. Quando solicitado, autoriza a execução ordenada do processo abaixo, incluindo commit, push e publicação dos Packs privados alterados que façam parte da entrega, desde que todas as validações passem.

### 1. Revisar o escopo

- conferir a branch, o remoto, alterações locais e arquivos não rastreados;
- separar resíduos gerados de arquivos que pertencem à entrega;
- interromper em caso de mudanças sem relação clara com o lote ou pertencentes a outra pessoa;
- identificar o maior impacto semântico presente.
- identificar os Packs privados da entrega e conferir os arquivos gerados e suas notas em `local-packs/library-release.json`.

### 2. Executar o preflight

Antes de alterar a versão:

1. executar os testes completos;
2. validar o TypeScript;
3. executar a verificação arquitetural;
4. gerar o build de produção;
5. realizar validação manual nos fluxos visuais alterados, em desktop e iPad quando aplicável.

O preflight é uma validação de qualidade e não deve depender de uma versão nova já registrada. Enquanto não houver um script agregado exclusivo, seus comandos são:

```powershell
pnpm run test
pnpm exec tsc --noEmit
pnpm run check:architecture
pnpm run build
```

### 3. Determinar a versão

- aplicar `PATCH`, `MINOR` ou `MAJOR` conforme a convenção deste documento;
- considerar todas as mudanças desde a última entrega, não apenas a alteração mais recente;
- registrar a justificativa quando houver quebra de contrato ou migração de dados.

### 4. Reconciliar a documentação

- atualizar o changelog com mudanças relevantes para usuários e mantenedores;
- revisar e atualizar obrigatoriamente o `README.md` da raiz para que a versão,
  descrição das funcionalidades, instruções, estrutura e links apresentados na
  página inicial do GitHub correspondam ao estado da entrega;
- atualizar contratos de domínio, arquitetura, persistência, Packs e guias afetados;
- fechar no backlog somente itens efetivamente concluídos;
- registrar novas pendências encontradas sem tentar resolvê-las fora do escopo da entrega;
- não alterar documentos sem relação com o lote apenas para fazê-los parecer atuais.

Documentos que funcionam como contrato arquitetural ou de domínio devem preferencialmente acompanhar a implementação que os altera. O comando `versione` faz a reconciliação final, mas não substitui essa disciplina durante o desenvolvimento.

### 5. Atualizar a versão

- alterar a versão em `package.json`;
- criar a seção correspondente em `CHANGELOG.md`;
- atualizar a versão corrente exibida no `README.md` da raiz;
- atualizar as demais referências explícitas à versão corrente.

### 6. Executar a validação final

Após as alterações de release:

1. executar `pnpm run check`, incluindo a validação de versão e changelog;
2. executar novamente `pnpm run build`;
3. executar `git diff --check`;
4. revisar exatamente os arquivos que entrarão no commit.
5. Se houver Packs na entrega, executar `pnpm run packs:publish --dry-run` com `--pack ID` para cada Pack selecionado. Informar IDs e versões do lote antes de fazer o push e resolver qualquer divergência antes de prosseguir.

Se uma alteração de documentação ou release tocar código executável, os testes completos devem ser repetidos antes do commit.

### 7. Criar o commit

- adicionar somente os arquivos pertencentes à entrega;
- usar uma mensagem que represente o lote completo;
- não criar commit quando qualquer validação estiver pendente ou tiver falhado;
- confirmar o identificador do commit e que não restaram mudanças acidentais.

### 8. Executar o push

O repositório canônico é `https://github.com/thmod-on/SoulForge.git`, informado pelo usuário como sendo de sua propriedade. Um pedido explícito de `versione` autoriza o push da entrega validada para esse remoto.

- na branch `main`, o comando `versione` constitui autorização expressa para executar `git push origin main`, mesmo sendo a branch principal e mesmo quando esse envio dispara o workflow de publicação do site; não solicitar uma confirmação adicional apenas por esses efeitos esperados;
- por padrão, enviar a branch atual para sua contraparte em `origin`;
- quando a branch ou o destino forem ambíguos, interromper e pedir confirmação;
- nunca executar push apenas porque existem commits locais: é necessário o comando `versione` ou outra solicitação explícita do usuário;
- após o envio, confirmar que a branch local está sincronizada com o remoto.

Durante o `versione`, desabilitar os prompts de Git e do Git Credential
Manager apenas no processo do push. No PowerShell, para `main`:

```powershell
$previousPrompt = $env:GIT_TERMINAL_PROMPT
$previousInteractive = $env:GCM_INTERACTIVE
try {
  $env:GIT_TERMINAL_PROMPT = '0'
  $env:GCM_INTERACTIVE = 'false'
  git -c credential.interactive=false push origin main
  $pushExitCode = $LASTEXITCODE
} finally {
  $env:GIT_TERMINAL_PROMPT = $previousPrompt
  $env:GCM_INTERACTIVE = $previousInteractive
}
```

Se o push falhar por autenticação, informar o hash validado e abrir o login em
uma etapa explícita com `git credential-manager github login --browser`. A
pessoa conclui a autenticação diretamente no navegador. Após o login,
conferir o hash local e o remoto. Se o hash já estiver no remoto, retomar pela
verificação da publicação. Se o remoto ainda estiver no pai do commit, repetir
o push do mesmo commit com os prompts desabilitados. Uma divergência exige
revisão antes de novo envio. A retomada reutiliza a versão e o commit validados.

### 9. Verificar a publicação

Quando as ferramentas permitirem:

- conferir o GitHub Actions;
- conferir a publicação no Cloudflare Worker;
- reportar falhas de CI ou publicação sem ocultar o estado do push já realizado.

O GitHub Actions publica automaticamente a branch `main` no Cloudflare Worker.
Não é necessário manter um servidor próprio em execução.

### 10. Publicar os Packs privados da entrega

Após confirmar que a versão compatível do app entrou em produção, executar
`pnpm run packs:publish --app-version X.Y.Z` com a mesma seleção do dry-run.
Confirmar as versões no catálogo. Os arquivos são mantidos no R2 privado
fora do Git e do build público. Se o envio falhar, relatar separadamente o
estado do app e o da Biblioteca. Repetir somente o envio dos Packs, usando a
mesma versão do app já publicada.

## Condições de interrupção

O fluxo deve parar antes do commit e do push se:

- testes, TypeScript, arquitetura, build ou validação de release falharem;
- houver dúvida material sobre o incremento semântico;
- existirem alterações locais de origem ou escopo incertos;
- a documentação necessária não puder ser reconciliada com segurança;
- credenciais, branch ou remoto impedirem a publicação.

Uma falha não autoriza descartar mudanças do usuário. As alterações preparatórias feitas pelo processo permanecem visíveis, e o bloqueio deve ser explicado objetivamente para correção ou decisão.

## Changelog

O changelog registra mudanças percebidas por usuários e mantenedores. Evite detalhes internos sem impacto no uso, como mera reorganização de arquivos. Entradas acumuladas durante o desenvolvimento devem ser consolidadas sob a versão definida por `versione`, sem criar versões intermediárias para cada pequena alteração.

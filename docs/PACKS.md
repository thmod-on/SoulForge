# Packs

## Padrão editorial de Packs

Todo Pack gerado pelo SoulForge deve seguir estas regras:

- o nome visível usa o formato `Origem - Foco`, por exemplo `Core - Ancestralidades` e `Hope & Fear - Domínios`;
- não incluir a palavra “Daggerheart” no nome visível do Pack;
- escrever manifestos, Definitions, resumos e instruções em português do Brasil;
- salvar arquivos JSON em UTF-8 e revisar caracteres especiais, acentos e pontuação antes de gerar o arquivo `.soulforge-pack.json`;
- preservar, entre parênteses, um nome original em inglês apenas quando ele for necessário para reconhecimento ou quando a tradução não for um nome próprio consolidado;
- manter a origem, licença e condição de distribuição nos metadados do manifesto, não no nome visível.

> Importação local: o SoulForge aceita um ou vários arquivos JSON com extensão
> recomendada `.soulforge-pack.json`. Cada arquivo usa
> `format: "soulforge-pack-v1"` e contém `manifest` e `definitions`. O lote
> completo é validado antes da confirmação e persistido em uma única transação,
> sem deixar uma instalação parcial quando houver arquivo ou conflito inválido.
> A remoção também remove as Definitions daquele Pack e pode deixar referências
> indisponíveis em personagens existentes.

## Propósito

Packs são unidades versionadas de conteúdo declarativo. Eles fornecem
Definitions reutilizáveis para o catálogo, como cartas, itens, classes,
domínios, ancestralidades, comunidades, transformações, condições e Features.

Um Pack não contém personagens, campanhas nem estado de jogo.

## Estrutura

Cada Pack possui um manifesto e arquivos de conteúdo. O pacote demo é a referência inicial:

```text
packs/<pack-id>/
  manifest.json
  cards/
  domains/
  items/
  classes/
  ancestries/
  communities/
  conditions/
```

Pastas sem conteúdo não precisam existir. Cada arquivo JSON representa uma única Definition independente.

## Manifesto

O manifesto identifica o Pack e informa, no mínimo:

- `id`: identificador único e estável;
- `name`: nome apresentado ao usuário;
- `version`: versão do conteúdo;
- `description`: descrição curta do Pack.

O identificador de um Pack nunca deve ser reutilizado para outro conteúdo.

## Conteúdo

Os arquivos seguem as convenções descritas em [JSON_CONVENTIONS.md](JSON_CONVENTIONS.md). Em especial:

- propriedades usam `camelCase` em inglês;
- IDs são estáveis e independem do nome exibido;
- conteúdo é declarativo; regras específicas não devem ser codificadas na interface;
- relações entre Definitions usam IDs.

### Modificadores de ficha em Features

Features podem declarar `sheetModifiers` para efeitos mecânicos que o
SoulForge sabe calcular. Cada modificador é estruturado e validado na
importação; textos em `summary` nunca geram efeitos automáticos.

- `resource-max`: aumenta o máximo de um recurso (`resourceId` e `amount`);
- `defense`: altera uma defesa fixa (`field` e `amount`);
- `defense-per-proficiency`: altera Evasão, Limiar menor ou Limiar maior
  proporcionalmente à Proficiência.

Modificadores passivos podem declarar condições estruturadas. `resource-minimum`
exige um `resourceId` não vazio e um `minimum` inteiro positivo; o bônus só é
calculado quando o valor atual atende ao limite. A condição não cria estado
persistido nem autoriza inferência a partir do texto da Feature.

`no-active-weapons` exige que nenhuma arma primária ou secundária esteja em
Equipados. Uma entrada equipada com Definition indisponível suspende o efeito
até que o item possa ser identificado. A mesma condição pode ser usada em
`grantedWeapon`, que declara o nome, a categoria, o alcance, o tipo de dano,
os dados por ponto de Proficiência e o campo de escolha do atributo de teste.
A arma concedida é derivada da Feature ativa e fica fora do inventário salvo.

O estado variável — por exemplo, quantos espaços de Estresse estão marcados —
continua pertencendo ao personagem. O Pack declara somente a regra reutilizável.

### Features ativáveis

Features com custo, duração e modificadores temporários devem declarar `activation` de forma estruturada. Consulte [FEATURE_EFFECTS.md](FEATURE_EFFECTS.md) para o contrato, os custos por recurso ou marcador e as condições de término suportadas.

Marcadores e efeitos podem reagir a `session`, `short-rest`, `long-rest` ou `any-rest`. Durante a importação, `short-rest` declarado por arquivos legados é normalizado para `any-rest`, pois antes representava qualquer descanso; em Packs novos, `short-rest` significa somente descanso breve.

### Itens oficiais

Um pack de itens pode declarar, além dos campos comuns, `weaponProfile` e `armorProfile`. Esses metadados registram os dados oficiais de arma e armadura sem depender da interpretação de descrições livres.

- `weaponProfile`: categoria primária ou secundária, atributo de ataque, alcance, dano, tipo de dano e carga em mãos;
- `armorProfile`: Pontos de Armadura e os dois limiares-base;
- `combatModifiers`: somente modificadores que o SoulForge aplica automaticamente enquanto o item estiver equipado.

O Core e *Hope & Fear* não recebem um peso universal nem uma capacidade geral de mochila no SoulForge. Por isso, seus itens oficiais usam `weight: 0`: o aplicativo não impõe limite de armas, poções ou itens similares. A carga em mãos das armas continua declarada em `weaponProfile.burden`; limites narrativos e de quantidade ficam a critério da mesa.

O publicador e a auditoria dos bundles oficiais de itens Core e Hope & Fear
exigem perfis de arma e armadura válidos. Essa checagem roda em
`scripts/validate-official-item-profiles.ts`. Na PWA, a validação de
importação e restauração aceita perfis legados e valida a estrutura e os
metadados do Pack. As revisões da ITM-006 preservam os IDs e os ajustes
pessoais existentes. [Mecânicas de itens](ITEM_MECHANICS.md)

Quando um Pack acrescentar Classes, Subclasses, Features ou conteúdo de progressão, ele deve ser compatível com o ruleset ativo. As regras comuns do Core são definidas em [PROGRESSION_IMPLEMENTATION.md](PROGRESSION_IMPLEMENTATION.md); um Pack não deve sobrescrevê-las implicitamente.

## Ciclo de vida

Um Pack pode ser instalado, atualizado ou removido. A administração de Packs pertence a Configurações; o Compendium consulta o conteúdo disponibilizado por eles.

O backup completo pode preservar Packs já instalados para recuperação do mesmo
ambiente. Já o arquivo de conteúdo compartilhável nunca inclui Packs externos:
ele compartilha somente Definitions `local` e complementos, evitando redistribuir
conteúdo cuja origem não pertence à pessoa que exporta.

Remover ou atualizar um Pack não altera silenciosamente um personagem. Antes da
confirmação, o SoulForge analisa as Definitions que podem desaparecer e mostra,
por ficha, as referências afetadas: identidade, Domínios, cartas, itens,
Condições, Transformações, Features, marcadores e escolhas persistidas. A ação
continua disponível mediante confirmação reforçada; personagens, estados e
overrides nunca são apagados. Se o mesmo ID voltar a ser instalado, a referência
é resolvida novamente de forma automática.

Ajustes pessoais de itens são patches esparsos externos ao Pack. Uma atualização
preserva o ajuste e pede revisão somente quando a nova versão também altera um
campo sobreposto; consulte [Mecânicas de itens](ITEM_MECHANICS.md).

### Biblioteca privada

Durante o período privado de testes, os Packs do grupo podem ser
disponibilizados pela **Biblioteca privada**. Os bundles continuam fora do Git,
do build, do Service Worker e de URLs públicas: o Worker os lê de um bucket R2
privado somente depois de validar uma sessão de uma conta autorizada.

Em um dispositivo novo, a biblioteca é instalada uma única vez após o login.
Depois disso, o SoulForge consulta a Biblioteca após o login, quando recupera
a conexão e ao voltar ao primeiro plano. É possível consultar imediatamente
em **Configurações → Packs → Verificar agora**. Cada Pack instalado tem uma
única linha com sua origem, versão e atualização disponível. A última consulta
bem-sucedida e o resultado das atualizações aparecem no topo da aba.

Packs gerenciados pela Biblioteca recebem versões mais novas automaticamente
após validação de integridade e impacto. Se houver uma edição, criação ou
progressão em andamento, a aplicação aguarda a saída desse fluxo. A aba
**Packs** indica quantas atualizações precisam de revisão. **Revisar atualização**
abre um diálogo com as versões e as fichas afetadas. Para um Pack de arquivo,
use **Usar versão da Biblioteca** e revise a mesma comparação. Ao cancelar
ou confirmar, a lista mantém a posição e o foco volta ao Pack. Atualizações
automáticas aguardam o fechamento do diálogo.

Para instalar um Pack novo ou removido, expanda **Disponíveis para instalar**
e use **Instalar** na entrada correspondente. Os Packs existentes permanecem
disponíveis offline ou durante falhas de autenticação, rede e validação.

O bundle privado **Hope & Fear – Comunidades** reúne seis comunidades e as
Features correspondentes. Para testar antes da publicação, importe
`daggerheart-hope-and-fear-communities.soulforge-pack.json` ao lado de
**Core – Comunidades**. Os dois Packs oferecem 15 opções. [Guia de Comunidades](COMMUNITIES.md)

Para publicar uma revisão, mantenha os bundles em `local-packs/imports/`, crie
`local-packs/library-release.json` a partir de
`docs/PACK_LIBRARY_RELEASE.example.json` e execute primeiro:

```bash
pnpm run packs:publish --dry-run
pnpm run packs:publish --app-version X.Y.Z
```

Use `--pack ID` para limitar o lote, repetindo a opção para cada Pack. O
publicador utiliza o validador do app e exige distribuição privada, fonte,
nota de atualização e a declaração de que as artes são originais ou licenciadas.
O dry-run compara o catálogo remoto, informa os uploads e pula artefatos
idênticos. Se o SHA-256 mudou, incremente a versão do Pack. Execute um lote
por vez. O envio real confere a versão compatível do app em produção, envia
e verifica os arquivos do lote e troca o catálogo por último. As demais
entradas são preservadas. Em caso de falha, repita apenas a publicação do
lote com a mesma versão do app. Consulte o [fluxo de release](RELEASES.md).

## Validação antes de instalar ou publicar

- validar sintaxe JSON;
- validar IDs únicos dentro do catálogo;
- validar referências entre Definitions;
- conferir compatibilidade com a versão do modelo de domínio;
- construir e testar o aplicativo com o Pack carregado.

## Conteúdo oficial e Packs privados

Packs que reproduzem conteúdo do Daggerheart SRD ou outro material da Darrington Press devem seguir [CONTENT_POLICY.md](CONTENT_POLICY.md).

Em especial, um Pack oficial destinado exclusivamente ao uso privado deve ficar em `local-packs/`, fora do controle de versão e do build público. Ele nunca deve ser importado por `src/content/installedPacks.ts`, incluído em `packs/` ou enviado a uma origem pública sem uma revisão explícita da licença e autorização aplicável.

### Organização de packs locais

Para facilitar a importação manual, `local-packs/` separa o material de trabalho dos arquivos prontos para uso:

```text
local-packs/
  imports/  # arquivos .soulforge-pack.json prontos para importar
  sources/  # manifestos, definitions, revisões e material de trabalho por tipo
  scripts/  # geradores locais de packs
```

Os arquivos em `imports/` devem permanecer em uma única pasta, com nomes completos e estáveis. Os geradores locais escrevem suas fontes em `sources/` e os bundles importáveis em `imports/`.

### Conferir Brigão, Mago e posturas no servidor local

Abra o endereço usado no teste, por exemplo `http://127.0.0.1:5173/`, e
use **Configurações → Packs → Importar Pack local** para atualizar estas instalações
pelos arquivos atuais de `local-packs/imports/`:

- `daggerheart-core-classes-and-subclasses.soulforge-pack.json` (`2.1.2-local`)
  contém o modificador de Conjurar Escudo e o catálogo de Forma Bestial do
  Druida. As 20 formas de perfil fixo podem ser ativadas conforme o tier da
  ficha, inclusive por Evolução. Fera Lendária, Fera Mítica e os dois Híbridos
  podem ser compostos e ativados com escolhas de origem e benefícios. A ficha
  guarda IDs das escolhas; a atualização do Pack recalcula os valores. O
  Híbrido Mítico aceita uma origem composta de Tier 3 quando suas escolhas
  internas estiverem completas; somente o custo e o perfil do Híbrido Mítico
  se aplicam. A geração repetida produziu SHA-256
  `CD5E96993A1AAB49BF47B27EEC28884D1DF704516BB2B3E57F7CB331EDFEA356`;
- `daggerheart-hope-and-fear-classes-and-subclasses.soulforge-pack.json`
  (`2.0.2-local`) contém Eu Sou a Arma e o catálogo de posturas. A atualização
  acrescenta os metadados de postura ativa, Foco e defesa da CLS-004. Os IDs
  e as escolhas salvas na `2.0.1-local` são preservados. A cópia da Biblioteca
  será atualizada no fluxo de publicação autorizado.

O navegador conserva os Packs instalados por origem. Um Core de teste com a
mesma versão pode ter sido instalado antes da inclusão do modificador. A
reimportação pelo ID atualiza as Definitions e preserva as fichas e escolhas.
Se a ficha do Druida não mostrar **Forma Bestial** em Aptidões, confira na prévia
da importação a mudança para `2.1.2-local` e confirme
**Atualizar Pack**. Foi observada uma instalação local `2.1.0-local` sem o
catálogo na Feature, apesar de o manifesto já anunciá-lo.
Com um Pack anterior a `2.1.2-local`, as quatro composições permanecem apenas
para consulta. A atualização conserva os IDs das formas e as fichas existentes.
Depois da confirmação, verifique Golpe do Brigão sem armas em Equipados,
Conjurar Escudo com a Especialização e as escolhas do Artista Marcial.

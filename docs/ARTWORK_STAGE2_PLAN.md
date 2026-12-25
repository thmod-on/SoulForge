# Estágio 2 das artes de cartas

## Objetivo

Permitir a associação das artes de cartas aprovadas que excedem o limite atual, sem aumentar indefinidamente o download inicial da PWA. A pessoa continua consultando regras e usando a ficha sem conexão; uma imagem de detalhe ainda não visitada pode ficar indisponível offline, com indicação clara e sem ocultar o texto.

Este plano acompanha a implementação por etapas em MODO SOLO. A etapa 1 foi concluída; as etapas de interface, cache e associação das quatro artes seguem pendentes. Versão, commit e push seguem o comando `versione`.

## Estado verificado

- `src/content/cardArtworkManifest.json` associa exatamente **40 IDs de cartas** a 40 arquivos em `public/assets/cards/generic/`. O resolvedor ainda oferece a mesma URL para lista e detalhe, com as revisões anteriores preservadas.
- `output/artwork/` contém quatro pares de detalhe e miniatura WebP: `healing-hands`, `midnight-spirit`, `soldiers-bond` e `tell-no-lies`. Os oito arquivos somam 476.464 bytes. Os IDs foram conferidos no Pack Core e a pessoa usuária confirmou que são as versões finais geradas em conjunto para o SoulForge. `output/` permanece intocado até a incorporação.
- O Compendium, a ficha, a criação, a progressão e o descanso usam `card.image` em superfícies de tamanhos diferentes. Parte das listas usa `background-image`, que não oferece carregamento preguiçoso nativo.
- `vite.config.ts` inclui WebP/JPEG/PNG no precache global e exclui apenas os banners de detalhe das classes. O orçamento automatizado em `scripts/check-performance-budget.mjs` limita o precache a **10 MiB**, embora a política cite 15 MiB como gatilho de revisão obrigatória. A implementação deve respeitar o limite efetivo de 10 MiB.
- `pnpm run artwork:derive` gera WebP de detalhe e miniatura. O manifesto e sua verificação automatizada foram entregues na etapa 1. A política vigente está em [ASSET_POLICY.md](ASSET_POLICY.md), o comportamento offline em [PWA_OFFLINE.md](PWA_OFFLINE.md) e o acompanhamento das próximas etapas em [BACKLOG.md](BACKLOG.md).

## Contrato proposto

1. Um manifesto de **apresentação** relacionará cada ID estável de carta às URLs de miniatura e detalhe, dimensões, bytes, MIME, SHA-256, origem, autorização/licença e dados de geração disponíveis. Ele não alterará `CardDefinition`, Character ou Pack. Imagens fornecidas pelo usuário e pelo Pack conservam a prioridade atual.
2. O resolvedor central oferecerá a representação adequada ao contexto: miniatura para grades e escolhas; detalhe somente quando a carta for aberta. Uma arte legada sem miniatura terá transição explícita até sua derivação. Revisões de URL continuarão impedindo que a PWA mostre uma imagem antiga após substituição.
3. O precache conservará casca, ícones, fallbacks e miniaturas que couberem no orçamento. Detalhes de cartas sairão do precache global e entrarão em cache de execução com limites de entradas e idade. A regra não afetará imagens próprias ou URLs fornecidas por Packs. O texto da carta continuará acessível sem a imagem.
4. Na falta de imagem ou conexão, a área visual exibirá o fallback existente e uma explicação curta, acessível quando for relevante: **“Arte ainda não disponível offline”**. Uma falha de imagem não bloqueará escolha, detalhe ou leitura.

## Etapas e entregáveis

| Etapa | Entregável | Como verificar antes de avançar |
| --- | --- | --- |
| **0. Inventário e base de comparação** | Relação dos 40 IDs atuais e de cada arte pendente com ID, origem, autorização, dimensões, peso e estado de aprovação; medidas de build/precache e captura das telas de carta em desktop e iPad horizontal. | Nenhuma associação por nome aproximado; os quatro pares encontrados são confirmados individualmente. O relatório registra bytes atuais e orçamento disponível. |
| **1. Manifesto e validador (`ART-001`)** | Manifesto único para as artes incorporadas, resolvedor ainda compatível com as URLs atuais e verificador ligado a `pnpm run check`. | O verificador rejeita ID duplicado ou inexistente, arquivo ausente, MIME/formato incorreto, dimensão/peso fora da política, hash divergente e falta de origem/autorização. Os 40 casos existentes continuam resolvendo a mesma arte; testes usam fixtures isoladas. |
| **2. Duas representações na interface** | Miniaturas derivadas das artes legadas e API de apresentação que escolhe miniatura ou detalhe; listas com carregamento preguiçoso e detalhe carregado ao abrir. | Compendium, ficha, criação, progressão e descanso mostram a arte correta e mantêm prioridade de usuário/Pack. Foco, rolagem, recorte, texto e ações resistem a imagem ausente, lenta ou corrompida. Comparar desktop e iPad horizontal. |
| **3. Cache e experiência offline** | Configuração do Service Worker para excluir detalhes do precache e guardá-los sob demanda, com limites e expiração; fallback e mensagem de indisponibilidade offline. | Build e `pnpm run check:performance` passam abaixo de 10 MiB. Instalação limpa e atualização de uma PWA anterior preservam fichas; após visitar um detalhe online, reabri-lo offline usa o cache; detalhe não visitado mostra texto e fallback. Validar limpeza/expiração do cache e retorno da conexão. |
| **4. Lote de artes aprovadas** | Associação dos quatro pares encontrados, e de outros pares aprovados identificados no inventário, pelos IDs exatos; registro de proveniência e direção visual em `CARD_ARTWORK.md`/manifesto. | Cada imagem está correta em miniatura e detalhe, inclusive offline após visita; nenhuma carta errada recebe arte; a segunda execução da geração/verificação é determinística. Registrar precache antes/depois, `pnpm run check`, `pnpm run build` e inspeção visual. |

As etapas 1 a 3 formam a migração técnica necessária antes de ultrapassar 40 associações. A etapa 4 pode ser dividida em lotes pequenos, cada qual com inventário, validação e registro próprios. Uma etapa só é marcada como concluída quando os critérios daquela linha tiverem evidência registrada.

## Definições e dependências antes das próximas etapas

| Assunto | Situação | Quando resolver |
| --- | --- | --- |
| Origem e uso dos quatro pares em `output/artwork/` | **Resolvido em 24/12/2026:** a pessoa usuária confirmou que são as versões finais das cartas geradas em conjunto para o SoulForge, ainda não associadas por causa do limite de tamanho e armazenamento. Registrar essa origem no manifesto; ferramenta e data exatas de geração permanecem desconhecidas e não serão inventadas. | Incorporar somente após as etapas técnicas e a conferência dos hashes do inventário. |
| Detalhes ainda não visitados offline | **Comportamento proposto:** o texto e as ações permanecem disponíveis, com fallback e indicação de que a arte ainda não está em cache. O pedido para iniciar a etapa 0 autoriza o inventário; confirmar a experiência antes de concluir a etapa 3. | Antes de mudar o Service Worker e a apresentação offline. |
| Miniaturas no precache | **Critério proposto:** incluir todas se o build continuar abaixo do limite efetivo de 10 MiB; caso contrário, medir a redução necessária e decidir quais são essenciais antes de publicar. | Após derivar miniaturas na etapa 2, antes da etapa 3. |
| Arte avulsa `guardians-ward.webp` e quatro JPEGs com procedência apenas no changelog | **Registrados na etapa 1** com a referência editorial disponível, sem atribuir ferramenta, data ou licença desconhecida. Não remover nem converter por inferência. | Reavaliar somente se houver nova evidência de origem. |
| Capturas e teste na PWA de iPad | **Verificação ambiental pendente.** A origem local da sessão de inventário não respondeu; a aba mostrou conteúdo em cache e imagens vazias. | Repetir capturas antes da etapa 2; validar PWA física antes de concluir a etapa 3/4. |

## Pontos de atenção

- **Cache existente:** o teste de atualização deve partir de uma PWA instalada com as URLs atuais e confirmar que uma revisão de arte nova não reutiliza um arquivo antigo. A implantação de uma nova estratégia de cache não deve apagar fichas ou Packs locais.
- **Imagens legadas:** há JPEGs entre as 40 artes. A derivação de miniaturas não deve ampliar imagens nem alterar o recorte aprovado. Converter o detalhe para WebP é opcional quando a fonte existente já atende à política; registrar exceções no manifesto.
- **Orçamento:** o teste automatizado de 10 MiB é a barreira operacional. Medir também memória e rolagem no iPad conforme `ART-003`; resultado de viewport não substitui a validação na PWA física.
- **Direitos e origem:** as quatro versões finais foram confirmadas pela pessoa usuária como artes geradas em conjunto para o SoulForge. Registrar essa informação e conferir cada arquivo pelo hash antes de levá-lo a `public/`, conforme [CONTENT_POLICY.md](CONTENT_POLICY.md).
- **Escopo:** esta entrega cobre artes de cartas. O manifesto pode ter formato extensível, mas classes, itens, condições e pacotes visuais opcionais do Estágio 3 não entram nesta migração.

## Documentação e continuidade

Durante cada etapa, atualizar a linha correspondente abaixo antes de uma verificação longa e ao encerrá-la. Registrar o último arquivo alterado, resultados observados, decisão pendente e próximo comando/cenário. Quem retomar lê este documento, `git status --short` e o último registro; não deve presumir que `output/` pode ser descartado.

| Etapa | Estado | Evidência e ponto de retomada |
| --- | --- | --- |
| 0. Inventário | Em andamento | Inventário técnico, IDs, dimensões, bytes, hashes e baseline de precache registrados em [CARD_ARTWORK_STAGE2_INVENTORY.md](CARD_ARTWORK_STAGE2_INVENTORY.md). Origem e aprovação dos quatro pares confirmadas pela pessoa usuária. Falta repetir a captura visual com a origem local acessível. |
| 1. Manifesto | Concluída em 24/12/2026 | As 40 artes têm ID, arquivos, dimensões, bytes, MIME, SHA-256, origem e autorização no manifesto. Miniatura e detalhe ainda apontam ao mesmo arquivo legado. O verificador usa IDs conferidos em lista pública e, quando disponíveis, os Packs privados locais. `check:artwork`, 5 testes do validador, 67 testes do resolvedor, 692 testes da aplicação, 31 do Worker, tipos e arquitetura passaram. A geração do índice foi determinística. O build encerrou com código 0 e o orçamento passou com 8.630,9 KiB de precache (limite 10 MiB) e 148,9 KiB de JS gzip (limite 150 KiB). O Worker e o build precisaram rodar fora do sandbox local, que impedia o Miniflare de iniciar e o build de encerrar. Antes do `versione`, `pnpm run check` parava na regra de release por falta da nova versão. |
| 2. Interface | Pendente | Usar o manifesto para miniatura e detalhe separados. Antes de alterar as telas, repetir a captura visual de base em desktop e iPad horizontal, pendente desde a etapa 0. |
| 3. Cache/offline | Pendente | Aguardar as URLs de miniatura e detalhe da etapa 2. |
| 4. Lotes aprovados | Pendente | Aguardar validação técnica das etapas 1 a 3 e conferir os arquivos finais pelos hashes do inventário. |

Ao executar, atualizar [ASSET_POLICY.md](ASSET_POLICY.md) e [PWA_OFFLINE.md](PWA_OFFLINE.md) com o comportamento efetivo, [UI_PATTERNS.md](UI_PATTERNS.md) com o fallback visual, [CARD_ARTWORK.md](CARD_ARTWORK.md) com o inventário editorial e [BACKLOG.md](BACKLOG.md) com `ART-001`/`ART-003`. Registrar no histórico de cada lote as telas e tamanhos testados. README, changelog e versão da aplicação seguem o próximo `versione`.

## Direção para as etapas seguintes

Adotar detalhe sob demanda e miniaturas leves nas listas, mantendo no precache somente o conjunto que respeitar o limite de 10 MiB. A arte de detalhe ainda não visitada pode faltar offline; o texto e as ações da carta permanecem disponíveis. As confirmações e medições acima precedem as etapas que alteram esse comportamento ou incorporam os quatro pares.

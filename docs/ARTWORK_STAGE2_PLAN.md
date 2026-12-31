# Estágio 2 das artes de cartas

## Objetivo

Permitir a associação das artes de cartas aprovadas que excedem o limite atual, sem aumentar indefinidamente o download inicial da PWA. A pessoa continua consultando regras e usando a ficha sem conexão; uma imagem de detalhe ainda não visitada pode ficar indisponível offline, com indicação clara e sem ocultar o texto.

Este plano acompanha a implementação por etapas em MODO SOLO. As etapas 1 e 2 foram concluídas. A etapa 3 foi validada no navegador de desktop e aguarda confirmação na PWA instalada em iPad físico. Os quatro pares aprovados foram incorporados no build local da etapa 4 para que cache e artes possam ser testados juntos no iPad. Versão, commit e push seguem o comando `versione`.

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
| Detalhes ainda não visitados offline | **Decidido pela pessoa usuária:** o texto e as ações permanecem disponíveis; o símbolo do SoulForge representa a imagem ausente e uma indicação explica que a arte ainda não está disponível offline. | Implementado na etapa 3; validar na PWA instalada. |
| Miniaturas no precache | **Resolvido:** as 40 miniaturas cabem no limite efetivo de 10 MiB. Os detalhes saem do precache. | Medido após o build da etapa 3. |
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
| 2. Interface | Concluída em 24/12/2026 | 40 miniaturas WebP de 384 × 384 foram derivadas dos detalhes existentes (1.252.494 bytes), com segunda geração idêntica. Compendium, ficha, criação, progressão, ativação e descanso usam miniatura nas listas; os detalhes preservam as URLs anteriores. Compendium e ficha foram inspecionados em desktop 1280 × 720 e viewport de iPad horizontal 1024 × 768: miniaturas na lista, arte integral no detalhe, texto e ações acessíveis. Passaram 696 testes da aplicação, 8 testes Node, 31 do Worker, TypeScript, arquitetura, validador e build. O orçamento passou com 9.854,3 KiB de precache (limite 10 MiB), deixando cerca de 385,7 KiB livres. A captura anterior à mudança não foi obtida; a etapa 0 conserva essa limitação, e a validação na PWA física permanece para as etapas 3/4. |
| 3. Cache/offline | Implementada localmente em 25/12/2026; validação PWA pendente | O Service Worker gerado mantém as miniaturas no precache e exclui os detalhes. `card-detail-artwork` usa `CacheFirst`, 64 entradas e 90 dias. Cartas sem arte ou com falha usam o símbolo do SoulForge; a falha offline do detalhe mostra uma explicação. Build e orçamento passaram com 105 entradas e 5.246,0 KiB de precache, JS gzip 149,3 KiB e CSS gzip 40,0 KiB. Passaram 698 testes da aplicação, 8 testes Node, 31 do Worker, tipos, arquitetura e validador. O Compendium foi inspecionado em desktop 1280 × 720 e viewport de iPad horizontal 1024 × 768: listas e modal sem arte mantiveram símbolo, texto e ações legíveis. A retomada abaixo registra a instalação limpa, a atualização e o uso offline no desktop. A incorporação local avançou após a validação no desktop. A validação física continua pendente. |
| 4. Lotes aprovados | Incorporado localmente | Quatro pares aprovados associados pelos IDs do Core e copiados após conferência dos oito SHA-256. O catálogo passa a 44 cartas com arte. A barreira transitória de 40 associações deu lugar à checagem do build, que exige miniaturas no precache, detalhes sob demanda e orçamento de 10 MiB. |

### Retomada da validação da etapa 3

O build atualizado gerou 105 entradas no precache. `pnpm run check:performance` passou com 5.246,1 KiB de precache, 149,3 KiB de JavaScript gzip e 40,0 KiB de CSS gzip. Em duas origens locais isoladas, o navegador instalou o Service Worker do zero e atualizou um build do commit `17fee1a` (`0.50.3`). Após a ativação e a limpeza do precache antigo, a ficha sintética permaneceu no IndexedDB. Nos dois cenários, com o servidor inacessível, a aplicação reabriu e listou a ficha. A miniatura e o detalhe visitado estavam disponíveis. O detalhe ainda não visitado falhou sem rede e voltou a carregar quando a origem foi restaurada.

A simulação interrompeu o acesso ao servidor local. A mensagem de falha offline tem cobertura automatizada com `navigator.onLine` falso. Em outra origem de teste, o Service Worker removeu uma entrada com idade simulada de 91 dias e preservou outra de 89 dias. Sem rede, a miniatura e o detalhe de 89 dias continuaram disponíveis. O detalhe expirado voltou a carregar com a rede. Falta observar a mensagem e a retomada automática na PWA de um iPad físico.

### Roteiro no iPad físico

1. Com a PWA já na versão que inclui a etapa 3 e com internet, abra **Compendium → Cartas**. Abra o detalhe de **Proteção Rúnica** e deixe **Liberar Caos** sem abrir no detalhe.
2. Ative o modo avião, confira que o Wi-Fi está desligado e reabra o SoulForge pelo ícone da Tela de Início. Confira se a ficha e as miniaturas continuam disponíveis.
3. Abra as duas cartas. **Proteção Rúnica** deve manter a arte integral. **Liberar Caos** deve mostrar o símbolo e “Arte ainda não disponível offline”. A descrição deve continuar legível.
4. Com **Liberar Caos** aberta, recupere a conexão. Aguarde a imagem e abra novamente a carta sem rede para confirmar o cache.

### Evidência do lote da etapa 4

Mãos Curativas, Espírito da Meia-noite, Laço de Soldado e Não Diga Mentiras somam 476.464 bytes de arte, dos quais 90.790 bytes são miniaturas. O precache passou de 5.246,1 para 5.335,3 KiB, com 109 entradas. O build confirmou as quatro miniaturas novas no precache e os quatro detalhes sob demanda. Passaram 698 testes da aplicação, 8 testes dos scripts, tipos, arquitetura, validador e orçamento de desempenho. A segunda geração do índice manteve o mesmo hash. No Compendium da PWA de desktop, as quatro cartas abriram com a miniatura de 384 × 384 na lista e o detalhe de 960 × 960 no modal, associados à carta correta. O roteiro no iPad físico usa a versão `0.50.4` publicada.

Ao executar, atualizar [ASSET_POLICY.md](ASSET_POLICY.md) e [PWA_OFFLINE.md](PWA_OFFLINE.md) com o comportamento efetivo, [UI_PATTERNS.md](UI_PATTERNS.md) com o fallback visual, [CARD_ARTWORK.md](CARD_ARTWORK.md) com o inventário editorial e [BACKLOG.md](BACKLOG.md) com `ART-001`/`ART-003`. Registrar no histórico de cada lote as telas e tamanhos testados. README, changelog e versão da aplicação seguem o próximo `versione`.

## Direção para as etapas seguintes

A `0.50.5` acrescenta Imprudente, Encrenqueiro, Retaliação Hedionda e Esmagador Corporal. O Compendium local exibiu os quatro pares corretos em desktop e em viewport de iPad de 1024 × 768. O catálogo chega a 48 cartas. O precache passou de 5.335,3 para 5.423,1 KiB, com 113 entradas. O roteiro de iPad físico pode ser executado com a `0.50.5`.

Adotar detalhe sob demanda e miniaturas leves nas listas, mantendo no precache somente o conjunto que respeitar o limite de 10 MiB. A arte de detalhe ainda não visitada pode faltar offline; o texto e as ações da carta permanecem disponíveis. As confirmações e medições acima precedem as etapas que alteram esse comportamento ou incorporam os quatro pares.

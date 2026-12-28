# Inventário inicial das artes de cartas — Estágio 2

Levantamento de 24/12/2026 para a [etapa 0 do Estágio 2](ARTWORK_STAGE2_PLAN.md). Este arquivo registra o estado anterior à migração; não associa novas imagens nem altera Packs ou fichas. A etapa 1 transferiu as associações existentes para `src/content/cardArtworkManifest.json`.

## Base técnica

| Medida | Resultado observado |
| --- | ---: |
| IDs associados em `src/content/cardArtwork.ts` | 40 |
| Arquivos em `public/assets/cards/generic/` | 40 |
| Peso desses arquivos | 4.720.227 bytes |
| Arquivos candidatos em `output/artwork/` | 8 arquivos, 4 pares |
| Peso dos candidatos | 476.464 bytes |
| Build PWA antes do lote | 105 entradas, 8.627,54 KiB de precache |
| Verificador de desempenho | JS gzip 148,7 KiB; CSS gzip 39,9 KiB; precache 8.628,0 KiB; aprovado |
| Limite automatizado de precache | 10 MiB; margem aproximada de 1.612 KiB |

O build gerou `dist/client/sw.js` e os arquivos da PWA. O processo permaneceu aberto após emitir o resultado e foi encerrado. `pnpm run check:performance` terminou com código 0. Os arquivos candidatos caberiam na margem atual se fossem adicionados isoladamente, mas ultrapassariam o gatilho arquitetural de 40 artes; miniaturas para todas as artes também precisam entrar na conta. A associação aguardará as etapas técnicas do plano.

## Medidas após a etapa 2

| Medida | Resultado observado em 25/12/2026 |
| --- | ---: |
| Miniaturas WebP derivadas das 40 artes | 40 arquivos de 384 × 384; 1.252.494 bytes |
| Arquivos de arte de cartas incorporados | 80 arquivos; 5.972.721 bytes |
| Precache após o build | 145 entradas; 9.853,84 KiB |
| Verificador de desempenho | JS gzip 148,9 KiB; CSS gzip 39,9 KiB; precache 9.854,3 KiB; aprovado |
| Margem até o limite automatizado | aproximadamente 385,7 KiB |

As miniaturas foram derivadas dos detalhes originais com `sharp 0.35.5`, mantendo o quadro completo. Uma segunda derivação produziu bytes e SHA-256 idênticos. Os detalhes e suas revisões de URL não mudaram. O limite de 40 associações permanece no verificador até a etapa de cache sob demanda.

## Medidas após a implementação local da etapa 3

| Medida | Resultado observado em 24/12/2026 |
| --- | ---: |
| Precache após retirar detalhes de cartas | 105 entradas; 5.245,58 KiB |
| Verificador de desempenho | JS gzip 149,3 KiB; CSS gzip 40,0 KiB; precache 5.246,1 KiB; aprovado |
| Cache de execução de detalhes incorporados | `card-detail-artwork`, 64 entradas, 90 dias |

O Service Worker gerado manteve as miniaturas e excluiu os arquivos de detalhe do precache. O teste local em desktop confirmou instalação, atualização e uso offline. A validação no iPad físico permanece pendente e pode usar o build com o lote seguinte.

## Artes já associadas

Todos os arquivos abaixo têm dimensão de 960 × 960. A coluna **Rastro** indica onde a origem já foi registrada: **D** = ID e arte descritos em [CARD_ARTWORK.md](CARD_ARTWORK.md); **G** = lote de seis artes originais e não oficiais documentado em `CHANGELOG.md` da versão `0.26.16` e no commit `f4ed48e`. Os registros históricos sustentam a origem do lote já incorporado; o manifesto da etapa 1 registra, por arquivo, a autorização conhecida e a referência editorial. Ferramenta e data de geração não foram inferidas quando desconhecidas. Nenhuma das imagens é arte oficial cadastrada no Pack.

| ID da carta | Arquivo em `public/assets/cards/generic/` | Bytes | Rastro |
| --- | --- | ---: | :---: |
| `card.core.arcana.p1-1` | `rune-ward.webp` | 72.442 | D |
| `card.core.arcana.p1-2` | `unleash-chaos.webp` | 124.860 | D |
| `card.core.arcana.p1-3` | `wall-walk.webp` | 106.520 | D |
| `card.core.arcana.p4-1` | `cinder-grasp.webp` | 140.796 | D |
| `card.core.arcana.p4-2` | `floating-eye.webp` | 74.116 | D |
| `card.core.blade.p1-4` | `get-back-up.webp` | 107.084 | D |
| `card.core.blade.p1-5` | `not-good-enough.webp` | 101.964 | D |
| `card.core.blade.p1-6` | `whirlwind.webp` | 120.716 | D |
| `card.core.codex.p2-1` | `book-of-ava.webp` | 141.956 | D |
| `card.core.codex.p2-2` | `book-of-illiat.webp` | 116.152 | D |
| `card.core.codex.p2-3` | `book-of-tyfar.webp` | 111.504 | D |
| `card.core.codex.p4-7` | `book-of-sitil.webp` | 105.936 | D |
| `card.core.codex.p4-8` | `book-of-vagras.webp` | 141.626 | D |
| `card.core.bone.p1-7` | `deft-maneuvers.webp` | 73.594 | D |
| `card.core.bone.p1-8` | `i-see-it-coming.webp` | 84.262 | D |
| `card.core.bone.p1-9` | `untouchable.webp` | 114.044 | D |
| `card.core.bone.p4-5` | `ferocity.webp` | 139.108 | D |
| `card.core.bone.p4-6` | `strategic-approach.webp` | 74.200 | D |
| `card.core.grace.p2-4` | `deft-deceiver.webp` | 67.484 | D |
| `card.core.grace.p2-5` | `enrapture.webp` | 57.868 | D |
| `card.core.grace.p2-6` | `inspirational-words.jpg` | 133.972 | D |
| `card.core.midnight.p2-7` | `pick-and-pull.webp` | 138.916 | D |
| `card.core.midnight.p2-8` | `rain-of-blades.webp` | 148.080 | D |
| `card.core.sage.p3-1` | `gifted-tracker.webp` | 131.984 | D |
| `card.core.sage.p3-2` | `natures-tongue.webp` | 120.626 | D |
| `card.core.sage.p3-3` | `vicious-entangle.webp` | 144.074 | D |
| `card.core.splendor.p3-4` | `bolt-beacon.webp` | 147.290 | D |
| `card.core.splendor.p3-5` | `mending-touch.webp` | 132.124 | D |
| `card.core.splendor.p3-6` | `reassurance.webp` | 116.728 | D |
| `card.core.splendor.p5-6` | `final-words.webp` | 95.784 | D |
| `card.core.valor.p3-7` | `barebones.webp` | 104.144 | D |
| `card.core.valor.p3-8` | `forceful-push.webp` | 130.828 | D |
| `card.core.valor.p3-9` | `i-am-your-shield.webp` | 111.844 | D |
| `card.hope-fear.dread.voice-of-dread` | `voice-of-dread.jpg` | 123.253 | D |
| `card.hope-fear.dread.blighting-strike` | `blighting-strike.webp` | 77.102 | D |
| `card.hope-fear.dread.umbral-veil` | `umbral-veil.webp` | 87.374 | D |
| `card.hope-fear.dread.siphon-essence` | `siphon-essence.jpg` | 191.606 | G |
| `card.core.grace.p6-9` | `hypnotic-shimmer.jpg` | 173.817 | G |
| `card.hope-fear.dread.chains-of-affliction` | `chains-of-affliction.jpg` | 147.416 | G |
| `card.hope-fear.dread.spectral-mist` | `spectral-mist.jpg` | 187.033 | G |

Há seis detalhes JPEG de transição; os outros 34 são WebP. Todos os 40 caminhos do resolvedor apontam para arquivos existentes. O arquivo avulso `public/assets/cards/guardians-ward.webp` não faz parte dessas 40 associações: não há referência ao caminho no código atual, embora exista `card.demo.guardians-ward` na ficha de demonstração. O arquivo ainda entra no precache pelo glob e deve ser classificado como legado antes de qualquer remoção.

## Quatro pares candidatos

Os IDs abaixo foram conferidos contra `local-packs/imports/daggerheart-core-domains-and-cards.soulforge-pack.json`. A arte foi inspecionada visualmente em tamanho de detalhe e é coerente com o tema das cartas. Em 24/12/2026, a pessoa usuária confirmou que estes quatro pares são as **versões finais das cartas geradas em conjunto para o SoulForge**; ficaram sem vínculo formal somente pelo limite de tamanho e armazenamento. Esta é a origem e aprovação editorial do lote para associação no aplicativo. A ferramenta e a data exatas da geração não foram informadas e não serão inferidas. `output/` é um diretório ainda não versionado, preservado sem alterações.

| ID confirmado | Nome da carta | Arquivos em `output/artwork/` | Dimensões | Bytes | SHA-256 do detalhe / miniatura |
| --- | --- | --- | --- | ---: | --- |
| `card.core.splendor.p5-7` | Mãos Curativas | `healing-hands.webp` / `healing-hands.thumb.webp` | 960 × 960 / 384 × 384 | 122.866 / 29.740 | `71d463511018984eda7f741be4e978bb558910a44c42222bc300ef11e81bfbb1` / `013fbd9cc3edb096f7ef43efcefa90e1ecfa1a975a137048c1fcd49ac89a730d` |
| `card.core.midnight.p5-2` | Espírito da Meia-noite | `midnight-spirit.webp` / `midnight-spirit.thumb.webp` | 960 × 960 / 384 × 384 | 69.548 / 18.846 | `15f497b83178c65dff954a0bc46edfff269dd54217d382bc9d9209a0873b7eab` / `be708fbc7d5c6faa15235722976e1b9b5139edfdb805234793255a474c0b8553` |
| `card.core.blade.p4-3` | Laço de Soldado | `soldiers-bond.webp` / `soldiers-bond.thumb.webp` | 960 × 960 / 384 × 384 | 103.646 / 23.266 | `1cbf72e68c1887d0adc7cb8e8081bcd770e792508ab73fa2220cc9f8cbafd055` / `034200de94316c753aa51dbb14b6607dc285443fad9bac984e31486506240c1d` |
| `card.core.grace.p4-9` | Não Diga Mentiras | `tell-no-lies.webp` / `tell-no-lies.thumb.webp` | 960 × 960 / 384 × 384 | 89.614 / 18.938 | `08955e03aa67465f530cd8d1635f31329bc4e42ec31934f6e72150b8f6b51b4e` / `2d707f1b90fac11460b16aeb49f50102aa81806fd89c662ad525d0e638df7c8d` |

Todos os oito arquivos foram reconhecidos pelo cabeçalho WebP. Cada miniatura está abaixo de 70 KB e cada detalhe abaixo de 220 KB, nos limites de [ASSET_POLICY.md](ASSET_POLICY.md). Os pares foram incorporados na etapa 4 por estes IDs, após conferência dos oito hashes. As cópias em output permanecem como fonte do lote.

## Inspeção de interface e pendências de retomada

- No navegador de teste, a lista de 189 cartas e o modal de Proteção Rúnica foram observados em **1280 × 720** e **1024 × 768**. A lista atual cria todas as 189 entradas no DOM; 30 têm área de imagem associada. As superfícies continuam usando a mesma URL de detalhe em lista e modal.
- As capturas dessa sessão **não servem como baseline visual da arte**: a origem `127.0.0.1:5173` não respondeu à consulta local enquanto a aba mostrava conteúdo em cache. As imagens e o logotipo apareceram vazios. Repetir as capturas com o servidor acessível antes da etapa 2 e registrar os arquivos ou as medidas da inspeção aqui.
- A origem e a aprovação dos quatro pares foram confirmadas pela pessoa usuária e se aplicam aos oito arquivos listados. Registrar esse dado no manifesto; ferramenta/data exatas de geração seguem desconhecidas. Conferir os hashes antes da futura incorporação.
- Decidir o tratamento do `guardians-ward.webp` legado e registrar a procedência individual dos quatro JPEGs rastreados apenas pelo changelog antes de converter o inventário no manifesto definitivo.
- O próximo trabalho técnico é a **etapa 1: manifesto e validador**. Antes dela, executar `git status --short`, preservar `output/` e recuperar a inspeção visual em uma origem local funcional.

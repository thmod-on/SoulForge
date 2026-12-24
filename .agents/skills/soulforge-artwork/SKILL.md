---
name: soulforge-artwork
description: Crie, revise, otimize ou integre artes originais do SoulForge, incluindo cartas, brasões e banners de classes, itens, condições e outras ilustrações de catálogo, preservando direção artística, referências aprovadas e contratos de assets.
---

# Direção artística do SoulForge

Use esta skill no SoulForge para representar conteúdo do jogo por ilustrações próprias, coerentes com o catálogo, legíveis durante a mesa e adequadas à PWA offline. Atenda também pedidos de revisão de arte, preparação de prompts e otimização de imagens fornecidas. Respeite o escopo e os modos de operação do `AGENTS.md`.

## Referências de trabalho

Os caminhos são relativos à raiz do repositório. Consulte os documentos e arquivos atuais como fontes de verdade; os lotes históricos ajudam a interpretar a direção visual e os contratos vigentes determinam a entrega.

- Leia `docs/ASSET_POLICY.md`, `docs/CONTENT_POLICY.md` e `docs/VISUAL_IDENTITY.md` antes de gerar ou incorporar imagens. Para integração, consulte também `docs/CODEX_CONTEXT.md`, `docs/PWA_OFFLINE.md`, `docs/UI_PATTERNS.md` e o resolvedor pertinente.
- Carta: `docs/CARD_ARTWORK.md`, em especial a seção do domínio e seus prompts finais. Examine as artes aprovadas em `public/assets/cards/` e as associações em `src/content/cardArtwork.ts`.
- Classe: `docs/CLASS_ARTWORK.md`, `public/assets/classes/` e `src/content/classArtwork.ts`.
- Item: `docs/ITEM_ARTWORK.md`, `public/assets/items/` e `src/features/items/itemArtwork.ts` (confirme a implementação atual). Para condições, consulte o lote em `docs/ASSET_POLICY.md` e `src/content/conditionArtwork.ts`.
- Outros tipos: procure o componente, o resolvedor e as artes existentes, bem como a documentação específica. Use a proporção e o fallback adequados ao uso em tela.

## Preparar a direção artística

1. Identifique a entrega solicitada: conceito ou prompt, imagem para aprovação, revisão de arte existente, preparação de derivados ou integração ao aplicativo. Distinga a imagem candidata da versão a incorporar.
2. Resolva a Definition pelo ID estável, leia o efeito completo e identifique a fantasia, sujeito, ação, alvo, objetos e consequência visual. Para conteúdo oficial, respeite fontes e limites de distribuição de `docs/CONTENT_POLICY.md`. Use referências próprias ou autorizadas e crie uma composição original, sem reproduzir arte, molduras, logos ou iconografia oficiais de Daggerheart.
3. Verifique se existe imagem própria, fallback ou família visual aprovada. Escolha referências relevantes e explicite o que deve ser herdado: identidade do personagem, estilo, materiais, paleta, símbolo ou composição. Em revisão, preserve os elementos aprovados que não precisam mudar.
4. Escreva um prompt específico para cada arte, considerando o recorte da interface. Especifique sujeito, ação, ambiente, composição, figurino e materiais, paleta, iluminação, invariantes e elementos a evitar. Use pintura digital de fantasia sombria refinada, cenários de escala humana e efeitos subordinados à leitura da ação. Evite texto, moldura, marca d'água, excesso de brilho e detalhes que confundam a mecânica. Para exceções, siga a documentação e o pedido.

### Cartas e famílias de domínio

- Linguagem pictórica e realista, sombras profundas, iluminação prática e magia localizada no evento principal. Represente ações marciais por postura, peso, trajetória e impacto físico. Confira mãos, empunhaduras, quantidade de armas e alvos, perspectiva e oclusões físicas.
- O catálogo usa arte quadrada, tipicamente 960 × 960, com área segura no recorte central 2:3 da miniatura. Examine o quadrado integral e esse recorte antes de aprovar. O detalhe preserva a arte completa.
- Preserve personagens, figurinos e objetos recorrentes quando estabelecidos. Consulte as referências de Arcano (violeta localizado), Lâmina (duelista com duas cimitarras e ação física), Dread (conjuradora, azul-preto e violeta contidos), Sage (rastreadora, verde-musgo e materiais naturais), Esplendor (marfim-dourado localizado), Graça (vinho-ameixa, expressão e interação), Valor (guardião, âmbar no impacto), Osso (ação física e luz prática), Meia-noite (ladino felino e ambiente noturno) e Códice (estudiosa, livro e magia por efeito). Os detalhes de identidade e prompts aprovados estão em `docs/CARD_ARTWORK.md`. Para um domínio novo, derive a direção de seus efeitos e das referências existentes.
- Grimórios de três efeitos usam o tríptico horizontal aprovado: uma magia por faixa, a mesma personagem e o mesmo livro, divisores discretos e ações importantes na área segura. A orientação das páginas, empunhadura e quantidade de projéteis ou alvos devem fazer sentido. Outros efeitos múltiplos usam a composição que comunique a regra com clareza, como Arrombar e Puxar.

### Classes, brasões e banners

- Preserve a família heráldica: brasão frontal, simétrico, silhueta forte, metal envelhecido, esmalte escuro, ametista como elo visual e fundo preto-violeta discreto. Use dois ou três símbolos que identifiquem a função e fantasia da classe, sem personagens, texto ou iconografia oficial.
- Prepare primeiro o preview quadrado do brasão e confira a leitura a cerca de 96 px. Use a versão aprovada como referência exata para o banner vertical 2:3, com tecido escuro, atmosfera contínua, margem segura e brasão no terço superior/médio, ocupando aproximadamente 60–66% da largura. Preserve silhueta, elementos e identificação cromática. O banner é uma composição final única.
- Entregue conforme `docs/CLASS_ARTWORK.md`: preview até 384 × 384, meta de 45 KB, e banner 768 × 1152, meta de 150 KB. Prefira fundo opaco discreto para previews, respeitando as exceções de transparência aprovadas.

### Itens, objetos e outras imagens de catálogo

- Para famílias genéricas de inventário, use uma peça completa e isolada, pintura realista de fantasia, artesanato medieval plausível, luz suave e materiais legíveis. Respeite a silhueta em miniatura, com margem segura de cerca de 12–15% e encaixe `contain`. O fundo escuro uniforme `#080d13` e o WebP quadrado de 512 px são padrões dos pilotos genéricos; compare com as referências existentes antes de adotar outra aparência.
- Diferencie armas e armaduras por silhueta e materiais, sem atribuir propriedades particulares ao fallback comum. Poções de vida usam vermelho-rubi e de vigor amarelo-âmbar, com frasco estreito, arredondado ou largo/facetado para potências menor, normal e maior. Consulte os prompts completos em `docs/ITEM_ARTWORK.md`.
- Para transparência, peça alfa real e confira o canal alfa; quadriculado desenhado é fundo opaco. Se o resultado perder legibilidade, revise o fundo preservando o objeto. Para condições, examine os exemplos também no recorte de token de 48 px. Para retratos, ancestralidades, comunidades e outros tipos, siga os recortes e fallbacks de `docs/VISUAL_IDENTITY.md`.

## Gerar e revisar

Use a ferramenta integrada de imagem e a skill de sistema `imagegen` quando disponíveis, seguindo seu fluxo. Forneça artes próprias como referências ou edite a versão candidata. Gere uma imagem por arte solicitada e evite ampliar o lote por conta própria. Quando a ferramenta integrada estiver indisponível, informe o bloqueio e siga o procedimento de fallback da própria skill `imagegen` se autorizado. Pedidos de prompt ou parecer podem ser concluídos sem gerar imagens. Para um símbolo vetorial simples que siga um sistema SVG existente, escolha a abordagem nativa aplicável.

Inspecione anatomia, objetos, escala, gesto, leitura da mecânica, fidelidade às referências, fundo e recortes. Em séries, compare as imagens lado a lado e confira continuidade de personagem, materiais e paleta. Faça edições focadas e preserve os elementos já aprovados. Evite sucessivas gerações sem diagnóstico. Apresente o resultado pedido e identifique a versão selecionada.

## Preparar e integrar arquivos

Para pedidos que incluam preparação ou integração de arte ao SoulForge:

1. Use os derivados de `docs/ASSET_POLICY.md` e o comando existente `pnpm run artwork:derive -- --input <origem> --detail <detalhe.webp> --thumbnail <miniatura.webp>`. Confira os destinos antes de gravar. Ajuste `--detail-max`, `--thumbnail-max` e `--quality` ao tipo de asset. O script preserva proporção, orientação e alfa sem ampliar a origem. Se necessário, prepare as dependências opcionais conforme `requirements-artwork.txt`.
2. Confira dimensões, bytes, MIME e transparência efetivos. Prefira WebP e respeite os limites por representação. Use caminhos estáveis em `public/assets/<tipo>/<colecao>/`, com nomes minúsculos e sem caracteres localizados, conforme o resolvedor e contrato atuais.
3. Para incorporar ao aplicativo, associe a arte pelo ID exato no resolvedor central. Preserve a prioridade: imagem própria, Pack, fallback original do SoulForge, símbolo abstrato e conteúdo textual. Não altere Definitions, Characters ou Packs para persistir um fallback. Ao substituir uma arte aprovada, preserve o caminho autorizado e use o mecanismo de revisão de URL/cache existente quando pertinente.
4. Confira o orçamento completo de imagens e precache e os gatilhos dos estágios em `docs/ASSET_POLICY.md`, usando valores atuais. Banners de classe e outros detalhes seguem sua política de cache. Se a expansão exigir mudança arquitetural além do escopo, registre o impedimento à integração.
5. Valide miniatura, detalhe, uso na tela, contraste, legibilidade em desktop e iPad em paisagem ou dimensão equivalente e ausência/falha da imagem. Para classe, confira lista, detalhe e criação de ficha, inclusive altura útil próxima de 650 px. Informe cenários que não puderam ser verificados.
6. Para lote incorporado, execute as verificações previstas na política: TypeScript, testes, arquitetura, build, orçamento de desempenho e `git diff --check`. Use testes dos resolvedores afetados e registre o precache antes/depois. Consulte o guia da equipe para verificações longas. Em entrega apenas artística, valide a imagem e seu formato.
7. Registre no documento de arte correspondente ou manifesto vigente o ID, arquivo, dimensões, peso, origem, ferramenta, data, prompt final, restrições, direção artística e exceções pertinentes. Apresente caminhos finais, evidências visuais e validações técnicas, respeitando a autorização de publicação do `AGENTS.md`.

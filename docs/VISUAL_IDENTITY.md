# Identidade visual do SoulForge

## Propósito

### Cards de inventário — teste visual

Artes-piloto de tocha, ouro e couro: política de correspondência, arquivos e prompts documentados em [ITEM_ARTWORK.md](ITEM_ARTWORK.md). Imagens próprias sempre têm prioridade; nenhum pack precisa ser reimportado.

A lista de itens do Compendium também reutiliza esse componente. Ações de edição/exclusão de itens locais e indicação de conteúdo de pack ficam fora do botão de preview, em rodapé próprio. As linhas crescem pelo conteúdo e mantêm os cards alinhados sem comprimir catálogos extensos.

Containers e seleção reutilizam `renderItemCardBody`. Arte sem moldura interna, preservada por `object-fit: contain`; símbolo vetorial de categoria quando não há imagem, sem brilho radial. Nome completo e tier ficam juntos no rodapé, quantidade no canto superior e estado em linha própria. A grade iguala os cards na mesma linha e cresce com títulos longos, sem limitar linhas nem usar rolagem interna. Seleção/foco usam violeta; detalhes continuam mostrando categoria, peso e demais propriedades. Este teste não altera as ações de inventário.

### Recursos compactos da sidebar

- PV, Estresse, Esperança e Armadura usam um único SVG por recurso em uma grade 2 × 2, depois de Combate. Máximos maiores não criam novos marcadores nem alteram o tamanho do componente.
- O preenchimento sobe proporcionalmente ao valor registrado, sem alterar sua semântica de jogo. Estresse: branco para amarelo (#f4cc57); PV: vermelho (#ef6579); Esperança: marfim (#f3eadc); Armadura: azul (#65c8df). Os três últimos usam interior neutro escuro quando vazios.
- Nome curto e valor atual/máximo sempre acompanham os ícones: a cor não é a única indicação. Controles +/− usam alvos de 44 × 44 px e ficam desabilitados nos limites.
- O componente-base é `renderCoreResources`; reaproveita o tratamento de ajustes de recursos existente. Recursos especiais continuam na área principal.
- A sidebar preserva retrato e origem narrativa; o nome e nível ficam no topo, e XP em Progressão. Em pouca altura, o retrato é compacto e a sidebar permite rolagem sem cortar controles.

O SoulForge é um companheiro de mesa para Daggerheart. Sua interface deve ser rápida de consultar, confortável em iPad na horizontal e visualmente evocativa sem competir com a sessão de jogo.

A direção de arte é **fantasia sombria refinada**: superfícies profundas, contraste legível, detalhes arcanos pontuais e movimento discreto.

## Princípios

1. **Leitura antes de decoração.** Informação de jogo, estado e ação precisam ser compreendidos sem depender de ilustrações ou de cor isolada.
2. **Uma cor, uma intenção.** A cor de ação não é usada para recursos, alertas ou estados destrutivos.
3. **Foco sem excesso.** Bordas, brilhos e névoa aparecem para seleção, foco ou ações relevantes; não como moldura de toda a tela.
4. **Toque primeiro.** Controles têm área suficiente para iPad e feedback imediato de pressão, foco e indisponibilidade.
5. **Movimento explica.** Transições servem para orientar mudança de contexto, revelar hierarquia ou confirmar uma ação.

## Tokens visuais

| Token | Valor inicial | Uso |
| --- | --- | --- |
| `--color-bg` | `#080511` | fundo global |
| `--color-panel` | `rgba(12, 8, 20, 0.78)` | superfícies principais |
| `--color-text` | `#f4eadb` | texto principal |
| `--color-muted` | `#c8b8a6` | texto de apoio |
| `--color-action` | `#c39bff` | confirmar, salvar, seleção e foco |
| `--color-action-hover` | `#dec8ff` | interação direta e foco reforçado |
| `--color-action-soft` | `rgba(195, 155, 255, 0.12)` | seleção discreta e fundos ativos |
| `--color-fear` | `#c92e42` | PV, risco, erro e exclusão |
| `--color-essence` | `#8e4fc4` | Essência e informação arcana própria |
| `--color-hope` | `#f3eadc` | Esperança e marfim de alto contraste |

O antigo token `--color-gold` existe apenas como alias de compatibilidade para `--color-action`. Todo CSS novo deve usar o token semântico correto.

## Contrato dos componentes

### Ações

- `sf-action--primary`: criar, salvar, confirmar, aplicar, concluir ou avançar; usa ametista preenchida de forma contida.
- `sf-action--secondary`: cancelar, voltar, alterar ou ações neutras; usa a superfície neutra e não disputa atenção com a ação primária.
- `sf-action--danger`: excluir, descartar ou remover; usa vermelho e pede confirmação quando houver perda de dados.
- `sf-action--icon`: só é permitido com `aria-label` e `title`.

### Campos e filtros

Campos de texto, seleção e busca usam superfície escura uniforme, borda neutra e foco ametista. Filtros ativos usam a mesma névoa curta da navegação da ficha. Estados não podem depender só de cor: devem ter texto, borda, ícone ou outra diferença perceptível.

### Cards

Cards são superfícies de leitura. Por padrão, usam borda discreta. A seleção recebe ametista e uma leve elevação/névoa; bloqueio reduz contraste e mantém uma etiqueta textual clara.

### Modais

Os cadastros de Domínio, Carta, Item, Classe, Ancestralidade, Comunidade e Transformação reutilizam `compendium-form-modal`, também na edição. A largura cresce até 58rem respeitando a margem segura da tela. `compendium-form-header` e `compendium-form-footer` ficam visíveis; somente `compendium-form-body` rola. O rodapé usa ações textuais Cancelar/Salvar e reserva espaço para erros apenas quando houver mensagem. Features de ancestralidade ficam em duas colunas em telas largas e em uma coluna abaixo de 42rem; os controles não podem ultrapassar sua coluna. Não adicionar dimensões individuais que sobreponham esse contrato.

- backdrop escuro e desfoque leve;
- título e fechar sempre visíveis;
- rolagem fica no corpo quando o conteúdo exceder o espaço;
- ações relevantes podem permanecer no rodapé do modal;
- clique fora não fecha formulários com conteúdo em edição;
- ações destrutivas pedem confirmação explícita.

## Movimento e acessibilidade

| Token | Duração | Uso |
| --- | --- | --- |
| `--motion-fast` | 140 ms | foco, filtros, botões |
| `--motion-standard` | 200 ms | cards e modais |
| `--motion-emphasis` | 280 ms | transições de contexto futuras, quando forem justificadas |

Use preferencialmente `opacity` e `transform`; não anime dimensões, posição de layout ou filtros pesados. O projeto respeita `prefers-reduced-motion`, que reduz transições e animações ao mínimo.

## Imagens e assets

O processo sob demanda para símbolos e banners de classe está documentado em [Artes de classe](CLASS_ARTWORK.md). As 13 classes dos Packs Core e Hope & Fear usam uma família heráldica comum e são resolvidas somente por ID estável; cada uma possui preview compacto e banner vertical finalizado.

As imagens são opcionais e ficam apenas no dispositivo quando forem enviadas pelo usuário. Um conteúdo sem imagem deve continuar legível e reconhecível pelo nome, tipo e fallback visual.

Geração, formatos, dimensões, orçamento de cache e gatilhos para evolução da infraestrutura seguem obrigatoriamente a [Política de artes e assets visuais](ASSET_POLICY.md).

| Uso | Proporção de referência | Encaixe | Fallback |
| --- | --- | --- | --- |
| Retrato de personagem | 3:4 | `cover` na sidebar; visualização completa no modal | área abstrata da ficha, sem ilustração inventada |
| Carta | 2:3 | `cover` em miniatura; `contain` no detalhe | símbolo do SoulForge sobre fundo escuro |
| Item | 4:3 ou objeto isolado | `contain`, sem cortar a peça | sigla de categoria (`WPN`, `ARM`, etc.) |
| Classe, ancestralidade e comunidade | quadrada ou 4:3 | `cover` em lista e detalhe | símbolo discreto de categoria |

- os uploads locais aceitam apenas PNG, JPEG e WebP, até 1,5 MB; a validação é centralizada em `src/app/media.ts`;
- usar WebP quando for possível exportar o asset; SVG é indicado para ícones e nunca para arte oficial incorporada;
- ilustrações são apoio, nunca a única forma de comunicar uma regra;
- não adicionar arte oficial sem autorização de uso e distribuição;
- não buscar imagens externas em tempo de execução: a ficha deve permanecer offline;
- autores de packs devem preferir imagem ausente a um link remoto ou a um asset sem autorização. O fallback sem imagem faz parte do produto.

### Texturas de atmosfera

`public/assets/textures/sheet-slate.webp` e `public/assets/textures/compendium-parchment.webp` são os assets abstratos ativos, locais e sem conteúdo de jogo. Seus caminhos são centralizados nos tokens `--texture-sheet` e `--texture-compendium`. A textura azul-ardósia fica na entrada da aplicação, no Vault e em painéis de arte vazios; a de pergaminho violeta fica apenas nas páginas do Compendium. Não devem ser usados em controles, textos, cards pequenos ou como substitutos de uma imagem de conteúdo.

## Adoção

1. Aplicar tokens e primitives globais. **Concluído.**
2. Revisar a ficha do jogador como tela-piloto. **Concluído.**
3. Migrar o Compendium por área funcional. **Concluído para índices, buscas, filtros, ações e modais.**
4. Migrar Configurações por seção, preservando as escolhas e a persistência atuais. **Concluído para ações, importação e confirmação de remoção.**
5. Aplicar as primitives aos fluxos guiados. **Concluído para criação de personagem, progressão e descanso; etapas, ações e rolagem usam os mesmos contratos.**
6. Migrar a ficha e as superfícies de apoio restantes. **Concluído para seleção de personagem, Traços, Inventário, Anotações e modais genéricos.**
7. Padronizar estados de vazio, bloqueio, indisponibilidade, erro e carregamento. **Concluído para os componentes-base e mensagens reutilizáveis.**
8. Auditar o comportamento de modais em iPad. **Concluído para margem segura, altura responsiva, rolagem interna e alvos de toque.**
9. Adicionar animações especiais somente após a interface base estar estável. A troca de abertura do Compendium permanece instantânea até existir um efeito que preserve simultaneamente a página anterior e a próxima, sem comprometer rolagem ou leitura.

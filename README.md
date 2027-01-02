# SoulForge

SoulForge é uma PWA *offline-first* para acompanhar personagens de Daggerheart sem depender de servidor durante a mesa.

Versão atual `0.51.1`.

## Recursos principais

- 48 cartas ilustradas com miniaturas leves e artes completas carregadas sob demanda. Os
  detalhes visitados podem ser consultados offline enquanto estiverem no cache;

- criação, seleção e acompanhamento de personagens com armazenamento local,
  incluindo escolhas persistentes solicitadas por Features de classe, exibidas
  em modo de leitura e editadas sob demanda, e prévia das Features Top e Bottom
  durante a escolha de ancestralidade;
- ficha responsiva com atributos, recursos, inventário, Loadout, Vault,
  progressão, anotações, marcadores, Condições e transformações; Condições
  ativas preservam suas origens e Vulnerável acompanha automaticamente o
  preenchimento do Estresse; a criação e a progressão
  distinguem claramente selecionar uma carta de consultar seu efeito completo,
  e a progressão permite a troca opcional de uma carta de Domínio por outra
  elegível;
- escolhas de posturas do Artista Marcial na criação e na progressão, ativação
  e troca em cartas na ficha, recuperação de Foco e efeitos contínuos em
  **Estados em cena**. O uso em jogo requer o Pack privado Hope & Fear Classes
  `2.0.2-local`;
- Golpe do Brigão, Conjurar Escudo e Intocável explicam seus bônus de Evasão em
  **Estados em cena**;
- Forma Bestial do Druida com 20 formas fixas, Fera Lendária, Fera Mítica e
  dois Híbridos. A ficha acompanha custos, vantagens, Features e bônus da
  forma ativa; **Evolução** permite assumir a forma com Esperança. Seis formas
  do tier 1 têm artes próprias no seletor, no estado ativo e no detalhe;
- Compendium pesquisável para cartas, domínios, itens, classes,
  ancestralidades, comunidades, transformações e condições, com atualização
  incremental das buscas para preservar foco, cursor e teclado virtual em
  telas de toque; efeitos de grimórios são apresentados separadamente também
  na criação, na progressão e nos descansos;
- filtros de itens por origem, atributo de teste, alcance e tipo de dano,
  combináveis com a busca por texto, categoria e nível;
- comunidades mecânicas persistidas por ID, com compatibilidade para fichas
  legadas e indicação explícita quando o Pack de origem está indisponível.
  Os Packs privados de Core e Hope & Fear oferecem 15 opções juntas;
- conteúdo extensível por Packs locais, preservando a origem das Definitions e
  permitindo conteúdo customizado sem alterar o catálogo público; as 210 cartas
  Core e Hope & Fear foram revisadas com resumo para listagens e efeito integral
  para o detalhe, e cartas selecionadas de Arcano, Códice, Esplendor, Lâmina,
  Meia-noite, Osso, Sábio, Valor e Dread possuem artes originais ou fornecidas para o
  SoulForge; famílias
  convencionais de armas e armaduras também recebem artes genéricas sem
  substituir imagens próprias; itens podem declarar defesas derivadas de
  atributo, Conjuração, nível ou tier, e itens de Pack podem receber ajustes
  pessoais sincronizados dentro da mesma conta e separados da fonte do Pack.
  A Armadura efetiva define a capacidade base da trilha, com teto de 12 e
  preservação das marcas que ainda cabem. Cada peça de armadura guarda suas
  próprias marcas, que reaparecem quando ela volta a ficar ativa. Reservas
  podem ficar em compartimentos separados, e **Reparar armadura** atua na
  peça ativa. [Guia de mecânicas de itens](docs/ITEM_MECHANICS.md#armadura-e-espaços-marcados)
- descansos curtos e longos com movimentos declarativos, incluindo bônus
  concedidos por Features como Transe Celestial; antes dos movimentos, o
  Loadout pode ser reorganizado gratuitamente entre Vault e as cinco cartas
  ativas, com as ações sempre visíveis. O diálogo mantém a altura e o
  rascunho ao alternar entre descanso breve e longo. Com o Pack atualizado de
  Hope & Fear – Comunidades, **Resistente**, de Frostborne, limpa até 1 PV
  marcado após os movimentos, sem ocupar uma escolha de descanso;
- funcionamento *offline-first* após a instalação da PWA;
- backup completo e restauração offline de fichas, Packs e conteúdo local;
- Configurações em três abas para **Packs**, **Nuvem** e **Backup e
  compartilhamento**. A revisão de um Pack abre um diálogo e mantém a posição
  da lista ao fechar. A exportação individual fica no menu da ficha
  correspondente no seletor de personagens; contas autorizadas também recebem
  uma Biblioteca privada de Packs, instalada no primeiro login em um
  dispositivo novo. Os Packs gerenciados recebem atualizações compatíveis
  automaticamente. A adoção de Packs de arquivo e mudanças que removem
  referências em uso pedem confirmação. Contas administradoras configuradas
  no Worker podem autorizar ou revogar o acesso privado de participantes;
- login Google opcional para sincronizar fichas, criações locais e imagens sem
  tornar a mesa dependente da conexão; sessões próximas do vencimento são
  renovadas durante o uso e, quando expiram, o SoulForge preserva a fila local,
  explica o ocorrido e permite entrar novamente ou continuar offline sem fechar
  a PWA; o Worker restringe origens, tamanhos de
  entrada e tipos de conteúdo, aplica cabeçalhos de segurança também à PWA e
  executa manutenção diária de sessões expiradas e mídias sem referência; o
  histórico incremental protege dispositivos ativos por 90 dias e permite
  reconstrução automática segura após períodos maiores sem sincronização.

## Acesso e instalação

A versão oficial é disponibilizada pela Cloudflare:
<https://soulforge.guitojoker-cloudflare.workers.dev/>.

- No iPad/iPhone, abra o endereço no Safari, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.
- Em navegadores de desktop compatíveis, use a opção de instalar o app exibida na barra de endereços ou no menu do navegador.

Consulte [PWA e uso offline](docs/PWA_OFFLINE.md) para detalhes sobre cache,
atualizações e limitações.

## Desenvolvimento local

Pré-requisitos:

- Node.js 24 LTS (`24.19.0` no arquivo `.node-version`);
- pnpm 12.11.2;
- Git.

Para preparar artes, instale também as dependências opcionais com
`python -m pip install -r requirements-artwork.txt`. O comando
`pnpm run artwork:derive -- --help` documenta a geração de WebP de detalhe e
miniatura.

As artes de cartas incorporadas são conferidas por `pnpm run check:artwork`.
O [plano do Estágio 2](docs/ARTWORK_STAGE2_PLAN.md) acompanha a separação de
miniatura e detalhe e a futura incorporação das artes aprovadas.

```bash
pnpm install
pnpm run dev
```

`pnpm run dev` inicia somente a UI local, sem Service Worker ou emulador
Cloudflare. Para validar login, sincronização, biblioteca privada e PWA, use
`pnpm run dev:full`. O Vite exibirá o endereço local no terminal; normalmente
é `http://localhost:5173/`.

## Validação

```bash
pnpm run check
pnpm run build
pnpm run check:performance
```

O CI também executa essa validação em pull requests e antes do deploy para
Cloudflare.

## Estrutura principal

- `docs/`: decisões, contratos de domínio e guias de manutenção.
- `packs/`: conteúdo declarativo, imutável e versionado por Pack.
- `src/domain/`: tipos e regras puras do domínio.
- `src/storage/`: persistência local no navegador.
- `src/content/`: carregamento dos Packs instalados.
- `src/`: entrada da PWA e interface inicial.

## Documentação

- [Backlog](docs/BACKLOG.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Modelo de domínio](docs/DOMAIN_MODEL.md)
- [Classes e progressão](docs/CLASS_AND_PROGRESSION.md)
- [Auditoria integral de classes](docs/CLASS_AUDIT.md)
- [Implementação da progressão](docs/PROGRESSION_IMPLEMENTATION.md)
- [Ancestralidades](docs/ANCESTRY.md)
- [Compendium](docs/COMPENDIUM.md)
- [PWA e uso offline](docs/PWA_OFFLINE.md)
- [Nuvem e sincronização](docs/CLOUD_SYNC.md)
- [Política de artes e assets visuais](docs/ASSET_POLICY.md)
- [Processo de artes de classe](docs/CLASS_ARTWORK.md)
- [Artes de cartas](docs/CARD_ARTWORK.md)
- [Dados locais](docs/LOCAL_DATA.md)
- [Packs](docs/PACKS.md)
- [Campos de personagem das Features](docs/FEATURE_FIELDS.md)
- [Vocabulário de itens](docs/ITEM_TRANSLATIONS.md)
- [Padrões de interface](docs/UI_PATTERNS.md)
- [Versões e releases](docs/RELEASES.md)
- [Uso de conteúdo Daggerheart](docs/CONTENT_POLICY.md)

## Publicação

O workflow `deploy-cloudflare.yml` valida, migra o D1 e publica a PWA e a API
como um único Cloudflare Worker.

# Changelog

Todas as mudanças relevantes do SoulForge serão registradas neste arquivo.

O formato segue, de maneira simplificada, a convenção de *Keep a Changelog* e as versões seguem o Versionamento Semântico.

## [0.51.1]

### Corrigido

- Backups completos com fichas e Packs podem ser restaurados offline mesmo sem conteúdo criado no dispositivo.

### Alterado

- Os oito editores do Compendium compartilham a estrutura dos formulários e trechos de validação.
- A verificação estrita dos perfis oficiais de armas e armaduras roda nos scripts de auditoria e publicação. A PWA conserva a compatibilidade com Packs legados na importação e na restauração offline.

## [0.51.0]

### Adicionado

- O Artista Marcial pode assumir e trocar posturas pela ficha, acompanhar a postura ativa e recuperar Foco nos Marcadores de jogo.
- As posturas conhecidas aparecem em cartas verticais com a regra completa e o custo da ação. Ancorada e Agressiva atualizam os valores de defesa da ficha enquanto estão ativas.

### Alterado

- O build encurta os nomes de propriedades internas da interface para caber no orçamento de JavaScript. As chaves persistidas e as referências de Packs conservam os nomes originais.

## [0.50.5]

### Adicionado

- Artes para Imprudente, Encrenqueiro, Retaliação Hedionda e Esmagador Corporal, com miniaturas disponíveis offline e detalhes carregados sob demanda.

## [0.50.4]

### Adicionado

- Artes para Mãos Curativas, Espírito da Meia-noite, Laço de Soldado e Não Diga Mentiras.

### Alterado

- As listas usam miniaturas leves. A arte completa carrega quando a carta é aberta e fica disponível offline enquanto estiver no cache.
- Cartas sem arte exibem o símbolo do SoulForge. Se o detalhe ainda estiver indisponível offline, a descrição continua acessível e o modal explica a ausência da imagem.

## [0.50.3]

### Alterado

- As 40 artes de cartas já incorporadas passam a ter um manifesto com origem,
  autorização e características dos arquivos. A checagem automatizada impede
  associações inválidas antes dos próximos lotes de arte, preservando as imagens
  e os endereços exibidos atualmente.

## [0.50.2]

### Alterado

- As cartas Palavras Finais, Ferocidade, Abordagem Estratégica, Olho Flutuante
  e Garra de Brasa recebem artes próprias.
- Os efeitos de grimórios são apresentados separadamente no Compendium e nos
  fluxos de criação, progressão e descanso.
- As orientações para agentes, a skill de artes e as referências visuais passam
  a integrar o repositório.

## [0.50.1]

### Alterado

- Seis formas bestiais do tier 1 do Druida recebem artes próprias no seletor,
  em **Estados em cena** e no detalhe. As demais formas continuam usando o
  símbolo da Forma Bestial, inclusive quando uma imagem não carregar.

## [0.50.0]

### Adicionado

- O Druida pode assumir 20 formas fixas conforme seu tier e usar **Evolução**
  para transformar-se com Esperança. A forma ativa aparece em **Estados em cena**,
  com seus bônus, ataque, vantagens, Features e ação para encerrá-la.
- **Fera Lendária**, **Fera Mítica** e os dois **Híbridos** permitem escolher
  formas-base e benefícios antes da confirmação. O perfil efetivo é recalculado
  a partir do Pack privado **Core – Classes e Subclasses `2.1.2-local`**.

### Alterado

- O seletor explica custos, requisitos de tier e o significado das vantagens.
  O detalhe da forma ativa usa arte em destaque e regras em uma área rolável,
  seguindo o padrão visual dos detalhes de condições.

## [0.49.0]

### Adicionado

- **Resistente**, da comunidade Frostborne, limpa até 1 PV marcado após os
  movimentos de um descanso breve ou longo, sem ocupar um movimento. A prévia
  mostra a recuperação adicional e se ainda falta informar o d4. A automação
  acompanha o Pack privado **Hope & Fear – Comunidades `1.1.0-local`**.

### Alterado

- O Loadout e os Movimentos do descanso mantêm as ações à vista, com rolagem
  no corpo do diálogo e altura estável ao alternar o tipo de descanso. A
  alça da carta facilita o arraste por toque, e voltar de um detalhe ou de
  outra etapa preserva a posição da lista.
- A confirmação de exclusão de cartas no Compendium usa o mesmo padrão de
  rodapé, com a ação destrutiva destacada.

## [0.48.0]

### Adicionado

- Cada peça de armadura guarda os próprios espaços marcados. Equipar por
  botão, arraste ou adição direta usa uma única troca. Armaduras reservas
  podem ficar em compartimentos separados, como Cavalo ou Bolsa de
  Armazenamento.

### Migração das fichas

- Na primeira abertura, as marcas antigas são transferidas para a armadura
  equipada quando a peça pode ser identificada. Se faltar um Pack, a
  transferência aguarda. Quando o catálogo está disponível e as marcas
  não podem ser atribuídas com segurança, todos os espaços começam livres.
  As peças e seus compartimentos são preservados.

### Documentação

- O `versione` passa a documentar o push sem prompts e a retomada do commit
  validado após autenticação explícita.

## [0.47.1]

### Alterado

- A tela de Configurações ganhou abas para **Packs**, **Nuvem** e **Backup e
  compartilhamento**. Cada Pack instalado aparece em uma única linha. A
  revisão de atualizações e da adoção de Packs de arquivo mantém as ações
  visíveis e devolve o foco e a rolagem à lista ao fechar.
- A auditoria de 633 itens integra os Packs privados **Core – Itens
  `1.2.0-local`** e **Hope & Fear – Itens `1.3.0-local`**, com revisão de
  regras de uso, perfis e bônus de defesa.

### Corrigido

- A trilha de Armadura usa a Armadura efetiva da ficha, incluindo parcelas
  derivadas como a Presença do Traje de Granminster, com teto de 12. Quando a
  capacidade diminui, as marcas que ainda cabem são preservadas. Se faltar a
  definição de um item equipado, a trilha mantém o último valor conhecido
  até poder recalcular.

## [0.47.0]

### Adicionado

- A Biblioteca privada verifica atualizações ao entrar, retomar a PWA ou
  recuperar a conexão. Packs gerenciados recebem atualizações seguras
  automaticamente, e mudanças que removem referências em uso pedem revisão.
  Packs importados por arquivo podem ser adotados individualmente.
- Em **Compendium → Itens**, a busca combina origem, atributo de teste,
  alcance e tipo de dano com categoria e nível. Limpar os filtros preserva
  o texto digitado.
- O Pack privado **Hope & Fear – Comunidades** oferece seis comunidades e
  suas Features para consulta e uso manual na mesa.

### Corrigido

- O Pack privado **Hope & Fear – Itens `1.2.1-local`** corrige os atributos
  de teste de 100 armas, incluindo os quatro níveis do Rifle Arcano, que
  usam Agilidade.

## [0.46.0]

### Adicionado

- Artistas Marciais podem escolher duas posturas iniciais, aprender uma a
  cada nível posterior e completar escolhas anteriores em **Aptidões**.
- O Golpe do Brigão aparece em **Equipados** e concede +1 de Evasão quando
  nenhuma outra arma está ativa. O movimento de itens mostra o impacto antes
  da confirmação.
- Conjurar Escudo soma a Proficiência à Evasão a partir de 2 Esperanças.
  **Estados em cena** explica quando esse bônus e outros efeitos passivos,
  como Intocável, contribuem para a defesa.

### Alterado

- As 13 classes, 26 subclasses e 154 Features foram revisadas contra o SRD 2.0.
  As novas automações usam os Packs privados Core `2.0.0-local` e Hope & Fear
  `2.0.1-local`, importados separadamente em Configurações.

### Corrigido

- Excluir cartas locais no Compendium abre a confirmação com qualquer
  combinação de filtros e preserva busca e rolagem. Cartas usadas em fichas
  recebem proteção contra exclusão.
- Alternar entre descanso breve e longo mantém a etapa, o rascunho do Loadout
  e os movimentos compatíveis. A ficha pede confirmação antes de remover uma
  escolha exclusiva do descanso longo.

## [0.45.0]

### Adicionado

- itens podem combinar valores defensivos fixos com parcelas derivadas de
  atributo, Conjuração, nível ou tier, usando fórmulas estruturadas e
  validadas;
- itens de Pack passam a oferecer **Ajustar para mim**, duplicação como
  conteúdo customizado, restauração do padrão e revisão de conflitos após uma
  atualização do Pack;
- ajustes pessoais de itens sincronizam entre dispositivos da mesma conta e
  integram o backup completo sem acompanhar personagens ou conteúdo
  compartilhável.

### Alterado

- o editor de itens apresenta valores fixos e derivados separadamente, mostra
  a fórmula em linguagem legível e preserva os demais perfis e propriedades do
  item;
- pesquisas de itens, cartas, ancestralidades, comunidades, transformações e
  condições atualizam somente filtros e resultados, preservando o campo de
  busca, foco, cursor, seleção e composição de texto.

### Corrigido

- a busca do Compendium deixa de recriar o campo ativo durante a digitação,
  eliminando a causa conhecida do teclado piscar no iPad; a validação final na
  PWA instalada permanece registrada no backlog;
- itens equipados recalculam defesas derivadas imediatamente e apresentam um
  aviso seguro quando o atributo de Conjuração não pode ser resolvido.

## [0.44.0]

### Adicionado

- Arrombar e Puxar e Chuva de Lâminas, do domínio Meia-noite, receberam artes
  otimizadas associadas a IDs estáveis;
- um aviso global de sessão expirada informa que os dados locais foram
  preservados, mostra quantas alterações aguardam envio e oferece entrar
  novamente ou continuar offline sem fechar a PWA.

### Alterado

- sessões próprias passam a renovar 30 dias de inatividade perto do vencimento,
  respeitando o limite absoluto de 90 dias desde o login interativo, e são
  revalidadas quando a PWA volta ao primeiro plano;
- **Sair da conta** passa a se chamar **Desconectar deste dispositivo**, com uma
  explicação explícita sobre a preservação dos dados locais e remotos e com a
  exclusão da nuvem isolada como ação destrutiva;
- o backlog registra as próximas melhorias do Bestiário, dos filtros de itens,
  dos limiares dinâmicos de armaduras, da busca no iPad e do fluxo de descanso.

### Corrigido

- respostas `401` deixam de manter uma conta aparentemente conectada ou iniciar
  novas tentativas em loop; a fila local permanece intacta e volta a sincronizar
  automaticamente após a autenticação.

## [0.43.1]

### Alterado

- o Worker deixa de ingerir Workers Logs/Observability e não emite mais eventos
  técnicos por `console`; a PWA, sincronização, D1, R2 e manutenção diária
  continuam independentes desse serviço;
- a validação do artefato publicado agora garante que Observability permaneça
  explicitamente desativada.

## [0.43.0]

### Adicionado

- contas administrativas configuradas privadamente no Worker podem listar,
  autorizar e revogar o acesso de participantes de testes pela seção **Acesso
  privado** em Configurações → Nuvem; revogações encerram as sessões existentes
  da conta imediatamente;
- Livro de Sitil, Livro de Vagrás, Manobras Ágeis, Eu Vi Isso Chegando e
  Intocável receberam artes otimizadas associadas a IDs estáveis.

### Alterado

- Redemoinho passa a usar a nova arte aprovada, com URL revisionada para evitar
  que a cópia anterior da PWA permaneça em cache;
- as artes de Sage foram refinadas com figurino ritual aberto e a postura de
  caça revisada de Rastreador Talentoso.

## [0.42.4]

### Corrigido

- falhas no login Google agora permanecem visíveis em Configurações, com uma
  mensagem segura e nova tentativa disponível, em vez de retornar
  silenciosamente ao modo local;
- a sessão autenticada não é descartada se somente a consulta ou instalação da
  Biblioteca privada falhar; o erro da biblioteca continua independente;
- o Worker passou a registrar, sem dados pessoais, o resultado técnico do
  login para diferenciar credencial, allowlist, configuração e sessão.

### Alterado

- o GitHub Pages e seu workflow legado deixaram de integrar a publicação; o
  Cloudflare Worker é a única origem de deploy do SoulForge.

## [0.42.3]

### Adicionado

- as três cartas de nível 1 de Sábio — Rastreador Talentoso, Língua da Natureza
  e Enredar Feroz — receberam artes originais do SoulForge;
- Golpe Maculador e Véu Umbrático completam o nível 1 de Dread ao lado da arte
  existente de Voz do Pavor.

### Alterado

- as novas artes usam revisões explícitas nas URLs, atualizando corretamente o
  cache da PWA sem substituir imagens fornecidas por Packs ou pela pessoa usuária.

## [0.42.2]

### Corrigido

- uma conta autorizada que entra depois de abrir o SoulForge agora consulta a
  Biblioteca privada e instala seus Packs iniciais no dispositivo novo, sem
  exigir recarregar a aplicação;
- a sincronização confirma conectividade tentando o Worker, em vez de ficar
  bloqueada somente por um estado offline impreciso informado pelo navegador.

## [0.42.1]

### Alterado

- a abertura usa um snapshot único dos dados locais e deixa sincronização e
  biblioteca privada em segundo plano para instalações já preparadas; o uso
  offline não aguarda serviços remotos;
- o ambiente de desenvolvimento foi separado entre `pnpm dev`, focado na UI
  local, e `pnpm dev:full`, destinado a PWA, Worker, login e sincronização;
- CI e deploys agora verificam orçamento de JavaScript, CSS e precache do
  Service Worker para prevenir regressões de carregamento.

### Corrigido

- a confirmação de remoção de todos os Packs mantém as ações visíveis e torna
  o conteúdo rolável em telas baixas, sem cortar a lista ou as fichas afetadas.

## [0.42.0]

### Adicionado

- todo descanso agora pode começar por uma etapa opcional para organizar o
  Loadout: cartas do Vault podem entrar, sair ou mudar de posição livremente
  antes dos movimentos, sem consumir Estresse ou movimento de descanso;
- o editor usa miniaturas, detalhe integral da carta e arrasto com alternativa
  por botões; vagas disponíveis ganham indicação visual durante o gesto;
- antes de remover, atualizar ou importar um Pack que possa afetar fichas, a
  aplicação informa as personagens envolvidas e exige confirmação reforçada.

### Alterado

- a troca avulsa entre Vault e Loadout passou a cobrar imediatamente o Recall
  em Estresse; a reorganização gratuita fica restrita ao início do descanso;
- remoções e atualizações de Packs preservam integralmente as referências das
  fichas, que voltam a ser resolvidas ao reinstalar o conteúdo correspondente.

## [0.41.1]

### Adicionado

- as três cartas de nível 1 dos domínios Arcano e Lâmina receberam artes
  originais do SoulForge, associadas por IDs estáveis e disponíveis também no
  uso offline da PWA;
- a coleção de Lâmina introduz uma duelista recorrente em uma taberna, enquanto
  Arcano usa composições próprias para Proteção Rúnica, Liberar Caos e Caminhar
  pelas Paredes.

### Alterado

- as URLs das artes revisadas passaram a usar revisões explícitas, atualizando
  corretamente imagens antigas armazenadas no cache sem substituir imagens de
  Packs ou da pessoa usuária;
- README, política de assets e catálogo de artes foram reconciliados com as
  imagens aprovadas.

## [0.41.0]

### Adicionado

- contas autorizadas agora podem instalar os 11 Packs da biblioteca privada em
  um dispositivo novo, mantendo-os disponíveis offline após a instalação;
- Configurações passou a informar a procedência de cada Pack e a oferecer a
  conclusão/reinstalação explícita da biblioteca privada.

### Alterado

- atualizações de Packs da biblioteca são apenas informadas: a pessoa pode
  revisar a versão, o resumo e o impacto antes de aceitar, manter a versão
  atual ou adiar a decisão;
- importações locais permanecem locais até que a pessoa escolha usar a versão
  correspondente da biblioteca.

### Segurança

- catálogo e downloads da biblioteca privada são protegidos por sessão e
  allowlist; a revogação de uma conta invalida suas sessões ativas.

## [0.40.0]

### Adicionado

- cada instalação passa a usar um identificador anônimo e a confirmar seu cursor
  de sincronização, permitindo proteger dispositivos ativos por 90 dias sem
  coletar nome do aparelho, navegador ou endereço IP;
- dispositivos que retornarem após a compactação reconstroem automaticamente os
  recursos sincronizáveis por um snapshot autenticado, paginado e aplicado de
  forma transacional no IndexedDB.

### Alterado

- pulls incrementais agora percorrem todas as páginas disponíveis, em vez de
  parar nos primeiros 500 eventos, e respeitam também um limite de tamanho por
  resposta;
- a manutenção diária ganhou compactação limitada do histórico e de tombstones,
  sem remover eventos com menos de 90 dias e sem permitir que um dispositivo
  atrasado ressuscite dados excluídos;
- o cursor de sincronização migra do `localStorage` para o IndexedDB, onde passa
  a ser confirmado na mesma transação que aplica os dados locais.

### Segurança

- pushes anteriores ao piso já compactado são rejeitados sem gravar dados;
  snapshots são isolados por conta e os novos logs do cron mantêm somente
  contagens operacionais agregadas.

## [0.39.0]

### Adicionado

- o Worker ganhou manutenção diária às 03:17 UTC para remover sessões
  expiradas e, após uma tolerância de 24 horas, mídias sem referência; uma fila
  persistente no D1 torna a exclusão no R2 repetível quando houver falha;
- espadas, cajados, armaduras metálicas, arcos, escudos, armas de impacto,
  lanças, machados e bestas convencionais passaram a receber artes genéricas
  por ID estável quando não possuem imagem própria;
- as três cartas de nível 1 do domínio Valor receberam artes originais e
  coerentes entre si.

### Alterado

- referências de mídia agora são conciliadas atomicamente com o registro
  sincronizado, preservando edições concorrentes e iniciando a tolerância de
  limpeza somente quando a última referência desaparece;
- o modo `SYNC_ENABLED=false` passou a congelar login e operações de nuvem sem
  impedir o uso local, apoiando o runbook de recuperação por D1 Time Travel;
- Features permanecem deliberadamente no contexto da Definition que as concede,
  sem capítulo ou CRUD independentes no Compendium.

### Segurança

- falhas entre upload no R2 e persistência no D1 recebem compensação, evitando
  objetos sem rastreamento; logs da manutenção contêm somente contagens
  agregadas e não registram identidades, chaves ou payloads.

## [0.38.3]

### Alterado

- o índice do Compendium passou a reunir Transformações e Condições na mesma
  abertura do livro, com quatro spreads consistentes e cartões de capítulo
  revisados para refletir os fluxos já disponíveis na ficha;
- a documentação do Compendium foi reconciliada com Transformações e Condições
  ativas; o acompanhamento próprio de Projetos foi descartado por decisão de
  escopo, pois o movimento de descanso permanece narrativo e já aceita
  repetição conforme a regra oficial.

## [0.38.2]

### Segurança

- respostas do Worker passam a declarar isolamento compatível com o popup do
  Google e a desativar explicitamente filtros XSS legados;
- o deploy valida a configuração compilada de Static Assets e executa um smoke
  sem credenciais contra a produção, cobrindo HTML, assets, PWA, API, CSP,
  cache `no-store` e rejeição de mutações sem origem;
- os limites exatos de 32 KiB para login e 2 MB para sincronização ganharam
  cobertura automatizada, além da proteção de 1,5 MB já existente para mídia.

## [0.38.1]

### Corrigido

- Static Assets agora passam pelo Worker antes de serem entregues, garantindo
  que os cabeçalhos de segurança também alcancem HTML, CSS, JavaScript,
  manifesto, Service Worker e rotas inexistentes em produção.

## [0.38.0]

### Adicionado

- a ficha ganhou a faixa permanente **Estados em cena**, reunindo Condições e
  efeitos de habilidade sem misturá-los; Condições podem ser aplicadas com
  origem narrativa, consultadas em detalhe e removidas por origem;
- Vulnerável recebe automaticamente uma origem vinculada ao Estresse quando a
  última marca é preenchida e perde somente essa origem ao limpar uma marca,
  sem encerrar outra aplicação ainda ativa;
- referências a Condições permanecem reconhecíveis por ID e nome quando o Pack
  de origem não está instalado.

### Segurança

- o Worker passa a aplicar CSP compatível com Google Identity, HSTS, proteção
  contra framing, políticas de conteúdo, referência e permissões em assets,
  API, mídia, erros e rotas inexistentes;
- mutações exigem origem válida da própria aplicação, JSON e mídia possuem
  validação estrita de tipo e corpos são interrompidos ao ultrapassar os
  limites definidos para login, sincronização e imagens;
- a fila de sincronização é dividida em lotes de até 100 alterações e 2 MB,
  confirmados individualmente para preservar apenas o trabalho ainda pendente
  quando uma etapa posterior falha.

## [0.37.4]

### Alterado

- Configurações passou a concentrar apenas utilitários funcionais, em uma
  coluna centralizada: Nuvem, Conteúdo e Packs e Backup e compartilhamento;
  Aparência, Progressão e Regras de carga saíram até que tenham contratos de
  produto próprios;
- a lista de Packs ganhou altura responsiva e um indicador persistente de
  rolagem, com orientação para continuar a lista ou retornar ao topo, sem
  depender da barra nativa do navegador;
- o cabeçalho das Configurações agora alinha versão e estado offline/PWA como
  metadados compactos e legíveis em desktop, iPad e tela estreita.

### Adicionado

- cada ficha no seletor de personagens agora oferece **Exportar personagem**
  no menu `•••`; a importação permanece na própria tela de seleção.

## [0.37.3]

### Alterado

- a distribuição inicial de atributos agora começa pelo atributo: tocar em
  Agilidade, Força ou outro cartão abre um seletor persistente com as pedras
  disponíveis, progresso explícito e orientação para a próxima ação;
- valores atribuídos permanecem ajustáveis no mesmo painel, pedras repetidas
  conservam identidades independentes e a remoção exige a ação textual
  **Liberar valor**, sem exclusões implícitas por toque;
- a etapa passa a usar alvos adequados para toque, duas colunas em telas
  estreitas, rolagem vertical e os mesmos controles para mouse, teclado e iPad;
- progresso, seletor e ações agora formam uma faixa visual única, sem painéis
  aninhados. O atributo ativo usa uma linha de destaque e as ações secundárias
  deixam de parecer novas caixas dentro da etapa.

## [0.37.2]

### Alterado

- a escolha de cartas na criação e na progressão separa definitivamente
  **seleção** de **leitura de detalhes**: cada ação ganhou controle próprio,
  selo explícito de carta selecionada e resumo persistente da escolha;
- o seletor da progressão usa duas colunas legíveis em desktop e uma em telas
  estreitas. Ao abrir detalhes, a carta ocupa a linha inteira, enquanto apenas
  a lista interna rola.

### Corrigido

- cartas do seletor de progressão não encolhem nem sobrepõem título, resumo,
  ações ou detalhes em listas roláveis.

## [0.37.1]

### Corrigido

- Configurações agora abre também em dispositivos sem ficha salva, permitindo
  importar Packs, personagem ou backup antes da primeira criação. As regras de
  carga passam a informar que sua capacidade será definida ao criar a ficha.

## [0.37.0]

### Adicionado

- marcadores e efeitos temporários podem encerrar ou reiniciar em **qualquer
  descanso**; o evento é disparado uma única vez tanto no descanso breve quanto
  no longo, e conteúdo legado é migrado automaticamente sem alterar seu estado
  já consumido;
- Features de Fundação agora podem conceder cartas adicionais de Domínio já na
  criação. Preparado, da Escola do Conhecimento do Mago, passa a conceder a
  terceira carta elegível de forma declarativa.

### Alterado

- a cadeia de desenvolvimento e publicação passa a usar Node 24, pnpm 12,
  Vite 8, Vite PWA 2, Vitest 5 e TypeScript 7; o projeto declara Safari 16.4+
  como baseline e valida pull requests antes de chegarem à `main`;
- o GitHub Pages permanece como deploy de transição, enquanto o deploy para
  Cloudflare e o novo CI usam Actions e runtime atualizados.

### Corrigido

- a seleção de valores de atributos na criação volta a associar cada pedra ao
  valor correto e não desloca visualmente os encaixes a cada escolha.

## [0.36.2]

### Alterado

- o catálogo inicial não inclui mais conteúdo fictício: classes, criação de
  personagem, Vault e Compendium passam a depender exclusivamente dos Packs
  oficiais instalados e das criações locais;
- a seleção de personagens não trata mais uma ficha como especial: todas as
  fichas existentes podem ser removidas pelo mesmo menu de ações.

### Corrigido

- Kael, Kael II e o Pack demo legado são removidos automaticamente do
  armazenamento local, incluindo Definitions e marcadores associados; a mesma
  limpeza é aplicada após restaurar backups antigos, evitando que esse conteúdo
  reapareça;
- artes e documentação que pertenciam exclusivamente aos itens demonstrativos
  foram removidas.

## [0.36.1]

### Adicionado

- artes originais para as três cartas de nível 1 de Códice e as três cartas de
  nível 1 de Esplendor, preservando imagens fornecidas por Packs ou usuários;
- testes de integração do Worker no runtime local da Cloudflare e testes do
  sincronizador com D1, R2 e IndexedDB isolados da produção.

### Alterado

- Workers Logs passam a registrar invocações com amostragem inicial de 100%, e
  alertas de orçamento de US$ 1 e US$ 5 passam a acompanhar a conta;
- validações da aplicação e do Worker passam a executar separadamente e ambas
  bloqueiam o deploy automático quando falham.

### Segurança

- erros inesperados do Worker deixam de enviar detalhes internos aos logs;
- a suíte Cloudflare cobre credenciais Google, sessões, isolamento de contas,
  revisões, tombstones, mídia privada, cotas e exclusão de conta.

## [0.36.0]

### Adicionado

- hospedagem full-stack em Cloudflare Workers com Static Assets, API, banco D1,
  bucket R2 privado e publicação automatizada;
- login Google opcional e sincronização local-first de fichas, criações do
  Compendium, complementos e suas imagens;
- controle de revisão, fila offline, tombstones e resolução explícita de
  conflitos entre dispositivos.

### Alterado

- a PWA passa a usar a raiz do domínio como base, preservando IndexedDB como
  fonte local e o funcionamento completo sem conta ou conexão.

### Segurança

- sessões usam cookies seguros e tokens armazenados apenas como hash; mídia e
  registros remotos são sempre isolados pela conta autenticada.

## [0.35.0]

### Adicionado

- a progressão agora oferece, após a aquisição obrigatória, uma etapa opcional
  para trocar uma carta de Domínio já adquirida por outra elegível de nível
  igual ou inferior; a operação move a nova carta para o Vault, remove a antiga
  também do Loadout e registra a decisão no histórico da evolução;
- a lista de avanços usa grupos de caixinhas inspirados na ficha física para
  tornar visíveis os usos disponíveis por Tier e o custo de cada uso.

### Alterado

- "Carta aprimorada da subclasse" passa a se chamar "Aprimoramento de
  subclasse", deixando a escolha mais clara no fluxo de progressão;
- a ficha de demonstração passa a manter somente Kael II, removendo a ficha
  histórica incompatível ao iniciar a aplicação;
- em telas baixas, o retrato da sidebar permanece visível em formato compacto e
  a comunidade é exibida sobre a imagem, com contraste reforçado para fotos de
  qualquer tonalidade.

## [0.34.1]

### Corrigido

- a matriz de compatibilidade de Comunidades agora cobre Pack ausente,
  comunidade local, conteúdo importado e fichas legadas;
- fichas legadas mantêm sua origem narrativa como texto livre e não passam a
  receber uma comunidade mecânica por coincidência de nome;
- quando o Pack de uma comunidade não está instalado, a ficha preserva a
  referência e informa que a Feature está indisponível, sem reutilizar uma
  cópia antiga como se estivesse ativa.

## [0.34.0]

### Adicionado

- durante a escolha de ancestralidade, cada opção agora permite consultar suas
  Features Top e Bottom sem alterar a seleção em andamento;
- o projeto oferece `artwork:derive`, um comando reproduzível para gerar WebP
  de detalhe e miniatura a partir de uma imagem-mestre, preservando proporção,
  orientação e transparência quando existentes.

### Alterado

- as 210 cartas dos Packs locais Core e Hope & Fear foram auditadas contra o
  SRD 2.0: Vault, Loadout e listagens usam resumos revisados, enquanto os
  detalhes apresentam os efeitos integrais revisados;
- a política de artes passa a documentar o fluxo de geração e suas dimensões
  padrão, evitando conversões manuais inconsistentes.

### Compatibilidade

- a prévia de ancestralidade é apenas consultiva e não altera escolhas, fichas
  ou Packs existentes;
- os IDs e metadados das cartas auditadas permanecem estáveis; reimporte os
  Packs locais atualizados para receber o conteúdo revisado.

## [0.33.0]

### Adicionado

- recursos criados manualmente agora oferecem uma ação própria de remoção no menu do cartão, com confirmação que identifica o nome e o valor atual;
- a origem customizada do recurso passa a ser registrada explicitamente e preservada ao salvar, exportar e importar fichas.

### Alterado

- a criação e a remoção de recursos customizados foram isoladas em um módulo próprio, reduzindo responsabilidades da entrada principal da aplicação;
- o backlog passou a registrar a melhoria visual já entregue nos cartões de Escolhas de classe.

### Compatibilidade

- recursos criados por versões anteriores são reconhecidos pelo identificador legado e recebem a origem customizada durante a leitura ou importação;
- recursos principais, derivados ou concedidos por regras não oferecem remoção e permanecem protegidos pelo domínio.

## [0.32.1]

### Alterado

- as escolhas de classe em Aptidões agora apresentam os dados persistidos em modo de leitura e só exibem os campos após a ação explícita “Editar escolhas”;
- os cartões mantêm a regra da Feature como orientação secundária, em tipografia menor e cor discreta, preservando no Pacto do Patrono o gasto de Favor e a evolução do Dado do Patrono;
- o modo de edição recebeu ações separadas para salvar e cancelar, com restauração dos valores persistidos ao desistir da alteração.

### Corrigido

- campos já preenchidos deixam de parecer alterações ainda não salvas;
- erros de validação passam a aparecer e receber foco dentro do cartão que contém a escolha inválida.

### Compatibilidade

- fichas, Packs e valores existentes não exigem migração; a mudança afeta somente apresentação e edição das escolhas já persistidas.

## [0.32.0]

### Adicionado

- Features podem declarar campos persistentes de texto livre ou seleção, validados pelo Pack e armazenados na ficha sem criar regras específicas por classe;
- a criação de personagem coleta essas escolhas na etapa de classe, exige os campos obrigatórios e apresenta os valores na revisão;
- Aptidões recebeu a seção “Escolhas de classe”, separada das Experiências e com edição posterior dos valores;
- o mecanismo estreia nos Packs locais com Patrono e esfera de influência do Bruxo, elemento da Origem Elemental e número de Padrões Estranhos do Mago.

### Alterado

- mensagens de validação da criação recebem foco e são reveladas automaticamente pela rolagem do modal;
- a esfera de influência do Bruxo é um campo de texto livre, e a interface evita repetir a classe já evidente no contexto;
- os Packs locais de itens foram auditados contra o SRD 2.0, com `Gambeson` traduzido como Gibão e um vocabulário documentado para termos recorrentes e qualificadores de Tier.

### Compatibilidade

- fichas antigas continuam válidas e podem preencher as novas escolhas posteriormente em Aptidões;
- `Character.definitionSelections` preserva escolhas pertencentes a outras Definitions ao editar uma Feature;
- conteúdo oficial continua restrito aos Packs locais privados; para receber os novos campos, um Pack já instalado precisa ser reimportado em sua versão atualizada.

## [0.31.0]

### Adicionado

- Features de ancestralidade podem declarar `rest-move-bonus`, concedendo movimentos adicionais sem interpretar texto livre; o limite derivado é compartilhado pela interface, seleção e confirmação do descanso;
- o formulário de ancestralidades permite configurar esse bônus, e a importação de Packs valida somente quantidades inteiras positivas;
- o capítulo de Ancestralidades recebeu filtros combináveis de origem para Tudo, Core, Hope & Fear e conteúdo Customizado;
- Corda e as famílias conhecidas de adagas sem imagem própria receberam artes genéricas leves em WebP, preservando imagens declaradas pelo usuário ou Pack.

### Alterado

- detalhes de identidade e efeitos ativos descrevem explicitamente bônus de movimentos de descanso;
- o fluxo `versione` passa a exigir a revisão do README público apresentado na página inicial do GitHub;
- documentação de ancestralidades, descanso, arquitetura, artes e backlog foi reconciliada com o estado atual.

### Compatibilidade

- fichas e Packs anteriores continuam válidos sem migração; o movimento adicional só é aplicado quando uma Feature ativa declara o novo modificador;
- Features escolhidas apenas como referência pelo Metamorfo continuam informativas e não herdam modificadores mecânicos;
- associações de corda e adaga usam IDs estáveis e não afetam itens apenas semelhantes por nome.

## [0.30.0]

### Adicionado

- os seis atributos da ficha agora abrem um detalhe acessível por clique, toque e teclado, apresentando valor atual, verbos de referência e os estados Aprimorado ou Atributo de Conjuração sem permitir alterações acidentais;
- os verbos usados no detalhe compartilham a mesma fonte de conteúdo da criação de personagem, mantendo as explicações consistentes entre os dois fluxos.

### Alterado

- confirmações destrutivas de personagem, transformação, Packs, Cicatrizes e conteúdos locais do Compendium passaram a usar o mesmo padrão visual, com fechamento explícito, consequência destacada e ações consistentes;
- a sidebar recebeu espaçamentos mais compactos sem reduzir os alvos de toque dos recursos.

### Corrigido

- o botão de Cicatrizes deixa de deslocar verticalmente o recurso Armadura e a sidebar não exibe mais uma rolagem residual nas alturas de tela suportadas;
- confirmações de remoção e exclusão que dependiam apenas da classe legada `confirm-modal` voltaram a apresentar superfície, hierarquia e bordas completas.

### Compatibilidade

- atributos, recursos, Cicatrizes e Definitions existentes não exigem migração; as mudanças desta versão afetam somente interação e apresentação.

## [0.29.0]

### Adicionado

- personagens podem registrar Cicatrizes com lembrete narrativo e data; cada Cicatriz reduz em um o limite derivado de Esperança e pode ser removida por decisão do mestre, restaurando o slot correspondente;
- transformações podem declarar ações contextuais de descanso e escolhas estruturadas reutilizáveis; o Metamorfo permite escolher uma ancestralidade e uma de suas Features como referências da forma assumida;
- marcadores podem reagir declarativamente a eventos de sessão e descanso; Sangue do Vampiro passa a diminuir automaticamente no descanso longo.

### Alterado

- a ficha apresenta Cicatrizes junto à Esperança em um modal alinhado aos demais formulários, com equação do limite atual e alerta antes da perda do último espaço;
- a forma assumida pelo Metamorfo recebe destaque próprio na ficha e nos detalhes da transformação;
- a ação contextual “Mudar de forma” permanece visível no descanso quando indisponível, explicando o requisito, e as escolhas do descanso são atualizadas sem remontar toda a ficha;
- novas anotações usam a categoria Lore no lugar de Item.

### Corrigido

- transformações com ações de descanso são reconhecidas pela referência ativa da ficha, habilitando corretamente a mudança de forma do Metamorfo;
- interações com opções de descanso deixam de provocar o piscar da tela.

### Compatibilidade

- anotações antigas da categoria `item` são migradas para `lore` sem perda de conteúdo ou datas;
- fichas sem Cicatrizes continuam válidas, e o limite de Esperança preserva bônus ativos sem aplicar perdas cumulativas;
- escolhas de transformação são apenas referências persistidas e não concedem automaticamente mecânicas de ancestralidade.

## [0.28.0]

### Adicionado

- o Compendium recebe um capítulo próprio para Condições, com pesquisa, detalhes de efeito e encerramento e criação, edição e exclusão de conteúdo local;
- Packs podem declarar condições padrão ou especiais por meio de `ConditionDefinition`, com validação de categoria, efeito, encerramento e observações;
- Oculto, Restringido e Vulnerável recebem artes autorais associadas por ID estável na miniatura e no detalhe, preservando imagens fornecidas pelos Packs.

### Alterado

- o detalhe da classe aberto pela ficha passa a exibir a Evasão e os PV iniciais declarados pela classe, sem confundi-los com os valores atuais da personagem;
- o seletor de transformação passa a ter rolagem própria para acomodar descrições maiores;
- a apresentação de transformações esclarece que elas integram a identidade da personagem sem ocupar o limite do Loadout;
- a auditoria do Pack local de transformações de Hope & Fear passa a preservar regras e perguntas narrativas completas do SRD 2.0.

### Compatibilidade

- condições importadas e locais permanecem Definitions compartilhadas; esta versão ainda não aplica condições nem tokens à ficha;
- fichas sem o Pack de classe continuam exibindo um aviso no lugar dos valores iniciais, sem alterar seus dados atuais;
- conteúdo oficial de condições e transformações continua restrito aos Packs locais privados e não integra o build público.

## [0.27.0]

### Adicionado

- cartas do Loadout podem ser desativadas até o próximo descanso, descanso longo, nova sessão ou reativação manual;
- o verso de uma carta indisponível mantém seu nome, usa o símbolo do SoulForge como fundo e continua acessível para consulta;
- progressão informa antecipadamente o custo de cada escolha, com destaque e aviso de saldo para avanços que custam dois pontos.

### Alterado

- Vault apresenta cartas de altura uniforme, conteúdo resumido e ação integrada para mover ao Loadout em layouts responsivos;
- toda a nomenclatura visível de `Downtime` passa a usar `Descanso`, preservando os contratos internos e a compatibilidade das fichas;
- o detalhe de uma carta mostra somente seu efeito completo, usando o resumo apenas como fallback para conteúdo antigo;
- o carrossel do Loadout preserva posição e foco ao abrir e fechar os detalhes de uma carta.

### Corrigido

- Compendium e Configurações reconhecem cliques em toda a área de seus botões, inclusive ícones SVG internos;
- Multiclasse e aprimoramento da subclasse se bloqueiam mutuamente quando escolhidos no mesmo Tier, inclusive após reabrir a progressão.

### Compatibilidade

- indisponibilidade de cartas pertence à ficha, é preservada na importação, exportação, progressão e troca com o Vault e suspende bônus passivos e marcadores enquanto estiver ativa;
- fichas anteriores continuam válidas sem migração obrigatória.

## [0.26.20]

### Adicionado

- personagens podem receber, substituir e remover uma única transformação persistente por meio de um fluxo dedicado na ficha;
- transformação ativa recebe uma seção compacta entre marcadores e cartas, com detalhe completo de benefício, desvantagem, lembretes e perguntas narrativas;
- marcadores declarados pela transformação participam da sincronização normal sem incluir a transformação no deck ou consumir o limite do Loadout.

### Compatibilidade

- exportação e importação preservam a referência estável da transformação;
- referências cujo Pack está ausente permanecem salvas e são sinalizadas na ficha, sem ativar mecânicas indisponíveis.

### Corrigido

- selecionar uma transformação atualiza somente a opção e a confirmação dentro do modal, eliminando o piscar causado pela reconstrução completa da ficha.

## [0.26.19]

### Alterado

- documentação reconciliada com os fluxos atuais de transferência de fichas, Compendium, progressão, marcadores, efeitos, ancestralidades, comunidades e Packs;
- backlog canônico adicionado para concentrar pendências, prioridades, gatilhos e critérios de conclusão;
- orientações antigas retiradas dos formulários de itens e da apresentação das regras de progressão;
- etapa de Classe da criação de personagem passa a exibir o estandarte da classe selecionada sem invadir o conteúdo e reúne as subclasses em abas com um único painel de detalhes, preservando fallback para conteúdo sem arte.
- seleção de personagens reformulada como galeria responsiva: cards arredondados e elevados, retrato ou fallback neutro do SoulForge, nome, classe, ancestralidade e nível; o carrossel recebe indicadores laterais sem deslocamento, as ações globais usam ícones vetoriais coerentes e a exclusão fica protegida no menu contextual da ficha.
- troca de cartas do Vault para o Loadout reorganizada em duas escolhas visuais — carta substituída e momento da ativação — com prévia da carta de entrada, custo de Stress legível, resumo e confirmação final.
- Loadout da ficha adaptado para telas estreitas com trilho horizontal, cartas de largura estável, resumo limitado e navegação por snap ou controles laterais.

## [0.26.18]

- Todas as nove classes principais agora possuem brasão próprio nos previews e estandarte vertical finalizado no detalhe.
- Assassino, Brigão, Bruxo e Bruxa, de Hope & Fear, também receberam brasões e estandartes próprios na mesma família visual.
- A lista de classes do Compendium identifica a origem de entradas protegidas, como `Pack: Core` ou `Pack: Hope & Fear`.
- Banners de classe passam a ser carregados e armazenados sob demanda, preservando o precache enxuto e o uso offline depois da primeira abertura.
- Ampliados os testes do resolvedor central para garantir o pareamento correto entre classe, preview e detalhe, mantendo prioridade para imagens fornecidas pelos Packs.

## [0.26.17]

- O Serafim agora usa um brasão isolado nos previews e um estandarte vertical finalizado no detalhe, reduzindo a composição visual em CSS e eliminando emendas entre arte e atmosfera.
- Padronizados os sete formulários de criação/edição do Compendium: largura responsiva, cabeçalho e ações sempre visíveis, rolagem no corpo e distribuição das features de ancestralidade.
- Adicionado o lote piloto de brasões autorais para Guerreiro, Mago e Serafim, com associação por ID estável e prioridade para imagens fornecidas por Packs.

### Adicionado
- Remoção atômica de todos os Packs importados, com confirmação, relação do conteúdo afetado e preservação de personagens, configurações, complementos e Definitions criadas manualmente.
- Política obrigatória e plano de escalabilidade para artes e assets visuais.

### Alterado
- A ação ambígua `Apagar dados locais` passa a se chamar `Remover todos os Packs` e fica disponível somente quando há Packs instalados.

## [0.26.16]

### Adicionado
- Artes originais e não oficiais para Voz do Pavor, Palavras Inspiradoras, Sifonar Essência, Brilho Hipnótico, Correntes da Aflição e Névoa Espectral, aplicadas como fallback visual sem sobrescrever imagens definidas pelos Packs.

### Corrigido
- Botão de fechar do modal de ativação de carta do Vault mantém toda a área visual disponível para clique e toque, sem sobreposição do conteúdo.

## [0.26.15]

### Adicionado
- Seleção e prévia de vários arquivos `.soulforge-pack.json` em uma única importação, com validação consolidada de conflitos.
- Testes isolados para importação em lote, ações de marcadores de jogo e ciclo de criação, edição e exclusão de anotações.

### Alterado
- Instalação de múltiplos Packs executada em uma única transação, evitando catálogos parcialmente atualizados.
- Ações de contadores e dados dos marcadores de jogo movidas do `main.ts` para a feature responsável.
- Categorias e ações de Anotações movidas do `main.ts` para módulos próprios.
- Barreira arquitetural reduzida novamente após as extrações do orquestrador.

### Corrigido
- Marcadores d8, d10, d12 e d20 agora aceitam resultados acima de 6 conforme o dado declarado.

## [0.26.14]

### Alterado
- Resolução de itens, containers, peso, compatibilidade e capacidade centralizada em um modelo compartilhado do Inventário.
- Diálogos de criação e exclusão de containers retirados do `main.ts` e movidos para a feature de Inventário.
- Renderização, ações e arraste passam a receber as mesmas regras de inventário, com cobertura isolada para peso e capacidade.
- Barreira arquitetural reduzida após a retirada de mais dois renderizadores do orquestrador.

## [0.26.13]

### Alterado
- Importação e remoção de packs locais, incluindo validação e diálogos, movidas para a feature de Packs.
- Atualização da ficha demonstrativa após uma importação preservada como integração explícita do orquestrador.
- Barreira arquitetural reduzida após retirar mais dois renderizadores e cinco templates do `main.ts`.

## [0.26.12]

### Alterado
- Cálculo e aplicação da passagem de nível movidos para a feature de Progressão, incluindo recursos, atributos, Evasão, Proficiência, cartas, subclasse, multiclasse e histórico.
- Seletores de cartas elegíveis, contadores de escolhas e disponibilidade de avanços deixaram o `main.ts` e passaram a ter testes isolados.
- Barreira arquitetural reduzida novamente após a extração das regras de Progressão.

## [0.26.11]

### Alterado
- Índice, capítulos, marcadores e cards editoriais do Compendium movidos para um módulo próprio, deixando no `main.ts` somente a escolha entre índice e telas de gerenciamento.
- Barreira arquitetural novamente reduzida após a retirada de renderizações e templates do orquestrador.

## [0.26.10]

### Alterado
- Criação de personagem separada em módulos de renderização, estado e regras; o `main.ts` permanece responsável somente pela orquestração do fluxo.
- Barreira arquitetural reduzida para impedir que o `main.ts` recupere o volume de código e templates removidos nesta refatoração.

### Removido
- Implementação antiga e inalcançável de criação de personagem que permanecia duplicada após o fluxo atual.

## [0.26.9]

### Corrigido
- Detalhes de classes, ancestralidades e comunidades também preservam a rolagem da listagem ao abrir e fechar.
- Listagem de itens do Compendium mantém a posição de rolagem ao abrir e fechar detalhes, inclusive pela tecla Esc e no acesso pela seleção de personagens.

### Adicionado
- Seis artes de poções: vida/cura vermelha e vigor amarelo, cada uma nas variantes menor, normal e maior; associação visual por nome e categoria, preservando imagens personalizadas.
- Artes-piloto reutilizáveis para tocha, ouro e armadura de couro, em WebP compacto, disponíveis offline e sem substituir imagens próprias dos itens.

### Alterado
- Lista de itens do Compendium reutiliza os cards do inventário, com arte integrada, símbolos de categoria e nomes completos.
- Ações de editar/excluir itens locais e indicação de conteúdo protegido permanecem separadas do preview.

## [0.26.8]

### Corrigido
- Cards da seleção não são mais comprimidos em linhas quando o catálogo contém muitos itens; a grade preserva a altura do conteúdo e rola internamente.

### Alterado
- Teste visual compartilhado para cards de itens nos containers e na seleção: arte integrada, rodapé compacto e quantidade no canto.
- Símbolos de categoria para itens sem imagem e cabeçalhos de compartimento mais leves.

## [0.26.7]

### Alterado
- Recursos fixos na sidebar, com ícone único, preenchimento proporcional e controles de toque.
- Recursos especiais preservados na ficha, sem duplicar PV, Estresse, Esperança e Armadura.
- Nome e nível na identificação do topo; experiência na tela de Progressão.
- Sidebar com rolagem de segurança e retrato compacto em telas de pouca altura.

## [0.26.6]

### Adicionado
- Ativações de ancestralidade na ficha, com lembretes de custos recorrentes manuais e encerramento pelo jogador.
- Escolha entre você e aliado para efeitos direcionados, sem aplicar à própria defesa bônus destinados a terceiros.
- Packs privados de ancestralidades 1.2.0-local com Retrair-se, Ignição, Olho da Tempestade e voo de Faerie e Aetheris.

## [0.26.5]

### Adicionado

- bônus permanentes de ancestralidade declarados nos packs: Casco do Galapa, Resistência do Gigante, Alta Resistência do Humano, Ágil do Simiah e Pele de Pedra do Earthkin;
- ancestralidades mistas passam a aplicar esses bônus conforme as Features Top e Bottom efetivamente escolhidas.

## [0.26.4]

### Adicionado

- efeitos ativos de Features podem declarar fichas efêmeras, originadas por rolagem, atributo de Conjuração ou escolha do jogador, com controle visual de consumo;
- Misturas Tóxicas, Talismã Encantado, Caminhar Entre Mundos e Círculo de Poder passam a usar esse modelo no pack Hope & Fear.

## [0.26.3]

### Adicionado

- cartas podem declarar requisitos verificáveis de armadura equipada ou quatro cartas do mesmo domínio no Loadout; quando atendidos, seus bônus aparecem em Efeitos ativos;
- reserva reutilizável de dados armazenados: guardar após rolar com Esperança, gastar vários dados, rolar e somar o resultado, com recuperação declarativa no fim da sessão;
- Matador do Guerreiro passa a declarar Dados do Matador: d6, capacidade igual à Proficiência e recuperação de 1 Esperança por dado não gasto ao encerrar a sessão.

### Alterado

- previews das Cartas ativas exibem o domínio em vez do tipo editorial e usam um degradê discreto na cor do domínio, independente de haver arte;
- o pack Core — Classes e Subclasses foi revisado para a versão `1.12.0-local`; o pack Core — Domínios e Cartas permanece em `1.9.0-local`.

## [0.26.2]

### Adicionado

- cartas podem declarar modificadores passivos de atributos, Evasão, Armadura e limiares, aplicados automaticamente somente enquanto estiverem no Loadout;
- Intocável (Untouchable) passa a conceder Evasão igual à metade da Agilidade, com arredondamento para cima.

### Corrigido

- avanços permanentes de Evasão são reconstruídos a partir do histórico da progressão, incluindo escolhas já registradas;
- Features recebidas pela Multiclasse passam a participar do cálculo dos modificadores permanentes da ficha.

## [0.26.1]

### Alterado

- visão geral da ficha prioriza as Cartas ativas antes das Features de subclasse; limiares de dano passam a destacar cada valor em sua sequência de severidade;
- detalhes de armas exibem dano, tipo de dano, atributo de ataque, alcance e empunhadura tanto no Compendium quanto antes de adicionar o item ao inventário;
- abas do Compendium passam a usar a nomenclatura de capítulos.

### Corrigido

- detalhes de Itens e Cartas abrem corretamente quando o Compendium é acessado pelo seletor de personagens, sem reaparecer ao entrar em uma ficha;
- novas fichas preservam PV, Estresse, Armadura e Esperança sem marcas iniciais, com cobertura automatizada para bônus de ancestralidade.

## [0.26.0]

### Adicionado

- catálogo de Transformações, com conteúdo local privado, detalhes completos e ilustrações originais incorporadas ao Pack;
- movimento de descanso Preparação em grupo, que recupera 2 Esperanças.

### Alterado

- PV, Estresse, Armadura e Esperança passam a registrar marcas: novas fichas começam em `0/x`, custos aumentam a marcação e recuperações a reduzem;
- personagens sem Armadura usam limiar menor igual ao nível e limiar maior igual ao dobro do nível.

### Corrigido

- detalhes de Transformações preservam a posição de rolagem do Compendium;
- sincronização de máximos de PV e Estresse considera corretamente os avanços já escolhidos e os bônus de ancestralidade.

## [0.25.1]

### Alterado

- seleção de personagens e distribuição de atributos recebem ajustes de composição para telas compactas;
- conclusão de uma evolução passa a apresentar um estado final discreto, confirmando o novo nível alcançado.

### Corrigido

- escolhas no fluxo de criação e nos diálogos de progressão passam a atualizar somente a área necessária, reduzindo piscadas e preservando a leitura em iPad;
- filtros e seleção de cartas na progressão mantêm o painel de escolha estável.

## [0.25.0]

### Adicionado

- exportação de fichas para arquivos `.soulforge-character.json`, com os dados completos do personagem;
- importação de fichas com prévia, validação e criação segura de uma nova identidade quando já houver uma ficha com o mesmo identificador;
- acesso à importação diretamente pelo seletor de personagens.

### Alterado

- Configurações passa a oferecer a importação de personagem; a exportação só fica disponível com uma ficha ativa;
- documentação de dados locais e arquitetura passa a registrar o fluxo de transferência de fichas.

### Corrigido

- a área de erro da importação de Packs não é mais exibida vazia ao abrir o modal.

## [0.24.2]

### Alterado

- a aplicação passa a abrir sempre no seletor de personagens, em vez de retomar automaticamente a última ficha;
- a abertura e o fechamento de detalhes da ficha preservam a posição de leitura, incluindo cartas, itens, anotações, recursos e retrato.

## [0.24.1]

### Adicionado

- identidade visual documentada, com tokens, superfícies, estados e componentes-base reutilizáveis;
- suporte unificado a imagens locais em retratos e conteúdo do Compendium, com limites e comportamento de exibição definidos;
- texturas leves e fallbacks visuais para áreas sem imagem, preservando contraste e desempenho em iPad.

### Alterado

- ficha, Compendium, seleção de personagem e fluxos guiados passam a compartilhar superfícies, filtros, controles e pistas de rolagem consistentes;
- identidade do personagem recebe maior destaque na topbar, enquanto a navegação permanece secundária;
- ativação de cartas do Vault passa a apresentar alternativas contextualizadas e clicáveis por inteiro.

### Corrigido

- modais de ativação de carta e de definição de dados de marcadores recebem molduras, foco visual e botão de fechar alinhado;
- áreas roláveis, cartões de inventário, estados de interface e layouts compactos foram ajustados para melhor uso por toque e telas baixas.

## [0.24.0]

### Adicionado

- editor declarativo único de Features, reutilizado por classes, subclasses, ancestralidades e comunidades, com suporte a marcadores de contador ou dados;
- áreas com rolagem interna passam a receber indicação visual discreta, apropriada para a interface escura e para uso por toque.

### Alterado

- catálogo para adicionar itens reutiliza o visual dos itens do inventário e mantém títulos longos legíveis;
- formulário de Comunidades passa a usar o mesmo contrato mecânico de Features das demais fontes.

### Corrigido

- detalhes de item abertos a partir do catálogo retornam à seleção de itens ao fechar;
- modal de identidade da ficha não repete o rótulo de classe nas Features.

## [0.22.1]

### Alterado

- seção de Combate da sidebar adota cartões compactos e consistentes para Evasão, Armadura, Proficiência e limiares;
- cartões de recursos ficam mais compactos, preservando os controles diretos de aumentar e reduzir para uso em iPad.

### Corrigido

- marcadores de recurso de Armadura agora somam os bônus declarados por todos os itens equipados, incluindo escudos e outros equipamentos.

## [0.22.0]

### Adicionado

- catálogo de adição de itens passa a oferecer busca textual, filtros por nível e consulta detalhada antes da seleção;
- seleção de item preserva a posição de rolagem da ficha e da lista interna ao abrir e fechar detalhes.

### Alterado

- filtros de categoria e nível do Inventário e Compendium usam o mesmo estado visual ativo da navegação da ficha;
- filtros de nível de itens seguem a leitura compacta `Nível · Todos · 1 · 2...` usada na seleção de cartas.

### Corrigido

- catálogo de itens mantém sua área estável ao trocar filtros e não corta a indicação do item selecionado.

## [0.21.3]

### Alterado

- criação de personagem passa a manter cabeçalho estável entre etapas e apresenta comunidade com busca, filtro de Pack e benefício expandido no próprio card;
- escolha de cartas da Progressão recebe filtros compactos por domínio e nível, além de estado ativo alinhado à navegação da ficha;
- modais de escolha de carta passam a reservar altura compatível com a tela e rolar somente a lista de cartas.

### Corrigido

- cards compactos e expandidos de cartas preservam arte, texto e limites de leitura mesmo com títulos ou efeitos longos.

## [0.21.2]

### Adicionado

- inventário passa a suportar pilhas independentes: separar, mover parcialmente ou descartar apenas a quantidade escolhida;
- seleção compacta de compartimento no modal de item, adequada também para fichas com muitos containers.

### Alterado

- fluxo de Progressão foi simplificado e alinhado às seções da ficha: contexto enxuto, histórico compacto e avanços em duas colunas;
- nível e experiência passam a ser exibidos de forma discreta no rodapé da sidebar.

### Corrigido

- ações do modal de item permanecem acessíveis em telas baixas, com descarte fixo no rodapé interno.

## [0.21.1]

### Alterado

- seleção de cartas na criação e na progressão mantém cartões compactos e expande apenas a carta em foco para leitura completa;
- Traços passa a concentrar a identificação de classe e subclasse, enquanto a sidebar preserva nome e origem narrativa;
- navegação do editor recebe o mesmo destaque discreto usado na ficha do personagem.

### Corrigido

- cartões da abertura do Compendium mantêm textos extensos em sua área, com rolagem interna quando necessária;
- controles de avanço da criação recebem ajustes defensivos para interação por toque em iPad.

## [0.21.0]

### Alterado

- páginas de consulta do Compendium adotam uma estrutura visual comum e mais compacta para domínios, cartas, itens, classes, ancestralidades e comunidades;
- Visão Geral apresenta as features de subclasse como cartões compactos, com detalhes completos acessíveis por toque;
- navegação superior da ficha passa a usar abas mais discretas, com destaque visual na seção ativa.

### Corrigido

- detalhes de features de subclasse agora usam a definição atual do Pack instalado após uma reimportação;
- ancestralidades e comunidades do Compendium passam a abrir seus detalhes ao selecionar o cartão.

## [0.20.1]

### Corrigido

- aberturas do Compendium agora calculam a altura pela página com mais conteúdo, mantêm as duas folhas alinhadas e usam rolagem interna sem cortar cards longos;
- cabeçalho compacto do editor mantém a ação de retorno à ficha em posição estável.

## [0.20.0]

### Adicionado

- descanso guiado nas modalidades breve e longa, com movimentos e recuperação declarada;
- modificadores declarativos de ficha em Features de ancestralidade, para recursos e defesa;
- suporte a bônus de Estresse do Humano, PV do Gigante, defesa do Galapa e Simiah, e Armadura do Terrano;
- edição local de ancestralidades com bônus máximo de recurso;
- ícones específicos do SoulForge para instalação como PWA e tela inicial do dispositivo.

### Alterado

- recursos de Armadura passam a preservar seu máximo-base antes de modificadores permanentes;
- formulários e fluxo de criação de personagem receberam ajustes de apresentação e navegação;
- o módulo de ancestralidades foi reorganizado para concentrar autoria e persistência local.

### Corrigido

- sincronização da ficha agora aplica os efeitos estruturados das Features de ancestralidade selecionadas.

## [0.19.0]

### Adicionado

- comunidades no Compendium, com criação local, importação por Pack e Feature associada à ficha;
- etapa de comunidade no assistente de criação de personagem;
- suporte a quantidade de marcadores declarada pelo nível do personagem;
- visualização completa das múltiplas Features de subclasses durante a criação da ficha.

### Alterado

- criação de personagem reorganizada para escolher Classe e subclasse antes dos Atributos;
- etapa de Atributos destaca o atributo de Conjuração definido pela subclasse escolhida;
- revisão da ficha exibe Comunidade como uma escolha estruturada;
- renderização de classe e subclasse foi organizada no módulo próprio da criação de personagem.

### Corrigido

- visibilidade dos painéis do assistente de criação após a reorganização das etapas.

## [0.18.0]

### Adicionado

- assistente de Progressão por etapas, com avanços, carta de Domínio, conquista de Tier quando aplicável e revisão final;
- destaque visual do atributo de Conjuração na ficha e suporte de compatibilidade para personagens já criados;
- definição de atributo de Conjuração por subclasse no cadastro de classes locais.

### Alterado

- os packs locais de classes Core e Hope & Fear passam a declarar os atributos de Conjuração das subclasses aplicáveis;
- a tela de Progressão reutiliza a identidade visual do fluxo de criação de personagem.

## [0.17.0]

### Adicionado

- revisão declarativa de marcadores nas cartas dos packs Core e Hope & Fear, sem inferir regras por texto livre;
- seleção guiada de atributos na criação de personagem, com valores disponíveis e opção de reset;
- verificação arquitetural automática para preservar as fronteiras entre `main.ts` e as features.

### Alterado

- limiares de dano agora recebem o nível do personagem e modificadores de equipamentos;
- cartas recebidas na Progressão são aprendidas diretamente no Vault;
- a interface passa a chamar o valor das cartas de nível, reservando Tier para a progressão do personagem;
- a etapa de atributos da criação foi extraída para o módulo responsável.

## [0.16.0]

### Adicionado

- escolha de experiências na criação de personagem;
- fluxo inicial de Multiclasse na Progressão, com classe, Domínio e Features adicionais;
- complementos locais de marcadores para cartas vindas de packs, sem alterar seu conteúdo original;
- metadado declarado para o contador de Palavras Inspiradoras, vinculado à Presença e ao descanso longo.

### Alterado

- criação de personagem dividida em módulos de fluxo, regras e apresentação;
- contadores de marcadores passam a aceitar quantidade dinâmica por atributo;
- banco local atualizado para guardar complementos de metadados de cartas.

## [0.15.0]

### Adicionado

- controles diretos de aumentar e reduzir recursos na ficha;
- ficha-demo Kael II, criada com as referências atuais dos packs;
- autoria opcional de marcadores de jogo para cartas e classes, com contador ou dados.

### Alterado

- formulário de marcadores passa a orientar e habilitar somente os campos aplicáveis ao tipo escolhido;
- lista de classes do Compendium passa a identificar o pack de origem e exibir o nome original das classes oficiais.

### Corrigido

- sincronização de marcadores aceita referências legadas de classes e subclasses por compatibilidade;
- alinhamento dos campos no cadastro de cartas.

## [0.14.0]

### Adicionado

- criação de recursos personalizados diretamente pela ficha, com nome, valores e cor;
- interação de dados por slots geométricos, preparada para d4 e d6, com confirmação antes do consumo.

### Alterado

- marcadores de jogo compactados e integrados às ações rápidas da ficha;
- ação de reiniciar marcadores de sessão movida para as ações rápidas;
- ação de adicionar recurso movida para o cabeçalho de Recursos.

## [0.13.0]

### Adicionado

- foto local para cada personagem, com troca pela ficha e visualização ampliada;
- modificadores de combate declarativos em itens equipados, aplicáveis a Armadura, Evasão e Limiares.

### Alterado

- a trilha de Armadura é sincronizada automaticamente com o valor da armadura equipada;
- dados de marcadores passam a permitir registrar individualmente resultado e uso;
- miniatura do retrato preserva o espaço da sidebar, enquanto a imagem completa pode ser ampliada.

### Corrigido

- movimentar itens entre containers preserva a posição de rolagem da ficha.

## [0.12.0]

### Adicionado

- base de marcadores de jogo declarativos, com contadores e dados sincronizados automaticamente a partir de fontes ativas da ficha;
- distribuição obrigatória de atributos e detalhes de subclasses na criação de personagem;
- exclusão confirmada de fichas locais pela seleção de personagens.

### Alterado

- fluxo de criação preserva a posição de rolagem durante escolhas e simplifica etapas redundantes;
- etapas de atributos e classe foram alinhadas visualmente às demais etapas da criação.

## [0.11.0]

### Adicionado

- nova etapa na criação de personagem para escolher duas cartas de Domínio de nível 1, restritas aos domínios da classe e adicionadas ao Loadout inicial.

### Alterado

- seleção de item do Compendium reserva a área de confirmação para manter as miniaturas estáveis;
- etapa de classe da criação separa os valores iniciais de PV e Evasão dos campos de escolha;
- detalhe de classe no Compendium remove o marcador redundante de contexto.

## [0.10.0]

### Adicionado

- criação de personagem organizada em etapas: identidade, ancestralidades, Features, classe e revisão;
- escolha de até duas ancestralidades, com combinação explícita de Feature Top e Feature Bottom;
- busca de ancestralidades e descrições das Features selecionadas durante a criação.

### Alterado

- tela de Traços passa a apresentar as Features Top e Bottom efetivamente escolhidas para a ancestralidade do personagem;
- navegação da criação usa setas posicionadas nos extremos do rodapé e protege o formulário contra fechamento por clique acidental fora do modal;
- regras de navegação do assistente de criação separadas em módulo próprio.

## [0.9.2]

### Alterado

- interface, Progressao, Inventario e Anotacoes reorganizados em modulos por funcionalidade;
- Compendium separado por entidade: Dominios, Cartas, Itens, Classes e Ancestralidades;
- novas telas devem seguir a organizacao por feature, preservando o arquivo principal como orquestrador de estado, eventos globais e inicializacao.

## [0.9.1]

### Alterado

- conteúdo demonstrativo separado do Domínio oficial Dread por meio do novo Domínio Teste;
- listagens de Ancestralidades e Domínios refinadas com origem do Pack, indicação clara de conteúdo não editável e informações reorganizadas;
- cabeçalho do modo Editor permanece fixo enquanto o conteúdo rola;
- nomes e descrições de Packs locais padronizados em português do Brasil, com validação de codificação UTF-8;
- seletor técnico de arquivo ocultado após a prévia de importação de Pack.

### Corrigido

- trilha de subclasse informa corretamente Especialização no Tier 3 e Maestria no Tier 4;
- caracteres especiais dos arquivos de importação locais revisados e corrigidos.

## [0.9.0]

### Adicionado

- seleção e criação local de personagens, com persistência no dispositivo;
- catálogo de Ancestralidades no Compendium, incluindo cadastro, edição, exclusão e pesquisa;
- instalação de Packs locais a partir de arquivos `.soulforge-pack.json`, com prévia, validação, bloqueio de duplicidade e remoção confirmada;
- documentação de conteúdo, ancestralidades, Packs e dados locais para orientar o uso privado e responsável de material de terceiros.

### Alterado

- identidade visual do Compendium ampliada para acomodar ancestralidades e conteúdo importado;
- armazenamento local preparado para manter manifestos de Packs instalados e suas Definitions.

## [0.8.1]

### Alterado

- barra superior simplificada com a nova área Traços, reunindo Experiências e habilidades de Ancestralidade e Comunidade;
- Proficiência inicial da ficha de demonstração corrigida para 1;
- tela de Progressão reorganizada para aproveitar melhor a largura de tablets, com escolhas eletivas, carta de Domínio e confirmação em áreas distintas;
- carta obrigatória de Domínio passa a exibir uma miniatura estática quando selecionada.

### Adicionado

- arte original otimizada para a carta de demonstração Guardian's Ward, disponível no cache offline.

## [0.8.0]

### Adicionado

- seleção da carta obrigatória de Domínio durante a evolução, com destino escolhido entre Loadout e Vault;
- avanço opcional de carta de Domínio, respeitando os Domínios da classe e o Tier da carta;
- dados de Domínio Guardião e carta de demonstração para validar a progressão da classe.

### Corrigido

- espaços de avanço de cada Tier alinhados à regra: atributos com três espaços e PV/Estresse com dois;
- Especialização e Maestria de Subclasse disponibilizadas somente nos Tiers 3 e 4;
- escolhas de avanços pendentes agora são separadas por Tier;
- opções de avanço voltam a responder ao clique, sem conflito com a navegação entre Tiers.

## [0.7.3]

### Adicionado

- assistente de Progressão com escolhas temporárias, revisão e confirmação atômica;
- aplicação persistente de avanços de atributos, PV, Estresse, Evasão, Proficiência e features de Subclasse;
- histórico detalhado das evoluções e contador de espaços por avanço e por Tier.

### Alterado

- marcadores de atributos evoluídos são sincronizados com a sidebar e preservados ao reabrir a ficha;
- documentação de regras, Packs e plano técnico de Progressão ampliada.

## [0.7.2]

### Adicionado

- faixa visual da subclasse na Visão Geral, com Fundação, Especialização e Maestria;
- marcador de Proficiência na seção Combate da ficha.

### Alterado

- a barra lateral da ficha permanece fixa em telas menores, deixando a rolagem restrita ao conteúdo principal;
- dados do personagem de demonstração atualizados para o Guardião da subclasse Vengeance;
- a migração de fichas locais agora preenche a subclasse ausente em dados criados por versões anteriores;
- refinamentos de tipografia e estados visuais das features de subclasse.

## [0.7.1]

### Adicionado

- ativação de cartas do Vault para o Loadout, com troca gratuita no descanso ou Recall Cost em Stress fora dele;
- campo numérico de Recall Cost no cadastro de Cartas.

### Alterado

- miniaturas e detalhes de Cartas exibem Tier e Recall Cost de forma explícita;
- terminologia do deck atualizada para Vault e Loadout;
- ações de salvar do Compendium passam a usar a pena Unicode e ativação do Vault usa ação compacta por ícone;
- versão exibida nas Configurações sincronizada com a versão da aplicação.

## [0.7.0]

### Adicionado

- CRUD local de Classes, Subclasses e Características no Compendium;
- contrato de dados para Classes, com dois Domínios, Evasão e HP iniciais, Característica de Esperança e duas Subclasses;
- tela de detalhes de Classe, incluindo características, Domínios e Subclasses em abas;
- documentação de Classes e Progressão do Daggerheart.

### Alterado

- formulário de Classes reorganizado para tablets, com descrições expandidas e abas de Subclasses;
- modais passam a fechar pelo fundo apenas quando o clique começa nele, evitando fechamentos durante seleção de texto;
- detalhe de Classe mantém a arte fixa enquanto a coluna de conteúdo é rolada em telas amplas.

## [0.6.0]

### Adicionado

- CRUD local de Itens no Compendium, com categoria, tier, peso, valor, propriedades e imagem opcional;
- segunda abertura navegável do Compendium, reunindo Itens e o capítulo preparado de Classes;
- ação para adicionar itens do Compendium diretamente a cada container do Inventário, com quantidade e validação de peso/categoria;
- proteção contra excluir itens locais que estejam presentes no inventário atual.

### Alterado

- tiles de itens padronizados entre Inventário, Compendium e seletor de adição;
- modal de adição de itens ampliado, com altura estável e uma única região rolável;
- busca removida do Inventário da ficha;
- arrastar e soltar passou a considerar também o container de origem e funciona sobre imagens;
- criação de Cartas volta a permitir selecionar o tipo; miniaturas do deck exibem apenas esse tipo;
- imagem no detalhe de uma carta passa a ser exibida inteira, sem recorte;
- cabeçalho do modo Editor simplificado.

## [0.5.0]

### Adicionado

- CRUD local de Domínios no Compendium, com nome, descrição e cor de identidade;
- CRUD local de Cartas, com domínio obrigatório, tier, custo, efeito e imagem opcional;
- persistência offline de Definitions locais no IndexedDB;
- proteção para o conteúdo importado por Packs;
- confirmação de exclusão e bloqueio de remoção quando houver cartas ou deck vinculados.

### Alterado

- índice do Compendium reorganizado para manter Domínios e Cartas na mesma abertura;
- formulários de Cartas simplificados e comandos de salvar/cancelar padronizados por ícones temáticos;
- Configurações passa a usar o símbolo de pergaminho na navegação.

## [0.4.0]

### Adicionado

- modo Editor/Admin em tela cheia para Compendium e Configurações;
- página interna de gerenciamento de Cartas no Compendium;
- busca textual, filtros por domínio e tier na página de Cartas;
- abertura de detalhes da carta ao clicar no resultado inteiro.

### Alterado

- sidebar compactada para melhorar o uso em tablet;
- ações globais de Compendium e Configurações movidas para ícones na região da marca;
- resultados de cartas no Compendium refinados para agrupar conteúdo e ações em uma única moldura.

## [0.3.0]

### Adicionado

- versão inicial visual do Compendium como índice de livro;
- capítulos iniciais de Itens e Cartas com ações preparadas para criação e gerenciamento;
- documentação de Compendium, Packs, dados locais, PWA/offline, padrões de interface e releases;
- regra de versionamento e checklist de release.

### Alterado

- sidebar com ícones temáticos para Compendium e Configurações;
- Compendium ajustado para evitar exibir listas completas na abertura inicial;
- visual do Compendium refinado para diferenciar capa/folha externa e página interna de consulta.

## [0.2.0]

### Adicionado

- telas de Habilidades, Experiências, Cartas guardadas, Progressão, Anotações e Configurações;
- containers adicionais no inventário, com criação, remoção confirmada e movimentação de itens por toque;
- modais para detalhes de cartas e itens, recursos, anotações e confirmações;
- persistência local de recursos, anotações, inventário e containers.

### Alterado

- refinamento visual da visão geral, inventário, progressão e demais telas para tablet em paisagem;
- estrutura de inventário organizada em Equipados, Mochila e containers adicionais;
- navegação e sidebar simplificadas.

## [0.1.0]

### Adicionado

- base da PWA em TypeScript, com suporte offline e publicação no GitHub Pages;
- personagem e conteúdo demonstrativos para validar os fluxos principais.

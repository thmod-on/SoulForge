# Domain Behaviors

Versão: 1.0 (Rascunho)

---

# Objetivo

Este documento define a linguagem comportamental utilizada pelo SoulForge.

Enquanto o `DOMAIN_MODEL.md` descreve os conceitos existentes no domínio, este documento descreve como esses conceitos expressam comportamento.

O objetivo é definir:

- o que é um Behavior;
- como Behaviors são declarados;
- quais propriedades eles possuem;
- como a Engine os interpreta;
- quais Behaviors fazem parte da linguagem do domínio.

Este documento não descreve detalhes de implementação da Engine.

---

# Filosofia

O SoulForge segue uma arquitetura orientada por conteúdo (*Content Driven Architecture*).

As regras do jogo não são codificadas diretamente na Engine.

Elas são descritas pelas próprias Definitions através de Behaviors.

A Engine possui apenas um papel:

> Interpretar Behaviors declarados pelo domínio.

Isso significa que a Engine não conhece cartas específicas, classes específicas ou equipamentos específicos.

Ela conhece apenas a linguagem dos Behaviors.

---

# O que é um Behavior?

Behavior representa uma regra declarativa do domínio.

Ele descreve uma intenção.

Nunca descreve uma implementação.

Behavior não é código.

Behavior não é um método.

Behavior não é uma função.

Behavior não é um script.

Behavior é apenas uma descrição do comportamento esperado.

Por exemplo:

- causar dano;
- recuperar Hope;
- aplicar uma Condition;
- conceder uma Feature;
- realizar uma escolha durante a Progression.

Todas essas ações são descritas pelo domínio.

A Engine apenas interpreta essa descrição.

---

# Princípios

Todo Behavior segue os mesmos princípios.

## Declarativo

Descreve uma intenção.

Nunca uma implementação.

---

## Independente

Não conhece Classes.

Não conhece Cartas.

Não conhece Equipamentos.

Recebe apenas um contexto de execução.

---

## Reutilizável

Pode ser utilizado por qualquer Definition.

---

## Parametrizado

O comportamento permanece o mesmo.

Apenas seus parâmetros variam.

---

## Determinístico

Para um mesmo contexto e mesmos parâmetros, o resultado deve ser sempre o mesmo.

---

## Independente da Engine

O domínio descreve Behaviors.

A Engine decide como executá-los.

---

# Estrutura Conceitual

Todo Behavior possui quatro elementos conceituais.

## Identificador

Define qual comportamento será executado.

Exemplo:

- DealDamage
- Heal
- GrantHope

---

## Parâmetros

Informações necessárias para a execução.

Cada Behavior define seus próprios parâmetros.

---

## Contexto

Todo Behavior depende de um contexto de execução.

O contexto normalmente inclui:

- Character;
- Definition de origem;
- alvo;
- estado atual do jogo.

O formato desse contexto pertence à Engine.

---

## Resultado Esperado

Todo Behavior descreve uma mudança observável.

Essa mudança normalmente altera o Character State.

---

# Declaração

Behaviors são declarados por Definitions.

Exemplo conceitual:

Definition

↓

Behaviors

↓

Engine

↓

Character State

A Definition nunca executa o Behavior.

Ela apenas o declara.

---

# Progression

Progression é um uso especializado de Behaviors.

Seu objetivo é descrever como um Character evolui.

Ela não representa um sistema separado.

Continua sendo parte da mesma linguagem comportamental.

Exemplos:

- Grant
- Choice

---

# Catálogo de Behaviors

A linguagem do SoulForge possui um conjunto conhecido de Behaviors.

Novos Behaviors devem ser adicionados somente quando um novo conceito do domínio não puder ser representado pelos existentes.

## Progression

- Grant
- Choice

---

## Character State

- DealDamage
- Heal
- GrantHope
- SpendHope
- GrantStress
- RemoveStress
- ChangeGameMarkerOnEvent

---

## Conditions

- ApplyCondition
- RemoveCondition

### Forma Bestial

Uma Feature de classe pode declarar `beastform` com opções identificadas por
tier e, quando disponível, a referência à Feature de Esperança da classe.
O estado `activeBeastform` da ficha guarda os IDs da Feature e da forma, além
do atributo escolhido por Evolução. Para formas compostas, guarda IDs das
formas-base e dos benefícios; o Híbrido Mítico pode incluir uma composição
de Tier 3 com uma camada interna de escolhas. Ativar grava o custo e a forma
juntos. Apenas o perfil e o custo da forma ativa se aplicam: benefícios de
uma origem composta podem ser escolhidos, mas seu perfil e custo não se somam.

A ficha deriva atributo, Evasão, limiares e perfil de ataque durante a forma.
A armadura conserva a capacidade e as marcas da peça equipada. Encerrar
manualmente ou marcar o último PV remove a forma e seus bônus. Se o catálogo
ficar indisponível, a ficha preserva os IDs e suspende a aplicação dos bônus.
Os gatilhos de dano que dependem de severidade, como Frágil, ficam visíveis
nas Features da forma para resolução na mesa.

---

## Cards

- DrawCard
- DiscardCard
- MoveCard

---

## Inventory

- GrantItem
- RemoveItem
- EquipItem
- UnequipItem

---

## Character

- GrantFeature
- RemoveFeature
- GrantExperience
- SelectDefinitionReference
- SelectFeatureFromDefinition

## Descanso

- O limite normal é de dois movimentos e pode receber bônus inteiros positivos
  por meio do modificador declarativo `rest-move-bonus` de uma fonte ativa.
- Interface, seleção e confirmação consultam o mesmo limite derivado; textos de
  Feature não alteram essa capacidade implicitamente.
- Definitions ativas podem declarar ações contextuais com `timing: "any-rest"`.
- Cada ação ocupa um movimento de descanso e referencia escolhas estruturadas da
  própria fonte.
- Uma Feature da comunidade ativa pode declarar `restRecovery` para limpar PV
  marcados ao concluir um descanso breve ou longo. O campo usa
  `resourceId: "hp"` e uma quantidade inteira positiva. O efeito é resolvido pelo
  vínculo da comunidade, após os movimentos e os demais efeitos do descanso.
  A prévia usa o mesmo cálculo da confirmação. A recuperação ocupa zero
  movimentos e é persistida junto com o descanso.
- A Engine resolve os tipos e relações declarados; ela não conhece nomes como
  “Metamorfo” ou IDs de conteúdo oficial.
- Referências com aplicação `reference` são persistidas e exibidas, mas não
  concedem comportamento mecânico implicitamente.

---

# Criando novos Behaviors

Antes de adicionar um novo Behavior, responda às seguintes perguntas.

1. Um Behavior existente resolve o problema?

2. Um novo parâmetro resolveria o problema?

3. O comportamento representa um novo conceito do domínio?

Somente quando todas as respostas anteriores forem negativas um novo Behavior deve ser criado.

Esse princípio mantém a linguagem pequena e estável.

---

# Evolução da Linguagem

Behaviors fazem parte do contrato público do domínio.

Depois de publicados, devem permanecer estáveis.

Mudanças incompatíveis devem resultar em novos Behaviors, e não na alteração do comportamento dos existentes.

---

# Princípios Arquiteturais

Toda linguagem comportamental do SoulForge respeita os seguintes princípios.

- Behavior pertence ao domínio.
- Behavior é declarativo.
- Behavior nunca contém código.
- Definitions declaram Behaviors.
- A Engine interpreta Behaviors.
- Apenas o Character State pode ser alterado.
- O domínio permanece independente da implementação.
- O conteúdo oficial é responsável por descrever regras.
- A Engine é responsável apenas por executá-las.

---

# Glossário

## Behavior

Descrição declarativa de uma regra do domínio.

---

## Context

Informações fornecidas pela Engine para execução de um Behavior.

---

## Parameter

Informação utilizada por um Behavior durante sua execução.

---

## Engine

Responsável por interpretar Behaviors.

---

## Progression

Conjunto especializado de Behaviors utilizado durante a evolução de um Character.

---

# Resumo

A linguagem comportamental do SoulForge baseia-se em um único conceito: **Behavior**.

Definitions descrevem comportamentos.

A Engine interpreta esses comportamentos.

Characters armazenam apenas o resultado da execução.

Essa separação mantém o domínio simples, reutilizável e independente de qualquer tecnologia específica.

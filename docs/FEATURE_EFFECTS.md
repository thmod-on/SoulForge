# Features ativáveis e efeitos temporários

## Propósito

Uma `FeatureDefinition` pode declarar uma ativação estruturada quando cria um efeito que persiste na ficha por algum tempo. O SoulForge nunca deduz custo, duração ou bônus a partir de `summary`.

O estado da sessão fica em `Character.activeFeatureEffects`; a Definition do Pack permanece imutável.

Antes de declarar uma nova automação, consulte a [auditoria de classes e efeitos](CLASS_EFFECTS_AUDIT.md). Ela delimita o que a ficha já consegue aplicar com segurança e o que ainda depende de interação da mesa.

## Contrato da Definition

```ts
activation: {
  label: "Ativar Manto",
  costs: [
    { kind: "game-marker", sourceDefinitionId: "feature.exemplo.favor", markerId: "favor", amount: 1 }
  ],
  endsOn: ["severe-damage", "scene-end"],
  modifiers: [
    { kind: "defense-per-tier", fields: ["minor", "major"] }
  ],
  reminders: ["Vantagem em rolagens de ação para intimidar um alvo."]
}
```

### Custos

- `resource`: consome uma `ResourceTrack` da ficha por `resourceId`.
- `game-marker`: consome um contador declarado por uma Definition ativa. A fonte e o `markerId` tornam o custo explícito e não dependem de texto livre.

Todos os custos são validados antes de qualquer consumo. Uma ativação não pode ser aplicada duas vezes enquanto já estiver ativa.

### Modificadores e duração

Os modificadores temporários suportados são:

- `defense`, que aplica um valor fixo aos campos de defesa declarados;
- `defense-per-tier`, que soma o Tier atual aos limiares declarados.

Os bônus são calculados sobre a defesa efetiva; a defesa-base persistida não é
modificada. Uma ativação também pode criar fichas efêmeras com quantidade fixa,
rolada, ligada ao atributo de Conjuração ou informada pelo jogador. Essas
fichas pertencem ao estado temporário do personagem, nunca à Definition.

Condições suportadas de término:

- `scene-end`: o jogador encerra manualmente o efeito ao fim da cena;
- `severe-damage`: o motor de efeitos já sabe remover o estado, mas o gatilho será conectado quando existir um fluxo de registro de dano com severidade explícita. Reduzir PV manualmente não encerra efeitos, pois isso não informa a severidade do dano.
- `short-rest` e `long-rest`: o efeito é encerrado automaticamente ao concluir somente o descanso breve ou longo correspondente;
- `any-rest`: o efeito é encerrado automaticamente uma única vez ao concluir qualquer descanso;
- `next-successful-attack`: a ficha mantém o lembrete até o jogador encerrar o efeito, pois ainda não registra resultados de ataques.

## Interface

- A região **Estados em cena → Efeitos de habilidade** reúne ativações temporárias
  e efeitos passivos condicionais sem criar avisos paralelos.
- Ativações temporárias mostram bônus, lembretes, condições de término e o
  botão **Encerrar**.
- Efeitos passivos condicionais permanecem na mesma posição tanto ativos quanto
  inativos. O cartão informa o bônus aplicado ou potencial, o requisito e o
  motivo do estado com `aria-live="polite"`; eles não possuem encerramento manual.
- A Feature oferece seu botão de ativação somente quando declarar `activation`.
- ativações com `target: "self-or-ally"` solicitam o alvo; um efeito destinado a
  aliado é mantido como lembrete e não altera a defesa do personagem local.

### Condições de modificadores passivos

Um `sheetModifier` pode declarar uma condição estruturada. O cálculo considera
somente modificadores atendidos, mas a interface também recebe os inativos para
explicar por que o bônus não foi aplicado.

Cartas do Loadout com modificador declarativo de Evasão aparecem nessa região,
incluindo as passivas sem condição adicional. A ficha exibe o mesmo valor
calculado para a defesa. Uma carta desativada explica quando volta a contribuir.
No Vault, o detalhe indica que o bônus depende do Loadout.

- `resource-minimum`: exige que o valor atual de `resourceId` seja igual ou
  superior a um inteiro positivo `minimum`;
- `equipped-armor`: exige uma armadura equipada;
- `no-active-weapons`: exige que não haja outra arma ativa em Equipados.
  Golpe do Brigão usa essa condição para conceder a arma e o bônus de Evasão.
  Mover um item mostra a mudança prevista, e o efeito explica o estado atual;
- `active-domain-cards`: exige a quantidade declarada de cartas ativas do
  Domínio indicado no Loadout.

`defense-per-proficiency` pode afetar Evasão ou limiares. O resultado é sempre
recalculado em memória e nunca gravado como defesa-base.

## Exemplos atuais

O Pack privado *Hope & Fear - Classes e Subclasses* declara **Favor** como um contador de classe iniciado em 3 e **Manto do Patrono** como uma Feature ativável que consome 1 Favor, concede `+Tier` aos limiares Menor e Maior e termina por dano severo ou fim da cena.

Os Packs `2.0.0-local` também usam o contrato para efeitos pessoais como
**Esquiva do Ladino**, **Nêmesis**, **Sem Piedade** e **Fúria do Patrono**, além
de ativações com fichas em **Misturas Tóxicas**, **Talismã Encantado**,
**Caminhar Entre Mundos** e **Círculo de Poder**. Quando um benefício afeta
alvos, aliados ou uma área e ainda não existe contrato seguro, a ativação guarda
somente fichas e lembretes; ela não altera outras fichas automaticamente.

**Conjurar Escudo**, da Escola da Guerra, é o primeiro efeito passivo com
`resource-minimum`: com ao menos 2 Esperanças, soma a Proficiência atual à
Evasão; abaixo do limite, o cartão permanece visível e explica a perda do bônus.

Após gerar uma nova versão do Pack, o arquivo em `local-packs/imports/` deve ser reimportado no navegador para atualizar as Definitions instaladas.
## Posturas em cena

Uma Fundação com `martialStancePlay` aponta para seu contador de Foco e pode
referenciar uma Feature de maestria da mesma subclasse para permitir trocar
Foco por Estresse no custo de uma troca. `defenseModifiers` nas posturas aceita
somente Evasão e limiares menor e maior. Os valores contínuos afetam a projeção
da ficha enquanto a postura está ativa. Dano severo sofrido e fim de cena usam
confirmação explícita. Marcar o último PV encerra automaticamente a postura.

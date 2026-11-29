# Mecânicas de itens

Itens podem declarar valores fixos em `combatModifiers` e parcelas derivadas em
`derivedDefenseModifiers`. A Engine soma as duas parcelas somente enquanto o
item está em **Equipados**; descrições livres nunca são interpretadas.

## Defesas derivadas

Cada entrada escolhe um campo (`armor`, `evasion`, `minor` ou `major`) e uma
origem estruturada:

- `attribute`, acompanhado de um ID de atributo;
- `spellcast-attribute`, resolvido pela Subclasse da personagem;
- `character-level`;
- `character-tier`.

`multiplier`, `divisor` e `rounding` são opcionais. Seus padrões são `1`, `1` e
`ceil`. Divisor zero, campos desconhecidos e origens incompletas invalidam um
Pack antes de qualquer escrita. Quando Conjuração não está disponível, a
parcela vale zero e a interface explica o fallback.

## Armadura e espaços marcados

A Armadura efetiva soma a Armadura da ficha, as parcelas fixas e derivadas em
**Equipados** e os efeitos ativos. O total fica entre 0 e 12, arredondado para
baixo quando houver valor fracionário, e define a
capacidade base da trilha. Bônus que concedem explicitamente espaços adicionais
afetam somente a trilha, que também tem teto de 12. O Traje de Granminster,
por exemplo, oferece 4 de Armadura e 4 espaços com Presença +2.
[Daggerheart SRD 2.0, p. 72](https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf#page=72)

Ao reduzir a capacidade, a ficha conserva as marcas que cabem. Se a
capacidade aumentar depois, os espaços recuperados ficam livres. Quando a
definição de um item equipado estiver indisponível, a ficha mostra o último
valor conhecido, conserva as marcas e suspende novas marcações até o cálculo
poder ser concluído.

### Armadura ativa e peças reservas

Cada peça guarda suas próprias marcas, inclusive quando existem duas armaduras
do mesmo modelo. Somente uma fica ativa em **Equipados**. Escudos, armas e
acessórios continuam aplicando seus modificadores. **Reparar armadura** limpa
marcas da peça ativa. Espaços disponíveis sem armadura têm marcas próprias.
[Daggerheart SRD 2.0, p. 55](https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf#page=55)

Guarde reservas em compartimentos separados, como Cavalo ou Bolsa de
Armazenamento. Armaduras que já estavam na Mochila podem sair de lá. A
Mochila deixa de aceitar novas entradas de armadura. Ao trocar por botão,
arraste ou adição em **Equipados**, a peça anterior volta para a origem
quando possível. Se precisar de outro destino, o SoulForge pede a escolha
antes de gravar a troca. A pessoa e a mesa decidem quando é possível equipar.

Ao abrir uma ficha antiga, o SoulForge transfere as marcas se conseguir
identificar uma única peça equipada. A ausência de um Pack adia essa
transferência. Quando o catálogo está disponível e a trilha antiga não pode
ser atribuída com segurança, os espaços começam livres. As peças e seus
contêineres são preservados. As marcas individuais acompanham a ficha
exportada, o backup completo e a sincronização.

## Ajustes pessoais

Uma Definition de Pack continua imutável. **Ajustar para mim** grava um patch
esparso `item-personal` em `definitionOverrides`, limitado a descrição, imagem,
valores de defesa e perfil de armadura. ID, nome, categoria e origem continuam
pertencendo ao Pack.

O ajuste:

- sincroniza somente dentro da conta da pessoa;
- integra o backup completo, mas não a exportação de personagem ou de conteúdo
  compartilhável;
- permanece dormente se o Pack for removido e volta a ser aplicado quando o ID
  reaparece;
- conserva os valores-base usados na edição. Se uma atualização mudar o mesmo
  campo, a interface pede revisão e permite manter o ajuste ou usar o Pack;
- pode ser removido integralmente por **Restaurar padrão do Pack**.

Para alterar livremente identidade, categoria ou demais campos, deve-se usar
**Duplicar**, que cria uma nova Definition `local` com ID próprio.

## Conteúdo privado revisado

A revisão de atributos de *Hope & Fear – Itens* `1.2.1-local` corrige 100
perfis. A conferência cobriu as 120 armas do Pack. O Rifle Arcano usa Agilidade
nos quatro níveis e aparece nos filtros de Agilidade, Muito Longe e dano mágico.
Packs antigos e cópias personalizadas com valores desconhecidos exibem
**Sem informação** no campo correspondente.

A auditoria integral cobre os 633 itens de *Core – Itens* `1.2.0-local` e
*Hope & Fear – Itens* `1.3.0-local`. Os Packs incluem regras descritivas
revisadas e bônus fixos de limiar do Manto de Combate e de Armadura do Escudo
Rúnico. O Exotraje Forjado em Runas soma o Tier da personagem aos limiares.
A redução de capacidade do Loadout permanece descritiva. Fórmulas de ataque
e dano, modos alternativos e gatilhos de combate seguem na ITM-005.

O registro privado documenta a evidência por ID. Nove armas Core de Tier 3
conservam a referência oficial anterior porque a tabela equivalente do SRD 2.0
omite essas linhas. [SRD 2.0, pp. 55–84](https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf#page=55) · [SRD de setembro de 2025, p. 49](https://www.daggerheart.com/wp-content/uploads/2025/09/Daggerheart-SRD-9-09-25.pdf#page=49)

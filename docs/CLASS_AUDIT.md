# Auditoria integral de classes

## Objetivo

A CLS-003 reaudita o conteúdo de classes e subclasses dos Packs privados. A
classificação mecânica anterior continua útil como base técnica, mas não é
considerada comprovação editorial. Cada lote precisa ligar as Definitions a uma
fonte oficial congelada e registrar separadamente fidelidade editorial,
estrutura/referências e automação/metadados.

## Fonte congelada

- **Documento:** Daggerheart System Reference Document;
- **versão:** SRD 2.0 — 25/08/2026;
- **URL:** <https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf>;
- **SHA-256:** `55d8b92b7e58aa1da99a4a59aa77352483ef4fbda71baddb9af9bfc1f333bd2a`;
- **período da auditoria:** 20–21/11/2026.

Erratas oficiais posteriores ou mais específicas têm precedência. OCR e
extração de texto servem apenas para localizar candidatos; a decisão editorial
depende de conferência visual da página oficial.

O PDF, o índice extraído, os hashes de trechos e o ledger detalhado ficam em
`local-packs/audit-work/class-audit/`, ignorado pelo Git. O repositório público
mantém somente este resumo, os contratos confirmados e testes com fixtures
sintéticas.

## Processo

O utilitário privado `local-packs/scripts/audit-classes.mjs` oferece três
operações:

- `scan`: confere o checksum, indexa o catálogo atual e atualiza o ledger sem
  alterar os Packs;
- `verify`: valida contagens, IDs, referências, evidências e aprovações;
- `finalize`: exige os 13 lotes aprovados, executa os dois geradores duas vezes
  e rejeita saída não determinística ou estruturalmente inválida.

Cada classe é apresentada como um lote curto antes de receber o estado
`aprovado`. Correções editoriais e mecânicas são aplicadas somente ao gerador
privado; a publicação na Biblioteca depende de autorização posterior.

## Cobertura esperada

| Conteúdo | Core | Hope & Fear | Total |
| --- | ---: | ---: | ---: |
| Classes | 9 | 4 | 13 |
| Subclasses | 18 | 8 | 26 |
| Features | 99 | 55 | 154 |

## Resultado por lote

| Lote | Features | Situação | Resultado preliminar |
| --- | ---: | --- | --- |
| Assassino | 14 | Aprovado | Três resumos de veneno completados; `Marcado para Morrer` encerra em qualquer descanso; `Entre e Saia` declara seu custo; o modificador condicional originou EFF-005. |
| Bardo | 9 | Aprovado | Textos, relações, atributos e escalas confirmados; `Coração de Poeta` agora declara o custo de 1 Esperança. |
| Brigão | 14 | Aprovado | Gatilho de `Cercado`, modificador de `Robusto`, custo de `Sobrepujar` e contador de Foco corrigidos. CLS-005 automatiza Golpe do Brigão e sua Evasão condicional. As escolhas de postura foram implantadas na CLS-004. Ativação e Foco continuam na CLS-004 e o Dado de Combo segue na CLS-006. |
| Druida | 11 | Aprovado | Aura Elemental e custos de Esperança corrigidos; Formas Bestiais e modos elementais ficaram em CLS-007 e EFF-006. |
| Guardião | 12 | Aprovado | Slot de Estresse e custo/duração de Nêmesis corrigidos; o Dado Imparável ficou em MRK-004. |
| Ranger | 11 | Aprovado | Ciclo do Foco e custos estruturados corrigidos; a ficha do companheiro ficou em CLS-008. |
| Ladino | 11 | Aprovado | Tradução de Contatos e duração da Esquiva corrigidas; encerramento por Medo ficou em EFF-007. |
| Serafim | 10 | Aprovado | Marcador de Dados de Prece e modificador de Ascendente corrigidos; inicialização especial ficou em MRK-005. |
| Feiticeiro | 10 | Aprovado | Ilusão Menor foi separada definitivamente de Sentido Arcano e Canalizar Poder Bruto. |
| Bruxo | 15 | Aprovado | Texto e contador de Favor agora respeitam o máximo oficial de 6. |
| Guerreiro | 10 | Aprovado | Duplicação, duração, custo e marcador corrigidos; Preparação Marcial originou CLS-009. |
| Bruxa | 12 | Aprovado | Conteúdo editorial correto; estados de alvo, efeitos de área, manutenção condicional e dado lunar originaram EFF-008, EFF-009, EFF-010 e MRK-006. |
| Mago | 15 | Aprovado | Conteúdo editorial correto; Conjurar Escudo foi automatizado por EFF-011, enquanto cartas de progressão e o gatilho dos Dados de Dualidade permanecem em CLS-010 e EFF-012. |

## Resultado agregado

As 193 Definitions auditadas — 13 classes, 26 subclasses e 154 Features —
possuem evidência e aprovação no ledger privado. A classificação independente
produziu:

| Dimensão | Resultado | Definitions |
| --- | --- | ---: |
| Editorial | correto | 183 |
| Editorial | corrigido | 10 |
| Estrutura | correto | 193 |
| Automação | correto ou corrigido | 60 |
| Automação | somente descritivo | 64 |
| Automação | mecanismo pendente | 46 |
| Automação | não aplicável | 23 |

Os Packs foram regenerados como `2.0.0-local` para Core e `2.0.1-local`
para Hope & Fear a partir dos
`definitions.json` auditados, agora fontes canônicas únicas. Os geradores
rejeitam IDs duplicados, referências órfãs, origem ou tier incompatível,
Features sem referência e contagens divergentes. Uma segunda geração produziu
saída idêntica à primeira.

As 46 lacunas mecânicas não bloqueiam o uso do conteúdo: suas regras continuam
íntegras e visíveis, sem automação baseada em nomes ou texto livre. Cada família
de mecanismo identificada possui pendência explícita no backlog.

## Validação final

- `scan`, `verify` e `finalize` concluíram sem divergências;
- os bundles Core e Hope & Fear passaram pelo validador real de importação;
- um smoke privado criou e avançou as 13 classes, incluindo os casos de maior
  risco editorial e mecânico;
- na validação da versão `0.46.0`, a aplicação passou em 565 testes e o Worker
  em 31 testes;
- TypeScript da aplicação e do Worker, regras de arquitetura e build de
  produção passaram;
- os bundles ficaram prontos para dry-run, mas não foram publicados na
  Biblioteca privada.

As mudanças de aplicação relacionadas à auditoria fazem parte da versão
`0.46.0`. A distribuição dos Packs privados segue o processo descrito em
[Packs](PACKS.md).

# Equipe multiagente do SoulForge

## Objetivo

Esta configuração disponibiliza uma equipe persistente e específica do repositório para implementação, revisão e testes, sem tornar o uso de subagentes obrigatório. O padrão é MODO SOLO para controlar consumo; especialistas só são mobilizados mediante autorização explícita.

## Agentes

- **Hephaestus**: agente principal e orquestrador. Analisa, planeja, define critérios de aceitação, coordena e consolida. Não possui arquivo de agente separado.
- **Daedalus**: desenvolvedor. Implementa mudanças focadas e corrige achados confirmados.
- **Athena**: revisora independente de código, segurança, usabilidade e identidade visual. Não edita arquivos.
- **Argus**: analista de qualidade. Planeja e executa testes; pode editar testes, mas não código de produção.

Os três especialistas herdam o modelo do agente principal. Os arquivos definem apenas o esforço inicial: médio para Daedalus e Argus, alto para Athena.

## Estrutura

```text
AGENTS.md
.codex/
├── config.toml
├── README.md
└── agents/
    ├── argus.toml
    ├── athena.toml
    └── daedalus.toml
```

`AGENTS.md` contém as convenções duráveis, regras do projeto e modos de operação. `.codex/config.toml` controla a disponibilidade e a concorrência. Cada arquivo em `.codex/agents/` é um agente personalizado independente, descoberto pelo Codex no escopo do projeto.

## Modos de operação

### SOLO — padrão

Use, por exemplo:

```text
Modo SOLO. Corrija o problema descrito e execute os testes pertinentes.
```

Nenhum subagente é criado. O modo também se aplica quando o prompt não menciona modo algum.

### ASSISTIDO

Autorize apenas os especialistas necessários:

```text
Modo ASSISTIDO com Athena. Revise esta implementação, sem modificar arquivos.
```

```text
Modo ASSISTIDO com Argus. Analise a cobertura e execute os testes pertinentes.
```

```text
Modo ASSISTIDO com Daedalus e Athena. Implemente a correção e faça uma revisão independente.
```

### EQUIPE

Use a equipe completa:

```text
Modo EQUIPE. Desenvolva, revise e teste a funcionalidade solicitada.
```

Hephaestus coordena Daedalus, Athena e Argus, limita conflitos de escrita e consolida a entrega. Ao fim da solicitação, o próximo pedido volta ao padrão SOLO, salvo instrução contrária.

## Revisão de interface

Em mudanças de interface, use os guias de [padrões de interface](../docs/UI_PATTERNS.md), [identidade visual](../docs/VISUAL_IDENTITY.md) e [UX](../docs/UX_GUIDELINES.md) desde os critérios de aceitação. Athena compara as telas afetadas com os padrões documentados e os fluxos equivalentes. Argus verifica as interações e registra as evidências de teste. Em SOLO, Hephaestus assume as duas verificações.

```text
Modo ASSISTIDO com Athena. Revise a usabilidade e a consistência visual das telas alteradas no diff. Compare com os padrões do SoulForge e com telas equivalentes.
```

## Habilitar e desabilitar tecnicamente

O repositório vem com subagentes disponíveis:

```toml
[agents]
enabled = true
max_concurrent_threads_per_session = 3
```

Para impedir tecnicamente a criação de subagentes neste projeto, altere `.codex/config.toml` para:

```toml
[agents]
enabled = false
```

Não confunda o MODO SOLO, que é uma restrição comportamental, com essa desativação técnica. Esta configuração usa `agents.enabled` e não depende da antiga feature flag `multi_agent`, que o CLI instalado já classifica como obsoleta.

Depois de mudar a configuração, inicie uma nova sessão/chat do Codex para garantir a recarga. `AGENTS.md` também é descoberto no início da execução, e uma sessão já aberta pode continuar com o contexto anterior.

## Modelo e esforço de raciocínio

Os arquivos não declaram `model`; assim, o modelo é herdado. Para fixar um modelo de um especialista, acrescente ao TOML correspondente somente um identificador disponível na conta e no cliente:

```toml
model = "<modelo-disponível>"
```

Para ajustar o esforço, edite:

```toml
model_reasoning_effort = "medium"
```

Os níveis aceitos dependem do modelo e do cliente; valores documentados incluem `low`, `medium`, `high`, `xhigh`, `max` e `ultra`. Um valor explícito no arquivo do agente prevalece sobre o padrão herdado. Também é possível definir padrões em `[agents]` com `default_subagent_model` e `default_subagent_reasoning_effort`, mas isso afetaria todos os especialistas e não é usado aqui.

## Limites e consumo

- Até três threads de subagentes abertas simultaneamente, além da principal.
- Nenhum subagente sem autorização explícita.
- Nenhuma delegação em cascata; somente Hephaestus orquestra.
- No máximo dois ciclos automáticos de correção e revalidação por solicitação.
- Sem modelo específico fixado, para preservar compatibilidade e herança.
- Reutilização de especialistas com contexto útil e encerramento ao concluir.
- Exploração do repositório dividida por responsabilidade, evitando leituras repetidas.

### Escolha do modo e ponto de retomada

Use a menor franquia restante entre as janelas disponíveis como referência de
planejamento. Abaixo de 25%, priorize concluir testes, revisão e registro de
continuidade. Entre 25% e 49%, prefira SOLO ou ASSISTIDO com um objetivo
delimitado. A partir de 50%, considere EQUIPE quando houver frentes independentes
e risco que justifique revisão e testes dedicados. Essas faixas são experimentais.
A autorização explícita de cada modo continua necessária.

Antes e depois de implementar, revisar e validar, registre a janela mais
apertada e o percentual restante, o modo, o modelo, o esforço e os especialistas
envolvidos. Ao final, inclua tempo por fase, achados corrigidos por gravidade,
critérios validados e retrabalho. Quando disponível, use **Configurações → Uso e
cobrança → Analytics** para complementar o registro com o uso do chat. A variação
da franquia da conta inclui atividades feitas fora da tarefa.

Antes de verificações longas, grave um ponto de retomada nas notas locais da
entrega com a revisão ou o diff testado, os comandos concluídos, seus resultados
e o primeiro cenário pendente. Atribua cada suíte a um responsável. Argus pode
preparar cenários durante a implementação e roda o roteiro visual sobre uma
versão estável, registrando separadamente emulação e dispositivo físico.

## Limitações conhecidas

- A documentação atual não oferece um limite de profundidade (`max_depth`) para subagentes locais. A proibição de delegação em cascata é comportamental; o limite de três threads reduz o impacto, mas não equivale a uma trava de profundidade.
- Subagentes herdam sandbox e política de aprovação do turno principal. Athena não pode receber um sandbox próprio somente leitura por meio do arquivo personalizado; sua proibição de escrita é uma instrução obrigatória, não uma garantia técnica.
- A configuração limita concorrência, não mede tokens nem a franquia do ChatGPT Plus. Consulte a interface da conta quando houver métricas disponíveis.
- Arquivos TOML válidos e agentes descobertos não provam que um cliente antigo suporta todos os campos. Mantenha o Codex atualizado.
- A disponibilidade de modelos e níveis de esforço varia por conta, plano e cliente.

## Verificar o carregamento

1. Inicie uma nova sessão/chat com a raiz do SoulForge como workspace confiável.
2. Peça: `Resuma as instruções AGENTS.md aplicáveis e liste os agentes personalizados disponíveis, sem instanciá-los.`
3. Confirme que o padrão informado é SOLO e que aparecem `daedalus`, `athena` e `argus`.
4. Para um teste controlado, use `Modo ASSISTIDO com Athena. Revise em modo somente leitura o diff atual.` e confira o painel/lista de subagentes.
5. Se os agentes não aparecerem, confirme o diretório `.codex/agents/`, os campos obrigatórios `name`, `description` e `developer_instructions`, a sintaxe TOML e se a sessão foi reiniciada.

A validação efetiva de carregamento depende de uma nova sessão; a sessão que criou estes arquivos não é evidência suficiente.

## Plano de avaliação experimental futura

Não execute este plano durante a configuração inicial.

Selecione conjuntos de tarefas comparáveis por categoria e risco — por exemplo, correção pequena, mudança de domínio, alteração de persistência e fluxo de UI. Para cada conjunto, use tarefas independentes de complexidade semelhante, alternando SOLO, ASSISTIDO e EQUIPE para reduzir viés de ordem. Preserve o mesmo ambiente, versão do repositório, critérios de aceitação e conjunto de validações.

Registre para cada execução:

- modo, tarefa, início, fim e tempo total;
- modelo principal, esforços configurados e número de subagentes instanciados;
- tokens ou impacto de franquia, quando a interface fornecer medida confiável;
- requisitos atendidos e qualidade da implementação segundo uma rubrica comum;
- quantidade e gravidade dos problemas encontrados por revisão;
- testes executados, resultados e cobertura relevante;
- regressões identificadas;
- intervenções humanas e suas causas;
- ciclos de correção e revalidação;
- riscos residuais e limitações.

Faça avaliação humana cega do resultado quando viável. Compare mediana de tempo e consumo, taxa de atendimento dos critérios, defeitos encontrados antes da entrega e necessidade de retrabalho. A conclusão deve indicar em quais categorias o ganho de qualidade ou tempo justifica o custo adicional, sem presumir que EQUIPE será sempre superior.

## Referências oficiais

- [Subagentes do Codex](https://developers.openai.com/codex/subagents)
- [Referência de configuração](https://developers.openai.com/codex/config-reference)
- [Instruções com AGENTS.md](https://developers.openai.com/codex/guides/agents-md)

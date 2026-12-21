# Harness enxuto para modelos de fronteira

21/12/2026. Revisão do harness original (o do [Bit](https://github.com/diegofemello/bit)) e deste
template, feita com as fontes da Anthropic e estudos recentes sobre o efeito do harness no resultado.
É um registro datado: as mudanças são hipóteses a medir, não ganho provado.

## A tese e o que dá para sustentar

Circula a ideia de que o harness escrito por pessoas passou a limitar os modelos mais novos: o modelo
já traz muita capacidade própria, e um harness que tenta controlar cada passo briga com ela. As fontes
sustentam uma versão mais estreita:

- Piora o resultado o **processo imposto em prosa**: roteiro passo a passo, mandato de delegação,
  verificação obrigatória genérica e ênfase em caixa alta.
- Continuam ajudando o **contexto que só o dono sabe** (armadilhas do ambiente, ordem de deploy,
  vocabulário do produto) e os **limites aplicados por código** (hooks, permissões, catracas).

## O que as fontes dizem

- **Anthropic, guia de auditoria de prompts** (skill `claude-api` do Claude Code, subcomando
  `prompt-audit`). Os modelos atuais seguem instrução mais ao pé da letra; texto escrito para modelo
  antigo vira disparo em excesso, planejamento em excesso e rigidez em caso cinzento. O mesmo guia
  avisa: contexto nunca é sobra, e proibição contra falha que ainda acontece fica.
- **Anthropic, guia de migração para Opus 5 e 5.5.** O modelo novo delega a subagentes com mais
  facilidade, e cada subagente refaz o contexto. A orientação é tirar o "delegue mais" e delegar só
  quando o ganho supera o custo. Instrução de verificação extra causa verificação em excesso. A
  profundidade do raciocínio se ajusta pelo esforço (effort), não por texto.
- **Prithvi Rajasekaran, Anthropic Engineering (24/03/2026).** Todo componente de um harness codifica
  uma suposição sobre o que o modelo não faz sozinho, e essas suposições envelhecem rápido.
- **Lance Martin, claude.com (02/04/2026).** Três padrões: apoiar-se no modelo; enxugar o harness
  perguntando "o que posso parar de fazer?"; pôr limites com cuidado, para custo, segurança e
  experiência do usuário.
- **Freehand** (Microsoft Research, arXiv 2612.02442, dez/2026), lido pelo resumo do blog Akmatori,
  não pelo preprint inteiro. Um harness mínimo venceu o do fornecedor nos modelos de fronteira no
  Terminal-Bench 4 (Opus 5.5: 61,9% contra 54,9%) e perdeu nos menores (Sonnet 5.5: 34,9% contra
  41,6%). Amostra de 63 a 70 tarefas, intervalos de confiança largos.
- **Cho** (arXiv 2605.26731, mai/2026). A sensibilidade ao harness não é monotônica entre faixas de
  modelo: mais texto derrubou um modelo de chat de fronteira, e o harness mais rígido foi o melhor
  para um modelo de raciocínio.

Lidas juntas, as fontes dizem que o efeito existe e é grande o bastante para medir, mas depende do
modelo e da tarefa. Modelo menor ainda rende mais com estrutura: por isso o despacho detalhado para o
`executor`, que roda num modelo mais barato, fica.

## O que mudou

| Onde | Antes | Depois | Por quê |
|---|---|---|---|
| Delegação (`AGENTS.md` e skill `orquestrar-subagentes`) | "A sessão principal orquestra; inline só o trivial" | O pequeno e já entendido se faz direto, com o mesmo portão; delega-se o trabalho grande que se divide, a leitura que encheria o contexto e a implementação longa num modelo mais barato | Mandato de delegação é o padrão que o guia manda tirar. No projeto original, a frota de subagentes chegou a 84–89% do custo |
| `revisor` | Antes de todo "pronto" | Em todo trabalho do `executor` e em mudança de risco | Verificação genérica obrigatória vira verificação em excesso; a checagem nomeada (spec vermelho antes, verde depois) continua |
| `correcao-vira-trava.mjs` | Toda correção do dono era "erro recorrente" e pedia trava nova | Corrigir primeiro; trava só quando o erro já aconteceu antes ou tende a voltar | O tropeço de uma sessão virando regra para todas as seguintes é o motor de acúmulo do harness |
| Plugin superpowers (projeto original) | Injetava em toda sessão "se há 1% de chance de uma skill se aplicar, você deve abri-la" | Desligado; o fluxo da casa ficou autossuficiente | Útil para quem começa sem processo; aqui duplicava o da casa, com linguagem de pressão, e pedia um hook só para corrigi-lo |
| `regra-da-casa.mjs` | Anexava a regra da casa quando uma skill genérica de planejamento disparava | Removido | Sem o plugin, não há briga para corrigir |
| Índice da memória (projeto original) | 11.572 caracteres, linha de até 1.991 | 7.316 caracteres, uma linha curta por memória | É carregado em toda sessão; o detalhe mora no arquivo da memória |
| Regras reinjetadas depois do resumo do contexto (projeto original) | Um hook repetia 6 regras em caixa alta | Removido | O Claude Code relê o `AGENTS.md` do disco depois do resumo (visto na própria sessão): a cópia era duplicada |
| `explorador` | Esforço padrão | `effort: low` | Só localiza; a profundidade se regula pelo esforço |
| ⛔⛔ duplo (projeto original) | 14 ocorrências | ⛔ simples | Quando tudo é ênfase, a ênfase perde o sinal |

## O que ficou, e por quê

- **Os hooks que barram e cobram evidência** (`bloqueios.mjs`, `exige-evidencia.mjs`,
  `pos-edicao.mjs`). Limite em código não depende de convencer o modelo. Nenhum portão de código saiu:
  no projeto original, o guia segue com 158 travas (40 hooks, 24 catracas, 2 permissões e 92 regras
  assumidas por escrito como "não dá").
- **A trava escrita ao lado de cada proibição**, e a catraca que confere.
- **Spec com vermelho antes e verde depois.** É checagem nomeada, que diz qual falha pega; não é o
  "confira seu trabalho" genérico.
- **O despacho de 5 partes.** O subagente não herda a conversa, e o modelo menor rende mais com
  estrutura.

## Como saber se melhorou

1. Separe de 20 a 30 tarefas reais recentes, incluindo as que costumam dar errado. Tarefa fácil passa
   de qualquer jeito e não mostra diferença.
2. Compare uma mudança por vez, com o mesmo modelo e o mesmo esforço dos dois lados.
3. A métrica é o custo por tarefa concluída (sessão principal e subagentes), junto com os portões.
4. Observe três sinais: a fatia do custo nos subagentes, os defeitos que escapam da mudança pequena
   feita direto e se a sessão se perde em tarefa grande sem plano.
5. Se a qualidade cair, leia as transcrições antes de culpar a mudança. Se a perda for real, devolva
   a instrução na forma mais curta, não na original.
6. Refaça a auditoria a cada modelo novo (`/claude-api prompt-audit` no Claude Code).

## Fontes

- Anthropic, guia `prompt-audit` e guia de migração (seções Opus 5 e Opus 5.5), na skill `claude-api`
  do Claude Code.
- Prithvi Rajasekaran, [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps), Anthropic Engineering, 24/03/2026.
- Lance Martin, [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence), 02/04/2026.
- [Freehand: The Bitter Lesson Comes to Agent Harnesses](https://arxiv.org/abs/2612.02442), Microsoft Research, dez/2026, lido pelo resumo de [Akmatori](https://akmatori.com/blog/agent-harness-scaffolding-freehand).
- Yong-eun Cho, [It's Not the Capability: Harness Sensitivity Is Non-Monotone Across LLM Agent Tiers](https://arxiv.org/abs/2605.26731), mai/2026.
- Documentação do Claude Code, [o que sobrevive à compactação](https://code.claude.com/docs/en/context-window.md#what-survives-compaction).

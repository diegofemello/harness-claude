---
name: orquestrar-subagentes
description: Use ao despachar subagentes - antes de delegar implementação, verificação ou triagem com veredito, ou ao montar lote paralelo.
---

# Orquestrar subagentes

A sessão principal ORQUESTRA, integra e decide; quem constrói e verifica são subagentes. Inline só
o trivial (um arquivo, minutos). Subagente **não herda** a conversa, a memória nem as skills da
sessão: o despacho carrega tudo.

## Frota (`.claude/agents/`)

| Agente | Papel |
|---|---|
| `explorador` | localiza e mapeia, somente leitura; não julga |
| `executor` | constrói: feature, conserto, migração, refatoração |
| `revisor` | tenta refutar o trabalho antes do "pronto", em uma rodada |

## Contrato de despacho (todo prompt de construção tem estas 5 partes)

1. **Objetivo e critério de aceite mensurável**: "X passa a fazer Y; prova = spec W vermelho antes
   e verde depois".
2. **Território**: pastas e arquivos de partida, e o portão de fechamento.
3. **Escopo negativo**: o que não tocar.
4. **Skills a abrir, nomeadas.** Disparo automático não é garantia.
5. **Contexto que só a sessão principal tem**: decisões do dono, armadilhas já conhecidas.

## Pipeline

```
explorador (se o território é incerto)
   → executor (spec vermelho antes, verde depois, portão)
      → revisor (tenta refutar)
   → sessão principal: integra, confere a evidência, decide
```

- Achado do revisor volta ao MESMO executor, com o achado no despacho.
- Achado de subagente que muda uma decisão do dono se confere na fonte antes de repassar, mesmo
  quando vários subagentes concordam entre si.

## Orçamento

- Um despacho = até ~5 arquivos. Maior, divida: o custo cresce com mensagens × contexto.
- Paralelo só por pastas disjuntas; dois subagentes no mesmo arquivo é corrida.
- Revisão em uma rodada. Achado plausível ou de estilo vai para o relatório, não para outra rodada.

## Anti-mentira

- Relatório traz saída literal para cada "passou"; sem saída, devolva.
- Comportamento novo sem o vermelho antes não é evidência.
- Tela sem prova no navegador não está pronta.

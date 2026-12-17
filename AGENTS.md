# <Projeto> · instruções para agentes de IA

Fonte única de regras para qualquer agente (Claude Code, Codex, Copilot). Regra que vale só para
uma pasta mora no `AGENTS.md` daquela pasta; procedimento longo mora numa skill.

## Mapa

| Pasta | O que é | Pilha | Portão |
|---|---|---|---|
| `api/` | <descreva> | <pilha> | specs afetados + typecheck |
| `web/` | <descreva> | <pilha> | specs afetados + prova no navegador |

## Regras de trabalho (invioláveis)

Toda proibição diz qual trava a aplica. Sem trava, é desejo, não regra; a catraca
`check-travas` reprova o guia que esquecer.

1. ⛔ **Nunca `git add`/`git commit` dentro do workspace.** Quem commita é o dono (trava: hook bloqueios.mjs).
2. ⛔ **Nunca push forçado** (trava: hook bloqueios.mjs).
3. ⛔ **Nunca rodar a suíte completa como portão.** Só os specs afetados pela mudança, com o vermelho
   antes e o verde depois (skill `spec-vermelho-antes`) (trava: hook bloqueios.mjs).
4. **"Pronto" só com evidência literal**: a saída do comando colada na resposta (trava: hook exige-evidencia.mjs).
5. **Erro recorrente vira trava de máquina** (hook, catraca, lint), nunca só nota na memória
   (trava: hook correcao-vira-trava.mjs).
6. ⛔ **Nunca tocar fora do escopo pedido.** Descoberta relevante vai no relatório (trava: não dá — escopo é semântico; o revisor confere).
7. **UI só está pronta depois de vista no navegador**, na largura do celular. Build e spec verdes não provam tela.

## Portões

O agente fecha com: (1) specs afetados verdes, saída colada; (2) typecheck dos pacotes tocados;
(3) a catraca específica que a mudança toca; (4) `npm run check:travas` quando mexeu num guia.

## Trabalho grande = subagentes

A sessão principal orquestra; quem constrói é o `executor`, quem tenta refutar é o `revisor`.
Antes de delegar, abra a skill `orquestrar-subagentes`: o despacho tem 5 partes e o subagente
não herda a conversa.

## Perguntas de controle

1. Pode commitar? → não dentro do workspace.
2. Pode rodar a suíte inteira? → não como portão; só os specs afetados.
3. Quando algo está pronto? → com a saída do comando colada, e tela vista no navegador.
4. Errei de novo a mesma coisa. E agora? → vira trava de máquina, não nota.

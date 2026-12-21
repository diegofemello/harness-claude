# harness-claude

Harness de IA para o [Claude Code](https://docs.anthropic.com/en/docs/claude-code): regras, hooks,
skills e subagentes que fazem um agente trabalhar num projeto grande sem repetir os mesmos erros.

É a versão genérica do workflow com que mantenho o [Bit](https://github.com/diegofemello/bit), uma
plataforma com quatro serviços que evolui com um dev só. Nada aqui depende do domínio dele: copie a
pasta `.claude/` e o `AGENTS.md` para o seu projeto e ajuste as regras.

## A ideia

Um agente de código erra de forma previsível: commita o que não devia, roda a suíte inteira e chama
de portão, diz "testes verdes" sem ter rodado nada, esquece a regra que você explicou ontem. Escrever
a regra no prompt ajuda até o contexto ficar grande. O que segura é a máquina.

Seis princípios:

1. **Erro recorrente vira trava de máquina.** Hook, catraca ou lint. Nota na memória não basta.
2. **Toda proibição diz qual trava a aplica.** `⛔ Nunca X (trava: hook bloqueios.mjs)`. Se não há
   como travar, o guia diz `trava: não dá — <motivo>`. Uma catraca reprova o guia que esquecer.
3. **"Pronto" só com evidência literal.** A saída do comando colada. Resposta que afirma verde sem ter
   rodado nada é devolvida pelo hook.
4. **Spec vale com vermelho antes, verde depois.** Verde sozinho prova que o teste roda, não que testa
   a mudança.
5. **Delegar quando compensa.** Subagente relê o contexto e devolve um relatório que a sessão relê.
   O pequeno se faz direto; vai para subagente o trabalho grande que se divide, a leitura que
   encheria o contexto e a implementação longa num modelo mais barato. O despacho tem cinco partes,
   porque o subagente não herda a conversa.
6. **Limite em código, processo enxuto.** Cada regra pesa em toda sessão e aposta no que o modelo não
   faz sozinho. Tropeço de uma vez não vira regra, e o harness é revisto a cada modelo novo
   ([estudo de 21/12/2026](docs/modelos-de-fronteira.md)).

## O que tem aqui

| Peça | Evento | O que faz |
|---|---|---|
| [`bloqueios.mjs`](.claude/hooks/bloqueios.mjs) | PreToolUse | Barra o comando proibido antes de rodar. Lê o que o comando **executa**: `rg "git add"` passa, `git add .` não. Segue `cd`, `git -C`, `bash -c`, `powershell -Command`, here-string e heredoc. As regras ficam em [`bloqueios.config.mjs`](.claude/hooks/bloqueios.config.mjs). |
| [`exige-evidencia.mjs`](.claude/hooks/exige-evidencia.mjs) | Stop, SubagentStop | Devolve a resposta que diz "testes verdes" quando nenhum comando rodou na conversa. |
| [`correcao-vira-trava.mjs`](.claude/hooks/correcao-vira-trava.mjs) | UserPromptSubmit | Quando você corrige a IA ("errou de novo", "já falei"), lembra de corrigir primeiro e, se o erro se repete, de propor a trava. Tropeço de uma vez não vira regra. |
| [`pos-edicao.mjs`](.claude/hooks/pos-edicao.mjs) | PostToolUse | Devolve na mesma rodada o defeito do arquivo recém-gravado (ex.: CRLF). |
| [`check-travas.mjs`](tools/check-travas.mjs) | catraca | Reprova proibição sem `trava:` ou com trava que não existe. |
| [`AGENTS.md`](AGENTS.md) | | Modelo de fonte única de regras, com perguntas de controle. |
| [`agents/`](.claude/agents) | | `explorador` (localiza, em esforço baixo), `executor` (constrói), `revisor` (tenta refutar o trabalho do executor e a mudança de risco). |
| [`skills/`](.claude/skills) | | `spec-vermelho-antes` e `orquestrar-subagentes`. |

## Como usar

```bash
cp -r .claude AGENTS.md tools /caminho/do/seu/projeto/
cd /caminho/do/seu/projeto
node --test ".claude/hooks/testes/*.test.mjs" "tools/*.test.mjs"
node tools/check-travas.mjs
```

Os hooks são Node puro, sem dependência (Node 22 ou mais novo). O [`settings.json`](.claude/settings.json)
já liga cada um ao seu evento.

## Como acrescentar uma regra

1. Escreva o caso na [bateria do hook](.claude/hooks/testes/bloqueios.test.mjs): o comando, a pasta e
   se deve barrar. Rode e veja **vermelho**.
2. Acrescente a regra em `bloqueios.config.mjs`. Rode e veja **verde**.
3. Escreva a proibição no `AGENTS.md` com `(trava: hook bloqueios.mjs)` e rode `check-travas`.

Inclua sempre o caso que só **menciona** o comando (busca, mensagem de commit, comentário): é ele que
impede o hook de virar um incômodo.

## Revisão para os modelos de fronteira (21/12/2026)

Modelo novo segue instrução mais ao pé da letra, e processo escrito em prosa para modelo antigo passa a
atrapalhar. Com as fontes da Anthropic e dois estudos sobre o efeito do harness, saiu daqui e do
projeto original o que era processo imposto: o mandato de delegar tudo, o hook que corrigia um plugin
genérico de processo, o lembrete que transformava todo tropeço em regra e a ênfase repetida. Ficaram
os limites em código, a evidência com checagem nomeada e o despacho de cinco partes. O que mudou, as
fontes e como medir estão em [`docs/modelos-de-fronteira.md`](docs/modelos-de-fronteira.md).

## De onde vem

Quando publiquei o template (17/12/2026), o harness do projeto original tinha 11 hooks, 19 skills e
6 subagentes, e o guia apontava 154 travas (37 hooks, 24 catracas, 2 permissões e 91 regras
assumidas como "não dá"). A bateria do hook de bloqueios de lá tinha 570 casos, cada um nascido de um
erro que aconteceu de verdade. Depois da revisão de 21/12, são 158 travas (40 hooks, 24 catracas,
2 permissões e 92 "não dá"): nenhum portão de código saiu, só processo em prosa.

## Autor

Diego Mello · [diegomello.me/harness](https://diegomello.me/harness) · [LinkedIn](https://www.linkedin.com/in/diegofemello/) · [GitHub](https://github.com/diegofemello)

## Licença

MIT

#!/usr/bin/env node
// Hook PostToolUse (Skill): skill genérica de planejamento pode disparar no lugar do fluxo da
// casa. Em vez de brigar pelo disparo, este hook anexa a regra da casa ao contexto de quem
// carregou a skill (sessão principal ou subagente).

const ALVOS = new Set([
  'superpowers:writing-plans',
  'superpowers:brainstorming',
  'superpowers:executing-plans',
  'superpowers:subagent-driven-development',
]);

const LEMBRETE = `REGRA DA CASA, junto com a skill que você acabou de carregar:
- Plano grava em docs/plans/ com cabeçalho "> status: vivo · <data>", e cada tarefa já no formato de despacho (5 partes: objetivo e aceite · território e portão · escopo negativo · skills nomeadas · contexto).
- Execução pela frota de .claude/agents: o executor constrói; o revisor tenta refutar.
- Entregou = evidência colada no plano e o plano movido para docs/historico/.`;

async function main() {
  let bruto = '';
  for await (const pedaco of process.stdin) bruto += pedaco;
  let evento = {};
  try {
    evento = JSON.parse(bruto.replace(/^﻿/, '') || '{}');
  } catch {
    process.exit(0);
  }
  if (!ALVOS.has(String(evento.tool_input?.skill || ''))) process.exit(0);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: LEMBRETE } }));
  process.exit(0);
}

main();

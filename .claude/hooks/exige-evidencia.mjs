#!/usr/bin/env node
// Hook Stop e SubagentStop: resposta que AFIRMA teste/portão verde sem NENHUM comando de shell
// rodado na conversa é devolvida. Afirmação sem evidência não encerra o turno.
// Heurística conservadora: só dispara quando a resposta reivindica resultado de verificação
// E o transcript não tem execução de shell. `stop_hook_active` garante um retorno só.

import { readFileSync } from 'node:fs';

const REIVINDICA_VERIFICACAO = /\b(verify|verifica|portão|portões|testes?|spec|smoke|typecheck|lint|build|catraca)\b/i;
const REIVINDICA_SUCESSO = /\b(verde|passou|passaram|100%|sem erros?)\b|✅/i;

export function afirmaVerde(resposta) {
  return REIVINDICA_VERIFICACAO.test(resposta) && REIVINDICA_SUCESSO.test(resposta);
}

export function temExecucaoDeShell(linhas) {
  return linhas.slice(-400).some((l) => l.includes('"tool_use"') && /"name":\s?"(Bash|PowerShell)"/.test(l));
}

async function main() {
  let bruto = '';
  for await (const pedaco of process.stdin) bruto += pedaco;
  let evento = {};
  try {
    evento = JSON.parse(bruto.replace(/^﻿/, '') || '{}');
  } catch {
    process.exit(0);
  }
  if (evento.stop_hook_active) process.exit(0);
  if (!afirmaVerde(String(evento.last_assistant_message || ''))) process.exit(0);
  let linhas;
  try {
    linhas = readFileSync(evento.agent_transcript_path || evento.transcript_path || '', 'utf8').split('\n');
  } catch {
    process.exit(0);
  }
  if (temExecucaoDeShell(linhas)) process.exit(0);
  process.stderr.write(
    'A resposta afirma teste/portão verde, mas NENHUM comando foi executado nesta conversa. '
      + 'Rode o comando e mostre a saída, ou reformule sem afirmar resultado que não foi medido.',
  );
  process.exit(2);
}

if (process.argv[1] && /exige-evidencia\.mjs$/i.test(process.argv[1])) main();

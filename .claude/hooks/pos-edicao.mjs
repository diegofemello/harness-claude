#!/usr/bin/env node
// Hook PostToolUse (Edit/Write): devolve à IA, na mesma rodada, defeito no arquivo que ela
// acabou de gravar. PostToolUse não desfaz nada: a devolução é {"decision":"block","reason":…}.
// Exemplo de regra: CRLF em arquivo de texto (gravação por script costuma ser a causa).
// Acrescente aqui as regras do seu projeto que um linter não pega na hora.

import { readFileSync } from 'node:fs';

const TEXTO = /\.(ts|tsx|js|mjs|cjs|json|html|scss|css|md|yml|yaml|svg|txt)$/i;
const IGNORAR = /(node_modules|[\\/]dist[\\/]|[\\/]\.git[\\/])/i;

export function defeitos(caminho, conteudo) {
  const motivos = [];
  if (conteudo.includes('\r\n')) motivos.push('o arquivo ficou com CRLF; regrave as linhas com final LF');
  return motivos;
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
  const caminho = evento.tool_input?.file_path || '';
  if (!caminho || IGNORAR.test(caminho) || !TEXTO.test(caminho)) process.exit(0);
  let conteudo;
  try {
    conteudo = readFileSync(caminho, 'utf8');
  } catch {
    process.exit(0);
  }
  const motivos = defeitos(caminho, conteudo);
  if (motivos.length) {
    process.stdout.write(JSON.stringify({ decision: 'block', reason: `Defeito no arquivo tocado (${caminho}):\n- ${motivos.join('\n- ')}` }));
  }
  process.exit(0);
}

if (process.argv[1] && /pos-edicao\.mjs$/i.test(process.argv[1])) main();

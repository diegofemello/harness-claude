#!/usr/bin/env node
// Hook PreToolUse (Bash/PowerShell): barra o comando proibido ANTES de rodar.
// Erro recorrente vira regra em bloqueios.config.mjs; texto que só MENCIONA o comando
// (busca, mensagem de commit, here-string, comentário) não é barrado.
// Saída 2 + motivo no stderr = Claude Code recusa a chamada e mostra o motivo à IA.

import { REGRAS } from './bloqueios.config.mjs';
import { nomeDoPrograma, normalizar, resolver, segmentar, tiraRedirecoes } from './lib/comando.mjs';

const PROFUNDIDADE_MAXIMA = 4;
const MSG_ANINHADO = 'Shell aninhado em mais de 4 níveis: reescreva o comando de forma direta.';
const SHELLS = {
  bash: ['-c'], sh: ['-c'], zsh: ['-c'],
  powershell: ['-c', '-command'], pwsh: ['-c', '-command'],
  cmd: ['/c', '/k'],
};
const CD = new Set(['cd', 'chdir', 'set-location', 'sl', 'pushd', 'push-location']);

/** Motivos de bloqueio do texto inteiro. `ctx` = { dir, raiz }, já normalizados. */
export function analisar(texto, ctx, profundidade = 0) {
  const motivos = new Set();
  if (profundidade > PROFUNDIDADE_MAXIMA) return motivos.add(MSG_ANINHADO);
  let dir = ctx.dir;
  for (const segmento of segmentar(String(texto))) {
    let tokens = tiraRedirecoes(segmento);
    if (tokens[0] && !tokens[0].aspas && /^\$[\w:]+$/.test(tokens[0].valor) && tokens[1]?.valor === '=') tokens = tokens.slice(2);
    if (!tokens.length) continue;
    const nome = nomeDoPrograma(tokens[0].valor);
    const args = tokens.slice(1).map((t) => t.valor);
    const interno = (texto2) => analisar(texto2, { dir, raiz: ctx.raiz }, profundidade + 1).forEach((m) => motivos.add(m));
    if (CD.has(nome)) {
      dir = resolver(dir, args.find((a) => !/^-/.test(a)));
      continue;
    }
    if (nome in SHELLS) {
      const k = args.findIndex((a) => SHELLS[nome].includes(a.toLowerCase()));
      if (k !== -1) interno(args.slice(k + 1).join(' '));
      continue;
    }
    if (nome === 'invoke-expression' || nome === 'iex') {
      interno(args.join(' '));
      continue;
    }
    for (const regra of REGRAS) {
      if (regra.barra({ nome, args, dir, raiz: ctx.raiz })) motivos.add(regra.mensagem);
    }
  }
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
  if (!['Bash', 'PowerShell'].includes(evento.tool_name)) process.exit(0);
  const dir = normalizar(evento.cwd);
  const raiz = normalizar(process.env.CLAUDE_PROJECT_DIR || evento.cwd);
  const motivos = analisar(evento.tool_input?.command ?? '', { dir, raiz });
  if (motivos.size) {
    process.stderr.write(`BLOQUEADO pelo harness:\n- ${[...motivos].join('\n- ')}\n`);
    process.exit(2);
  }
  process.exit(0);
}

if (process.argv[1] && /bloqueios\.mjs$/i.test(process.argv[1])) main();

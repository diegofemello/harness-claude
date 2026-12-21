#!/usr/bin/env node
// Hook UserPromptSubmit: quando a mensagem do dono soa como CORREÇÃO de erro da IA
// ("errou", "já falei", "quebrou de novo"), injeta um lembrete curto: corrigir, e só o erro
// que se repete vira trava de máquina (hook, catraca, lint) ou `trava: não dá — <motivo>` no
// guia. Tropeço de uma sessão não vira regra: cada regra pesa em toda sessão seguinte.
// Pedido de repetição ("rode de novo o teste") não é correção: "de novo" só conta colado a
// verbo de falha. Envelope de subagente/notificação chega como prompt e é ignorado.

const FALHA = '(?:(?:quebr|err|esquec|ignor|apag|trav|bug|falh)\\w*|fez|repetiu|sumiu)';

const PADROES = [
  /\b(?:voce|vc|tu)\s+(?:\w+\s+)?(?:errou|esqueceu|ignorou|quebrou|apagou|inventou|pulou)\b/,
  /(?:^|[.!?,;:]\s*)(?:(?:mas|de novo|poxa|putz|cara)\s+)?(?:errou|esqueceu|ignorou|quebrou)\b/,
  /\bja\s+(?:te\s+|lhe\s+)?(?:falei|disse|pedi|avisei|expliquei|mandei)\b(?!\s+com\b)/,
  /\bnao\s+era\s+(?:isso|assim)\b/,
  /\bnao\s+(?:e|foi)\s+(?:isso|o)\s+que\s+(?:eu\s+)?(?:pedi|falei|disse|mandei)\b/,
  new RegExp(`\\b${FALHA}\\s+(?:isso\\s+|tudo\\s+)?(?:de novo|outra vez|novamente)\\b`),
  /\bmesmo\s+erro\b/,
  /\bvoltou\s+a\s+(?:quebrar|errar|falhar|acontecer|aparecer|travar|dar\s+erro|sumir)\b/,
  /\bquantas\s+vezes\b/,
];

const ENVELOPE = /<(agent-message|task-notification|system-reminder)\b[^>]*>/i;

/** Só o texto que o DONO digitou: remove envelopes da abertura até o último fechamento real. */
export function textoDoDono(prompt) {
  let t = String(prompt ?? '');
  for (let m = ENVELOPE.exec(t); m; m = ENVELOPE.exec(t)) {
    const fecha = `</${m[1].toLowerCase()}>`;
    const ultimo = t.toLowerCase().lastIndexOf(fecha);
    t = `${t.slice(0, m.index)} ${t.slice(ultimo > m.index ? ultimo + fecha.length : t.length)}`;
  }
  return t.trim();
}

export function soaComoCorrecao(texto) {
  const t = String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return PADROES.some((re) => re.test(t));
}

const LEMBRETE = [
  'O dono apontou um erro: corrija primeiro.',
  'Se o erro já aconteceu antes ou tende a voltar em outras sessões, proponha antes de encerrar a trava de máquina',
  '(hook em .claude/hooks, catraca, regra de lint) ou registre `trava: não dá — <motivo>` no guia, ao lado do ⛔:',
  'nota na memória não impede a repetição. Tropeço de uma sessão só não vira regra nova, porque cada regra pesa em toda sessão seguinte.',
].join('\n');

async function main() {
  let bruto = '';
  for await (const pedaco of process.stdin) bruto += pedaco;
  let evento = {};
  try {
    evento = JSON.parse(bruto.replace(/^﻿/, '') || '{}');
  } catch {
    process.exit(0);
  }
  if (!soaComoCorrecao(textoDoDono(evento.prompt))) process.exit(0);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: LEMBRETE } }));
  process.exit(0);
}

if (process.argv[1] && /correcao-vira-trava\.mjs$/i.test(process.argv[1])) main();

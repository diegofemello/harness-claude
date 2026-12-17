#!/usr/bin/env node
// Catraca: toda proibição escrita nos guias (linha com ⛔, NUNCA ou PROIBIDO) diz, no mesmo
// item, qual trava a aplica, e a trava existe:
//   trava: hook <arquivo>      → .claude/hooks/<arquivo> existe
//   trava: catraca <script>    → script em package.json ou tools/<script>.mjs existe
//   trava: não dá — <motivo>   → regra semântica, assumida por escrito
// Proibição sem trava é desejo, não regra. Rodar: node tools/check-travas.mjs [raiz]

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const PROIBICAO = /⛔|\bNUNCA\b|\bPROIBID[OA]S?\b/;
const IGNORAR = new Set(['node_modules', '.git', 'docs']);

function guias(dir, saida = []) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const p = path.join(dir, nome);
    if (statSync(p).isDirectory()) guias(p, saida);
    else if (nome.endsWith('.md') && nome !== 'README.md') saida.push(p);
  }
  return saida;
}

/** Junta cada item de lista (ou parágrafo) com suas linhas de continuação. */
function itens(texto) {
  const saida = [];
  texto.split('\n').forEach((linha, i) => {
    const novo = /^\s*([-*]|\d+\.)\s/.test(linha) || linha.trim() === '' || saida.length === 0;
    if (novo) saida.push({ linha: i + 1, texto: linha });
    else saida[saida.length - 1].texto += ` ${linha.trim()}`;
  });
  return saida;
}

export function verificar(raiz) {
  const scripts = existsSync(path.join(raiz, 'package.json'))
    ? Object.keys(JSON.parse(readFileSync(path.join(raiz, 'package.json'), 'utf8')).scripts ?? {})
    : [];
  const problemas = [];
  for (const arquivo of guias(raiz)) {
    for (const item of itens(readFileSync(arquivo, 'utf8'))) {
      if (!PROIBICAO.test(item.texto)) continue;
      const onde = `${path.relative(raiz, arquivo)}:${item.linha}`;
      const trava = item.texto.match(/trava:\s*(hook|catraca|não dá)\s*([^\s);—,]*)/i);
      if (!trava) {
        problemas.push(`${onde}: proibição sem "trava:"`);
        continue;
      }
      const [, tipo, alvo] = trava;
      if (tipo === 'hook' && !existsSync(path.join(raiz, '.claude', 'hooks', alvo))) problemas.push(`${onde}: hook "${alvo}" não existe`);
      if (tipo === 'catraca' && !scripts.includes(alvo) && !existsSync(path.join(raiz, 'tools', `${alvo}.mjs`))) problemas.push(`${onde}: catraca "${alvo}" não existe`);
      if (/não dá/i.test(tipo) && !/não dá\s*—\s*\S/.test(item.texto)) problemas.push(`${onde}: "não dá" sem motivo`);
    }
  }
  return problemas;
}

if (process.argv[1] && /check-travas\.mjs$/i.test(process.argv[1])) {
  const problemas = verificar(path.resolve(process.argv[2] ?? '.'));
  if (problemas.length) {
    console.error(`check-travas: ${problemas.length} problema(s)\n- ${problemas.join('\n- ')}`);
    process.exit(1);
  }
  console.log('check-travas OK: toda proibição aponta para uma trava que existe.');
}

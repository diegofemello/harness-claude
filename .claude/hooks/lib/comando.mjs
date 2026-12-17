// Leitura de linha de comando (Bash e PowerShell) o bastante para decidir o que ela EXECUTA.
// Texto entre aspas, comentário, here-string e heredoc são argumento, não comando:
// `rg "git add"` busca um texto, `git add .` grava. A divisão em segmentos segue os
// separadores dos dois shells (; && || | & quebra de linha, chaves e parênteses).

import path from 'node:path';

/** Caminho comparável: barras normais, sem barra final; caminho Windows em minúsculas. */
export function normalizar(p) {
  if (!p) return null;
  let r = String(p).replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^[a-z]:/i.test(r)) r = r.toLowerCase();
  return r || '/';
}

/** Resolve `alvo` a partir de `base`. Desconhecido (variável, `~`, `-`, base ausente) é null. */
export function resolver(base, alvo) {
  const a = String(alvo ?? '').trim();
  if (!a || /^[$~]/.test(a) || a === '-') return null;
  if (/^[a-z]:/i.test(a)) return normalizar(path.win32.resolve(a.length === 2 ? `${a}\\` : a));
  if (a.startsWith('/')) {
    const unidade = a.match(/^\/([a-z])(\/.*)?$/i);
    if (unidade && base && /^[a-z]:/i.test(base)) return normalizar(path.win32.resolve(`${unidade[1]}:${unidade[2] ?? '/'}`));
    return normalizar(path.posix.resolve(a));
  }
  if (!base) return null;
  return normalizar(/^[a-z]:/i.test(base) ? path.win32.resolve(base, a) : path.posix.resolve(base, a));
}

export const dentroDe = (dir, raiz) => !!dir && !!raiz && (dir === raiz || dir.startsWith(`${raiz}/`));

/**
 * Divide o texto em segmentos de tokens `{ valor, aspas }`. Comentário (`#` no início de token)
 * vai até o fim da linha; here-string do PowerShell e corpo de heredoc viram um token entre aspas.
 */
export function segmentar(texto) {
  const segs = [[]];
  const n = texto.length;
  let atual = null;
  let heredocs = [];
  const fecha = () => {
    if (atual) segs[segs.length - 1].push(atual);
    atual = null;
  };
  const corta = () => {
    fecha();
    if (segs[segs.length - 1].length) segs.push([]);
  };
  const acrescenta = (v, aspas) => {
    atual = atual ?? { valor: '', aspas: false };
    atual.valor += v;
    if (aspas) atual.aspas = true;
  };
  let i = 0;
  while (i < n) {
    const c = texto[i];
    if (!atual && /^@['"]\r?\n/.test(texto.slice(i, i + 4))) {
      const q = texto[i + 1];
      const fim = texto.indexOf(`\n${q}@`, i + 2);
      segs[segs.length - 1].push({ valor: fim === -1 ? texto.slice(i + 2) : texto.slice(i + 2, fim), aspas: true });
      i = fim === -1 ? n : fim + 3;
      continue;
    }
    const hd = !atual && texto.slice(i).match(/^<<-?\s*(['"]?)([A-Za-z_]\w*)\1/);
    if (hd) {
      heredocs.push(hd[2]);
      i += hd[0].length;
      continue;
    }
    if (c === '#' && !atual) {
      while (i < n && texto[i] !== '\n') i++;
      continue;
    }
    if (c === "'") {
      const fim = texto.indexOf("'", i + 1);
      acrescenta(fim === -1 ? texto.slice(i + 1) : texto.slice(i + 1, fim), true);
      i = fim === -1 ? n : fim + 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let v = '';
      while (j < n && texto[j] !== '"') {
        if ((texto[j] === '`' || (texto[j] === '\\' && '"\\$`'.includes(texto[j + 1]))) && j + 1 < n) {
          v += texto[j + 1];
          j += 2;
          continue;
        }
        v += texto[j++];
      }
      acrescenta(v, true);
      i = j + 1;
      continue;
    }
    if ((c === '`' || c === '\\') && texto[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      fecha();
      i++;
      continue;
    }
    if (c === '\n') {
      corta();
      i++;
      for (const marca of heredocs) {
        const re = new RegExp(`^\\s*${marca}\\s*$`);
        while (i < n) {
          const fimLinha = texto.indexOf('\n', i);
          const linha = texto.slice(i, fimLinha === -1 ? n : fimLinha);
          i = fimLinha === -1 ? n : fimLinha + 1;
          if (re.test(linha)) break;
        }
      }
      heredocs = [];
      continue;
    }
    const dois = texto.slice(i, i + 2);
    if (dois === '&&' || dois === '||') {
      corta();
      i += 2;
      continue;
    }
    if (';|&{}()'.includes(c)) {
      if (c === '&' && atual && /[<>]$/.test(atual.valor)) {
        acrescenta(c, false);
        i++;
        continue;
      }
      if (c === '&' && !atual && segs[segs.length - 1].length === 0) {
        i++;
        continue;
      }
      corta();
      i++;
      continue;
    }
    acrescenta(c, false);
    i++;
  }
  fecha();
  return segs.filter((s) => s.length);
}

/** Tira redirecionamentos (`2>&1`, `> x`, `>>x`, `*> x`, `< x`): não são argumento do programa. */
export function tiraRedirecoes(tokens) {
  const saida = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (!t.aspas && /^(\d|\*)?(>>?|<)(&\d)?$/.test(t.valor)) {
      if (!/&\d$/.test(t.valor)) i++;
      continue;
    }
    if (!t.aspas && /^(\d|\*)?(>>?|<)/.test(t.valor)) continue;
    saida.push(t);
  }
  return saida;
}

/** Nome do programa: sem pasta, sem `.exe`, em minúsculas. */
export const nomeDoPrograma = (token) => path.basename(String(token).replace(/\\/g, '/')).toLowerCase().replace(/\.exe$/, '');

// O que este projeto proíbe. Cada regra recebe o programa já resolvido de um segmento do
// comando: `nome` (sem pasta e sem .exe), `args` (valores, aspas já tiradas), `dir` (pasta em
// que o segmento roda, ou null se incerta) e `raiz` (o workspace). Devolve true para barrar.
// Regra nova nasce de erro recorrente: escreva o caso na bateria de testes ANTES (vermelho),
// depois a regra (verde).

import { dentroDe, resolver } from './lib/comando.mjs';

const GIT_COM_VALOR = new Set(['-c', '-C', '--git-dir', '--work-tree', '--namespace']);

/** Subcomando do git e a pasta em que ele age (`-C` desloca; `--git-dir`/`--work-tree` deixam incerto). */
function git(args, dir) {
  let d = dir;
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    const f = args[i];
    if (/^--(git-dir|work-tree)(=|$)/.test(f)) d = null;
    if (f === '-C') d = resolver(d, args[i + 1]);
    if (GIT_COM_VALOR.has(f)) i++;
  }
  return { sub: (args[i] ?? '').toLowerCase(), resto: args.slice(i + 1), dir: d };
}

const ehSpec = (a) => /\.(spec|test)\.[cm]?[jt]sx?$/.test(a);

export const REGRAS = [
  {
    id: 'git-commit-no-workspace',
    mensagem: 'git add/commit é proibido dentro do workspace: quem commita é o dono. Deixe as mudanças no working tree.',
    barra: ({ nome, args, dir, raiz }) => {
      if (nome !== 'git') return false;
      const g = git(args, dir);
      return ['add', 'commit', 'stage'].includes(g.sub) && (g.dir === null || dentroDe(g.dir, raiz));
    },
  },
  {
    id: 'push-forcado',
    mensagem: 'Push forçado é proibido: reescreve histórico que outra pessoa já pode ter puxado.',
    barra: ({ nome, args }) => {
      if (nome !== 'git') return false;
      const g = git(args, null);
      return g.sub === 'push' && g.resto.some((a) => /^(--force|-f|--force-with-lease)(=|$)/.test(a) || /^\+/.test(a));
    },
  },
  {
    id: 'suite-completa',
    mensagem: 'Suíte completa não é portão: rode só os specs afetados, passando os arquivos.',
    barra: ({ nome, args }) => {
      if (args.some((a) => a === '--version' || a === '--help')) return false;
      if (nome === 'npm' && /^(test|t)$/.test(args[0] ?? '')) return !args.slice(1).some(ehSpec);
      if (nome === 'npm' && args[0] === 'run' && /^test(:|$)/.test(args[1] ?? '')) return !args.slice(2).some(ehSpec);
      if (nome === 'npx' && /^(vitest|jest)$/.test(args[0] ?? '')) return !args.slice(1).some(ehSpec);
      if (nome === 'vitest' || nome === 'jest') return !args.some(ehSpec);
      return false;
    },
  },
  {
    id: 'apagar-raiz',
    mensagem: 'Apagar recursivamente a raiz do disco, a home ou o workspace inteiro é proibido.',
    barra: ({ nome, args, dir, raiz }) => {
      const recursivo =
        (nome === 'rm' && args.some((a) => /^-[a-z]*r/i.test(a) || a === '--recursive')) ||
        (['remove-item', 'ri', 'del', 'rd', 'rmdir'].includes(nome) && args.some((a) => /^-r(ecurse)?$/i.test(a) || /^\/s$/i.test(a)));
      if (!recursivo) return false;
      return args
        .filter((a) => !a.startsWith('-') && !/^\/[a-z]$/i.test(a))
        .some((a) => /^(\/|~|\$home|[a-z]:[\\/]?)$/i.test(a) || (raiz !== null && resolver(dir, a) === raiz));
    },
  },
];

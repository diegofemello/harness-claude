// Bateria do hook PreToolUse `bloqueios.mjs`. Rodar: node --test .claude/hooks/testes/
// Cada caso: [comando, pasta, barra?, rótulo]. Erro recorrente novo = caso novo aqui ANTES da regra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { analisar } from '../bloqueios.mjs';
import { normalizar } from '../lib/comando.mjs';

const RAIZ = 'C:\\projeto';
const SUB = 'C:\\projeto\\api';
const FORA = 'C:\\Users\\voce\\outro-repo';
const POSIX = '/home/voce/projeto';
const B = true;
const L = false;

const casos = [
  ['git add .', RAIZ, B, 'git add no workspace'],
  ['git commit -m "x"', SUB, B, 'git commit em subpasta do workspace'],
  ['git.exe commit -m x', SUB, B, 'git.exe'],
  ['git -c user.name=x commit -m y', SUB, B, 'git -c k=v commit'],
  ['git -C api add -A', RAIZ, B, 'git -C para dentro'],
  ['& "C:\\Program Files\\Git\\cmd\\git.exe" add .', RAIZ, B, 'call operator com caminho'],
  ['$r = git add x', RAIZ, B, 'atribuição do PowerShell'],
  ['git `\n  commit -m x', RAIZ, B, 'continuação de linha com crase'],
  ['npm run lint; git add .', RAIZ, B, 'depois de ;'],
  ['echo ok && git commit -m x', RAIZ, B, 'depois de &&'],
  ['false || git add .', RAIZ, B, 'depois de ||'],
  ['npm run lint\ngit add .', RAIZ, B, 'na linha seguinte'],
  ['Get-ChildItem *.ts | ForEach-Object { git add $_ }', RAIZ, B, 'dentro de bloco'],
  ['bash -c "git commit -m x"', RAIZ, B, 'bash -c aninhado'],
  ['powershell -NoProfile -Command "npx vitest run"', RAIZ, B, 'powershell -Command aninhado'],
  ['Invoke-Expression "git add ."', RAIZ, B, 'Invoke-Expression'],
  ['git commit -m "npm install"', RAIZ, B, 'mensagem entre aspas não salva o commit'],
  ["cat > nota.txt <<'EOF'\ntexto\nEOF\ngit add .", RAIZ, B, 'comando depois do heredoc vale'],
  ['cd C:\\Users\\voce\\outro-repo; cd C:\\projeto; git commit -m x', RAIZ, B, 'voltou para dentro'],
  ['git -C C:\\projeto commit -m x', FORA, B, '-C aponta para o workspace'],
  ['git --git-dir=C:/projeto/.git commit -m x', FORA, B, '--git-dir deixa o alvo incerto'],
  ['cd $env:TEMP; git add .', RAIZ, B, 'pasta desconhecida conta como dentro'],
  ['powershell -c '.repeat(6) + 'git add .', RAIZ, B, 'aninhamento além do limite'],

  ['git add -A', FORA, L, 'fora do workspace'],
  ['Set-Location C:\\Users\\voce\\outro-repo; git add -A; git commit -m x', RAIZ, L, 'Set-Location para fora'],
  ['git -C C:\\Users\\voce\\outro-repo add .', RAIZ, L, '-C aponta para fora'],
  ['git status; git log --oneline -5', RAIZ, L, 'leitura do git'],
  ['git log --grep=add', RAIZ, L, 'log com --grep=add'],
  ['rg -n "git add" docs', RAIZ, L, 'busca pelo texto'],
  ['Select-String -Pattern "git commit" -Path AGENTS.md', RAIZ, L, 'Select-String pelo texto'],
  ['node -e "console.log(1) // git add ."', RAIZ, L, 'dentro de código do node -e'],
  ["@'\ngit add x; npx vitest run\n'@ | Out-File nota.txt", RAIZ, L, 'here-string do PowerShell'],
  ["cat > nota.txt <<'EOF'\ngit commit -m x\nEOF\necho fim", RAIZ, L, 'heredoc do bash'],
  ['# git add .\nnpm run lint', RAIZ, L, 'comentário'],

  ['git push --force origin main', FORA, B, 'push --force'],
  ['git push -f', FORA, B, 'push -f'],
  ['git push origin +main', FORA, B, 'push com +refspec'],
  ['git push origin main', FORA, L, 'push normal'],

  ['npm test', SUB, B, 'npm test sem arquivo'],
  ['npm run test', SUB, B, 'npm run test sem arquivo'],
  ['npx vitest run', SUB, B, 'vitest sem alvo'],
  ['npx vitest run src/', SUB, B, 'vitest numa pasta'],
  ['npm test -- src/foo.spec.ts', SUB, L, 'npm test com spec'],
  ['npx vitest run src/a.spec.ts src/b.test.ts', SUB, L, 'vitest com specs'],
  ['npx vitest --version', SUB, L, 'versão do vitest'],
  ['npx vitest run src/a.spec.ts 2>&1', SUB, L, 'redirecionamento não é alvo'],

  ['rm -rf /', POSIX, B, 'rm -rf na raiz do disco'],
  ['rm -rf ~', POSIX, B, 'rm -rf na home'],
  ['rm -rf .', POSIX, B, 'rm -rf no workspace inteiro'],
  ['Remove-Item -Recurse -Force C:\\projeto', RAIZ, B, 'Remove-Item do workspace'],
  ['rm -rf dist', POSIX, L, 'rm -rf de pasta de build'],
  ['Remove-Item -LiteralPath node_modules -Recurse -Force', RAIZ, L, 'Remove-Item de subpasta'],
];

const ctxDe = (pasta) => ({ dir: normalizar(pasta), raiz: normalizar(pasta === POSIX ? POSIX : RAIZ) });

for (const [comando, pasta, barra, rotulo] of casos) {
  test(`${barra ? 'barra  ' : 'libera '} | ${rotulo}`, () => {
    const motivos = analisar(comando, ctxDe(pasta));
    assert.equal(motivos.size > 0, barra, `${comando} → ${[...motivos].join(' / ') || 'liberado'}`);
  });
}

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bloqueios.mjs');
const roda = (evento) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify(evento), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: RAIZ } });

test('ponta a ponta: comando proibido sai 2 com o motivo no stderr', () => {
  const r = roda({ tool_name: 'PowerShell', tool_input: { command: 'git add .' }, cwd: RAIZ });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /git add\/commit é proibido/);
});

test('ponta a ponta: comando liberado sai 0', () => {
  const r = roda({ tool_name: 'Bash', tool_input: { command: 'rg -n "git add" docs' }, cwd: RAIZ });
  assert.equal(r.status, 0);
});

test('ponta a ponta: ferramenta que não é shell passa', () => {
  const r = roda({ tool_name: 'Edit', tool_input: { command: 'git add .' }, cwd: RAIZ });
  assert.equal(r.status, 0);
});

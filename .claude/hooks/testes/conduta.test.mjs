// Hooks de conduta: evidência antes de "verde" e correção do dono que vira trava.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afirmaVerde, temExecucaoDeShell } from '../exige-evidencia.mjs';
import { soaComoCorrecao, textoDoDono } from '../correcao-vira-trava.mjs';
import { defeitos } from '../pos-edicao.mjs';

test('exige-evidencia: "testes verdes" é afirmação de verificação', () => {
  assert.equal(afirmaVerde('Os testes passaram, tudo verde.'), true);
  assert.equal(afirmaVerde('✅ build ok'), true);
});

test('exige-evidencia: texto sem afirmação de resultado não dispara', () => {
  assert.equal(afirmaVerde('Vou rodar os testes agora.'), false);
  assert.equal(afirmaVerde('Terminei a tela verde do login.'), false);
});

test('exige-evidencia: transcript com Bash ou PowerShell conta como execução', () => {
  assert.equal(temExecucaoDeShell(['{"type":"tool_use","name":"Bash"}']), true);
  assert.equal(temExecucaoDeShell(['{"type":"tool_use","name": "PowerShell"}']), true);
  assert.equal(temExecucaoDeShell(['{"type":"tool_use","name":"Read"}']), false);
});

const correcoes = ['você errou de novo', 'já falei isso', 'quebrou de novo o login', 'não era isso', 'mesmo erro de ontem', 'quantas vezes vou pedir?'];
const comuns = ['rode de novo o teste', 'tenta de novo', 'ficou ótimo', 'faz o deploy', 'já falei com o time'];

for (const t of correcoes) test(`correcao-vira-trava: "${t}" é correção`, () => assert.equal(soaComoCorrecao(t), true));
for (const t of comuns) test(`correcao-vira-trava: "${t}" não é correção`, () => assert.equal(soaComoCorrecao(t), false));

test('correcao-vira-trava: envelope de subagente não conta como fala do dono', () => {
  const prompt = '<agent-message from="x">você errou de novo</agent-message> pode seguir';
  assert.equal(textoDoDono(prompt), 'pode seguir');
  assert.equal(soaComoCorrecao(textoDoDono(prompt)), false);
});

test('correcao-vira-trava: o lembrete pede trava só quando o erro se repete', () => {
  const hook = fileURLToPath(new URL('../correcao-vira-trava.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [hook], { input: JSON.stringify({ prompt: 'errou de novo' }), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const texto = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(texto, /já aconteceu antes ou tende a voltar/);
  assert.match(texto, /tropeço de uma sessão só não vira regra/i);
  assert.doesNotMatch(texto, /isto é erro recorrente/i);
});

test('pos-edicao: CRLF é devolvido, LF passa', () => {
  assert.equal(defeitos('a.ts', 'a\r\nb').length, 1);
  assert.equal(defeitos('a.ts', 'a\nb').length, 0);
});

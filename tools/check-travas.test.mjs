import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { verificar } from './check-travas.mjs';

function projeto(guia) {
  const raiz = mkdtempSync(path.join(os.tmpdir(), 'travas-'));
  mkdirSync(path.join(raiz, '.claude', 'hooks'), { recursive: true });
  writeFileSync(path.join(raiz, '.claude', 'hooks', 'bloqueios.mjs'), '');
  writeFileSync(path.join(raiz, 'package.json'), JSON.stringify({ scripts: { 'check:ciclos': 'x' } }));
  writeFileSync(path.join(raiz, 'AGENTS.md'), guia);
  return raiz;
}

const casos = [
  ['- ⛔ Nunca commitar (trava: hook bloqueios.mjs).', 0, 'hook que existe'],
  ['- ⛔ Sem ciclo de import (trava: catraca check:ciclos).', 0, 'catraca que existe'],
  ['- ⛔ Não mude escopo (trava: não dá — escopo é semântico).', 0, 'não dá com motivo'],
  ['- ⛔ Nunca commitar.', 1, 'sem trava'],
  ['- ⛔ Nunca commitar (trava: hook inexistente.mjs).', 1, 'hook que não existe'],
  ['- ⛔ Nunca X (trava: catraca check:nada).', 1, 'catraca que não existe'],
  ['- ⛔ Nunca X,\n  continuação do item (trava: hook bloqueios.mjs).', 0, 'trava na linha de continuação'],
  ['- Texto comum sem proibição.', 0, 'sem proibição'],
];

for (const [guia, esperados, rotulo] of casos) {
  test(`check-travas: ${rotulo}`, () => {
    const raiz = projeto(guia);
    try {
      assert.equal(verificar(raiz).length, esperados);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });
}

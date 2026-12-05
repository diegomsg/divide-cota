import test from 'node:test';
import assert from 'node:assert/strict';

import { analyze } from '../src/core/analysis.js';
import { buildJsonBackup, buildPlainText, buildWhatsAppText } from '../src/core/export.js';
import { sampleState } from '../src/core/state.js';

const state = sampleState();
const analysis = analyze(state);

test('mensagem de WhatsApp tem emojis, negrito e as transferências', () => {
  const text = buildWhatsAppText(analysis, state);
  assert.match(text, /🧾 \*Confraternização\*/);
  assert.match(text, /💵 Total: \*R\$ 820,00\*/);
  assert.match(text, /Acerto de contas/);
  assert.match(text, /➡️/);
  assert.match(text, /Saldos/);
  assert.ok(text.split('\n').length > 8);
  assert.ok(!text.includes('undefined'));
  assert.ok(!text.includes('NaN'));
});

test('mensagem detalhada lista as despesas', () => {
  const text = buildWhatsAppText(analysis, state, { detailed: true });
  assert.match(text, /Despesas/);
  assert.match(text, /Mercado — \*R\$ 320,00\* \(pagou Ana\)/);
  assert.match(text, /cotas de R\$ 40,00/);
});

test('texto puro traz resumo, acerto, saldos e memória de cálculo', () => {
  const text = buildPlainText(analysis, state);
  assert.match(text, /CONFRATERNIZAÇÃO/);
  assert.match(text, /ACERTO DE CONTAS/);
  assert.match(text, /SALDOS POR PESSOA/);
  assert.match(text, /MEMÓRIA DE CÁLCULO/);
  assert.match(text, /DESPESAS/);
  assert.match(text, /R\$ 820,00/);
  assert.match(text, /José \(família de 4\)/);
  assert.match(text, /4 cotas x R\$ 40,00 = R\$ 160,00/);
  assert.match(text, /1 cota x R\$ 40,00 = R\$ 40,00/);
  assert.ok(!/1 cotas/.test(text), 'não deve usar "1 cotas"');
  assert.match(text, /quitado|a pagar|a receber/);
  assert.ok(!text.includes('undefined'));
  assert.ok(!text.includes('NaN'));
  assert.ok(!/\d{2}\/\d{2}\/\d{4}/.test(text), 'não deve conter datas');
});

test('texto puro lida com estado vazio sem quebrar', () => {
  const empty = analyze({ participants: [], expenses: [] });
  const text = buildPlainText(empty, { title: '' });
  assert.match(text, /DIVISÃO DE CONTAS/);
  assert.match(text, /Nenhuma despesa lançada/);
  assert.ok(!text.includes('undefined'));
});

test('backup JSON é legível e reimportável', () => {
  const json = buildJsonBackup(state);
  const parsed = JSON.parse(json);
  assert.equal(parsed.app, 'divide-cota');
  assert.equal(parsed.state.participants.length, 5);
  assert.ok(parsed.exportedAt);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { analyze } from '../src/core/analysis.js';
import { sampleState } from '../src/core/state.js';
import { verifySettlement } from '../src/core/settle.js';

const analysis = analyze(sampleState());

test('totais do exemplo batem com a soma das despesas', () => {
  assert.equal(analysis.totals.totalCents, 82000);
  assert.equal(analysis.totals.expenseCount, 5);
  assert.equal(analysis.totals.participantCount, 5);
  // 8 + 8 + 6 + 8 + 4 cotas
  assert.equal(analysis.totals.cotas, 34);
  assert.equal(analysis.totals.paidCents, 82000);
  assert.equal(analysis.totals.shareCents, 82000);
});

test('cada despesa distribui exatamente o valor entre as cotas', () => {
  for (const expense of analysis.expenses) {
    const sum = expense.rows.reduce((total, row) => total + row.cents, 0);
    assert.equal(sum, expense.amountCents, expense.description);
  }
  assert.equal(analysis.totals.unassignedCents, 0);
});

test('cotas de família multiplicam o consumo da pessoa', () => {
  const jose = analysis.participants.find((person) => person.name.startsWith('José'));
  assert.ok(jose);
  assert.equal(jose.cotas, 4 + 4 + 2 + 4 + 0);
  assert.equal(jose.shareCents, 16000 + 9000 + 3200 + 1200);
  assert.equal(jose.paidCents, 18000);
  assert.equal(jose.balanceCents, 18000 - 29400);
  assert.equal(jose.pays, true);
});

test('saldos somam zero e geram acerto que reproduz os saldos', () => {
  const sum = analysis.participants.reduce((total, person) => total + person.balanceCents, 0);
  assert.equal(sum, 0);
  assert.ok(verifySettlement(analysis.participants.map((person) => ({
    id: person.id,
    balanceCents: person.balanceCents,
  })), analysis.transfers));
  assert.equal(
    analysis.transfers.reduce((total, transfer) => total + transfer.cents, 0),
    analysis.totals.receivesCents,
  );
  assert.ok(analysis.transfers.length <= analysis.participants.length - 1);
  assert.equal(analysis.totals.transferCount, analysis.transfers.length);
});

test('quem não participa de uma despesa não recebe cotas dela', () => {
  const quiosque = analysis.expenses.find((expense) => expense.description === 'Aluguel do quiosque');
  assert.ok(quiosque);
  assert.equal(quiosque.rows.length, 4);
  assert.ok(!quiosque.rows.some((row) => row.name.startsWith('José')));
});

test('estado vazio não quebra a análise', () => {
  const empty = analyze({ participants: [], expenses: [] });
  assert.equal(empty.empty, true);
  assert.equal(empty.totals.totalCents, 0);
  assert.deepEqual(empty.transfers, []);
  assert.equal(empty.totals.unassignedCents, 0);
});

test('despesa sem participantes válidos não entra nos totais', () => {
  const broken = analyze({
    participants: [{ id: 'a', name: 'Ana' }],
    expenses: [
      { id: 'e1', description: 'Fantasma', amountCents: 1000, payerId: 'a', shares: [] },
      { id: 'e2', description: 'OK', amountCents: 500, payerId: 'a', shares: [{ participantId: 'a', cotas: 1 }] },
    ],
  });
  assert.equal(broken.totals.totalCents, 500);
  assert.equal(broken.totals.unassignedCents, 1000);
  assert.equal(broken.expenses.length, 1);
});

test('despesa paga por alguém que não está na lista é sinalizada', () => {
  const result = analyze({
    participants: [{ id: 'a', name: 'Ana' }],
    expenses: [{ id: 'e1', description: 'X', amountCents: 1000, payerId: 'zzz', shares: [{ participantId: 'a', cotas: 1 }] }],
  });
  assert.equal(result.expenses[0].payerId, null);
  assert.equal(result.expenses[0].payerName, '—');
  assert.equal(result.participants[0].paidCents, 0);
  assert.equal(result.participants[0].balanceCents, -1000);
});

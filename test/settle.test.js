import test from 'node:test';
import assert from 'node:assert/strict';

import { settleBalances, verifySettlement } from '../src/core/settle.js';

function count(balances) {
  return settleBalances(balances).length;
}

test('saldos zerados não geram transferências', () => {
  assert.deepEqual(
    settleBalances([
      { id: 'a', name: 'Ana', balanceCents: 0 },
      { id: 'b', name: 'Bruno', balanceCents: 0 },
    ]),
    [],
  );
  assert.equal(count([]), 0);
});

test('caso simples de um devedor e um credor', () => {
  const transfers = settleBalances([
    { id: 'a', name: 'Ana', balanceCents: -1500 },
    { id: 'b', name: 'Bruno', balanceCents: 1500 },
  ]);
  assert.deepEqual(transfers, [
    { fromId: 'a', fromName: 'Ana', toId: 'b', toName: 'Bruno', cents: 1500 },
  ]);
});

test('valores idênticos são cancelados antes do guloso', () => {
  const balances = [
    { id: 'a', name: 'Ana', balanceCents: -500 },
    { id: 'b', name: 'Bruno', balanceCents: 500 },
    { id: 'c', name: 'Carla', balanceCents: -700 },
    { id: 'd', name: 'Diego', balanceCents: 700 },
    { id: 'e', name: 'Elis', balanceCents: -200 },
    { id: 'f', name: 'Fábio', balanceCents: 200 },
  ];
  const transfers = settleBalances(balances);
  assert.equal(transfers.length, 3);
  assert.ok(verifySettlement(balances, transfers));
  assert.deepEqual(
    transfers.map((transfer) => `${transfer.fromName}->${transfer.toName}`).sort(),
    ['Ana->Bruno', 'Carla->Diego', 'Elis->Fábio'],
  );
});

test('nunca cria transação em círculo (A->B e B->A)', () => {
  const balances = [
    { id: 'a', name: 'Ana', balanceCents: -3000 },
    { id: 'b', name: 'Bruno', balanceCents: 2000 },
    { id: 'c', name: 'Carla', balanceCents: 1000 },
    { id: 'd', name: 'Diego', balanceCents: -500 },
    { id: 'e', name: 'Elis', balanceCents: 500 },
  ];
  const transfers = settleBalances(balances);
  const pairs = new Set();
  for (const transfer of transfers) {
    assert.ok(transfer.cents > 0);
    assert.notEqual(transfer.fromId, transfer.toId);
    const forward = `${transfer.fromId}>${transfer.toId}`;
    const backward = `${transfer.toId}>${transfer.fromId}`;
    assert.ok(!pairs.has(backward), 'transferência em círculo detectada');
    pairs.add(forward);
  }
  assert.ok(verifySettlement(balances, transfers));
});

test('quantidade de transferências fica em no máximo n - 1', () => {
  const balances = [
    { id: 'a', name: 'Ana', balanceCents: -1000 },
    { id: 'b', name: 'Bruno', balanceCents: -2000 },
    { id: 'c', name: 'Carla', balanceCents: -3000 },
    { id: 'd', name: 'Diego', balanceCents: 1500 },
    { id: 'e', name: 'Elis', balanceCents: 4500 },
  ];
  const transfers = settleBalances(balances);
  assert.ok(transfers.length <= balances.length - 1);
  assert.ok(verifySettlement(balances, transfers));
  assert.equal(
    transfers.reduce((sum, transfer) => sum + transfer.cents, 0),
    6000,
  );
});

test('saldo sempre fecha em 0 em 200 simulações', () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let round = 0; round < 200; round += 1) {
    const size = 2 + Math.floor(random() * 9);
    const balances = Array.from({ length: size }, (_, index) => ({
      id: `p${index}`,
      name: `P${index}`,
      balanceCents: 0,
    }));
    // Gera transferências e deriva os saldos: a soma é zero por construção.
    for (let index = 0; index < size * 2; index += 1) {
      const from = balances[Math.floor(random() * size)];
      let to = balances[Math.floor(random() * size)];
      if (from === to) continue;
      const value = 1 + Math.floor(random() * 10000);
      from.balanceCents -= value;
      to.balanceCents += value;
    }
    const transfers = settleBalances(balances);
    assert.ok(verifySettlement(balances, transfers), `rodada ${round}`);
    assert.ok(transfers.length <= Math.max(0, size - 1) || transfers.length === 0);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  allocateCents,
  centsToInput,
  formatCents,
  formatCotas,
  formatSignedCents,
  parseAmountToCents,
  parseCotas,
} from '../src/core/money.js';

test('parseAmountToCents aceita os formatos que as pessoas digitam', () => {
  assert.equal(parseAmountToCents('1.234,56'), 123456);
  assert.equal(parseAmountToCents('1234,56'), 123456);
  assert.equal(parseAmountToCents('1234.56'), 123456);
  assert.equal(parseAmountToCents('R$ 12'), 1200);
  assert.equal(parseAmountToCents('12,5'), 1250);
  assert.equal(parseAmountToCents('8'), 800);
  assert.equal(parseAmountToCents('1.234'), 123400);
  assert.equal(parseAmountToCents('1,234'), 123);
  assert.equal(parseAmountToCents('1,234,567'), 123456700);
  assert.equal(parseAmountToCents('0,009'), 1);
  assert.equal(parseAmountToCents(12.34), 1234);
  assert.equal(parseAmountToCents('-5'), -500);
});

test('parseAmountToCents rejeita entrada inválida', () => {
  assert.equal(parseAmountToCents(''), null);
  assert.equal(parseAmountToCents('abc'), null);
  assert.equal(parseAmountToCents(null), null);
  assert.equal(parseAmountToCents(undefined), null);
  assert.equal(parseAmountToCents(Number.NaN), null);
});

test('formatCents e formatSignedCents', () => {
  assert.equal(formatCents(123456), 'R$ 1.234,56');
  assert.equal(formatCents(0), 'R$ 0,00');
  assert.equal(formatSignedCents(123456), '+R$ 1.234,56');
  assert.equal(formatSignedCents(-123456), '-R$ 1.234,56');
  assert.equal(formatSignedCents(0), 'R$ 0,00');
  assert.equal(centsToInput(123456), '1234,56');
});

test('parseCotas e formatCotas tratam frações e limites', () => {
  assert.equal(parseCotas('2'), 2);
  assert.equal(parseCotas('2,5'), 2.5);
  assert.equal(parseCotas('2.5'), 2.5);
  assert.equal(parseCotas('0,25'), 0.25);
  assert.equal(parseCotas('-3'), 0);
  assert.equal(parseCotas('999'), 100);
  assert.equal(parseCotas('abc'), null);
  assert.equal(formatCotas(4), '4');
  assert.equal(formatCotas(2.5), '2,5');
});

test('allocateCents distribui centavos sem perder nem criar dinheiro', () => {
  const rows = allocateCents(100, [
    { id: 'a', weight: 1 },
    { id: 'b', weight: 1 },
    { id: 'c', weight: 1 },
  ]);
  assert.deepEqual(
    rows.map((row) => row.cents),
    [34, 33, 33],
  );

  const family = allocateCents(32000, [
    { id: 'jose', weight: 4 },
    { id: 'ana', weight: 1 },
    { id: 'bruno', weight: 1 },
    { id: 'carla', weight: 1 },
    { id: 'marina', weight: 1 },
  ]);
  assert.equal(family.reduce((sum, row) => sum + row.cents, 0), 32000);
  assert.equal(family[0].cents, 16000);

  const singleCent = allocateCents(1, [
    { id: 'a', weight: 1 },
    { id: 'b', weight: 1 },
    { id: 'c', weight: 1 },
  ]);
  assert.equal(singleCent.reduce((sum, row) => sum + row.cents, 0), 1);
});

test('allocateCents ignora pesos zerados e é determinístico', () => {
  const rows = allocateCents(1000, [
    { id: 'a', weight: 0 },
    { id: 'b', weight: 1.5 },
    { id: 'c', weight: 0.5 },
  ]);
  assert.deepEqual(rows.map((row) => row.id), ['b', 'c']);
  assert.deepEqual(rows.map((row) => row.cents), [750, 250]);
  assert.deepEqual(allocateCents(0, [{ id: 'a', weight: 1 }]), [{ id: 'a', weight: 1, cents: 0 }]);
});

test('allocateCents mantém a soma exata em 300 combinações aleatórias', () => {
  let seed = 42;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let round = 0; round < 300; round += 1) {
    const amount = Math.max(1, Math.floor(random() * 500000));
    const count = 1 + Math.floor(random() * 8);
    const entries = Array.from({ length: count }, (_, index) => ({
      id: `p${index}`,
      weight: Math.round((0.5 + random() * 6) * 100) / 100,
    }));
    const rows = allocateCents(amount, entries);
    assert.equal(
      rows.reduce((sum, row) => sum + row.cents, 0),
      amount,
      `soma errada para ${amount} com ${JSON.stringify(entries)}`,
    );
    assert.ok(rows.every((row) => Number.isInteger(row.cents) && row.cents >= 0));
  }
});

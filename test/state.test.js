import test from 'node:test';
import assert from 'node:assert/strict';

import { sanitizeState, sampleState, createEmptyState, newId } from '../src/core/state.js';
import { MAX_CENTS } from '../src/core/money.js';

test('sanitizeState devolve um estado vazio válido para lixo', () => {
  const empty = sanitizeState(null);
  assert.deepEqual(empty, createEmptyState());
  assert.deepEqual(sanitizeState('texto'), createEmptyState());
  assert.deepEqual(sanitizeState({ participants: 'x', expenses: 3 }), createEmptyState());
});

test('sanitizeState remove pessoas duplicadas e nomes vazios', () => {
  const state = sanitizeState({
    participants: [
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'ana' },
      { id: 'p3', name: '   ' },
      { id: 'p4', name: 'Bruno', defaultCotas: 4 },
      { id: 'p4', name: 'Carla' },
    ],
  });
  assert.deepEqual(
    state.participants.map((person) => person.name),
    ['Ana', 'Bruno', 'Carla'],
  );
  assert.equal(state.participants[1].defaultCotas, 4);
  assert.equal(new Set(state.participants.map((person) => person.id)).size, 3);
});

test('sanitizeState descarta cotas e pagadores inválidos', () => {
  const state = sanitizeState({
    participants: [{ id: 'p1', name: 'Ana' }],
    expenses: [
      {
        id: 'e1',
        description: 'Ok',
        amountCents: 1000,
        payerId: 'nao-existe',
        shares: [
          { participantId: 'nao-existe', cotas: 2 },
          { participantId: 'p1', cotas: 0 },
          { participantId: 'p1', cotas: 3 },
          { participantId: 'p1', cotas: 5 },
        ],
      },
      { id: 'e2', description: 'Sem cotas', amountCents: 500, payerId: 'p1', shares: [] },
      { id: 'e3', description: 'Valor zero', amountCents: 0, payerId: 'p1', shares: [{ participantId: 'p1', cotas: 1 }] },
      { id: 'e4', description: 'Negativo', amountCents: -100, payerId: 'p1', shares: [{ participantId: 'p1', cotas: 1 }] },
    ],
  });
  assert.equal(state.expenses.length, 1);
  assert.equal(state.expenses[0].payerId, 'p1');
  assert.deepEqual(state.expenses[0].shares, [{ participantId: 'p1', cotas: 3 }]);
});

test('sanitizeState limita valores e textos', () => {
  const state = sanitizeState({
    title: 'x'.repeat(200),
    participants: [{ id: 'p1', name: 'y'.repeat(200), defaultCotas: 9999 }],
    expenses: [
      {
        id: 'e1',
        description: 'z'.repeat(500),
        amountCents: MAX_CENTS * 10,
        payerId: 'p1',
        shares: [{ participantId: 'p1', cotas: 1000 }],
      },
    ],
  });
  assert.equal(state.title.length, 60);
  assert.equal(state.participants[0].name.length, 40);
  assert.equal(state.participants[0].defaultCotas, 100);
  assert.equal(state.expenses[0].description.length, 80);
  assert.equal(state.expenses[0].amountCents, MAX_CENTS);
  assert.equal(state.expenses[0].shares[0].cotas, 100);
});

test('sanitizeState preserva o exemplo completo', () => {
  const sample = sampleState();
  const clean = sanitizeState(sample);
  assert.equal(clean.participants.length, sample.participants.length);
  assert.equal(clean.expenses.length, sample.expenses.length);
  assert.equal(clean.title, 'Confraternização');
});

test('newId gera ids únicos', () => {
  const ids = new Set(Array.from({ length: 500 }, () => newId('t')));
  assert.equal(ids.size, 500);
});

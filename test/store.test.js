import test from 'node:test';
import assert from 'node:assert/strict';

import { createStore } from '../src/core/store.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

test('store começa vazio, publica mudanças e persiste', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, key: 'test' });
  assert.deepEqual(store.get().participants, []);

  let calls = 0;
  const unsubscribe = store.subscribe(() => {
    calls += 1;
  });

  store.update((state) => {
    state.participants.push({ id: 'p1', name: 'Ana', defaultCotas: 1 });
  });
  assert.equal(calls, 1);
  assert.equal(store.get().participants.length, 1);
  assert.ok(!storage.map.has('test'), 'gravação é adiada');

  store.flush();
  const saved = JSON.parse(storage.map.get('test'));
  assert.equal(saved.participants[0].name, 'Ana');

  unsubscribe();
  store.update((state) => {
    state.participants.push({ id: 'p2', name: 'Bruno' });
  });
  assert.equal(calls, 1);
});

test('store carrega do armazenamento e sanitiza', () => {
  const storage = memoryStorage({
    test: JSON.stringify({
      participants: [
        { id: 'p1', name: 'Ana' },
        { id: 'p1', name: 'Ana' },
      ],
      expenses: [{ id: 'e1', amountCents: 1000, payerId: 'p1', shares: [{ participantId: 'p1', cotas: 1 }] }],
    }),
  });
  const store = createStore({ storage, key: 'test' });
  assert.equal(store.get().participants.length, 1);
  assert.equal(store.get().expenses.length, 1);
});

test('store tolera dados corrompidos e falhas de armazenamento', () => {
  const broken = memoryStorage({ test: '{isso não é json' });
  const store = createStore({ storage: broken, key: 'test' });
  assert.deepEqual(store.get().participants, []);

  const failing = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota');
    },
    removeItem: () => {
      throw new Error('quota');
    },
  };
  const store2 = createStore({ storage: failing, key: 'test' });
  assert.doesNotThrow(() => {
    store2.update((state) => {
      state.participants.push({ id: 'p1', name: 'Ana' });
    });
    store2.flush();
    store2.reset();
  });
  assert.equal(store2.get().participants.length, 0);
});

test('replace e reset trocam o estado inteiro', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, key: 'test' });
  store.replace({
    title: 'Churrasco',
    participants: [{ id: 'p1', name: 'Ana' }],
    expenses: [],
  });
  assert.equal(store.get().title, 'Churrasco');
  store.reset();
  assert.deepEqual(store.get().participants, []);
  assert.equal(store.get().title, '');
});

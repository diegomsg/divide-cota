import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addParticipant,
  removeExpense,
  removeParticipant,
  renameParticipant,
  setDefaultCotas,
  setTitle,
  upsertExpense,
  UserError,
  expensesOfParticipant,
} from '../src/core/actions.js';
import { createEmptyState, sanitizeState } from '../src/core/state.js';

function stateWithPeople() {
  const state = createEmptyState();
  addParticipant(state, 'Ana');
  addParticipant(state, 'Bruno');
  addParticipant(state, 'José');
  return state;
}

test('adiciona, renomeia e valida pessoas', () => {
  const state = stateWithPeople();
  assert.deepEqual(
    state.participants.map((person) => person.name),
    ['Ana', 'Bruno', 'José'],
  );
  assert.throws(() => addParticipant(state, 'ana'), UserError);
  assert.throws(() => addParticipant(state, '   '), UserError);
  assert.throws(() => addParticipant(state, 'a'.repeat(41)), UserError);

  renameParticipant(state, state.participants[0].id, 'Ana Maria');
  assert.equal(state.participants[0].name, 'Ana Maria');
  assert.throws(() => renameParticipant(state, state.participants[0].id, 'Bruno'), UserError);
  assert.throws(() => renameParticipant(state, state.participants[0].id, ' '), UserError);
});

test('cotas padrão têm limites', () => {
  const state = stateWithPeople();
  const jose = state.participants[2];
  setDefaultCotas(state, jose.id, 4);
  assert.equal(jose.defaultCotas, 4);
  assert.throws(() => setDefaultCotas(state, jose.id, 0), UserError);
  assert.throws(() => setDefaultCotas(state, jose.id, 500), UserError);
  assert.throws(() => setDefaultCotas(state, 'nao-existe', 1), UserError);
});

test('não remove pessoa usada em despesa', () => {
  const state = stateWithPeople();
  const [ana, bruno] = state.participants;
  upsertExpense(state, {
    description: 'Mercado',
    amountCents: 3000,
    payerId: ana.id,
    shares: [
      { participantId: ana.id, cotas: 1 },
      { participantId: bruno.id, cotas: 2 },
    ],
  });
  assert.equal(expensesOfParticipant(state, ana.id).length, 1);
  assert.throws(() => removeParticipant(state, ana.id), /aparece em 1 despesa/);
  assert.throws(() => removeParticipant(state, bruno.id), UserError);
  const jose = state.participants[2];
  removeParticipant(state, jose.id);
  assert.equal(state.participants.length, 2);
});

test('upsertExpense valida valor, pagador e participantes', () => {
  const state = stateWithPeople();
  const [ana] = state.participants;
  assert.throws(() => upsertExpense(state, { amountCents: 0, payerId: ana.id, shares: [] }), UserError);
  assert.throws(
    () => upsertExpense(state, { amountCents: 100, payerId: 'x', shares: [{ participantId: ana.id, cotas: 1 }] }),
    UserError,
  );
  assert.throws(
    () => upsertExpense(state, { amountCents: 100, payerId: ana.id, shares: [{ participantId: ana.id, cotas: 0 }] }),
    /pelo menos uma pessoa/,
  );
  assert.throws(
    () =>
      upsertExpense(state, {
        amountCents: 100,
        payerId: ana.id,
        shares: [{ participantId: 'fantasma', cotas: 1 }],
      }),
    UserError,
  );

  upsertExpense(state, {
    description: '  Pizza   grande ',
    amountCents: 10000,
    payerId: ana.id,
    shares: [{ participantId: ana.id, cotas: 1 }, { participantId: ana.id, cotas: 2 }],
  });
  assert.equal(state.expenses.length, 1);
  assert.equal(state.expenses[0].description, 'Pizza grande');
  assert.equal(state.expenses[0].shares.length, 1);
});

test('edita e remove despesa', () => {
  const state = stateWithPeople();
  const [ana, bruno] = state.participants;
  upsertExpense(state, {
    description: 'Uber',
    amountCents: 2500,
    payerId: ana.id,
    shares: [{ participantId: ana.id, cotas: 1 }, { participantId: bruno.id, cotas: 1 }],
  });
  const id = state.expenses[0].id;
  upsertExpense(state, {
    id,
    description: 'Uber da volta',
    amountCents: 3000,
    payerId: bruno.id,
    shares: [{ participantId: bruno.id, cotas: 2 }],
  });
  assert.equal(state.expenses[0].description, 'Uber da volta');
  assert.equal(state.expenses[0].amountCents, 3000);
  assert.equal(state.expenses[0].payerId, bruno.id);
  removeExpense(state, id);
  assert.equal(state.expenses.length, 0);
  assert.throws(() => removeExpense(state, id), UserError);
});

test('estado criado pelas ações continua válido após sanitize', () => {
  const state = stateWithPeople();
  const [ana, bruno, jose] = state.participants;
  upsertExpense(state, {
    description: 'Churrasco',
    amountCents: 12345,
    payerId: jose.id,
    shares: [
      { participantId: ana.id, cotas: 1 },
      { participantId: bruno.id, cotas: 1.5 },
      { participantId: jose.id, cotas: 4 },
    ],
  });
  setTitle(state, '  Aniversário  ');
  const clean = sanitizeState(state);
  assert.equal(clean.title, 'Aniversário');
  assert.equal(clean.expenses.length, 1);
  assert.equal(clean.expenses[0].shares.length, 3);
  assert.equal(clean.expenses[0].shares[1].cotas, 1.5);
});

import { MAX_CENTS } from './money.js';

export const STATE_VERSION = 1;
export const MAX_PARTICIPANTS = 60;
export const MAX_EXPENSES = 500;
export const MAX_NAME = 40;
export const MAX_DESCRIPTION = 80;

let counter = 0;

/** Gera um id curto e único o suficiente para uso local. */
export function newId(prefix = 'id') {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  counter = (counter + 1) % 1296;
  return `${prefix}_${random}${counter.toString(36)}`;
}

export function createEmptyState() {
  return { version: STATE_VERSION, title: '', participants: [], expenses: [] };
}

/** @param {any} raw */
export function sanitizeState(raw) {
  const state = createEmptyState();
  if (!raw || typeof raw !== 'object') return state;

  if (typeof raw.title === 'string') state.title = raw.title.trim().slice(0, 60);

  const seenIds = new Set();
  const seenNames = new Set();
  const people = Array.isArray(raw.participants) ? raw.participants : [];

  for (const person of people.slice(0, MAX_PARTICIPANTS)) {
    if (!person || typeof person !== 'object') continue;
    const name = String(person.name ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
    if (!name) continue;
    const key = name.toLocaleLowerCase('pt-BR');
    if (seenNames.has(key)) continue;
    let id = typeof person.id === 'string' && person.id ? person.id : newId('p');
    if (seenIds.has(id)) id = newId('p');
    seenIds.add(id);
    seenNames.add(key);
    const defaultCotas = Number(person.defaultCotas);
    state.participants.push({
      id,
      name,
      defaultCotas: Number.isFinite(defaultCotas) && defaultCotas >= 0.5
        ? Math.min(100, Math.round(defaultCotas * 100) / 100)
        : 1,
    });
  }

  const ids = new Set(state.participants.map((person) => person.id));
  const expenses = Array.isArray(raw.expenses) ? raw.expenses : [];

  for (const expense of expenses.slice(0, MAX_EXPENSES)) {
    if (!expense || typeof expense !== 'object') continue;
    const amountCents = Math.round(Number(expense.amountCents));
    if (!Number.isFinite(amountCents) || amountCents <= 0) continue;

    const usedShares = new Set();
    const shares = [];
    for (const share of Array.isArray(expense.shares) ? expense.shares : []) {
      if (!share || !ids.has(share.participantId) || usedShares.has(share.participantId)) continue;
      const cotas = Number(share.cotas);
      if (!Number.isFinite(cotas) || cotas <= 0) continue;
      usedShares.add(share.participantId);
      shares.push({
        participantId: share.participantId,
        cotas: Math.min(100, Math.round(cotas * 100) / 100),
      });
    }
    if (!shares.length) continue;

    const payerId = ids.has(expense.payerId) ? expense.payerId : state.participants[0].id;
    const description = String(expense.description ?? '').trim().slice(0, MAX_DESCRIPTION);

    state.expenses.push({
      id: typeof expense.id === 'string' && expense.id ? expense.id : newId('e'),
      description,
      amountCents: Math.min(amountCents, MAX_CENTS),
      payerId,
      shares,
    });
  }

  return state;
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

/** Dados de exemplo: uma confraternização com uma família de 4 pessoas. */
export function sampleState() {
  const people = [
    { id: 'p_ana', name: 'Ana', defaultCotas: 1 },
    { id: 'p_bruno', name: 'Bruno', defaultCotas: 1 },
    { id: 'p_carla', name: 'Carla', defaultCotas: 1 },
    { id: 'p_jose', name: 'José (família de 4)', defaultCotas: 4 },
    { id: 'p_marina', name: 'Marina', defaultCotas: 1 },
  ];
  return {
    version: STATE_VERSION,
    title: 'Confraternização',
    participants: people,
    expenses: [
      {
        id: 'e_mercado',
        description: 'Mercado',
        amountCents: 32000,
        payerId: 'p_ana',
        shares: people.map((person) => ({ participantId: person.id, cotas: person.defaultCotas })),
      },
      {
        id: 'e_carne',
        description: 'Carne do churrasco',
        amountCents: 18000,
        payerId: 'p_jose',
        shares: people.map((person) => ({ participantId: person.id, cotas: person.defaultCotas })),
      },
      {
        id: 'e_bebidas',
        description: 'Bebidas',
        amountCents: 9600,
        payerId: 'p_bruno',
        shares: [
          { participantId: 'p_ana', cotas: 1 },
          { participantId: 'p_bruno', cotas: 1 },
          { participantId: 'p_carla', cotas: 1 },
          { participantId: 'p_jose', cotas: 2 },
          { participantId: 'p_marina', cotas: 1 },
        ],
      },
      {
        id: 'e_gelo',
        description: 'Gelo e carvão',
        amountCents: 2400,
        payerId: 'p_marina',
        shares: people.map((person) => ({ participantId: person.id, cotas: person.defaultCotas })),
      },
      {
        id: 'e_quiosque',
        description: 'Aluguel do quiosque',
        amountCents: 20000,
        payerId: 'p_carla',
        shares: [
          { participantId: 'p_ana', cotas: 1 },
          { participantId: 'p_bruno', cotas: 1 },
          { participantId: 'p_carla', cotas: 1 },
          { participantId: 'p_marina', cotas: 1 },
        ],
      },
    ],
  };
}

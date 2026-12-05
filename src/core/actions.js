import { MAX_CENTS } from './money.js';
import {
  MAX_DESCRIPTION,
  MAX_EXPENSES,
  MAX_NAME,
  MAX_PARTICIPANTS,
  newId,
} from './state.js';

/** Erro esperado: a mensagem pode ir direto para o usuário. */
export class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

function normalizeName(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function findByName(state, name, ignoreId = null) {
  const key = name.toLocaleLowerCase('pt-BR');
  return state.participants.find(
    (person) => person.id !== ignoreId && person.name.toLocaleLowerCase('pt-BR') === key,
  );
}

export function addParticipant(state, rawName) {
  const name = normalizeName(rawName);
  if (!name) throw new UserError('Digite o nome de quem participa.');
  if (name.length > MAX_NAME) throw new UserError(`Use no máximo ${MAX_NAME} caracteres.`);
  if (state.participants.length >= MAX_PARTICIPANTS) {
    throw new UserError(`O limite é de ${MAX_PARTICIPANTS} pessoas por divisão.`);
  }
  if (findByName(state, name)) throw new UserError(`"${name}" já está na lista.`);
  state.participants.push({ id: newId('p'), name, defaultCotas: 1 });
  return state;
}

export function renameParticipant(state, id, rawName) {
  const person = state.participants.find((item) => item.id === id);
  if (!person) throw new UserError('Essa pessoa não está mais na lista.');
  const name = normalizeName(rawName);
  if (!name) throw new UserError('O nome não pode ficar vazio.');
  if (name.length > MAX_NAME) throw new UserError(`Use no máximo ${MAX_NAME} caracteres.`);
  if (findByName(state, name, id)) throw new UserError(`Já existe "${name}" na lista.`);
  person.name = name;
  return state;
}

export function setDefaultCotas(state, id, cotas) {
  const person = state.participants.find((item) => item.id === id);
  if (!person) throw new UserError('Essa pessoa não está mais na lista.');
  const value = Number(cotas);
  if (!Number.isFinite(value) || value < 0.5 || value > 100) {
    throw new UserError('As cotas padrão ficam entre 0,5 e 100.');
  }
  person.defaultCotas = Math.round(value * 100) / 100;
  return state;
}

/** Despesas que citam uma pessoa (como pagador ou participante). */
export function expensesOfParticipant(state, id) {
  return state.expenses.filter(
    (expense) =>
      expense.payerId === id ||
      (expense.shares || []).some((share) => share.participantId === id),
  );
}

export function removeParticipant(state, id) {
  const person = state.participants.find((item) => item.id === id);
  if (!person) throw new UserError('Essa pessoa não está mais na lista.');
  const used = expensesOfParticipant(state, id);
  if (used.length) {
    throw new UserError(
      `"${person.name}" aparece em ${used.length} ${
        used.length === 1 ? 'despesa' : 'despesas'
      }. Edite ou exclua essas despesas antes de remover a pessoa.`,
    );
  }
  state.participants = state.participants.filter((item) => item.id !== id);
  return state;
}

export function setTitle(state, rawTitle) {
  state.title = String(rawTitle ?? '').trim().slice(0, 60);
  return state;
}

/**
 * Cria ou atualiza uma despesa.
 * @param {object} state
 * @param {{id?: string, description?: string, amountCents: number, payerId: string, shares: Array<{participantId: string, cotas: number}>}} draft
 */
export function upsertExpense(state, draft) {
  const amountCents = Math.round(Number(draft.amountCents));
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    throw new UserError('Informe um valor maior que zero.');
  }
  if (amountCents > MAX_CENTS) {
    throw new UserError('Esse valor é grande demais para uma despesa.');
  }
  const payer = state.participants.find((person) => person.id === draft.payerId);
  if (!payer) throw new UserError('Escolha quem pagou a despesa.');

  const seen = new Set();
  const shares = [];
  for (const share of Array.isArray(draft.shares) ? draft.shares : []) {
    const cotas = Number(share.cotas);
    if (!Number.isFinite(cotas) || cotas <= 0) continue;
    if (!state.participants.some((person) => person.id === share.participantId)) continue;
    if (seen.has(share.participantId)) continue;
    seen.add(share.participantId);
    shares.push({
      participantId: share.participantId,
      cotas: Math.min(100, Math.round(cotas * 100) / 100),
    });
  }
  if (!shares.length) {
    throw new UserError('Escolha pelo menos uma pessoa que participou da despesa.');
  }

  const description = normalizeName(draft.description).slice(0, MAX_DESCRIPTION);

  if (draft.id) {
    const expense = state.expenses.find((item) => item.id === draft.id);
    if (!expense) throw new UserError('Essa despesa não existe mais.');
    Object.assign(expense, { description, amountCents, payerId: payer.id, shares });
    return state;
  }

  if (state.expenses.length >= MAX_EXPENSES) {
    throw new UserError(`O limite é de ${MAX_EXPENSES} despesas por divisão.`);
  }
  state.expenses.push({
    id: newId('e'),
    description,
    amountCents,
    payerId: payer.id,
    shares,
  });
  return state;
}

export function removeExpense(state, id) {
  const before = state.expenses.length;
  state.expenses = state.expenses.filter((expense) => expense.id !== id);
  if (state.expenses.length === before) throw new UserError('Essa despesa não existe mais.');
  return state;
}

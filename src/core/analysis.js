import { allocateCents } from './money.js';
import { settleBalances } from './settle.js';

/**
 * Calcula tudo o que as telas mostram a partir do estado salvo:
 * totais, cotas, valores por pessoa, saldos e transferências do acerto.
 *
 * O modelo é o mesmo da planilha de referência:
 *   valor da despesa / total de cotas = valor da cota
 *   consumo de cada pessoa = cotas da pessoa x valor da cota
 *   saldo = o que a pessoa pagou - o que ela consumiu
 *
 * @param {{participants: Array, expenses: Array}} state
 */
export function analyze(state) {
  const participants = (state?.participants || []).map((person, index) => ({
    id: person.id,
    name: person.name,
    defaultCotas: person.defaultCotas ?? 1,
    index,
    paidCents: 0,
    shareCents: 0,
    cotas: 0,
    balanceCents: 0,
    paidExpenses: [],
    shares: [],
  }));
  const byId = new Map(participants.map((person) => [person.id, person]));

  const expenses = [];
  let totalCents = 0;
  let unassignedCents = 0;

  for (const expense of state?.expenses || []) {
    const amountCents = Math.max(0, Math.round(Number(expense.amountCents) || 0));
    const shares = (expense.shares || [])
      .map((share) => ({
        participantId: share.participantId,
        cotas: Number(share.cotas),
      }))
      .filter(
        (share) =>
          byId.has(share.participantId) &&
          Number.isFinite(share.cotas) &&
          share.cotas > 0,
      );

    if (!shares.length || amountCents <= 0) {
      unassignedCents += amountCents;
      continue;
    }

    const totalCotas = shares.reduce((sum, share) => sum + share.cotas, 0);
    const allocations = allocateCents(
      amountCents,
      shares.map((share) => ({ id: share.participantId, weight: share.cotas })),
    );

    const rows = allocations.map((allocation, index) => {
      const person = byId.get(allocation.id);
      const cotas = shares[index].cotas;
      const ideal = (amountCents * cotas) / totalCotas;
      return {
        participantId: allocation.id,
        name: person.name,
        cotas,
        cents: allocation.cents,
        idealCents: ideal,
        unitCents: amountCents / totalCotas,
        adjusted: Math.abs(allocation.cents - ideal) > 0.005,
      };
    });

    const payer = byId.get(expense.payerId) || null;
    const item = {
      id: expense.id,
      description: (expense.description || '').trim(),
      amountCents,
      payerId: payer ? payer.id : null,
      payerName: payer ? payer.name : '—',
      totalCotas,
      unitCents: amountCents / totalCotas,
      rows,
      adjusted: rows.some((row) => row.adjusted),
    };
    expenses.push(item);
    totalCents += amountCents;

    for (const row of rows) {
      const person = byId.get(row.participantId);
      person.shareCents += row.cents;
      person.cotas += row.cotas;
      person.shares.push({
        expenseId: item.id,
        description: item.description,
        amountCents,
        totalCotas,
        unitCents: item.unitCents,
        cotas: row.cotas,
        cents: row.cents,
        adjusted: row.adjusted,
      });
    }

    if (payer) {
      payer.paidCents += amountCents;
      payer.paidExpenses.push({
        id: item.id,
        description: item.description,
        cents: amountCents,
        cotas: payer.shares.find((share) => share.expenseId === item.id)?.cotas ?? 0,
      });
    }
  }

  for (const person of participants) {
    person.balanceCents = person.paidCents - person.shareCents;
    person.settled = person.balanceCents === 0;
    person.receives = person.balanceCents > 0;
    person.pays = person.balanceCents < 0;
  }

  const transfers = settleBalances(
    participants.map((person) => ({
      id: person.id,
      name: person.name,
      balanceCents: person.balanceCents,
    })),
  );

  const totals = {
    totalCents,
    expenseCount: expenses.length,
    participantCount: participants.length,
    cotas: participants.reduce((sum, person) => sum + person.cotas, 0),
    paidCents: participants.reduce((sum, person) => sum + person.paidCents, 0),
    shareCents: participants.reduce((sum, person) => sum + person.shareCents, 0),
    transferCount: transfers.length,
    transfersCents: transfers.reduce((sum, transfer) => sum + transfer.cents, 0),
    receivesCents: participants
      .filter((person) => person.balanceCents > 0)
      .reduce((sum, person) => sum + person.balanceCents, 0),
    paysCents: participants
      .filter((person) => person.balanceCents < 0)
      .reduce((sum, person) => sum + Math.abs(person.balanceCents), 0),
    unassignedCents,
    adjustedCount: expenses.filter((expense) => expense.adjusted).length,
  };

  const creditors = participants
    .filter((person) => person.balanceCents > 0)
    .sort((a, b) => b.balanceCents - a.balanceCents);
  const debtors = participants
    .filter((person) => person.balanceCents < 0)
    .sort((a, b) => a.balanceCents - b.balanceCents);

  return {
    participants,
    byId,
    expenses,
    totals,
    transfers,
    creditors,
    debtors,
    empty: !expenses.length && !participants.length,
  };
}

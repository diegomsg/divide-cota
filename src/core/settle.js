/**
 * Acerto de contas: transforma saldos em um conjunto mínimo de transferências.
 *
 * Regras:
 * - quem tem saldo negativo paga, quem tem saldo positivo recebe;
 * - ninguém aparece nos dois lados (nada de ida e volta);
 * - o número de transferências é no máximo (devedores + credores - 1);
 * - valores idênticos são cancelados primeiro, o que costuma reduzir bastante
 *   o número de transferências em grupos pequenos.
 */

/**
 * @param {Array<{id: string, name?: string, balanceCents: number}>} balances
 *        saldo positivo = tem a receber; negativo = tem a pagar
 * @returns {Array<{fromId: string, fromName: string, toId: string, toName: string, cents: number}>}
 */
export function settleBalances(balances) {
  const debtors = [];
  const creditors = [];

  for (const item of balances || []) {
    const cents = Math.round(Number(item.balanceCents) || 0);
    const base = { id: item.id, name: item.name || '—' };
    if (cents < 0) debtors.push({ ...base, cents: -cents });
    else if (cents > 0) creditors.push({ ...base, cents });
  }

  const bySize = (a, b) =>
    b.cents - a.cents || String(a.name).localeCompare(String(b.name), 'pt-BR');
  debtors.sort(bySize);
  creditors.sort(bySize);

  /** @type {Array<{fromId: string, fromName: string, toId: string, toName: string, cents: number}>} */
  const transfers = [];

  const pay = (debtor, creditor, cents) => {
    const value = Math.min(cents, debtor.cents, creditor.cents);
    if (value <= 0) return;
    transfers.push({
      fromId: debtor.id,
      fromName: debtor.name,
      toId: creditor.id,
      toName: creditor.name,
      cents: value,
    });
    debtor.cents -= value;
    creditor.cents -= value;
  };

  // 1) Casamentos exatos (A deve exatamente o que B tem a receber).
  for (const debtor of debtors) {
    if (debtor.cents <= 0) continue;
    const match = creditors.find(
      (creditor) => creditor.cents > 0 && creditor.cents === debtor.cents,
    );
    if (match) pay(debtor, match, debtor.cents);
  }

  // 2) Guloso: maior devedor paga o maior credor até zerar um dos dois.
  let creditorIndex = 0;
  for (const debtor of debtors) {
    while (debtor.cents > 0 && creditorIndex < creditors.length) {
      const creditor = creditors[creditorIndex];
      if (creditor.cents <= 0) {
        creditorIndex += 1;
        continue;
      }
      pay(debtor, creditor, Math.min(debtor.cents, creditor.cents));
    }
  }

  return transfers.sort(
    (a, b) =>
      b.cents - a.cents ||
      a.fromName.localeCompare(b.fromName, 'pt-BR') ||
      a.toName.localeCompare(b.toName, 'pt-BR'),
  );
}

/**
 * Confere se o acerto reproduz exatamente os saldos de origem.
 * Usado nos testes e na memória de cálculo.
 * @param {Array<{id: string, balanceCents: number}>} balances
 * @param {Array<{fromId: string, toId: string, cents: number}>} transfers
 */
export function verifySettlement(balances, transfers) {
  const net = new Map((balances || []).map((b) => [b.id, Math.round(b.balanceCents || 0)]));
  for (const transfer of transfers || []) {
    net.set(transfer.fromId, (net.get(transfer.fromId) || 0) + transfer.cents);
    net.set(transfer.toId, (net.get(transfer.toId) || 0) - transfer.cents);
  }
  return [...net.values()].every((value) => value === 0);
}

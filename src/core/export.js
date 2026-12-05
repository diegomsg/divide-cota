import { formatCents, formatCotas } from './money.js';

const APP_NAME = 'Divide Cota';
const REPO_URL = 'https://github.com/diegomsg/divide-cota';

function cotasLabel(cotas) {
  return `${formatCotas(cotas)} ${cotas === 1 ? 'cota' : 'cotas'}`;
}

function titleOf(state) {
  const title = (state?.title || '').trim();
  return title || 'Divisão de contas';
}

function transferLine(transfer, index) {
  return `${index + 1}. ${transfer.fromName} ➡️ ${transfer.toName}: ${formatCents(transfer.cents)}`;
}

function balanceEmoji(person) {
  if (person.balanceCents > 0) return '🟢';
  if (person.balanceCents < 0) return '🔴';
  return '⚪';
}

function balancePhrase(person) {
  if (person.balanceCents > 0) return `recebe ${formatCents(person.balanceCents)}`;
  if (person.balanceCents < 0) return `paga ${formatCents(-person.balanceCents)}`;
  return 'está quitado(a)';
}

/**
 * Mensagem pronta para colar no WhatsApp, com emojis e negrito.
 * @param {ReturnType<import('./analysis.js').analyze>} analysis
 * @param {object} state
 * @param {{detailed?: boolean}} [options]
 */
export function buildWhatsAppText(analysis, state, options = {}) {
  const { totals, transfers, participants } = analysis;
  const lines = [];

  lines.push(`🧾 *${titleOf(state)}*`);
  lines.push(`💵 Total: *${formatCents(totals.totalCents)}*`);
  lines.push(
    `👥 ${totals.participantCount} ${totals.participantCount === 1 ? 'pessoa' : 'pessoas'} · ` +
      `${totals.expenseCount} ${totals.expenseCount === 1 ? 'despesa' : 'despesas'}`,
  );
  lines.push('');

  if (transfers.length) {
    lines.push(
      `✅ *Acerto de contas* — ${transfers.length} ${
        transfers.length === 1 ? 'transferência' : 'transferências'
      } e pronto`,
    );
    transfers.forEach((transfer, index) => {
      lines.push(`${index + 1}. *${transfer.fromName}* ➡️ *${transfer.toName}* — *${formatCents(transfer.cents)}*`);
    });
  } else if (totals.expenseCount > 0) {
    lines.push('✅ *Tudo certo!* Ninguém precisa transferir nada.');
  } else {
    lines.push('ℹ️ Nenhuma despesa lançada ainda.');
  }

  if (participants.length) {
    lines.push('');
    lines.push('⚖️ *Saldos*');
    for (const person of participants) {
      lines.push(`${balanceEmoji(person)} *${person.name}* ${balancePhrase(person)}`);
    }
  }

  if (options.detailed && analysis.expenses.length) {
    lines.push('');
    lines.push('📋 *Despesas*');
    for (const expense of analysis.expenses) {
      lines.push(
        `• ${expense.description || 'Despesa'} — *${formatCents(expense.amountCents)}* (pagou ${expense.payerName})`,
      );
      lines.push(
        `   ${cotasLabel(expense.totalCotas)} de ${formatCents(Math.round(expense.unitCents))}`,
      );
    }
  }

  lines.push('');
  lines.push(`_Calculado no ${APP_NAME}_`);
  return lines.join('\n');
}

function padRight(text, width) {
  const value = String(text);
  return value.length >= width ? value : value + ' '.repeat(width - value.length);
}

function padLeft(text, width) {
  const value = String(text);
  return value.length >= width ? value : ' '.repeat(width - value.length) + value;
}

/**
 * Texto puro (.txt) com resumo, acerto, saldos, despesas e memória de cálculo.
 * @param {ReturnType<import('./analysis.js').analyze>} analysis
 * @param {object} state
 */
export function buildPlainText(analysis, state) {
  const { totals, transfers, participants, expenses } = analysis;
  const line = '='.repeat(52);
  const lines = [];

  lines.push(line);
  lines.push(titleOf(state).toUpperCase());
  lines.push(line);
  lines.push('');
  lines.push(`Total das despesas : ${formatCents(totals.totalCents)}`);
  lines.push(`Pessoas            : ${totals.participantCount}`);
  lines.push(`Despesas           : ${totals.expenseCount}`);
  lines.push(`Cotas              : ${formatCotas(totals.cotas)}`);
  lines.push('');

  lines.push('ACERTO DE CONTAS');
  lines.push('-'.repeat(52));
  if (!transfers.length) {
    lines.push(totals.expenseCount ? 'Ninguém precisa transferir nada.' : 'Nenhuma despesa lançada.');
  } else {
    transfers.forEach((transfer, index) => {
      lines.push(
        `${String(index + 1).padStart(2)}. ${transfer.fromName} -> ${transfer.toName}: ${formatCents(
          transfer.cents,
        )}`,
      );
    });
    lines.push('');
    lines.push(`${transfers.length} transferência(s). Nenhuma transação em círculo.`);
  }
  lines.push('');

  if (participants.length) {
    lines.push('SALDOS POR PESSOA');
    lines.push('-'.repeat(52));
    const nameWidth = Math.min(
      26,
      Math.max(8, ...participants.map((person) => person.name.length)),
    );
    lines.push(
      `${padRight('Pessoa', nameWidth)} ${padLeft('Pagou', 12)} ${padLeft('Consumiu', 12)} ${padLeft('Saldo', 12)}`,
    );
    for (const person of participants) {
      const saldo =
        person.balanceCents === 0
          ? 'quitado'
          : `${person.balanceCents > 0 ? '+' : '-'}${formatCents(Math.abs(person.balanceCents))}`;
      lines.push(
        `${padRight(person.name, nameWidth)} ${padLeft(formatCents(person.paidCents), 12)} ${padLeft(
          formatCents(person.shareCents),
          12,
        )} ${padLeft(saldo, 12)}`,
      );
    }
    lines.push('');
  }

  if (expenses.length) {
    lines.push('DESPESAS');
    lines.push('-'.repeat(52));
    for (const expense of expenses) {
      lines.push(
        `${expense.description || 'Despesa'}: ${formatCents(expense.amountCents)} (pagou ${
          expense.payerName
        })`,
      );
      lines.push(
        `  ${cotasLabel(expense.totalCotas)} de ${formatCents(Math.round(expense.unitCents))}`,
      );
      for (const row of expense.rows) {
        lines.push(`  - ${row.name}: ${cotasLabel(row.cotas)} = ${formatCents(row.cents)}`);
      }
    }
    lines.push('');
  }

  if (participants.length) {
    lines.push('MEMÓRIA DE CÁLCULO');
    lines.push('-'.repeat(52));
    for (const person of participants) {
      lines.push('');
      lines.push(person.name);
      if (!person.shares.length) {
        lines.push('  Não participou de nenhuma despesa.');
      } else {
        for (const share of person.shares) {
          lines.push(
            `  ${share.description || 'Despesa'}: ${formatCents(share.amountCents)} / ${cotasLabel(
              share.totalCotas,
            )} = ${formatCents(Math.round(share.unitCents))} por cota`,
          );
          lines.push(
            `    ${cotasLabel(share.cotas)} x ${formatCents(Math.round(share.unitCents))} = ${formatCents(
              share.cents,
            )}${share.adjusted ? ' (centavos ajustados)' : ''}`,
          );
        }
      }
      lines.push(`  Consumiu: ${formatCents(person.shareCents)}`);
      lines.push(`  Pagou: ${formatCents(person.paidCents)}`);
      lines.push(
        `  Saldo: ${
          person.balanceCents === 0
            ? 'quitado'
            : `${person.balanceCents > 0 ? '+' : '-'}${formatCents(Math.abs(person.balanceCents))} (${
                person.balanceCents > 0 ? 'a receber' : 'a pagar'
              })`
        }`,
      );
    }
    lines.push('');
  }

  lines.push('-'.repeat(52));
  lines.push(
    'Como ler: saldo positivo = tem a receber; saldo negativo = tem a pagar.',
  );
  lines.push(`Gerado pelo ${APP_NAME} (MIT) — ${REPO_URL}`);
  lines.push('');
  return lines.join('\n');
}

/** Backup completo em JSON, para guardar ou levar para outro aparelho. */
export function buildJsonBackup(state) {
  return JSON.stringify(
    {
      app: 'divide-cota',
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

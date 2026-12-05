import { removeExpense } from '../core/actions.js';
import { formatCents, formatCotas } from '../core/money.js';
import { cloneState } from '../core/state.js';
import { h, plural } from './dom.js';
import { confirmDialog } from './feedback.js';

/**
 * Detalhe das despesas: cada lançamento, quem pagou, cotas e valores.
 * @param {any} ctx
 */
export function renderDetalhe(ctx) {
  const { analysis } = ctx;
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Despesas'),
        h(
          'p',
          { class: 'view__subtitle' },
          `${analysis.expenses.length} ${plural(
            analysis.expenses.length,
            'lançamento',
            'lançamentos',
          )} · ${formatCents(analysis.totals.totalCents)} no total`,
        ),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--primary',
          'data-action': 'new-expense',
          onclick: () => ctx.openExpense(),
        },
        'Nova despesa',
      ),
    ),
  );

  if (!analysis.expenses.length) {
    root.append(
      h(
        'section',
        { class: 'card' },
        h(
          'p',
          { class: 'empty' },
          h('span', { class: 'empty__emoji', 'aria-hidden': 'true' }, '🧾'),
          'Nenhuma despesa lançada ainda.',
        ),
        h(
          'div',
          { class: 'btn-row' },
          h(
            'button',
            { type: 'button', class: 'btn btn--primary', onclick: () => ctx.openExpense() },
            'Lançar despesa',
          ),
          h('a', { class: 'btn btn--secondary', href: '#/ajuda' }, 'Ver exemplo'),
        ),
      ),
    );
    return root;
  }

  const stack = h('div', { class: 'stack' });

  for (const expense of analysis.expenses) {
    const shares = h('ul', { class: 'share-list' });
    for (const row of expense.rows) {
      shares.append(
        h(
          'li',
          { class: 'share' },
          h('span', { class: 'share__name' }, row.name),
          h(
            'span',
            { class: 'share__value' },
            `${formatCotas(row.cotas)} ${plural(row.cotas, 'cota', 'cotas')} · ${formatCents(
              row.cents,
            )}`,
          ),
        ),
      );
    }

    const details = h(
      'details',
      { class: 'expense' },
      h(
        'summary',
        null,
        h(
          'span',
          { class: 'expense__title' },
          expense.description || 'Despesa sem nome',
        ),
        h(
          'span',
          { class: 'expense__meta' },
          `${expense.payerName} pagou · ${formatCotas(expense.totalCotas)} ${plural(
            expense.totalCotas,
            'cota',
            'cotas',
          )}`,
        ),
        h('span', { class: 'expense__amount' }, formatCents(expense.amountCents)),
      ),
      h(
        'div',
        { class: 'expense__body' },
        shares,
        h(
          'p',
          { class: 'expense__formula' },
          `${formatCents(expense.amountCents)} ÷ ${formatCotas(expense.totalCotas)} ${plural(
            expense.totalCotas,
            'cota',
            'cotas',
          )} = ${formatCents(Math.round(expense.unitCents))} por cota`,
          expense.adjusted
            ? ' · centavos ajustados para a soma fechar'
            : '',
        ),
        h(
          'div',
          { class: 'expense__actions' },
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn--ghost btn--small',
              onclick: () => ctx.openExpense(expense.id),
            },
            'Editar',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn--danger btn--small',
              onclick: () => deleteExpense(ctx, expense),
            },
            'Excluir',
          ),
        ),
      ),
    );

    stack.append(details);
  }

  root.append(h('section', { class: 'card' }, stack));

  root.append(
    h(
      'p',
      { class: 'small muted', style: { textAlign: 'center' } },
      'Toque em uma despesa para ver as cotas de cada pessoa. ',
      h('a', { class: 'link', href: '#/memoria' }, 'Ver memória de cálculo'),
    ),
  );

  return root;
}

async function deleteExpense(ctx, expense) {
  const ok = await confirmDialog({
    title: 'Excluir despesa?',
    message: `"${expense.description || 'Despesa'}" de ${formatCents(
      expense.amountCents,
    )} será removida do rateio.`,
    confirmLabel: 'Excluir',
    danger: true,
  });
  if (!ok) return;

  const snapshot = cloneState(ctx.store.get());
  try {
    ctx.store.update((draft) => removeExpense(draft, expense.id));
    ctx.toast('Despesa excluída.', {
      actionLabel: 'Desfazer',
      onAction: () => ctx.store.replace(snapshot),
    });
  } catch (error) {
    ctx.toast(error?.message || 'Não foi possível excluir.', { kind: 'error' });
  }
}

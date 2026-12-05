import { formatCents, formatCotas } from '../core/money.js';
import { h, initials, plural } from './dom.js';

/**
 * Pagadores: quem colocou dinheiro na conta e quanto cada um adiantou.
 * @param {any} ctx
 */
export function renderPagadores(ctx) {
  const { analysis } = ctx;
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Pagadores'),
        h(
          'p',
          { class: 'view__subtitle' },
          'Quem pagou cada despesa e quanto já saiu do bolso de cada pessoa.',
        ),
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
          h('span', { class: 'empty__emoji', 'aria-hidden': 'true' }, '💳'),
          'Nenhuma despesa lançada. Quando você lançar, os pagadores aparecem aqui.',
        ),
        h(
          'div',
          { class: 'btn-row' },
          h(
            'button',
            { type: 'button', class: 'btn btn--primary', onclick: () => ctx.openExpense() },
            'Nova despesa',
          ),
        ),
      ),
    );
    return root;
  }

  const total = analysis.totals.totalCents;
  const payers = [...analysis.participants].sort((a, b) => b.paidCents - a.paidCents);
  const list = h('div', { class: 'list' });

  for (const person of payers) {
    const percent = total ? Math.round((person.paidCents / total) * 100) : 0;
    const paidCount = person.paidExpenses.length;

    list.append(
      h(
        'article',
        { class: 'balance' },
        h(
          'div',
          { class: 'balance__head' },
          h(
            'span',
            {
              class: `avatar ${person.paidCents ? 'avatar--accent' : ''}`,
              'aria-hidden': 'true',
            },
            initials(person.name),
          ),
          h(
            'div',
            { class: 'balance__main' },
            h('div', { class: 'balance__name' }, person.name),
            h(
              'div',
              { class: 'balance__meta' },
              person.paidCents
                ? `${paidCount} ${plural(paidCount, 'despesa paga', 'despesas pagas')} · ${percent}% do total`
                : 'não pagou nenhuma despesa',
            ),
          ),
          h('span', { class: 'row__value' }, formatCents(person.paidCents)),
        ),
        h(
          'div',
          { class: 'bar bar--simple', role: 'presentation' },
          person.paidCents
            ? h('span', {
                class: 'bar__fill bar__fill--paid',
                style: { width: `${Math.max(2, percent)}%` },
              })
            : null,
        ),
      ),
    );
  }

  root.append(
    h(
      'section',
      { class: 'card' },
      h('div', { class: 'card__head' }, h('h2', null, 'Quem pagou'), h('span', { class: 'pill' }, formatCents(total))),
      list,
    ),
  );

  // Despesas agrupadas por pagador.
  const groups = new Map();
  for (const expense of analysis.expenses) {
    const key = expense.payerId || 'sem-pagador';
    if (!groups.has(key)) {
      groups.set(key, { name: expense.payerName, expenses: [] });
    }
    groups.get(key).expenses.push(expense);
  }

  const stack = h('div', { class: 'stack' });

  for (const group of groups.values()) {
    const groupTotal = group.expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
    const details = h(
      'details',
      { class: 'expense' },
      h(
        'summary',
        null,
        h('span', { class: 'expense__title' }, group.name),
        h(
          'span',
          { class: 'expense__meta' },
          `${group.expenses.length} ${plural(group.expenses.length, 'despesa', 'despesas')}`,
        ),
        h('span', { class: 'expense__amount' }, formatCents(groupTotal)),
      ),
      h(
        'div',
        { class: 'expense__body' },
        h(
          'ul',
          { class: 'share-list' },
          group.expenses.map((expense) =>
            h(
              'li',
              { class: 'share' },
              h('span', { class: 'share__name' }, expense.description || 'Despesa sem nome'),
              h(
                'span',
                { class: 'share__value' },
                `${formatCents(expense.amountCents)} · ${formatCotas(expense.totalCotas)} ${plural(
                  expense.totalCotas,
                  'cota',
                  'cotas',
                )}`,
              ),
            ),
          ),
        ),
      ),
    );
    stack.append(details);
  }

  root.append(
    h(
      'section',
      { class: 'card' },
      h('h2', null, 'Despesas por pagador'),
      h('p', { class: 'card__hint' }, 'Toque em um nome para ver o que essa pessoa pagou.'),
      h('div', { class: 'mt-12' }, stack),
    ),
  );

  root.append(
    h(
      'p',
      { class: 'small muted', style: { textAlign: 'center' } },
      'Cada despesa tem um pagador. Se duas pessoas racharam o pagamento, ',
      h('a', { class: 'link', href: '#/detalhe' }, 'lance duas despesas'),
      '.',
    ),
  );

  return root;
}

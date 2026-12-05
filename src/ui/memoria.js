import { formatCents, formatCotas } from '../core/money.js';
import { h, initials, plural } from './dom.js';

/**
 * Memória de cálculo: de onde vem o valor de cada pessoa, passo a passo.
 * @param {any} ctx
 */
export function renderMemoria(ctx) {
  const { analysis } = ctx;
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Memória de cálculo'),
        h(
          'p',
          { class: 'view__subtitle' },
          'Cada conta aberta, do valor da despesa até o saldo final.',
        ),
      ),
    ),
  );

  root.append(
    h(
      'section',
      { class: 'card' },
      h('h2', null, 'Como a conta é feita'),
      h(
        'ol',
        { class: 'steps' },
        h(
          'li',
          null,
          h('strong', null, 'Valor da cota: '),
          'o valor da despesa é dividido pelo total de cotas. R$ 320,00 ÷ 8 cotas = R$ 40,00 por cota.',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Consumo de cada pessoa: '),
          'as cotas da pessoa vezes o valor da cota. 4 cotas × R$ 40,00 = R$ 160,00.',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Saldo: '),
          'o que a pessoa pagou menos o que consumiu. Positivo = recebe; negativo = paga.',
        ),
      ),
      h(
        'p',
        { class: 'card__hint' },
        'Uma cota é uma parte igual. Quem tem 4 cotas consome 4 vezes mais — é assim que uma família de 4 pessoas entra na divisão.',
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
          h('span', { class: 'empty__emoji', 'aria-hidden': 'true' }, '🧮'),
          'Lance uma despesa para ver a memória de cálculo.',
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

  const stack = h('div', { class: 'stack' });

  for (const person of analysis.participants) {
    const badge = person.balanceCents === 0
      ? h('span', { class: 'badge badge--ok' }, 'quitado')
      : h(
          'span',
          { class: `badge ${person.balanceCents > 0 ? 'badge--receive' : 'badge--pay'}` },
          person.balanceCents > 0 ? 'recebe ' : 'paga ',
          formatCents(Math.abs(person.balanceCents)),
        );

    const body = h('div', { class: 'memo__body' });

    if (!person.shares.length) {
      body.append(
        h(
          'p',
          { class: 'card__hint' },
          'Não participou de nenhuma despesa. Se pagou alguma coisa, ela foi lançada no nome de outra pessoa.',
        ),
      );
    } else {
      for (const share of person.shares) {
        body.append(
          h(
            'div',
            { class: 'memo__line' },
            h('strong', null, share.description || 'Despesa'),
            h(
              'span',
              { class: 'memo__math' },
              `${formatCents(share.amountCents)} ÷ ${formatCotas(share.totalCotas)} ${plural(
                share.totalCotas,
                'cota',
                'cotas',
              )} = ${formatCents(Math.round(share.unitCents))} por cota`,
            ),
            h(
              'span',
              { class: 'memo__math' },
              `${formatCotas(share.cotas)} ${plural(share.cotas, 'cota', 'cotas')} × ${formatCents(
                Math.round(share.unitCents),
              )} = ${formatCents(share.cents)}${
                share.adjusted ? ' (centavos ajustados)' : ''
              }`,
            ),
          ),
        );
      }
    }

    body.append(
      h(
        'div',
        { class: 'memo__total' },
        h('div', null, h('span', null, 'Consumiu'), h('strong', null, formatCents(person.shareCents))),
        h('div', null, h('span', null, 'Pagou'), h('strong', null, formatCents(person.paidCents))),
        h(
          'div',
          null,
          h('span', null, 'Saldo'),
          h(
            'strong',
            null,
            person.balanceCents === 0
              ? 'R$ 0,00 (quitado)'
              : `${person.balanceCents > 0 ? '+' : '-'}${formatCents(
                  Math.abs(person.balanceCents),
                )} ${person.balanceCents > 0 ? '(a receber)' : '(a pagar)'}`,
          ),
        ),
      ),
    );

    const details = h(
      'details',
      { class: 'memo' },
      h(
        'summary',
        null,
        h(
          'span',
          { class: 'memo__name' },
          h('span', { class: 'avatar', 'aria-hidden': 'true', style: { marginRight: '8px' } }, initials(person.name)),
          person.name,
        ),
        badge,
        h(
          'span',
          { class: 'memo__meta' },
          `${formatCotas(person.cotas)} ${plural(person.cotas, 'cota', 'cotas')} · pagou ${formatCents(
            person.paidCents,
          )}`,
        ),
      ),
      body,
    );

    stack.append(details);
  }

  root.append(h('section', { class: 'card' }, h('h2', null, 'Pessoa por pessoa'), stack));

  root.append(conferenceCard(ctx));

  return root;
}

function conferenceCard(ctx) {
  const { analysis } = ctx;
  const rows = [
    ['Total das despesas', formatCents(analysis.totals.totalCents)],
    ['Total de cotas', formatCotas(analysis.totals.cotas)],
    ['Soma do consumo de todos', formatCents(analysis.totals.shareCents)],
    ['Soma do que todos pagaram', formatCents(analysis.totals.paidCents)],
    [
      'Soma dos saldos',
      formatCents(analysis.participants.reduce((total, person) => total + person.balanceCents, 0)),
    ],
    [
      'Acerto',
      `${analysis.transfers.length} ${plural(
        analysis.transfers.length,
        'transferência',
        'transferências',
      )} · ${formatCents(analysis.totals.transfersCents)}`,
    ],
  ];

  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Conferência da divisão'),
    h(
      'div',
      { class: 'memo__total', style: { background: 'transparent', padding: '6px 0', gap: '6px' } },
      rows.map(([label, value]) =>
        h('div', null, h('span', { class: 'muted' }, label), h('strong', null, value)),
      ),
    ),
    analysis.totals.adjustedCount
      ? h(
          'p',
          { class: 'note mt-12' },
          `Em ${analysis.totals.adjustedCount} ${plural(
            analysis.totals.adjustedCount,
            'despesa',
            'despesas',
          )} a divisão não fecha em centavos exatos. Os centavos que sobram foram distribuídos para que a soma bata com o valor pago — por isso algumas cotas aparecem com 1 centavo de diferença.`,
        )
      : h(
          'p',
          { class: 'note note--info mt-12' },
          'Todas as divisões fecham em centavos exatos. Nenhum centavo foi criado ou perdido.',
        ),
    h(
      'p',
      { class: 'card__hint' },
      'Quem pagou a despesa entra com o valor cheio; quem consumiu entra com as cotas. O saldo é a diferença.',
    ),
  );
}

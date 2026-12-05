import {
  addParticipant,
  expensesOfParticipant,
  removeParticipant,
  renameParticipant,
  setDefaultCotas,
} from '../core/actions.js';
import { formatCents, formatCotas } from '../core/money.js';
import { h, initials, plural } from './dom.js';
import { confirmDialog, promptDialog } from './feedback.js';

/**
 * Pessoas: quem participa da divisão e quantas cotas cada uma vale por padrão.
 * @param {any} ctx
 */
export function renderPessoas(ctx) {
  const { analysis, state } = ctx;
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Pessoas'),
        h(
          'p',
          { class: 'view__subtitle' },
          'Quem divide a conta. As cotas padrão entram automaticamente nas próximas despesas.',
        ),
      ),
    ),
  );

  const input = h('input', {
    class: 'input',
    id: 'new-person',
    type: 'text',
    maxlength: 40,
    autocomplete: 'off',
    autocapitalize: 'words',
    placeholder: 'Nome da pessoa',
    'aria-label': 'Nome da pessoa',
  });

  const form = h(
    'form',
    {
      class: 'card',
      onsubmit: (event) => {
        event.preventDefault();
        const name = input.value;
        try {
          ctx.store.update((draft) => addParticipant(draft, name));
          input.value = '';
          ctx.toast('Pessoa adicionada.');
          ctx.focus('#new-person');
        } catch (error) {
          ctx.toast(error?.message || 'Não foi possível adicionar.', { kind: 'error' });
          input.focus();
        }
      },
    },
    h('h2', null, 'Adicionar pessoa'),
    h(
      'div',
      { class: 'inline-form mt-12' },
      input,
      h('button', { type: 'submit', class: 'btn btn--primary' }, 'Adicionar'),
    ),
    h(
      'p',
      { class: 'card__hint' },
      'Quem representa uma família pode valer mais de uma cota (ex.: 4). Assim o consumo dessa pessoa é 4 vezes maior.',
    ),
  );

  root.append(form);

  if (!state.participants.length) {
    root.append(
      h(
        'section',
        { class: 'card' },
        h(
          'p',
          { class: 'empty' },
          h('span', { class: 'empty__emoji', 'aria-hidden': 'true' }, '👥'),
          'Ninguém na lista ainda. Adicione acima quem participa da divisão.',
        ),
        h(
          'div',
          { class: 'btn-row' },
          h(
            'button',
            { type: 'button', class: 'btn btn--secondary', onclick: () => ctx.loadSample() },
            'Ver exemplo pronto',
          ),
          h('a', { class: 'btn btn--ghost', href: '#/ajuda' }, 'Como usar'),
        ),
      ),
    );
    return root;
  }

  const list = h('div', { class: 'stack' });

  for (const person of analysis.participants) {
    const paidCount = person.paidExpenses.length;
    const usedCount = expensesOfParticipant(state, person.id).length;

    const minus = h(
      'button',
      {
        type: 'button',
        'aria-label': `Diminuir cotas padrão de ${person.name}`,
        onclick: () => changeCotas(ctx, person, -1),
      },
      '−',
    );
    const plus = h(
      'button',
      {
        type: 'button',
        'aria-label': `Aumentar cotas padrão de ${person.name}`,
        onclick: () => changeCotas(ctx, person, 1),
      },
      '+',
    );

    const card = h(
      'article',
      { class: 'memo', style: { padding: '12px 14px' } },
      h(
        'div',
        { class: 'balance__head' },
        h('span', { class: 'avatar avatar--accent', 'aria-hidden': 'true' }, initials(person.name)),
        h(
          'div',
          { class: 'balance__main' },
          h('div', { class: 'balance__name' }, person.name),
          h(
            'div',
            { class: 'balance__meta' },
            `${usedCount} ${plural(usedCount, 'despesa', 'despesas')} · ` +
              `consumiu ${formatCents(person.shareCents)}` +
              (paidCount
                ? ` · pagou ${formatCents(person.paidCents)}`
                : ''),
          ),
        ),
      ),
      h(
        'div',
        { class: 'expense__actions' },
        h(
          'span',
          { class: 'small muted', style: { alignSelf: 'center' } },
          'cotas padrão',
        ),
        h(
          'div',
          { class: 'stepper', role: 'group', 'aria-label': `Cotas padrão de ${person.name}` },
          minus,
          h(
            'span',
            {
              class: 'mono',
              style: {
                minWidth: '44px',
                textAlign: 'center',
                fontWeight: '700',
                fontSize: '0.92rem',
                padding: '7px 0',
              },
              'aria-live': 'polite',
            },
            formatCotas(person.defaultCotas),
          ),
          plus,
        ),
        h('span', { style: { flex: '1 1 0' } }),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--ghost btn--small',
            onclick: () => rename(ctx, person),
          },
          'Renomear',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--danger btn--small',
            onclick: () => remove(ctx, person),
          },
          'Remover',
        ),
      ),
    );

    list.append(card);
  }

  root.append(h('section', { class: 'card' }, h('h2', null, 'Na lista'), list));

  root.append(
    h(
      'p',
      { class: 'small muted', style: { textAlign: 'center' } },
      'As cotas padrão valem para novas despesas. Em cada despesa você pode ajustar as cotas individualmente.',
    ),
  );

  return root;
}

function changeCotas(ctx, person, delta) {
  const next = Math.min(20, Math.max(1, Math.round((person.defaultCotas || 1) + delta)));
  try {
    ctx.store.update((draft) => setDefaultCotas(draft, person.id, next));
  } catch (error) {
    ctx.toast(error?.message || 'Não foi possível alterar as cotas.', { kind: 'error' });
  }
}

async function rename(ctx, person) {
  const value = await promptDialog({
    title: 'Renomear pessoa',
    label: 'Novo nome',
    value: person.name,
    maxLength: 40,
    confirmLabel: 'Salvar',
  });
  if (value === null) return;
  try {
    ctx.store.update((draft) => renameParticipant(draft, person.id, value));
    ctx.toast('Nome atualizado.');
  } catch (error) {
    ctx.toast(error?.message || 'Não foi possível renomear.', { kind: 'error' });
  }
}

async function remove(ctx, person) {
  const used = expensesOfParticipant(ctx.store.get(), person.id);
  if (used.length) {
    const ok = await confirmDialog({
      title: 'Não dá para remover ainda',
      message: `${person.name} aparece em ${used.length} ${plural(
        used.length,
        'despesa',
        'despesas',
      )}. Edite ou exclua essas despesas antes de remover a pessoa.`,
      confirmLabel: 'Ver despesas',
      cancelLabel: 'Fechar',
    });
    if (ok) ctx.navigate('detalhe');
    return;
  }

  const ok = await confirmDialog({
    title: 'Remover pessoa?',
    message: `${person.name} sai da lista. Nenhuma despesa será afetada.`,
    confirmLabel: 'Remover',
    danger: true,
  });
  if (!ok) return;

  try {
    ctx.store.update((draft) => removeParticipant(draft, person.id));
    ctx.toast('Pessoa removida.');
  } catch (error) {
    ctx.toast(error?.message || 'Não foi possível remover.', { kind: 'error' });
  }
}

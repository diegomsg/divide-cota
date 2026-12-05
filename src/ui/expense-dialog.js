import {
  centsToInput,
  formatCents,
  formatCotas,
  parseAmountToCents,
  parseCotas,
} from '../core/money.js';
import { removeExpense, upsertExpense } from '../core/actions.js';
import { cloneState } from '../core/state.js';
import { h } from './dom.js';
import { confirmDialog, openModal } from './feedback.js';

/**
 * Diálogo de criação/edição de despesa.
 * Toda a edição acontece em memória; o estado só muda ao salvar.
 *
 * @param {{store: any, toast: Function, navigate: Function, focus: Function}} ctx
 * @param {string|null} expenseId
 */
export function openExpenseDialog(ctx, expenseId = null) {
  const state = ctx.store.get();
  if (!state.participants.length) {
    ctx.toast('Adicione as pessoas antes de lançar uma despesa.', { kind: 'error' });
    ctx.navigate('pessoas', { focus: '#new-person' });
    return;
  }

  const existing = expenseId
    ? state.expenses.find((expense) => expense.id === expenseId) || null
    : null;

  const selected = new Map();
  if (existing) {
    for (const share of existing.shares) selected.set(share.participantId, share.cotas);
  } else {
    for (const person of state.participants) {
      selected.set(person.id, person.defaultCotas ?? 1);
    }
  }

  let payerId = existing ? existing.payerId : state.participants[0].id;

  const errorEl = h('p', { class: 'dialog-error', role: 'alert' });
  const previewEl = h('p', { class: 'preview-line', 'aria-live': 'polite' });
  const pickerEl = h('div', { class: 'person-picker' });

  const amountInput = h('input', {
    type: 'text',
    id: 'expense-amount',
    inputmode: 'decimal',
    autocomplete: 'off',
    placeholder: '0,00',
    value: existing ? centsToInput(existing.amountCents) : '',
    'aria-describedby': 'expense-amount-hint',
  });

  const descriptionInput = h('input', {
    class: 'input',
    type: 'text',
    id: 'expense-description',
    maxlength: 80,
    autocomplete: 'off',
    placeholder: 'Mercado, churrasco, gasolina…',
    value: existing ? existing.description : '',
  });

  const payerSelect = h(
    'select',
    {
      class: 'select',
      id: 'expense-payer',
      onchange: (event) => {
        payerId = event.target.value;
      },
    },
    state.participants.map((person) =>
      h(
        'option',
        { value: person.id, selected: person.id === payerId ? true : null },
        person.name,
      ),
    ),
  );

  const rows = new Map();

  for (const person of state.participants) {
    const checkbox = h('input', {
      type: 'checkbox',
      checked: selected.has(person.id) ? true : null,
      'aria-label': `Incluir ${person.name} nesta despesa`,
      onchange: () => {
        if (checkbox.checked) {
          const current = Number(cotasInput.value.replace(',', '.'));
          const value =
            Number.isFinite(current) && current > 0 ? current : person.defaultCotas || 1;
          selected.set(person.id, value);
          cotasInput.value = formatCotas(value);
        } else {
          selected.delete(person.id);
        }
        syncRow(person.id);
        updatePreview();
      },
    });

    const cotasInput = h('input', {
      type: 'number',
      inputmode: 'decimal',
      min: '0.5',
      max: '100',
      step: '0.5',
      value: formatCotas(selected.get(person.id) ?? person.defaultCotas ?? 1),
      'aria-label': `Cotas de ${person.name}`,
      disabled: selected.has(person.id) ? null : true,
      onchange: () => {
        const parsed = parseCotas(cotasInput.value);
        const value = parsed && parsed >= 0.5 ? parsed : 1;
        selected.set(person.id, value);
        cotasInput.value = formatCotas(value);
        updatePreview();
      },
    });

    const minus = h(
      'button',
      {
        type: 'button',
        'aria-label': `Menos uma cota para ${person.name}`,
        disabled: selected.has(person.id) ? null : true,
        onclick: () => stepCotas(person.id, -0.5),
      },
      '−',
    );

    const plus = h(
      'button',
      {
        type: 'button',
        'aria-label': `Mais uma cota para ${person.name}`,
        disabled: selected.has(person.id) ? null : true,
        onclick: () => stepCotas(person.id, 0.5),
      },
      '+',
    );

    const stepper = h('div', { class: 'stepper' }, minus, cotasInput, plus);

    const row = h(
      'div',
      { class: 'person-pick' },
      h(
        'label',
        { class: 'person-pick__check' },
        checkbox,
        h(
          'span',
          { class: 'person-pick__name' },
          person.name,
          person.defaultCotas && person.defaultCotas !== 1
            ? h('span', { class: 'person-pick__tag' }, `${formatCotas(person.defaultCotas)} cotas por padrão`)
            : null,
        ),
      ),
      stepper,
    );

    rows.set(person.id, { row, checkbox, cotasInput, minus, plus });
    pickerEl.append(row);
  }

  function syncRow(personId) {
    const row = rows.get(personId);
    if (!row) return;
    const active = selected.has(personId);
    row.checkbox.checked = active;
    row.cotasInput.disabled = !active;
    row.minus.disabled = !active;
    row.plus.disabled = !active;
    row.row.classList.toggle('is-off', !active);
  }

  function stepCotas(personId, delta) {
    const row = rows.get(personId);
    if (!row) return;
    const current = selected.get(personId) ?? 1;
    const next = Math.min(100, Math.max(0.5, Math.round((current + delta) * 100) / 100));
    selected.set(personId, next);
    row.cotasInput.value = formatCotas(next);
    row.checkbox.checked = true;
    syncRow(personId);
    updatePreview();
  }

  function totalCotas() {
    let total = 0;
    for (const [personId, cotas] of selected) {
      if (rows.has(personId)) total += cotas;
    }
    return total;
  }

  function updatePreview() {
    const total = totalCotas();
    const value = parseAmountToCents(amountInput.value);
    if (!total) {
      previewEl.textContent = 'Marque pelo menos uma pessoa que participou.';
      return;
    }
    if (!value || value <= 0) {
      previewEl.textContent = `${formatCotas(total)} ${
        total === 1 ? 'cota' : 'cotas'
      } — informe o valor para ver quanto fica cada cota.`;
      return;
    }
    const unit = Math.round(value / total);
    previewEl.textContent = `${formatCotas(total)} ${
      total === 1 ? 'cota' : 'cotas'
    } · ${formatCents(unit)} por cota · total ${formatCents(value)}`;
  }

  amountInput.addEventListener('input', () => {
    errorEl.textContent = '';
    updatePreview();
  });
  amountInput.addEventListener('blur', () => {
    const value = parseAmountToCents(amountInput.value);
    if (value && value > 0) amountInput.value = centsToInput(value);
  });
  function setAll(active) {
    for (const person of state.participants) {
      if (active) {
        if (!selected.has(person.id)) {
          const value = person.defaultCotas && person.defaultCotas > 0 ? person.defaultCotas : 1;
          selected.set(person.id, value);
          const row = rows.get(person.id);
          if (row) row.cotasInput.value = formatCotas(value);
        }
      } else {
        selected.delete(person.id);
      }
      syncRow(person.id);
    }
    updatePreview();
  }

  const deleteButton = existing
    ? h(
        'button',
        {
          type: 'button',
          class: 'btn btn--danger',
          onclick: async () => {
            const ok = await confirmDialog({
              title: 'Excluir despesa?',
              message: `"${existing.description || 'Despesa'}" de ${formatCents(
                existing.amountCents,
              )} será removida do rateio.`,
              confirmLabel: 'Excluir',
              danger: true,
            });
            if (!ok) return;
            const snapshot = cloneState(ctx.store.get());
            ctx.store.update((draft) => removeExpense(draft, existing.id));
            modal.finish();
            ctx.toast('Despesa excluída.', {
              actionLabel: 'Desfazer',
              onAction: () => ctx.store.replace(snapshot),
            });
          },
        },
        'Excluir',
      )
    : null;

  const form = h(
    'form',
    {
      class: 'dialog-card',
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        const value = parseAmountToCents(amountInput.value);
        if (!value || value <= 0) {
          errorEl.textContent = 'Informe o valor da despesa.';
          amountInput.focus();
          return;
        }
        const shares = [...selected.entries()]
          .filter(([personId, cotas]) => rows.has(personId) && cotas > 0)
          .map(([participantId, cotas]) => ({ participantId, cotas }));
        if (!shares.length) {
          errorEl.textContent = 'Marque pelo menos uma pessoa que participou.';
          return;
        }
        try {
          ctx.store.update((draft) =>
            upsertExpense(draft, {
              id: existing ? existing.id : undefined,
              description: descriptionInput.value,
              amountCents: value,
              payerId,
              shares,
            }),
          );
          modal.finish();
          ctx.toast(existing ? 'Despesa atualizada.' : 'Despesa adicionada.');
          ctx.focus('[data-action="new-expense"]');
        } catch (error) {
          errorEl.textContent = error?.message || 'Não foi possível salvar a despesa.';
        }
      },
    },
    h(
      'div',
      { class: 'dialog-head' },
      h('h2', { id: 'expense-title' }, existing ? 'Editar despesa' : 'Nova despesa'),
      h(
        'button',
        {
          type: 'button',
          class: 'icon-btn',
          'aria-label': 'Fechar',
          onclick: () => modal.finish(),
        },
        '✕',
      ),
    ),
    h(
      'div',
      { class: 'dialog-body' },
      h(
        'div',
        { class: 'field' },
        h('label', { class: 'field__label', for: 'expense-description' }, 'O que foi? (opcional)'),
        descriptionInput,
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { class: 'field__label', for: 'expense-amount' }, 'Quanto custou?'),
        h(
          'div',
          { class: 'money-input' },
          h('span', { 'aria-hidden': 'true' }, 'R$'),
          amountInput,
        ),
        h('span', { class: 'field__hint', id: 'expense-amount-hint' }, 'Ex.: 320 ou 320,50'),
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { class: 'field__label', for: 'expense-payer' }, 'Quem pagou?'),
        payerSelect,
      ),
      h(
        'fieldset',
        { class: 'field' },
        h('legend', null, 'Quem participou?'),
        h(
          'span',
          { class: 'field__hint' },
          'Cada pessoa vale 1 cota. Para uma família, aumente as cotas (ex.: 4).',
        ),
        pickerEl,
        h(
          'div',
          { class: 'picker-bulk' },
          h(
            'button',
            { type: 'button', class: 'btn btn--ghost btn--small', onclick: () => setAll(true) },
            'Marcar todas',
          ),
          h(
            'button',
            { type: 'button', class: 'btn btn--ghost btn--small', onclick: () => setAll(false) },
            'Desmarcar todas',
          ),
        ),
      ),
      previewEl,
      errorEl,
      existing
        ? null
        : h(
            'p',
            { class: 'field__hint mt-12' },
            'Uma despesa tem um pagador. Se duas pessoas racharam o pagamento, lance uma despesa para cada.',
          ),
    ),
    h(
      'div',
      { class: 'dialog-footer' },
      deleteButton,
      h(
        'button',
        { type: 'button', class: 'btn btn--secondary', onclick: () => modal.finish() },
        'Cancelar',
      ),
      h('button', { type: 'submit', class: 'btn btn--primary' }, 'Salvar'),
    ),
  );

  const modal = openModal(form, { labelledBy: 'expense-title' });
  updatePreview();
  requestAnimationFrame(() => {
    descriptionInput.focus();
    if (existing) descriptionInput.select();
  });
}

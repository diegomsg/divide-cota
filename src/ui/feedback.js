import { h } from './dom.js';

let hideTimer = null;

/**
 * Aviso curto no rodapé da tela. Aceita uma ação (ex.: "Desfazer").
 * @param {string} message
 * @param {{kind?: 'info'|'error', actionLabel?: string, onAction?: () => void, duration?: number}} [options]
 */
export function toast(message, options = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return () => {};

  if (hideTimer) clearTimeout(hideTimer);
  while (root.firstChild) root.removeChild(root.firstChild);

  const el = h(
    'div',
    { class: `toast${options.kind === 'error' ? ' toast--error' : ''}` },
    h('span', { class: 'toast__text' }, message),
    options.actionLabel
      ? h(
          'button',
          {
            type: 'button',
            class: 'toast__action',
            onclick: () => {
              hide();
              options.onAction?.();
            },
          },
          options.actionLabel,
        )
      : null,
  );

  function hide() {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 200);
  }

  root.append(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  hideTimer = setTimeout(
    hide,
    options.duration ?? (options.actionLabel ? 6000 : 3200),
  );
  return hide;
}

/**
 * Abre um <dialog> com o conteúdo informado e devolve os controles.
 * @param {HTMLElement} content
 * @param {{labelledBy?: string, onClose?: () => void}} [options]
 */
export function openModal(content, options = {}) {
  const root = document.getElementById('dialog-root');
  const dialog = h(
    'dialog',
    { 'aria-modal': 'true', 'aria-labelledby': options.labelledBy || null },
    content,
  );

  let closed = false;
  const finish = () => {
    if (closed) return;
    closed = true;
    if (dialog.open) dialog.close();
    dialog.remove();
    options.onClose?.();
  };

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    finish();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) finish();
  });

  root.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');

  return { dialog, finish };
}

/**
 * Diálogo de confirmação. Resolve true/false.
 * @param {{title: string, message: string, detail?: string, confirmLabel?: string, cancelLabel?: string, danger?: boolean}} options
 * @returns {Promise<boolean>}
 */
export function confirmDialog(options) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      modal.finish();
    };

    const card = h(
      'div',
      { class: 'dialog-card' },
      h(
        'div',
        { class: 'dialog-head' },
        h('h2', { id: 'confirm-title' }, options.title || 'Confirmar'),
      ),
      h(
        'div',
        { class: 'dialog-body' },
        h('p', { class: 'mt-12' }, options.message),
        options.detail ? h('p', { class: 'card__hint' }, options.detail) : null,
      ),
      h(
        'div',
        { class: 'dialog-footer' },
        h(
          'button',
          { type: 'button', class: 'btn btn--secondary', onclick: () => finish(false) },
          options.cancelLabel || 'Cancelar',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--primary',
            style: options.danger ? { background: 'var(--negative)', color: '#fff' } : null,
            onclick: () => finish(true),
          },
          options.confirmLabel || 'Confirmar',
        ),
      ),
    );

    const modal = openModal(card, {
      labelledBy: 'confirm-title',
      onClose: () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      },
    });
  });
}

/**
 * Diálogo com um campo de texto. Resolve com o texto ou null.
 * @param {{title: string, label: string, value?: string, placeholder?: string, confirmLabel?: string, maxLength?: number, hint?: string}} options
 * @returns {Promise<string|null>}
 */
export function promptDialog(options) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      modal.finish();
    };

    const input = h('input', {
      class: 'input',
      type: 'text',
      id: 'prompt-input',
      value: options.value || '',
      placeholder: options.placeholder || '',
      maxlength: options.maxLength || 40,
      autocomplete: 'off',
      autocapitalize: 'words',
      enterkeyhint: 'done',
    });

    const form = h(
      'form',
      {
        class: 'dialog-card',
        onsubmit: (event) => {
          event.preventDefault();
          const value = input.value.trim();
          if (!value) {
            input.focus();
            return;
          }
          finish(value);
        },
      },
      h(
        'div',
        { class: 'dialog-head' },
        h('h2', { id: 'prompt-title' }, options.title),
      ),
      h(
        'div',
        { class: 'dialog-body' },
        h(
          'div',
          { class: 'field' },
          h('label', { class: 'field__label', for: 'prompt-input' }, options.label),
          input,
          options.hint ? h('span', { class: 'field__hint' }, options.hint) : null,
        ),
      ),
      h(
        'div',
        { class: 'dialog-footer' },
        h(
          'button',
          { type: 'button', class: 'btn btn--secondary', onclick: () => finish(null) },
          'Cancelar',
        ),
        h('button', { type: 'submit', class: 'btn btn--primary' }, options.confirmLabel || 'Salvar'),
      ),
    );

    const modal = openModal(form, {
      labelledBy: 'prompt-title',
      onClose: () => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      },
    });

    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  });
}

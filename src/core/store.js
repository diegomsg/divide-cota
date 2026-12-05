import { cloneState, sanitizeState, createEmptyState } from './state.js';

export const STORAGE_KEY = 'divide-cota:v1';

function safeStorage() {
  try {
    const storage = globalThis.localStorage;
    const probe = '__divide_cota_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/**
 * Estado da aplicação com persistência local (sem login, sem servidor).
 * Toda alteração passa por sanitizeState, então dados corrompidos não quebram a tela.
 */
export function createStore(options = {}) {
  const storage = options.storage ?? safeStorage();
  const key = options.key ?? STORAGE_KEY;
  const listeners = new Set();
  let saveTimer = null;
  let revision = 0;

  function read() {
    if (options.state) return sanitizeState(options.state);
    try {
      const raw = storage?.getItem(key);
      if (raw) return sanitizeState(JSON.parse(raw));
    } catch {
      /* dado antigo ou inválido: começa do zero */
    }
    return createEmptyState();
  }

  let state = read();

  function persist() {
    if (!storage) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch {
        /* cota cheia ou modo privado: o app continua funcionando na memória */
      }
    }, 120);
  }

  function emit(meta) {
    revision += 1;
    for (const listener of listeners) listener(state, meta);
  }

  return {
    key,
    get() {
      return state;
    },
    get revision() {
      return revision;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Altera uma cópia e publica. */
    update(mutator, meta) {
      const draft = cloneState(state);
      mutator(draft);
      state = sanitizeState(draft);
      persist();
      emit(meta);
      return state;
    },
    /** Troca o estado inteiro (importar, exemplo, desfazer). */
    replace(next, meta) {
      state = sanitizeState(next);
      persist();
      emit(meta);
      return state;
    },
    /** Limpa também o armazenamento, sem deixar rastro. */
    reset(meta) {
      try {
        storage?.removeItem(key);
      } catch {
        /* ignora */
      }
      state = createEmptyState();
      revision += 1;
      for (const listener of listeners) listener(state, meta);
      return state;
    },
  };
}

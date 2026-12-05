import { analyze } from './core/analysis.js';
import { sampleState } from './core/state.js';
import { createStore } from './core/store.js';
import { renderAjuda } from './ui/ajuda.js';
import { renderDetalhe } from './ui/detalhe.js';
import { clear } from './ui/dom.js';
import { openExpenseDialog } from './ui/expense-dialog.js';
import { confirmDialog, promptDialog, toast } from './ui/feedback.js';
import { renderMemoria } from './ui/memoria.js';
import { renderPagadores } from './ui/pagadores.js';
import { renderPessoas } from './ui/pessoas.js';
import { renderResumo } from './ui/resumo.js';

const ROUTES = {
  resumo: { title: 'Resumo', render: renderResumo },
  detalhe: { title: 'Despesas', render: renderDetalhe },
  memoria: { title: 'Memória de cálculo', render: renderMemoria },
  pessoas: { title: 'Pessoas', render: renderPessoas },
  pagadores: { title: 'Pagadores', render: renderPagadores },
  ajuda: { title: 'Como usar', render: renderAjuda },
};

const FALLBACK = 'resumo';

const store = createStore();
const view = document.getElementById('view');
let cachedState = null;
let cachedAnalysis = null;
let activeRoute = null;
let pendingFocus = null;

function getAnalysis() {
  const state = store.get();
  if (state !== cachedState) {
    cachedState = state;
    cachedAnalysis = analyze(state);
  }
  return cachedAnalysis;
}

function routeFromHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '').split('?')[0].trim();
  return ROUTES[raw] ? raw : FALLBACK;
}

const ctx = {
  store,
  get state() {
    return store.get();
  },
  get analysis() {
    return getAnalysis();
  },
  /** Navega para uma aba. Opcionalmente foca um campo depois da renderização. */
  navigate(route, options = {}) {
    const target = ROUTES[route] ? route : FALLBACK;
    if (options.focus) pendingFocus = options.focus;
    if (routeFromHash() === target) {
      render();
      return;
    }
    location.hash = `#/${target}`;
  },
  focus(selector) {
    const element = document.querySelector(selector);
    if (!element) return;
    requestAnimationFrame(() => {
      if (typeof element.focus === 'function') element.focus();
      if (element.tagName === 'INPUT' && element.type === 'text') {
        try {
          element.select();
        } catch {
          /* alguns navegadores não permitem select em input sem valor */
        }
      }
    });
  },
  toast,
  confirm: confirmDialog,
  prompt: promptDialog,
  openExpense: (id = null) => openExpenseDialog(ctx, id),
  async loadSample() {
    const state = store.get();
    const hasData = state.participants.length > 0 || state.expenses.length > 0;
    if (hasData) {
      const ok = await confirmDialog({
        title: 'Carregar o exemplo?',
        message: 'O exemplo substitui a divisão que está neste aparelho.',
        detail: 'Baixe um backup antes, se quiser guardar os dados atuais.',
        confirmLabel: 'Carregar exemplo',
      });
      if (!ok) return;
    }
    store.replace(sampleState());
    toast('Exemplo carregado: confraternização com 5 pessoas.');
    ctx.navigate('resumo');
  },
};

function updateTabs(route) {
  document.querySelectorAll('.tab[data-tab]').forEach((tab) => {
    if (tab.dataset.tab === route) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
}

function render() {
  const route = routeFromHash();
  const entry = ROUTES[route];
  const changedRoute = route !== activeRoute;
  const scrollY = window.scrollY;

  let element;
  try {
    element = entry.render(ctx);
  } catch (error) {
    console.error('Falha ao renderizar a tela', error);
    element = errorScreen(error);
  }

  clear(view);
  view.append(element);
  updateTabs(route);
  document.title =
    route === 'resumo' ? 'Divide Cota — divisão de contas' : `${entry.title} · Divide Cota`;

  if (changedRoute) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, scrollY);
  }
  activeRoute = route;

  if (pendingFocus) {
    const selector = pendingFocus;
    pendingFocus = null;
    requestAnimationFrame(() => {
      const target = document.querySelector(selector);
      if (target && typeof target.focus === 'function') target.focus();
    });
  }
}

function errorScreen(error) {
  const wrapper = document.createElement('div');
  wrapper.className = 'card';
  wrapper.innerHTML =
    '<h1 class="view__title">Algo deu errado</h1>' +
    '<p class="card__hint">A tela não pôde ser montada. Seus dados continuam salvos. ' +
    'Recarregue a página para tentar de novo.</p>';
  const reload = document.createElement('button');
  reload.type = 'button';
  reload.className = 'btn btn--primary mt-12';
  reload.textContent = 'Recarregar';
  reload.addEventListener('click', () => location.reload());
  wrapper.append(reload);
  if (error) console.error(error);
  return wrapper;
}

// ------ Inicialização ------

if (!location.hash || !ROUTES[routeFromHash()]) {
  history.replaceState(null, '', `${location.pathname}${location.search}#/${FALLBACK}`);
}

window.addEventListener('hashchange', render);
store.subscribe(() => render());

render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline é um bônus; a falta dele não impede o uso */
    });
  });
}

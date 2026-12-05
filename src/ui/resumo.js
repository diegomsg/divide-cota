import { formatCents, formatCotas } from '../core/money.js';
import { buildPlainText, buildWhatsAppText } from '../core/export.js';
import { copyText, downloadFile, shareText, slugify } from './clipboard.js';
import { h, initials, plural } from './dom.js';
import { renderTransferGraph } from './graph.js';

let graphOpen = false;

/**
 * Tela inicial: totais, acerto de contas, saldos e compartilhamento.
 * @param {any} ctx
 */
export function renderResumo(ctx) {
  const { analysis, state } = ctx;
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Resumo'),
        h(
          'p',
          { class: 'view__subtitle' },
          'Quem paga quem, com o menor número de transferências.',
        ),
      ),
    ),
  );

  if (!analysis.totals.participantCount && !analysis.totals.expenseCount) {
    root.append(welcomeCard(ctx));
    return root;
  }

  if (!analysis.totals.expenseCount) {
    root.append(
      h(
        'section',
        { class: 'card card--hero' },
        state.title ? h('p', { class: 'hero__title' }, state.title) : null,
        h('p', { class: 'hero__label' }, 'Tudo pronto para começar'),
        h('p', { class: 'hero__amount' }, `${analysis.totals.participantCount}`),
        h(
          'p',
          { class: 'hero__meta' },
          `${plural(
            analysis.totals.participantCount,
            'pessoa já está na lista',
            'pessoas já estão na lista',
          )}. Lance a primeira despesa para ver a divisão.`,
        ),
        h(
          'div',
          { class: 'btn-row' },
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn--primary',
              'data-action': 'new-expense',
              onclick: () => ctx.openExpense(),
            },
            'Lançar primeira despesa',
          ),
          h('a', { class: 'btn btn--secondary', href: '#/pessoas' }, 'Ver pessoas'),
        ),
      ),
    );
    return root;
  }

  // --- Cartão principal ---
  root.append(
    h(
      'section',
      { class: 'card card--hero', 'aria-labelledby': 'total-title' },
      state.title ? h('p', { class: 'hero__title' }, state.title) : null,
      h('p', { class: 'hero__label', id: 'total-title' }, 'Total das despesas'),
      h('p', { class: 'hero__amount' }, formatCents(analysis.totals.totalCents)),
      h(
        'p',
        { class: 'hero__meta' },
        `${analysis.totals.participantCount} ${plural(
          analysis.totals.participantCount,
          'pessoa',
          'pessoas',
        )} · ${analysis.totals.expenseCount} ${plural(
          analysis.totals.expenseCount,
          'despesa',
          'despesas',
        )} · ${formatCotas(analysis.totals.cotas)} cotas`,
      ),
      h(
        'div',
        { class: 'hero__split' },
        h(
          'div',
          { class: 'stat' },
          h('span', { class: 'stat__label' }, 'A receber'),
          h(
            'span',
            { class: 'stat__value', style: { color: 'var(--positive)' } },
            formatCents(analysis.totals.receivesCents),
          ),
        ),
        h(
          'div',
          { class: 'stat' },
          h('span', { class: 'stat__label' }, 'A pagar'),
          h(
            'span',
            { class: 'stat__value', style: { color: 'var(--negative)' } },
            formatCents(analysis.totals.paysCents),
          ),
        ),
        h(
          'div',
          { class: 'stat' },
          h('span', { class: 'stat__label' }, 'Transferências'),
          h('span', { class: 'stat__value' }, String(analysis.totals.transferCount)),
        ),
      ),
    ),
  );

  // --- Acerto de contas ---
  root.append(acertoCard(ctx));

  // --- Saldos ---
  root.append(saldosCard(ctx));

  // --- Gráfico ---
  if (analysis.transfers.length) root.append(graphCard(ctx));

  // --- Compartilhar ---
  root.append(exportCard(ctx));

  root.append(
    h(
      'p',
      { class: 'small muted', style: { textAlign: 'center', padding: '0 8px' } },
      'Confira a conta em ',
      h('a', { class: 'link', href: '#/memoria' }, 'Memória'),
      ' ou veja ',
      h('a', { class: 'link', href: '#/ajuda' }, 'como usar'),
      '.',
    ),
  );

  return root;
}

function welcomeCard(ctx) {
  return h(
    'section',
    { class: 'card card--welcome' },
    h('h2', null, 'Divida a conta sem discussão'),
    h(
      'p',
      null,
      'Coloque quem participa, lance as despesas e o app mostra exatamente quem paga quem. Sem login, sem planilha e sem cadastro.',
    ),
    h(
      'ol',
      { class: 'steps' },
      h(
        'li',
        null,
        h('strong', null, 'Quem participa? '),
        'Adicione os nomes. Se alguém representa uma família, dê mais cotas a essa pessoa (ex.: 4).',
      ),
      h(
        'li',
        null,
        h('strong', null, 'Quanto foi? '),
        'Lance cada despesa e diga quem pagou. É possível dividir só entre alguns.',
      ),
      h(
        'li',
        null,
        h('strong', null, 'Quem paga quem? '),
        'O app calcula o mínimo de transferências e gera a mensagem para o WhatsApp.',
      ),
    ),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--primary',
          onclick: () => ctx.navigate('pessoas', { focus: '#new-person' }),
        },
        'Começar agora',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--secondary',
          onclick: () => ctx.loadSample(),
        },
        'Ver exemplo pronto',
      ),
    ),
    h(
      'p',
      { class: 'card__hint' },
      'Prefere entender antes? Abra ',
      h('a', { class: 'link', href: '#/ajuda' }, 'Como usar'),
      ' — o tutorial leva 2 minutos.',
    ),
  );
}

function acertoCard(ctx) {
  const { analysis } = ctx;
  const list = h('ul', { class: 'list' });

  if (!analysis.transfers.length) {
    return h(
      'section',
      { class: 'card' },
      h('div', { class: 'card__head' }, h('h2', null, 'Acerto de contas')),
      h(
        'p',
        { class: 'empty' },
        h('span', { class: 'empty__emoji', 'aria-hidden': 'true' }, '🎉'),
        'Tudo certo! Ninguém precisa transferir nada.',
      ),
    );
  }

  for (const transfer of analysis.transfers) {
    list.append(
      h(
        'li',
        { class: 'transfer' },
        h('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(transfer.fromName)),
        h(
          'div',
          { class: 'transfer__names' },
          h('strong', null, transfer.fromName),
          h('span', { class: 'transfer__arrow', 'aria-hidden': 'true' }, '→'),
          h('strong', null, transfer.toName),
        ),
        h('span', { class: 'transfer__amount' }, formatCents(transfer.cents)),
      ),
    );
  }

  return h(
    'section',
    { class: 'card' },
    h(
      'div',
      { class: 'card__head' },
      h('h2', null, 'Acerto de contas'),
      h(
        'span',
        { class: 'pill pill--accent' },
        `${analysis.transfers.length} ${plural(
          analysis.transfers.length,
          'transferência',
          'transferências',
        )}`,
      ),
    ),
    h(
      'p',
      { class: 'card__hint' },
      'É o mínimo para zerar todos os saldos, sem ninguém pagando e recebendo ao mesmo tempo.',
    ),
    list,
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--primary',
          onclick: () => copyWhatsApp(ctx),
        },
        'Copiar para o WhatsApp',
      ),
      h(
        'button',
        { type: 'button', class: 'btn btn--secondary', onclick: () => share(ctx) },
        'Compartilhar',
      ),
    ),
  );
}

function saldosCard(ctx) {
  const { analysis } = ctx;
  const maxAbs = Math.max(
    1,
    ...analysis.participants.map((person) => Math.abs(person.balanceCents)),
  );

  const list = h('ul', { class: 'list' });

  for (const person of analysis.participants) {
    const ratio = Math.min(1, Math.abs(person.balanceCents) / maxAbs) * 50;
    const badge = person.balanceCents === 0
      ? h('span', { class: 'badge badge--ok' }, 'quitado')
      : h(
          'span',
          {
            class: `badge ${person.balanceCents > 0 ? 'badge--receive' : 'badge--pay'}`,
          },
          person.balanceCents > 0 ? 'recebe ' : 'paga ',
          formatCents(Math.abs(person.balanceCents)),
        );

    list.append(
      h(
        'li',
        { class: 'balance' },
        h(
          'div',
          { class: 'balance__head' },
          h(
            'span',
            {
              class: `avatar ${person.balanceCents > 0 ? 'avatar--accent' : ''}`,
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
              `pagou ${formatCents(person.paidCents)} · consumiu ${formatCents(person.shareCents)}`,
            ),
          ),
          badge,
        ),
        h(
          'div',
          { class: 'bar', role: 'presentation' },
          h('span', { class: 'bar__zero' }),
          h('span', {
            class: `bar__fill ${person.balanceCents >= 0 ? 'bar__fill--receive' : 'bar__fill--pay'}`,
            style: { width: `${ratio}%` },
          }),
        ),
      ),
    );
  }

  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'card__head' }, h('h2', null, 'Saldos por pessoa')),
    h(
      'p',
      { class: 'card__hint' },
      'Saldo positivo = tem a receber. Saldo negativo = tem a pagar. A soma de todos é sempre zero.',
    ),
    list,
  );
}

function graphCard(ctx) {
  const box = h('div', { class: 'graph-box' });
  const details = h(
    'details',
    { class: 'card', open: graphOpen ? true : null },
    h('summary', { class: 'graph-summary' }, 'Ver gráfico das transferências'),
    box,
    h(
      'p',
      { class: 'card__hint' },
      'Cada seta é uma transferência. Quanto maior o valor, mais grossa a seta.',
    ),
  );

  function draw() {
    const width = box.clientWidth || details.clientWidth || 320;
    const graph = renderTransferGraph(ctx.analysis, width);
    box.replaceChildren();
    if (graph) box.append(graph);
  }

  details.addEventListener('toggle', () => {
    graphOpen = details.open;
    if (details.open) requestAnimationFrame(draw);
  });

  if (typeof ResizeObserver === 'function') {
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (!details.open) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    });
    observer.observe(box);
  }

  if (graphOpen) requestAnimationFrame(draw);
  return details;
}

function exportCard(ctx) {
  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Compartilhar'),
    h(
      'p',
      { class: 'card__hint' },
      'A mensagem vai com emojis e negrito, pronta para colar no grupo. O arquivo .txt traz também a memória de cálculo.',
    ),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--secondary',
          onclick: () => copyWhatsApp(ctx),
        },
        'Copiar mensagem',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--secondary',
          onclick: () => downloadTxt(ctx),
        },
        'Baixar .txt',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--ghost',
          onclick: () => copyLink(ctx),
        },
        'Copiar link do app',
      ),
    ),
    h(
      'p',
      { class: 'card__hint' },
      'Nada é enviado para servidores: o texto é montado no seu aparelho.',
    ),
  );
}

async function copyWhatsApp(ctx) {
  const text = buildWhatsAppText(ctx.analysis, ctx.state);
  const ok = await copyText(text);
  ctx.toast(
    ok ? 'Mensagem copiada. Agora é só colar no WhatsApp.' : 'Não foi possível copiar a mensagem.',
    { kind: ok ? 'info' : 'error' },
  );
}

async function share(ctx) {
  const text = buildWhatsAppText(ctx.analysis, ctx.state);
  const result = await shareText({ title: 'Divisão de contas', text });
  if (result === 'copied') {
    ctx.toast('Mensagem copiada (compartilhamento indisponível neste navegador).');
  } else if (result === 'failed') {
    ctx.toast('Não foi possível compartilhar.', { kind: 'error' });
  }
}

function downloadTxt(ctx) {
  const text = buildPlainText(ctx.analysis, ctx.state);
  const name = `divide-cota-${slugify(ctx.state.title || 'divisao') || 'divisao'}.txt`;
  const ok = downloadFile(name, text);
  ctx.toast(ok ? `Arquivo ${name} gerado.` : 'Não foi possível gerar o arquivo.', {
    kind: ok ? 'info' : 'error',
  });
}

async function copyLink(ctx) {
  const url = `${location.origin}${location.pathname}`;
  const ok = await copyText(url);
  ctx.toast(ok ? 'Link copiado.' : 'Não foi possível copiar o link.', {
    kind: ok ? 'info' : 'error',
  });
}

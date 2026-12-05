import { setTitle } from '../core/actions.js';
import { DOCS_URL, REPO_URL, VERSION } from '../version.js';
import { downloadFile } from './clipboard.js';
import { buildJsonBackup } from '../core/export.js';
import { h } from './dom.js';
import { confirmDialog } from './feedback.js';

/**
 * Ajuda: tutorial, exemplo guiado, perguntas frequentes, backup e privacidade.
 * @param {any} ctx
 */
export function renderAjuda(ctx) {
  const root = h('div', { class: 'view' });

  root.append(
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h1', { class: 'view__title' }, 'Como usar'),
        h('p', { class: 'view__subtitle' }, 'Do zero ao acerto em 5 passos. Leva uns 2 minutos.'),
      ),
    ),
  );

  root.append(
    h(
      'section',
      { class: 'card' },
      h('h2', null, 'Passo a passo'),
      h(
        'ol',
        { class: 'steps' },
        h(
          'li',
          null,
          h('strong', null, 'Adicione as pessoas. '),
          'Abra ',
          h('a', { class: 'link', href: '#/pessoas' }, 'Pessoas'),
          ' e digite os nomes. Se alguém representa uma família, aumente as cotas padrão dessa pessoa (ex.: 4).',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Lance as despesas. '),
          'Em ',
          h('a', { class: 'link', href: '#/detalhe' }, 'Detalhe'),
          ', toque em “Nova despesa”: valor, quem pagou e quem participou. As cotas padrão já vêm preenchidas e podem ser ajustadas.',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Confira o acerto. '),
          'O ',
          h('a', { class: 'link', href: '#/resumo' }, 'Resumo'),
          ' mostra quem paga quem, com o menor número de transferências possível — sem ninguém pagando e recebendo ao mesmo tempo.',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Compartilhe. '),
          'Copie a mensagem pronta para o WhatsApp (com emojis e negrito) ou baixe o .txt com a memória de cálculo.',
        ),
        h(
          'li',
          null,
          h('strong', null, 'Confira a memória. '),
          'A aba ',
          h('a', { class: 'link', href: '#/memoria' }, 'Memória'),
          ' abre cada conta: valor ÷ cotas, cotas × valor da cota e o saldo de cada pessoa.',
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
          { type: 'button', class: 'btn btn--secondary', onclick: () => ctx.loadSample() },
          'Carregar exemplo',
        ),
      ),
    ),
  );

  root.append(exemploCard(ctx));
  root.append(faqCard());
  root.append(dadosCard(ctx));
  root.append(sobreCard());

  return root;
}

function exemploCard(ctx) {
  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Exemplo guiado'),
    h(
      'p',
      { class: 'card__hint' },
      'Uma confraternização com 5 pessoas. José representa a família dele: vale 4 cotas em vez de 1.',
    ),
    h(
      'ul',
      { class: 'share-list mt-12' },
      h('li', { class: 'share' }, h('span', { class: 'share__name' }, 'Mercado'), h('span', { class: 'share__value' }, 'R$ 320,00 · pagou Ana')),
      h('li', { class: 'share' }, h('span', { class: 'share__name' }, 'Carne do churrasco'), h('span', { class: 'share__value' }, 'R$ 180,00 · pagou José')),
      h('li', { class: 'share' }, h('span', { class: 'share__name' }, 'Bebidas'), h('span', { class: 'share__value' }, 'R$ 96,00 · pagou Bruno')),
      h('li', { class: 'share' }, h('span', { class: 'share__name' }, 'Gelo e carvão'), h('span', { class: 'share__value' }, 'R$ 24,00 · pagou Marina')),
      h('li', { class: 'share' }, h('span', { class: 'share__name' }, 'Aluguel do quiosque'), h('span', { class: 'share__value' }, 'R$ 200,00 · pagou Carla')),
    ),
    h(
      'details',
      { class: 'faq mt-12' },
      h('summary', null, 'Ver como esse exemplo é calculado'),
      h(
        'p',
        null,
        'No mercado, R$ 320,00 divididos por 8 cotas (Ana 1 + Bruno 1 + Carla 1 + José 4 + Marina 1) dão R$ 40,00 por cota. José consome 4 × R$ 40,00 = R$ 160,00.',
      ),
      h(
        'p',
        null,
        'Somando as cinco despesas, José consumiu R$ 294,00 e pagou R$ 180,00: precisa pagar R$ 114,00. Ana consumiu R$ 131,50 e pagou R$ 320,00: recebe R$ 188,50.',
      ),
      h(
        'p',
        null,
        'O acerto fica em 4 transferências: José → Ana R$ 114,00; Marina → Ana R$ 74,50; Marina → Carla R$ 33,00; Bruno → Carla R$ 35,50. Ninguém recebe e paga na mesma rodada.',
      ),
      h(
        'p',
        null,
        'Carregue o exemplo e veja os números nas abas Resumo, Detalhe, Memória e Pagadores.',
      ),
    ),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        { type: 'button', class: 'btn btn--secondary', onclick: () => ctx.loadSample() },
        'Carregar este exemplo',
      ),
    ),
  );
}

function faqCard() {
  const items = [
    [
      'O que é uma cota?',
      'É uma parte igual da despesa. Se uma pessoa vale 1 cota e outra vale 4, a segunda consome 4 vezes mais. Serve para famílias, casais ou qualquer grupo que consome junto.',
    ],
    [
      'Alguém entrou com a família. Como faço?',
      'Em Pessoas, aumente as cotas padrão dessa pessoa para o tamanho da família (ex.: 4). Na hora de lançar a despesa ela já entra valendo 4 cotas — e você ainda pode ajustar caso a caso.',
    ],
    [
      'Como divido uma despesa só entre algumas pessoas?',
      'Ao lançar a despesa, desmarque quem não participou. O valor é dividido apenas entre as cotas das pessoas marcadas.',
    ],
    [
      'Duas pessoas pagaram a mesma conta. E agora?',
      'Cada despesa tem um pagador. Lance duas despesas, uma para cada pagador, com o valor que cada um colocou. O resultado final é o mesmo.',
    ],
    [
      'O que é o “acerto mínimo”?',
      'É a lista de transferências que zera todos os saldos usando o menor número possível de pagamentos. O app cancela valores iguais e nunca cria transações em círculo (A paga B e B paga A).',
    ],
    [
      'Preciso criar conta ou instalar algo?',
      'Não. O app roda direto no navegador, sem login, sem cadastro e sem instalação. Se quiser, dá para adicionar à tela inicial do celular.',
    ],
    [
      'Para onde vão meus dados?',
      'Para lugar nenhum: tudo fica no armazenamento do seu navegador. Nenhum nome ou valor é enviado para servidores. O compartilhamento só acontece quando você copia ou compartilha o texto.',
    ],
    [
      'Funciona sem internet?',
      'Sim, depois da primeira visita. O app é leve e funciona offline; os dados continuam salvos no aparelho.',
    ],
    [
      'Como apago tudo?',
      'Em “Seus dados”, abaixo, toque em “Apagar tudo”. Também é possível limpar os dados do site nas configurações do navegador.',
    ],
    [
      'O app guarda data ou dados pessoais?',
      'Não. Não há campo de data, e-mail, telefone ou documento. Apenas os nomes que você digitar e os valores das despesas.',
    ],
  ];

  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Perguntas frequentes'),
    items.map(([question, answer]) =>
      h(
        'details',
        { class: 'faq' },
        h('summary', null, question),
        h('p', null, answer),
      ),
    ),
  );
}

function dadosCard(ctx) {
  const state = ctx.state;

  const titleInput = h('input', {
    class: 'input',
    id: 'division-title',
    type: 'text',
    maxlength: 60,
    autocomplete: 'off',
    placeholder: 'Ex.: Churrasco de domingo',
    value: state.title || '',
    onchange: (event) => {
      try {
        ctx.store.update((draft) => setTitle(draft, event.target.value));
        ctx.toast('Nome da divisão salvo.');
      } catch {
        ctx.toast('Não foi possível salvar o nome.', { kind: 'error' });
      }
    },
  });

  const fileInput = h('input', {
    type: 'file',
    id: 'restore-file',
    accept: 'application/json,.json',
    class: 'sr-only',
    tabindex: '-1',
    'aria-hidden': 'true',
    onchange: (event) => restore(ctx, event.target.files?.[0], event.target),
  });

  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Seus dados'),
    h(
      'div',
      { class: 'field' },
      h('label', { class: 'field__label', for: 'division-title' }, 'Nome da divisão (opcional)'),
      titleInput,
      h(
        'span',
        { class: 'field__hint' },
        'Aparece no topo da mensagem compartilhada. Não use dados pessoais se não quiser.',
      ),
    ),
    h('div', { class: 'divider' }),
    h(
      'div',
      { class: 'btn-row', style: { marginTop: '0' } },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--secondary',
          onclick: () => {
            const name = `divide-cota-backup.json`;
            const ok = downloadFile(name, buildJsonBackup(ctx.state), 'application/json;charset=utf-8');
            ctx.toast(ok ? 'Backup baixado.' : 'Não foi possível gerar o backup.', {
              kind: ok ? 'info' : 'error',
            });
          },
        },
        'Baixar backup (.json)',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--secondary',
          onclick: () => fileInput.click(),
        },
        'Restaurar backup',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--danger',
          onclick: async () => {
            const ok = await confirmDialog({
              title: 'Apagar tudo?',
              message: 'Todos os nomes, despesas e o nome da divisão serão apagados deste aparelho.',
              detail: 'Essa ação não pode ser desfeita. Baixe um backup antes se quiser guardar.',
              confirmLabel: 'Apagar tudo',
              danger: true,
            });
            if (!ok) return;
            ctx.store.reset();
            ctx.toast('Tudo apagado.');
            ctx.navigate('resumo');
          },
        },
        'Apagar tudo',
      ),
    ),
    fileInput,
    h(
      'p',
      { class: 'field__hint mt-12' },
      'O backup é um arquivo .json salvo por você, sem envio para a internet. Restaurar substitui a divisão atual.',
    ),
    h(
      'p',
      { class: 'note note--info mt-12' },
      'Privacidade: nada sai do seu navegador. Limpar os dados do site apaga a divisão — o backup evita perder o trabalho.',
    ),
  );
}

async function restore(ctx, file, input) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const candidate = parsed && typeof parsed === 'object' && parsed.state ? parsed.state : parsed;
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      (!Array.isArray(candidate.participants) && !Array.isArray(candidate.expenses))
    ) {
      throw new Error('Arquivo fora do formato do Divide Cota.');
    }
    const ok = await confirmDialog({
      title: 'Restaurar backup?',
      message: 'A divisão atual será substituída pelo conteúdo do arquivo.',
      confirmLabel: 'Restaurar',
    });
    if (!ok) return;
    ctx.store.replace(candidate);
    ctx.toast('Backup restaurado.');
    ctx.navigate('resumo');
  } catch (error) {
    ctx.toast(error?.message || 'Não foi possível ler o arquivo.', { kind: 'error' });
  } finally {
    input.value = '';
  }
}

function sobreCard() {
  return h(
    'section',
    { class: 'card' },
    h('h2', null, 'Sobre'),
    h(
      'p',
      { class: 'card__hint' },
      `Divide Cota ${VERSION} — app gratuito, sem login e sem servidor. Licença MIT.`,
    ),
    h(
      'p',
      { class: 'field__hint mt-12' },
      'Cálculo: valores em centavos, cotas em milésimos e distribuição determinística dos centavos que sobram.',
    ),
    h(
      'div',
      { class: 'tag-list' },
      h('span', { class: 'pill' }, 'HTML + CSS + JavaScript'),
      h('span', { class: 'pill' }, 'sem bibliotecas'),
      h('span', { class: 'pill' }, 'funciona offline'),
    ),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'a',
        {
          class: 'btn btn--ghost',
          href: DOCS_URL,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Como o cálculo funciona',
      ),
      h(
        'a',
        {
          class: 'btn btn--ghost',
          href: REPO_URL,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Código no GitHub',
      ),
    ),
    h(
      'p',
      { class: 'small muted mt-12' },
      'Encontrou um problema ou tem uma ideia? Abra uma issue no repositório. O app não coleta telemetria nem usa cookies.',
    ),
  );
}

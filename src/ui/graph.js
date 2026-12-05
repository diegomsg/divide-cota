import { formatCents, formatSignedCents } from '../core/money.js';
import { initials, svg } from './dom.js';

let markerSeq = 0;

function truncate(text, max) {
  const value = String(text || '');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Gráfico de transferências: devedores à esquerda, credores à direita.
 * Como o acerto é bipartido (quem paga não recebe), o desenho não tem ciclos
 * e os rótulos são distribuídos em uma faixa central para não se sobrepor.
 *
 * @param {ReturnType<import('../core/analysis.js').analyze>} analysis
 * @param {number} width largura disponível em px
 * @returns {SVGElement|null}
 */
export function renderTransferGraph(analysis, width) {
  const transfers = analysis.transfers;
  if (!transfers.length) return null;

  const debtors = analysis.debtors;
  const creditors = analysis.creditors;
  if (!debtors.length || !creditors.length) return null;

  const W = Math.round(clamp(width, 300, 560));
  const rows = Math.max(debtors.length, creditors.length);
  const rowGap = 68;
  const padY = 34;
  const H = Math.round(clamp(padY * 2 + (rows - 1) * rowGap, 210, 560));
  const radius = 19;
  const leftX = 76;
  const rightX = W - 76;
  const centerX = W / 2;

  const columnYs = (count) => {
    if (count === 1) return [H / 2];
    return Array.from(
      { length: count },
      (_, index) => padY + (index * (H - padY * 2)) / (count - 1),
    );
  };

  const debtorYs = columnYs(debtors.length);
  const creditorYs = columnYs(creditors.length);
  const positions = new Map();
  debtors.forEach((person, index) => {
    positions.set(person.id, { x: leftX, y: debtorYs[index] });
  });
  creditors.forEach((person, index) => {
    positions.set(person.id, { x: rightX, y: creditorYs[index] });
  });

  // Distribui os rótulos de valor na faixa central, de cima para baixo.
  const items = transfers
    .map((transfer) => {
      const from = positions.get(transfer.fromId);
      const to = positions.get(transfer.toId);
      if (!from || !to) return null;
      return { transfer, from, to, wanted: (from.y + to.y) / 2 };
    })
    .filter(Boolean)
    .sort((a, b) => a.wanted - b.wanted || a.transfer.cents - b.transfer.cents);

  const labelGap = 16;
  const top = 22;
  const bottom = H - 22;
  let cursor = top;
  for (const item of items) {
    item.labelY = Math.max(item.wanted, cursor);
    cursor = item.labelY + labelGap;
  }
  if (items.length && items[items.length - 1].labelY > bottom) {
    const shift = items[items.length - 1].labelY - bottom;
    for (const item of items) item.labelY = Math.max(top, item.labelY - shift);
  }

  const markerId = `arrow-${(markerSeq += 1)}`;
  const graph = svg('svg', {
    class: 'graph',
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    role: 'img',
    'aria-label': 'Gráfico das transferências do acerto',
    preserveAspectRatio: 'xMidYMid meet',
  });

  graph.append(
    svg(
      'title',
      null,
      `Transferências: ${transfers
        .map(
          (transfer) =>
            `${transfer.fromName} paga ${formatCents(transfer.cents)} para ${transfer.toName}`,
        )
        .join('; ')}`,
    ),
    svg(
      'defs',
      null,
      svg(
        'marker',
        {
          id: markerId,
          viewBox: '0 0 10 10',
          refX: '8',
          refY: '5',
          markerWidth: '10',
          markerHeight: '10',
          markerUnits: 'userSpaceOnUse',
          orient: 'auto-start-reverse',
        },
        svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'graph-arrow' }),
      ),
    ),
    svg(
      'text',
      { class: 'graph-column', x: leftX, y: 12, 'text-anchor': 'middle' },
      'PAGA',
    ),
    svg(
      'text',
      { class: 'graph-column', x: rightX, y: 12, 'text-anchor': 'middle' },
      'RECEBE',
    ),
  );

  const maxCents = Math.max(...transfers.map((transfer) => transfer.cents), 1);

  for (const item of items) {
    const start = { x: leftX + radius + 3, y: item.from.y };
    const end = { x: rightX - radius - 9, y: item.to.y };
    const label = { x: centerX, y: item.labelY };
    const control = {
      x: 2 * label.x - (start.x + end.x) / 2,
      y: 2 * label.y - (start.y + end.y) / 2,
    };
    const weight = item.transfer.cents / maxCents;

    graph.append(
      svg('path', {
        class: 'edge',
        d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${control.x.toFixed(
          1,
        )} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        'stroke-width': (1.4 + weight * 2.6).toFixed(2),
        'marker-end': `url(#${markerId})`,
      }),
      svg(
        'text',
        {
          class: 'edge-label',
          x: label.x.toFixed(1),
          y: label.y.toFixed(1),
          'text-anchor': 'middle',
          dy: '-7',
        },
        formatCents(item.transfer.cents),
      ),
    );
  }

  for (const person of [...debtors, ...creditors]) {
    const position = positions.get(person.id);
    const isCreditor = person.balanceCents > 0;
    const group = svg(
      'g',
      null,
      svg('circle', {
        class: `node ${isCreditor ? 'node--credit' : 'node--debit'}`,
        cx: position.x.toFixed(1),
        cy: position.y.toFixed(1),
        r: radius,
      }),
      svg(
        'text',
        {
          class: 'node-label',
          x: position.x.toFixed(1),
          y: position.y.toFixed(1),
          dy: '0.35em',
        },
        initials(person.name),
      ),
      svg(
        'text',
        {
          class: 'node-value',
          x: position.x.toFixed(1),
          y: (position.y + radius + 15).toFixed(1),
        },
        truncate(person.name, 20),
      ),
      svg('title', null, `${person.name}: ${formatSignedCents(person.balanceCents)}`),
    );
    graph.append(group);
  }

  return graph;
}

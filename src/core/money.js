/**
 * Dinheiro sempre em centavos (inteiros) e cotas em milésimos.
 * Nenhum cálculo do app usa ponto flutuante para dinheiro.
 */

/** Limite de segurança: R$ 9.999.999.999,99 por despesa. */
export const MAX_CENTS = 999999999999;

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Converte texto digitado pelo usuário em centavos.
 * Aceita "1.234,56", "1234,56", "1234.56", "R$ 12", "12,5", "8".
 * @param {string|number|null|undefined} raw
 * @returns {number|null} centavos, ou null se não for um valor válido
 */
export function parseAmountToCents(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    return Math.abs(Math.round(raw * 100));
  }

  let text = String(raw).replace(/[\s\u00a0]/g, '').replace(/^R\$/i, '');
  if (!text) return null;

  const negative = /^[-(−]/.test(text);
  text = text.replace(/[^\d.,]/g, '');
  if (!text || !/\d/.test(text)) return null;

  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  let integerPart;
  let decimalPart = '';

  if (lastComma === -1 && lastDot === -1) {
    integerPart = text;
  } else if (lastComma > -1 && lastDot > -1) {
    const decimalSep = lastComma > lastDot ? ',' : '.';
    const thousandSep = decimalSep === ',' ? '.' : ',';
    const cut = text.lastIndexOf(decimalSep);
    integerPart = text.slice(0, cut).split(thousandSep).join('');
    decimalPart = text.slice(cut + 1);
  } else {
    const sep = lastComma > -1 ? ',' : '.';
    const groups = text.split(sep);
    // Em pt-BR o ponto é separador de milhar: "1.234" = mil duzentos e trinta e quatro.
    // A vírgula só vira milhar quando aparece mais de uma vez ("1,234,567").
    const looksLikeThousands =
      groups.length > 2 ||
      (sep === '.' && groups.length === 2 && /^\d{1,3}$/.test(groups[0]) && /^\d{3}$/.test(groups[1]));
    if (looksLikeThousands) {
      integerPart = groups.join('');
    } else {
      integerPart = groups[0];
      decimalPart = groups.slice(1).join('');
    }
  }

  integerPart = (integerPart || '0').replace(/\D/g, '') || '0';
  decimalPart = decimalPart.replace(/\D/g, '');

  let cents = Number(integerPart) * 100;
  if (!Number.isSafeInteger(cents)) return null;

  if (decimalPart.length) {
    if (decimalPart.length <= 2) {
      cents += Number(decimalPart.padEnd(2, '0'));
    } else {
      // "12,345" -> arredonda para centavos
      cents += Math.round(Number(`0.${decimalPart}`) * 100);
    }
  }

  if (!Number.isFinite(cents) || cents < 0) return null;
  const value = Math.min(Math.round(cents), MAX_CENTS);
  return negative && value > 0 ? -value : value;
}

/**
 * Formata centavos como moeda brasileira. Não usa sinal de mais.
 * @param {number} cents
 * @returns {string} ex.: "R$ 1.234,56"
 */
export function formatCents(cents) {
  const value = Number(cents);
  if (!Number.isFinite(value)) return 'R$ 0,00';
  // Espaço comum (não o NBSP do Intl) para o texto colar bem no WhatsApp e no .txt.
  return brl.format(Math.round(value) / 100).replace(/\u00a0/g, ' ');
}

/**
 * Formata com sinal explícito: "+R$ 10,00", "-R$ 10,00" ou "R$ 0,00".
 * @param {number} cents
 */
export function formatSignedCents(cents) {
  const value = Math.round(Number(cents) || 0);
  if (value === 0) return 'R$ 0,00';
  return `${value > 0 ? '+' : '-'}${formatCents(Math.abs(value))}`;
}

/** Versão curta para gráficos: "1,2 mil" / "12,5 mil". */
export function formatCentsShort(cents) {
  const value = Math.round(Number(cents) || 0);
  const abs = Math.abs(value);
  if (abs >= 100000) {
    const thousands = abs / 100000;
    return `${value < 0 ? '-' : ''}${thousands.toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    })} mil`;
  }
  return formatCents(value);
}

/** Texto simples para campos de formulário: "1234,56". */
export function centsToInput(cents) {
  const value = Math.round(Number(cents) || 0);
  return (value / 100).toFixed(2).replace('.', ',');
}

/** Converte texto de cotas ("2", "2,5", "1.5") em número. */
export function parseCotas(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? clampCotas(raw) : null;
  }
  const text = String(raw).trim().replace(/\s/g, '');
  if (!text) return null;
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return clampCotas(value);
}

export const MIN_COTAS = 0.5;
export const MAX_COTAS = 100;

function clampCotas(value) {
  return Math.min(MAX_COTAS, Math.max(0, Math.round(value * 100) / 100));
}

/** Formata cotas sem zeros à toa: 4 -> "4", 2.5 -> "2,5". */
export function formatCotas(cotas) {
  const value = Math.round((Number(cotas) || 0) * 100) / 100;
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/**
 * Divide um valor em centavos proporcionalmente aos pesos (cotas),
 * distribuindo os centavos que sobram da divisão. A soma devolvida é
 * sempre exatamente igual ao valor original.
 *
 * @param {number} amountCents
 * @param {Array<{id: string, weight: number}>} entries
 * @returns {Array<{id: string, weight: number, cents: number}>} na ordem de entrada
 */
export function allocateCents(amountCents, entries) {
  const amount = Math.trunc(Number(amountCents) || 0);
  const valid = (entries || []).filter(
    (entry) => entry && Number.isFinite(entry.weight) && entry.weight > 0,
  );
  if (!valid.length || amount <= 0) {
    return valid.map((entry) => ({ id: entry.id, weight: entry.weight, cents: 0 }));
  }

  // 3 casas de cota, para que 0,5 / 0,25 funcionem com inteiros.
  const scaled = valid.map((entry) => Math.max(1, Math.round(entry.weight * 1000)));
  const total = scaled.reduce((sum, value) => sum + value, 0);
  const bigTotal = BigInt(total);
  const bigAmount = BigInt(amount);

  const rows = valid.map((entry, index) => {
    const product = bigAmount * BigInt(scaled[index]);
    const cents = Number(product / bigTotal);
    return {
      id: entry.id,
      weight: entry.weight,
      cents,
      remainder: Number(product % bigTotal),
      scaled: scaled[index],
      index,
    };
  });

  let rest = amount - rows.reduce((sum, row) => sum + row.cents, 0);
  if (rest > 0) {
    const order = [...rows].sort(
      (a, b) => b.remainder - a.remainder || b.scaled - a.scaled || a.index - b.index,
    );
    let cursor = 0;
    while (rest > 0) {
      order[cursor % order.length].cents += 1;
      rest -= 1;
      cursor += 1;
    }
  }

  return rows.map((row) => ({ id: row.id, weight: row.weight, cents: row.cents }));
}

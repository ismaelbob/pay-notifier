import { formatDayLabel, startOfDay } from './format';

function receivedAtTime(payment) {
  const time = Date.parse(payment.receivedAt);
  return Number.isFinite(time) ? time : 0;
}

/**
 * Orden de pantalla: del cobro más reciente al más antiguo. El desempate
 * replica el de la consulta SQL (`created_at DESC`) para que el orden no
 * cambie entre una recarga de la base y un cobro insertado en memoria.
 */
export function comparePaymentsDesc(a, b) {
  const diff = receivedAtTime(b) - receivedAtTime(a);
  if (diff !== 0) return diff;

  const created = (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  if (created !== 0) return created;

  return b.id.localeCompare(a.id);
}

export function sortPaymentsDesc(payments) {
  return [...payments].sort(comparePaymentsDesc);
}

export function isToday(value) {
  return startOfDay(value).getTime() === startOfDay(new Date()).getTime();
}

export function sumAmounts(payments) {
  return payments.reduce((total, payment) => total + payment.amount, 0);
}

export function getTotals(payments) {
  const todayStart = startOfDay(new Date()).getTime();
  const weekStart = todayStart - 6 * 86400000;

  let today = 0;
  let countToday = 0;
  let week = 0;
  let countWeek = 0;
  let all = 0;

  for (const payment of payments) {
    const receivedAt = new Date(payment.receivedAt).getTime();

    all += payment.amount;

    if (receivedAt >= todayStart) {
      today += payment.amount;
      countToday += 1;
    }

    if (receivedAt >= weekStart) {
      week += payment.amount;
      countWeek += 1;
    }
  }

  return { today, countToday, week, countWeek, all, countAll: payments.length };
}

export function filterByRange(payments, range) {
  if (range === 'all') return payments;

  const days = range === 'today' ? 1 : 7;
  const limit = startOfDay(new Date()).getTime() - (days - 1) * 86400000;

  return payments.filter(
    (payment) => new Date(payment.receivedAt).getTime() >= limit
  );
}

export function groupByDay(payments) {
  const groups = new Map();

  // Ordena aquí también para que los días y sus cobros no dependan de quién
  // llame a la función.
  for (const payment of sortPaymentsDesc(payments)) {
    const key = startOfDay(payment.receivedAt).toISOString();
    const group = groups.get(key) ?? [];
    group.push(payment);
    groups.set(key, group);
  }

  return Array.from(groups, ([key, data]) => ({
    key,
    title: formatDayLabel(key),
    total: sumAmounts(data),
    data,
  }));
}

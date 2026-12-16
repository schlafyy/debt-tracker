// Pure functions: no DOM, no storage. Money is whole hundredths of the debt's currency (bani or euro cents) so sums never drift.
// Dates are 'YYYY-MM-DD' strings in the phone's local time.

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Days from a to b (negative when b is earlier).
export const daysBetween = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };

// The date n months after `first`, on the same day of the month, or the month's last day when it is shorter.
export function addMonths(first, n) {
  const [y, m, d] = ymd(first);
  const last = new Date(Date.UTC(y, m + n + 1, 0)).getUTCDate();
  const at = new Date(Date.UTC(y, m + n, Math.min(d, last)));
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
}

export const addDays = (day, n) => { const [y, m, d] = ymd(day); const at = new Date(Date.UTC(y, m, d + n)); return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`; };

export const paidOf = (debt) => debt.payments.reduce((s, p) => s + p.amount, 0);

// Where a debt stands today.
// Monthly or weekly: every full payment moves the next due date one month or week on, so paying early counts.
// A repeating payment with no total (like rent) never ends: `left` is null.
export function status(debt, today) {
  const paid = paidOf(debt);
  const left = debt.total == null ? null : Math.max(0, debt.total - paid);
  if (left === 0) return { paid, left, done: true, nextDue: null, nextAmount: 0, days: null };
  let nextDue = debt.due, nextAmount = left;
  if (debt.kind !== 'once') {
    const covered = Math.floor(paid / debt.installment);
    nextDue = debt.kind === 'weekly' ? addDays(debt.due, 7 * covered) : addMonths(debt.due, covered);
    nextAmount = debt.installment - (paid - covered * debt.installment);
    if (left != null) nextAmount = Math.min(nextAmount, left);
  }
  return { paid, left, done: false, nextDue, nextAmount, days: daysBetween(today, nextDue) };
}

// Unpaid debts by next due date (soonest first), then paid-off ones.
export function sorted(debts, today) {
  const rows = debts.map((debt) => ({ debt, s: status(debt, today) }));
  const open = rows.filter((r) => !r.s.done).sort((a, b) => a.s.nextDue.localeCompare(b.s.nextDue) || a.debt.name.localeCompare(b.debt.name));
  return { open, done: rows.filter((r) => r.s.done) };
}

// What is left, per currency. A debt without `cur` is in lei (saved before euro debts existed).
export const totalsByCur = (rows) => rows.reduce((t, r) => { t[r.debt.cur ?? 'lei'] += r.s.left ?? 0; return t; }, { lei: 0, eur: 0 });
// Both totals as one figure in `to`, the other currency converted at `rate` (lei for one euro).
export const combined = ({ lei, eur }, to, rate) => (to === 'eur' ? eur + Math.round(lei / rate) : lei + Math.round(eur * rate));

// A typed amount in lei to bani; NaN when it is not a positive amount.
export const toBani = (lei) => (Number.isFinite(lei) && lei > 0 ? Math.round(lei * 100) : NaN);

// Checks a backup file's contents before it replaces anything.
export function validDebts(list) {
  return Array.isArray(list) && list.every((d) => d && typeof d.id === 'string' && typeof d.name === 'string'
    && (d.cur === undefined || d.cur === 'lei' || d.cur === 'eur') && (Number.isInteger(d.total) ? d.total > 0 : d.total == null && d.kind !== 'once') && /^\d{4}-\d\d-\d\d$/.test(d.due)
    && (d.kind === 'once' || ((d.kind === 'monthly' || d.kind === 'weekly') && Number.isInteger(d.installment) && d.installment > 0))
    && Array.isArray(d.payments) && d.payments.every((p) => Number.isInteger(p.amount) && p.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(p.date)));
}

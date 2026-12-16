// Pure functions: no DOM, no storage. Money is whole bani (1 leu = 100 bani) so sums never drift.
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

export const paidOf = (debt) => debt.payments.reduce((s, p) => s + p.amount, 0);

// Where a debt stands today.
// Monthly: every full installment paid moves the next due date one month on, so paying early counts.
export function status(debt, today) {
  const paid = paidOf(debt);
  const left = Math.max(0, debt.total - paid);
  if (left === 0) return { paid, left, done: true, nextDue: null, nextAmount: 0, days: null };
  let nextDue = debt.due, nextAmount = left;
  if (debt.kind === 'monthly') {
    const covered = Math.floor(paid / debt.installment);
    nextDue = addMonths(debt.due, covered);
    nextAmount = Math.min(debt.installment - (paid - covered * debt.installment), left);
  }
  return { paid, left, done: false, nextDue, nextAmount, days: daysBetween(today, nextDue) };
}

// Unpaid debts by next due date (soonest first), then paid-off ones.
export function sorted(debts, today) {
  const rows = debts.map((debt) => ({ debt, s: status(debt, today) }));
  const open = rows.filter((r) => !r.s.done).sort((a, b) => a.s.nextDue.localeCompare(b.s.nextDue) || a.debt.name.localeCompare(b.debt.name));
  return { open, done: rows.filter((r) => r.s.done) };
}

export const totalLeft = (rows) => rows.reduce((s, r) => s + r.s.left, 0);

// A typed amount in lei to bani; NaN when it is not a positive amount.
export const toBani = (lei) => (Number.isFinite(lei) && lei > 0 ? Math.round(lei * 100) : NaN);

// Euro: amounts stay stored in lei; `rate` is lei for one euro.
export const toEuroCents = (bani, rate) => Math.round(bani / rate);
// A typed amount in the shown currency to bani (NaN when not a positive amount).
export const fromTyped = (value, cur, rate) => (cur === 'eur' ? Math.round(toBani(value) * rate) : toBani(value));
// Euro typed back into lei can miss the lei figure it was shown from by a few bani;
// within one euro cent, take that figure so a debt can still reach exactly zero.
export const snap = (bani, targets, rate) => targets.find((x) => Math.abs(x - bani) <= Math.ceil(rate)) ?? bani;

// Checks a backup file's contents before it replaces anything.
export function validDebts(list) {
  return Array.isArray(list) && list.every((d) => d && typeof d.id === 'string' && typeof d.name === 'string'
    && Number.isInteger(d.total) && d.total > 0 && /^\d{4}-\d\d-\d\d$/.test(d.due)
    && (d.kind === 'once' || (d.kind === 'monthly' && Number.isInteger(d.installment) && d.installment > 0))
    && Array.isArray(d.payments) && d.payments.every((p) => Number.isInteger(p.amount) && p.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(p.date)));
}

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

// The k-th payment date of a repeating debt, counted from its `due` (k = 0).
export const periodDate = (debt, k) => (debt.kind === 'weekly' ? addDays(debt.due, 7 * k) : addMonths(debt.due, k));

// Where a debt stands today.
// Monthly or weekly: every full payment moves the next due date one month or week on, so paying early counts.
// A repeating payment with no total (like rent) never ends: `left` is null.
// `offset` is what was paid before the terms last changed: those payments belong to earlier periods,
// so a new price or day applies from the next payment on.
export function status(debt, today) {
  const paid = paidOf(debt);
  const left = debt.total == null ? null : Math.max(0, debt.total - paid);
  if (left === 0) return { paid, left, done: true, nextDue: null, nextAmount: 0, days: null, covered: 0 };
  let nextDue = debt.due, nextAmount = left, covered = 0;
  if (debt.kind !== 'once') {
    const since = paid - (debt.offset ?? 0);
    covered = Math.floor(since / debt.installment);
    nextDue = periodDate(debt, covered);
    nextAmount = debt.installment - (since - covered * debt.installment);
    if (left != null) nextAmount = Math.min(nextAmount, left);
  }
  return { paid, left, done: false, nextDue, nextAmount, days: daysBetween(today, nextDue), covered };
}

// The `offset` for new terms: everything paid except the part toward the current, unfinished period.
export function carried(debt) {
  const paid = paidOf(debt);
  if (debt.kind === 'once') return paid;
  const since = paid - (debt.offset ?? 0);
  return paid - (since - Math.floor(since / debt.installment) * debt.installment);
}

// The date of the last payment of a repeating debt with a total; null when there is none.
export function lastDue(debt, s) {
  if (debt.kind === 'once' || s.done || s.left == null) return null;
  return periodDate(debt, s.covered + Math.ceil((s.left - s.nextAmount) / debt.installment));
}

// Each payment that falls due on or before `end`, counting what is already late: [{ date, amount }].
export function dueItems(debt, s, end) {
  if (s.done || s.nextDue > end) return [];
  const items = [{ date: s.nextDue, amount: s.nextAmount }];
  if (debt.kind !== 'once') for (let k = s.covered + 1; periodDate(debt, k) <= end; k++) items.push({ date: periodDate(debt, k), amount: debt.installment });
  if (s.left == null) return items;
  let left = s.left; // a debt with a total stops at what is left
  return items.map((i) => { const amount = Math.min(i.amount, left); left -= amount; return { ...i, amount }; }).filter((i) => i.amount > 0);
}
export const dueBy = (debt, s, end) => dueItems(debt, s, end).reduce((sum, i) => sum + i.amount, 0);

// Sunday of this week (weeks run Monday to Sunday) and the last day of this month.
export const weekEnd = (day) => addDays(day, (7 - new Date(day + 'T12:00').getDay()) % 7);
export const monthEnd = (day) => addDays(addMonths(day.slice(0, 8) + '01', 1), -1);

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
    && (d.offset === undefined || Number.isInteger(d.offset))
    && Array.isArray(d.payments) && d.payments.every((p) => Number.isInteger(p.amount) && p.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(p.date)));
}

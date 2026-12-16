// node test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addDays, addMonths, daysBetween, status, sorted, totalsByCur, combined, toBani, validDebts, carried, lastDue, dueBy, dueItems, weekEnd, monthEnd } from './logic.js';
import RO from './ro.js';

assert.equal(addMonths('2026-01-31', 1), '2026-02-28'); // short month: last day
assert.equal(addMonths('2026-01-31', 2), '2026-03-31'); // and back to the 31st after it
assert.equal(addMonths('2026-11-25', 2), '2027-01-25'); // across the year
assert.equal(daysBetween('2026-12-16', '2026-12-20'), 4);
assert.equal(daysBetween('2026-12-16', '2026-12-10'), -6);
assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2); // daylight saving change in between

// Car loan: 30,000 lei left, 1,250 a month from 25 Dec
const car = { kind: 'monthly', total: 3000000, installment: 125000, due: '2026-12-25', payments: [] };
let s = status(car, '2026-12-16');
assert.deepEqual([s.left, s.nextDue, s.nextAmount, s.days, s.done], [3000000, '2026-12-25', 125000, 9, false]);
car.payments.push({ amount: 125000, date: '2026-12-20' }); // paid early: next one is January
s = status(car, '2026-12-21');
assert.deepEqual([s.left, s.nextDue, s.nextAmount], [2875000, '2027-01-25', 125000]);
car.payments.push({ amount: 50000, date: '2027-01-10' }); // part of January's payment
assert.deepEqual([status(car, '2027-01-10').nextDue, status(car, '2027-01-10').nextAmount], ['2027-01-25', 75000]);
assert.equal(status(car, '2027-01-30').days, -5); // January not fully paid: 5 days late

// The last installment is only what is left.
const small = { kind: 'monthly', total: 100000, installment: 30000, due: '2026-01-05', payments: [{ amount: 90000, date: '2026-03-05' }] };
assert.deepEqual([status(small, '2026-03-06').nextAmount, status(small, '2026-03-06').nextDue], [10000, '2026-04-05']);

// One-date debt, paid off
const andrei = { kind: 'once', total: 100000, due: '2026-12-31', payments: [{ amount: 40000, date: '2026-12-02' }] };
assert.deepEqual([status(andrei, '2026-12-16').nextAmount, status(andrei, '2026-12-16').days], [60000, 15]);
andrei.payments.push({ amount: 60000, date: '2026-12-16' });
assert.equal(status(andrei, '2026-12-16').done, true);

// Order: soonest first, paid off apart, total counts open debts only
const phone = { name: 'Phone', kind: 'once', total: 8900, due: '2026-12-20', payments: [] };
const list = sorted([{ name: 'Car', ...car }, andrei, phone], '2026-12-16');
assert.deepEqual(list.open.map((r) => r.debt.name ?? 'x'), ['Phone', 'Car']);
assert.equal(list.done.length, 1);
assert.deepEqual(totalsByCur(list.open), { lei: 8900 + 2825000, eur: 0 });

assert.equal(toBani(1250.5), 125050);
assert.equal(toBani(0.1 + 0.2), 30); // no float drift
assert.ok(Number.isNaN(toBani(0)) && Number.isNaN(toBani(NaN)) && Number.isNaN(toBani(-5)));

// Weekly rent with no end: 250 € every Monday from 21 Dec 2026
assert.equal(addDays('2026-12-28', 7), '2027-01-04');
const rent = { kind: 'weekly', cur: 'eur', total: null, installment: 25000, due: '2026-12-21', payments: [] };
let r = status(rent, '2026-12-16');
assert.deepEqual([r.left, r.done, r.nextDue, r.nextAmount, r.days], [null, false, '2026-12-21', 25000, 5]);
rent.payments.push({ amount: 25000, date: '2026-12-21' }, { amount: 10000, date: '2026-12-27' });
r = status(rent, '2027-01-01');
assert.deepEqual([r.nextDue, r.nextAmount, r.days], ['2026-12-28', 15000, -4]); // week two only partly paid: late
assert.deepEqual(totalsByCur([{ debt: rent, s: r }]), { lei: 0, eur: 0 }); // never-ending payments are not in the total
// Weekly with a total: the last payment is only what is left
const tv = { kind: 'weekly', total: 30000, installment: 20000, due: '2026-12-07', payments: [{ amount: 20000, date: '2026-12-07' }] };
assert.deepEqual([status(tv, '2026-12-10').nextDue, status(tv, '2026-12-10').nextAmount], ['2026-12-14', 10000]);
assert.equal(validDebts([{ id: 'r', name: 'Rent', kind: 'weekly', total: null, installment: 25000, due: '2026-12-21', payments: [] }]), true);
assert.equal(validDebts([{ id: 'r', name: 'x', kind: 'once', total: null, due: '2026-12-21', payments: [] }]), false); // one date needs an amount

// Rent goes from 250 to 270 after two paid weeks: those weeks stay paid, the new price starts next Monday.
const rise = { kind: 'weekly', total: null, installment: 25000, due: '2026-12-07', payments: [{ amount: 25000, date: '2026-12-07' }, { amount: 25000, date: '2026-12-14' }, { amount: 5000, date: '2026-12-18' }] };
let rs = status(rise, '2026-12-19');
assert.deepEqual([rs.nextDue, rs.nextAmount], ['2026-12-21', 20000]); // 50 already toward the 21st
Object.assign(rise, { installment: 27000, due: rs.nextDue, offset: carried(rise) });
rs = status(rise, '2026-12-19');
assert.deepEqual([rs.nextDue, rs.nextAmount, rs.days], ['2026-12-21', 22000, 2]); // not late, the 50 still counts
rise.payments.push({ amount: 22000, date: '2026-12-21' });
assert.equal(status(rise, '2026-12-21').nextDue, '2026-12-28');
assert.equal(carried({ kind: 'once', payments: [{ amount: 7 }] }), 7);

// Car loan: 5,750 € left at 250 € a month from 25 Dec 2026, so 23 payments: the last on 25 Oct 2028.
const loan = { kind: 'monthly', total: 600000, installment: 25000, due: '2026-11-25', payments: [{ amount: 25000, date: '2026-11-24' }] };
const ls = status(loan, '2026-12-16');
assert.equal(lastDue(loan, ls), '2028-10-25');
assert.equal(lastDue({ ...loan, total: 30000 }, status({ ...loan, total: 30000 }, '2026-12-16')), '2026-12-25'); // 50 € left: next is the last
assert.equal(lastDue(rent, r), null); // no end
assert.equal(lastDue(andrei, status(andrei, '2026-12-16')), null);

// Due by Sunday 20 Dec and by 31 Dec, counting what is late
assert.deepEqual([weekEnd('2026-12-16'), weekEnd('2026-12-20'), weekEnd('2026-12-21')], ['2026-12-20', '2026-12-20', '2026-12-27']);
assert.deepEqual([monthEnd('2026-12-16'), monthEnd('2027-02-03')], ['2026-12-31', '2027-02-28']);
assert.equal(dueBy(loan, ls, '2026-12-20'), 0);
assert.equal(dueBy(loan, ls, '2026-12-31'), 25000);
const weekly = { kind: 'weekly', total: null, installment: 25000, due: '2026-12-07', payments: [{ amount: 25000, date: '2026-12-07' }] };
const ws = status(weekly, '2026-12-16'); // the 14th is late
assert.equal(dueBy(weekly, ws, '2026-12-20'), 25000);
assert.equal(dueBy(weekly, ws, '2026-12-31'), 25000 * 3); // 14th (late), 21st, 28th
assert.equal(dueBy({ ...weekly, total: 60000 }, status({ ...weekly, total: 60000 }, '2026-12-16'), '2026-12-31'), 35000); // capped at what is left
assert.equal(dueBy(phone, status(phone, '2026-12-16'), '2026-12-20'), 8900);
assert.deepEqual(dueItems(weekly, ws, '2026-12-31').map((i) => i.date), ['2026-12-14', '2026-12-21', '2026-12-28']);
assert.deepEqual(dueItems({ ...weekly, total: 60000 }, status({ ...weekly, total: 60000 }, '2026-12-16'), '2026-12-31'), [{ date: '2026-12-14', amount: 25000 }, { date: '2026-12-21', amount: 10000 }]); // stops at what is left

// A euro debt beside lei ones: kept apart, and added at the rate only for the one total.
const euroCar = { debt: { cur: 'eur' }, s: { left: 250000 } }; // 2,500 €
const sums = totalsByCur([...list.open, euroCar]);
assert.deepEqual(sums, { lei: 2833900, eur: 250000 });
assert.equal(combined(sums, 'lei', 5), 2833900 + 1250000); // 2,500 € = 12,500 lei at 5
assert.equal(combined(sums, 'eur', 5), 250000 + 566780); // 28,339 lei = 5,667.80 €
assert.equal(validDebts([{ id: 'e', name: 'x', cur: 'eur', kind: 'once', total: 5, due: '2026-12-25', payments: [] }]), true);
assert.equal(validDebts([{ id: 'e', name: 'x', cur: 'usd', kind: 'once', total: 5, due: '2026-12-25', payments: [] }]), false);

const good = [{ id: 'a', name: 'Car', kind: 'monthly', total: 100, installment: 10, due: '2026-12-25', payments: [{ amount: 10, date: '2026-12-01' }] }];
assert.equal(validDebts(good), true);
assert.equal(validDebts([{ ...good[0], installment: undefined }]), false); // monthly needs an installment
assert.equal(validDebts([{ ...good[0], payments: [{ amount: 1.5, date: '2026-12-01' }] }]), false);
assert.equal(validDebts({}), false);

// Every text the app can show has a Romanian version.
const used = [
  ...readFileSync('index.html', 'utf8').matchAll(/data-t>([^<]+)</g),
  ...readFileSync('app.js', 'utf8').matchAll(/\bt\('([^']+)'/g),
].map((m) => m[1]);
assert.ok(used.length > 40, 'found the strings');
assert.deepEqual(used.filter((s) => !(s in RO)), [], 'strings missing from ro.js');
assert.deepEqual(Object.keys(RO).filter((s) => !used.includes(s)), [], 'ro.js entries nothing uses');
for (const [en, ro] of Object.entries(RO)) assert.deepEqual(ro.match(/\{\d\}/g)?.sort(), en.match(/\{\d\}/g)?.sort(), 'placeholders match: ' + en);

console.log('ok');

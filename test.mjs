// node test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addMonths, daysBetween, status, sorted, totalLeft, toBani, validDebts, toEuroCents, fromTyped, snap } from './logic.js';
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
assert.equal(totalLeft(list.open), 8900 + 2825000);

assert.equal(toBani(1250.5), 125050);
assert.equal(toBani(0.1 + 0.2), 30); // no float drift
assert.ok(Number.isNaN(toBani(0)) && Number.isNaN(toBani(NaN)) && Number.isNaN(toBani(-5)));

// Euro at 5.3463 lei: 1,000 lei is 187.05 €, and 187.05 € typed back is 1,000.03 lei, which snaps to 1,000.
const rate = 5.3463;
assert.equal(toEuroCents(100000, rate), 18705);
assert.equal(fromTyped(187.05, 'eur', rate), 100003);
assert.equal(fromTyped(187.05, 'lei', rate), 18705);
assert.ok(Number.isNaN(fromTyped(0, 'eur', rate)));
assert.equal(snap(100003, [125000, 100000], rate), 100000);
assert.equal(snap(99000, [125000, 100000], rate), 99000); // a real difference is kept
for (let bani = 100; bani < 300000; bani += 997) { // every shown euro amount comes back within the snap
  const back = fromTyped(toEuroCents(bani, rate) / 100, 'eur', rate);
  assert.equal(snap(back, [bani], rate), bani);
}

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

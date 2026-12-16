import { dayKey, daysBetween, status, sorted, totalsByCur, combined, toBani, validDebts, carried, lastDue, dueBy, dueItems, weekEnd, monthEnd } from './logic.js';
import RO from './ro.js';

const $ = (id) => document.getElementById(id);
const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem('debt.' + k)) ?? fallback; } catch { return fallback; } };
const save = (k, v) => localStorage.setItem('debt.' + k, JSON.stringify(v));

let debts = load('debts', []);
let lang = load('lang', navigator.language?.startsWith('ro') ? 'ro' : 'en');
let cur = load('cur', 'lei'); // the currency of the combined total at the top; each debt keeps its own
let fx = load('fx', null); // { rate: lei per euro, date: the rate's day, checked: the day it was fetched }
const t = (text, ...args) => ((lang === 'ro' && RO[text]) || text).replace(/\{(\d)\}/g, (_, i) => args[i]);
const locale = () => (lang === 'ro' ? 'ro-RO' : 'en-GB');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const store = () => save('debts', debts);

// ---------- Formatting ----------

const lei = (bani) => (bani / 100).toLocaleString(locale(), { minimumFractionDigits: bani % 100 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0lei'; // the unit never wraps away from its number
const curOf = (debt) => debt.cur ?? 'lei';
const shown = () => (cur === 'eur' && fx ? 'eur' : 'lei');
const money = (n, c = 'lei') => (c === 'eur' ? (n / 100).toLocaleString(locale(), { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: n % 100 ? 2 : 0 }) : lei(n));
const forInput = (n) => (n / 100).toFixed(2).replace(/\.00$/, '');
const curLabels = (form, c) => { for (const e of form.querySelectorAll('.curName')) e.textContent = c === 'eur' ? '€' : 'lei'; };
function date(s, withYear) {
  const d = new Date(s + 'T12:00');
  const opts = { day: 'numeric', month: 'short' };
  if (withYear || Math.abs(d - new Date()) > 300 * 864e5) opts.year = 'numeric';
  return d.toLocaleDateString(locale(), opts);
}
const when = (days) => new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' }).format(days, 'day');
// late, soon (within 3 days) or nothing: the colour of the due date
const urgency = (s) => (s.done ? '' : s.days < 0 ? 'late' : s.days <= 3 ? 'soon' : '');
const weekday = (day) => new Date(day + 'T12:00').toLocaleDateString(locale(), { weekday: 'long' });
const monthYear = (day) => new Date(day + 'T12:00').toLocaleDateString(locale(), { month: 'short', year: 'numeric' });
// the list's short terms: for an installment debt, when it ends instead of the due day the stub already shows
function shortTerms(d, s) {
  const last = lastDue(d, s);
  if (!last) return terms(d);
  return d.kind === 'weekly' ? t('{0} a week, last payment {1}', money(d.installment, curOf(d)), date(last))
    : t('{0} a month, last payment {1}', money(d.installment, curOf(d)), monthYear(last));
}
const terms = (d) => (d.kind === 'monthly' ? t('{0} a month, due on day {1}', money(d.installment, curOf(d)), +d.due.slice(8))
  : d.kind === 'weekly' ? t('{0} a week, every {1}', money(d.installment, curOf(d)), weekday(d.due))
  : t('One payment'));

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ---------- Language ----------

function applyLang() {
  document.documentElement.lang = lang;
  for (const e of document.querySelectorAll('[data-t]')) {
    e.dataset.en ??= e.textContent;
    e.textContent = t(e.dataset.en);
  }
  $('langBtn').textContent = lang === 'ro' ? 'English' : 'Română';
  $('curSwitch').setAttribute('aria-label', t('Currency'));
  applyCur();
}

// ---------- Currency ----------

function applyCur() {
  for (const b of $('curSwitch').children) b.setAttribute('aria-pressed', b.dataset.cur === shown());
  $('rateNote').textContent = fx
    ? t('The total at the top adds lei and euro debts at the European Central Bank rate of {0}: 1 € = {1} lei.', date(fx.date, true), fx.rate.toLocaleString(locale(), { maximumFractionDigits: 4 }))
    : t('The total at the top adds lei and euro debts at the European Central Bank’s daily rate.');
  render();
}

// Today's rate, once a day; offline, the last one fetched is used.
async function getRate() {
  if (fx?.checked === dayKey()) return;
  try {
    const j = await (await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=RON')).json();
    if (!(j.rates?.RON > 0)) throw new Error('no rate');
    fx = { rate: j.rates.RON, date: j.date, checked: dayKey() };
    save('fx', fx);
  } catch { /* keep the last rate */ }
}

for (const b of $('curSwitch').children) {
  b.onclick = async () => {
    if (b.dataset.cur === 'eur') await getRate();
    if (b.dataset.cur === 'eur' && !fx) return alert(t('Could not get the euro exchange rate. Connect to the internet and try again.'));
    cur = b.dataset.cur;
    save('cur', cur);
    applyCur();
  };
}
$('langBtn').onclick = () => { lang = lang === 'ro' ? 'en' : 'ro'; save('lang', lang); applyLang(); };

// ---------- Screens ----------

const current = () => debts.find((d) => d.id === decodeURIComponent(location.hash.slice(1)));

function render() {
  const today = dayKey();
  const debt = current();
  $('listView').hidden = !!debt;
  $('detailView').hidden = !debt;
  $('backBtn').hidden = !debt;
  $('addBtn').hidden = !!debt;
  $('editBtn').hidden = !debt;
  $('curSwitch').hidden = $('dueRow').hidden = !!debt; // both belong to the list's totals
  if (debt) return renderDetail(debt, today);

  $('title').textContent = t('Debt tracker');
  const { open, done } = sorted(debts, today);
  const next = open[0];
  totalBox(open);
  $('dueRow').hidden = !open.length;
  $('dueWeek').textContent = joint(dueSums(open, weekEnd(today)));
  $('dueMonth').textContent = joint(dueSums(open, monthEnd(today)));
  if (next) box(2, next.s.days < 0 ? t('Late since') : t('Next payment'), date(next.s.nextDue), `${when(next.s.days)}\u00a0· ${money(next.s.nextAmount, curOf(next.debt))}\u00a0· ${next.debt.name}`, urgency(next.s));
  else box(2, t('Next payment'), '—', '');

  $('debts').replaceChildren(...open.map(row));
  $('empty').hidden = debts.length > 0;
  $('paidOff').hidden = !done.length;
  $('paidOffSum').textContent = t('Paid off ({0})', done.length);
  $('doneDebts').replaceChildren(...done.map(row));
  $('payBtn').disabled = !open.length;
}

// Lei and euro debts as one total in the switch's currency, with the two parts underneath.
// Without a rate yet the two cannot be added, so the euro part is shown on its own.
function totalBox(open) {
  const sums = totalsByCur(open), both = sums.lei > 0 && sums.eur > 0;
  const count = open.length > 1 ? t('{0} debts', open.length) : open.length ? t('1 debt') : t('Nothing owed');
  if (!fx) return box(1, t('Total to pay'), sums.eur && !sums.lei ? money(sums.eur, 'eur') : money(sums.lei), both ? `+ ${money(sums.eur, 'eur')}` : count);
  const to = shown(), other = to === 'eur' ? 'lei' : 'eur';
  const sub = both ? `${money(sums.lei)} + ${money(sums.eur, 'eur')}` : sums[other] ? `= ${money(sums[other], other)}` : count;
  // a converted total is approximate, so it is shown in whole lei or euro
  const total = sums[other] ? Math.round(combined(sums, to, fx.rate) / 100) * 100 : sums[to];
  box(1, t('Total to pay'), money(total, to), sub);
}

// What falls due by `end` across open debts, per currency.
// The sheet behind "Due this week" / "Due this month": every payment in that span, soonest first.
function openDue(end, title, none) {
  const today = dayKey(), open = sorted(debts, today).open;
  const items = open.flatMap(({ debt, s }) => dueItems(debt, s, end).map((i) => ({ ...i, debt })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.debt.name.localeCompare(b.debt.name));
  $('dueTitle').textContent = title;
  $('dueTotal').textContent = items.length ? t('{0} in all', joint(dueSums(open, end))) : none;
  $('dueList').replaceChildren(...items.map((i) => {
    const days = daysBetween(today, i.date), li = el('li'), a = el('a', days < 0 ? 'late' : days <= 3 ? 'soon' : '');
    a.href = '#' + encodeURIComponent(i.debt.id);
    a.onclick = () => $('dueDlg').close();
    const what = el('span', 'what');
    what.append(el('span', 'nm', i.debt.name), el('span', 'dt', `${date(i.date)} · ${when(days)}`));
    a.append(what, el('b', '', money(i.amount, curOf(i.debt))));
    li.append(a);
    return li;
  }));
  $('dueDlg').showModal();
}
$('dueWeekBtn').onclick = () => openDue(weekEnd(dayKey()), t('To pay this week'), t('Nothing due this week.'));
$('dueMonthBtn').onclick = () => openDue(monthEnd(dayKey()), t('To pay this month'), t('Nothing due this month.'));

const dueSums = (open, end) => open.reduce((t, r) => { t[curOf(r.debt)] += dueBy(r.debt, r.s, end); return t; }, { lei: 0, eur: 0 });

// Lei and euro as one figure in the switch's currency (whole units when converted);
// without a rate they cannot be added, so they are written side by side.
function joint(sums) {
  const to = shown(), other = to === 'eur' ? 'lei' : 'eur';
  if (!sums[other]) return money(sums[to], to);
  if (!fx) return sums.lei ? `${money(sums.lei)} + ${money(sums.eur, 'eur')}` : money(sums.eur, 'eur');
  return money(Math.round(combined(sums, to, fx.rate) / 100) * 100, to);
}

function box(n, label, value, sub, cls = '') {
  $(`box${n}Lab`).textContent = label;
  $(`box${n}`).textContent = value;
  $(`box${n}`).className = (n === 1 ? 'big ' : 'mid ') + cls;
  $(`box${n}Sub`).textContent = sub;
}

// One debt as a bill row with its tear-off stub.
function row({ debt, s }) {
  const li = el('li');
  const a = el('a', 'bill ' + urgency(s));
  a.href = '#' + encodeURIComponent(debt.id);
  const body = el('div', 'b');
  body.append(el('div', 'n', debt.name), el('div', 'meta', shortTerms(debt, s)));
  const amt = el('div', 'amt');
  const c = curOf(debt);
  if (s.left == null) {
    amt.append(el('b', '', money(s.nextAmount, c)), el('span', '', t('next payment')));
    body.append(amt);
  } else {
    amt.append(el('b', '', money(s.left, c)), el('span', '', t('of {0}', money(debt.total, c))));
    const track = el('div', 'track'), fill = el('i');
    fill.style.width = (100 * s.paid / debt.total).toFixed(1) + '%';
    track.append(fill);
    body.append(amt, track);
  }
  const stub = el('div', 'stub');
  if (s.done) stub.append(el('div', 'lab', t('Paid off')), el('div', 'd', date(debt.payments.map((p) => p.date).sort().at(-1))));
  else stub.append(el('div', 'lab', s.days < 0 ? t('Late') : t('Due')), el('div', 'd', date(s.nextDue)), el('div', 'rel', when(s.days)), el('div', 'bc'));
  a.append(body, stub);
  li.append(a);
  return li;
}

function renderDetail(debt, today) {
  const s = status(debt, today), c = curOf(debt);
  $('title').textContent = debt.name;
  if (s.left == null) box(1, t('Paid so far'), money(s.paid, c), t('No end amount'));
  else box(1, t('Left to pay'), money(s.left, c), t('{0} paid of {1}', money(s.paid, c), money(debt.total, c)));
  if (s.done) box(2, t('Next payment'), t('Paid off'), '');
  else box(2, s.days < 0 ? t('Late since') : t('Next payment'), date(s.nextDue), `${money(s.nextAmount, c)} · ${when(s.days)}`, urgency(s));
  const last = lastDue(debt, s);
  $('dTerms').textContent = last ? `${terms(debt)} · ${t('last payment {0}', date(last, true))}` : terms(debt);
  $('dBar').parentElement.hidden = s.left == null;
  if (s.left != null) $('dBar').style.width = (100 * s.paid / debt.total).toFixed(1) + '%';
  const pays = [...debt.payments].sort((a, b) => b.date.localeCompare(a.date));
  $('history').replaceChildren(...pays.map((p) => {
    const li = el('li');
    const x = el('button', 'icon');
    x.type = 'button';
    x.setAttribute('aria-label', t('Remove payment'));
    x.innerHTML = '<svg><use href="#i-x"/></svg>';
    x.onclick = () => {
      if (!confirm(t('Remove the payment of {0} from {1}?', money(p.amount, c), date(p.date, true)))) return;
      debt.payments = debt.payments.filter((q) => q !== p);
      store();
      render();
    };
    li.append(el('span', 'hd', date(p.date, true)), el('b', '', money(p.amount, c)), x);
    return li;
  }));
  $('historyEmpty').hidden = pays.length > 0;
  $('payBtn').disabled = s.done;
}

window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
$('backBtn').onclick = () => history.length > 1 ? history.back() : (location.hash = '');

// ---------- Add or edit a debt ----------

const debtDlg = $('debtDlg'), debtForm = $('debtForm'), df = debtForm.elements;
let editing = null;

function openDebt(debt) {
  editing = debt;
  $('debtTitle').textContent = debt ? t('Edit debt') : t('New debt');
  debtForm.reset();
  $('debtErr').textContent = '';
  if (debt) {
    df.name.value = debt.name;
    df.kind.value = debt.kind;
    df.cur.value = curOf(debt);
    df.total.value = debt.total == null ? '' : forInput(debt.total);
    df.installment.value = debt.installment ? forInput(debt.installment) : '';
    const s = status(debt, dayKey());
    df.due.value = s.done ? debt.due : s.nextDue;
  } else df.due.value = dayKey();
  // amounts are kept in the debt's currency, so it is fixed once payments exist
  for (const r of df.cur) r.disabled = !!debt?.payments.length;
  debtForm.dataset.kind = df.kind.value;
  curLabels(debtForm, df.cur.value);
  debtDlg.showModal();
}
$('addBtn').onclick = $('firstBtn').onclick = () => openDebt(null);
$('editBtn').onclick = () => openDebt(current());
for (const r of df.kind) r.onchange = () => { debtForm.dataset.kind = df.kind.value; };
for (const r of df.cur) r.onchange = () => curLabels(debtForm, df.cur.value);

debtForm.onsubmit = (ev) => {
  const kind = df.kind.value;
  // a repeating payment may leave the total empty: it has no end, like rent
  const total = kind !== 'once' && df.total.value.trim() === '' ? null : toBani(df.total.valueAsNumber);
  const installment = kind !== 'once' ? toBani(df.installment.valueAsNumber) : undefined;
  const err = (msg) => { ev.preventDefault(); $('debtErr').textContent = msg; };
  if (!df.name.value.trim()) return err(t('Give the debt a name.'));
  if (total !== null && !total) return err(t('Type the amount left to pay.'));
  if (kind !== 'once' && !installment) return err(t('Type the amount of each payment.'));
  if (!df.due.value) return err(t('Pick a date.'));
  const fields = { name: df.name.value.trim(), cur: df.cur.value, kind, total, installment, due: df.due.value };
  if (editing) {
    if (total !== null && total < editing.payments.reduce((s, p) => s + p.amount, 0)) return err(t('That is less than you have already paid on it.'));
    if (kind !== 'once') fields.offset = carried(editing); // payments so far stay with the weeks or months they paid
    Object.assign(editing, fields);
    if (kind === 'once') delete editing.offset;
  } else debts.push({ id: uid(), ...fields, payments: [], created: dayKey() });
  store();
  if (fields.cur === 'eur') getRate().then(render); // the total needs the rate
  render();
};

// ---------- Log a payment ----------

const payDlg = $('payDlg'), payForm = $('payForm'), pf = payForm.elements;

function payHint() {
  const debt = debts.find((d) => d.id === pf.debt.value);
  if (!debt) return;
  const s = status(debt, dayKey());
  const amount = toBani(pf.amount.valueAsNumber) || 0, c = curOf(debt);
  const over = s.left != null && amount > s.left;
  $('payHint').textContent = over ? ''
    : s.left == null ? t('{0} paid so far, {1} after this payment.', money(s.paid, c), money(s.paid + amount, c))
    : t('{0} left now, {1} after this payment.', money(s.left, c), money(s.left - amount, c));
  $('payErr').textContent = over ? t('That is more than is left on this debt ({0}).', money(s.left, c)) : '';
}

$('payBtn').onclick = () => {
  const today = dayKey();
  const open = sorted(debts, today).open;
  const here = current();
  pf.debt.replaceChildren(...open.map(({ debt }) => new Option(debt.name, debt.id)));
  pf.debt.value = (here && !status(here, today).done ? here : open[0].debt).id;
  pf.date.value = today;
  $('payErr').textContent = '';
  prefill();
  payDlg.showModal();
};
function prefill() {
  const s = status(debts.find((d) => d.id === pf.debt.value), dayKey());
  pf.amount.value = forInput(s.nextAmount);
  curLabels(payForm, curOf(debts.find((d) => d.id === pf.debt.value)));
  payHint();
}
pf.debt.onchange = prefill;
pf.amount.oninput = payHint;

payForm.onsubmit = (ev) => {
  payHint(); // the hint must match the amount being saved, however it was typed
  const debt = debts.find((d) => d.id === pf.debt.value);
  const amount = toBani(pf.amount.valueAsNumber);
  const left = status(debt, dayKey()).left;
  const err = (msg) => { ev.preventDefault(); $('payErr').textContent = msg; };
  if (!amount) return err(t('Type the amount you paid.'));
  if (left != null && amount > left) return err(t('That is more than is left on this debt ({0}).', money(left, curOf(debt))));
  if (!pf.date.value) return err(t('Pick a date.'));
  debt.payments.push({ id: uid(), amount, date: pf.date.value });
  store();
  render();
};

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
// a tap on the dimmed backdrop closes the sheet
for (const d of [debtDlg, payDlg, $('dueDlg')]) d.onclick = (ev) => { if (ev.target === d) d.close(); };

// ---------- Delete ----------

$('deleteBtn').onclick = () => {
  const debt = current();
  if (!confirm(t('Delete “{0}” and all its payments? This cannot be undone.', debt.name))) return;
  debts = debts.filter((d) => d !== debt);
  store();
  location.hash = '';
};

// ---------- Backup ----------

const backupStatus = (msg, bad) => { $('backupStatus').textContent = msg; $('backupStatus').classList.toggle('bad', !!bad); };
$('exportBtn').onclick = () => {
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'debt-tracker', saved: dayKey(), debts, lang, cur })], { type: 'application/json' }));
  link.download = `debts-${dayKey()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  backupStatus(t('Backup saved. Keep the file somewhere other than this phone.'));
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  let data = null;
  try { data = JSON.parse(await file.text()); } catch { /* reported below */ }
  if (data?.app !== 'debt-tracker' || !validDebts(data.debts)) return backupStatus(t('That file is not a backup from this app.'), true);
  if (!confirm(t('Replace everything on this phone with the backup from {0}?', date(data.saved, true)))) return;
  save('debts', data.debts);
  if (data.lang) save('lang', data.lang);
  if (data.cur === 'lei' || data.cur === 'eur') save('cur', data.cur);
  location.reload();
};

// ---------- Start ----------

applyLang();
if (cur === 'eur' || debts.some((d) => d.cur === 'eur')) getRate().then(applyCur);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

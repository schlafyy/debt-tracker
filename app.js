import { dayKey, status, sorted, totalLeft, validDebts, toEuroCents, fromTyped, snap } from './logic.js';
import RO from './ro.js';

const $ = (id) => document.getElementById(id);
const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem('debt.' + k)) ?? fallback; } catch { return fallback; } };
const save = (k, v) => localStorage.setItem('debt.' + k, JSON.stringify(v));

let debts = load('debts', []);
let lang = load('lang', navigator.language?.startsWith('ro') ? 'ro' : 'en');
let cur = load('cur', 'lei'); // what amounts are shown and typed in; always stored in lei
let fx = load('fx', null); // { rate: lei per euro, date: the rate's day, checked: the day it was fetched }
const t = (text, ...args) => ((lang === 'ro' && RO[text]) || text).replace(/\{(\d)\}/g, (_, i) => args[i]);
const locale = () => (lang === 'ro' ? 'ro-RO' : 'en-GB');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const store = () => save('debts', debts);

// ---------- Formatting ----------

const lei = (bani) => (bani / 100).toLocaleString(locale(), { minimumFractionDigits: bani % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' lei';
const eur = () => cur === 'eur' && !!fx;
const money = (bani) => (eur() ? (toEuroCents(bani, fx.rate) / 100).toLocaleString(locale(), { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol' }) : lei(bani));
const forInput = (bani) => (eur() ? (toEuroCents(bani, fx.rate) / 100).toFixed(2) : (bani / 100).toFixed(2).replace(/\.00$/, ''));
// An amount field remembers the exact lei it was filled with, so an untouched euro figure saves without rounding.
function fillMoney(input, bani) { input.value = forInput(bani); input.dataset.pre = input.value; input.dataset.bani = bani; }
const readMoney = (input) => (input.value && input.value === input.dataset.pre ? +input.dataset.bani : fromTyped(input.valueAsNumber, eur() ? 'eur' : 'lei', fx?.rate));
function date(s, withYear) {
  const d = new Date(s + 'T12:00');
  const opts = { day: 'numeric', month: 'short' };
  if (withYear || Math.abs(d - new Date()) > 300 * 864e5) opts.year = 'numeric';
  return d.toLocaleDateString(locale(), opts);
}
const when = (days) => new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' }).format(days, 'day');
// late, soon (within 3 days) or nothing: the colour of the due date
const urgency = (s) => (s.done ? '' : s.days < 0 ? 'late' : s.days <= 3 ? 'soon' : '');
const terms = (d) => (d.kind === 'monthly' ? t('{0} a month, due on day {1}', money(d.installment), +d.due.slice(8)) : t('One payment'));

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
  for (const b of $('curSwitch').children) b.setAttribute('aria-pressed', b.dataset.cur === (eur() ? 'eur' : 'lei'));
  for (const e of document.querySelectorAll('.curName')) e.textContent = eur() ? '€' : 'lei';
  $('rateNote').textContent = fx
    ? t('Euro amounts use the European Central Bank rate of {0}: 1 € = {1} lei.', date(fx.date, true), fx.rate.toLocaleString(locale(), { maximumFractionDigits: 4 }))
    : t('Euro amounts use the European Central Bank’s daily rate.');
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
  if (debt) return renderDetail(debt, today);

  $('title').textContent = t('Debt tracker');
  const { open, done } = sorted(debts, today);
  const next = open[0];
  box(1, t('Total to pay'), money(totalLeft(open)), open.length > 1 ? t('{0} debts', open.length) : open.length ? t('1 debt') : t('Nothing owed'));
  if (next) box(2, next.s.days < 0 ? t('Late since') : t('Next payment'), date(next.s.nextDue), `${when(next.s.days)}\u00a0· ${money(next.s.nextAmount)}\u00a0· ${next.debt.name}`, urgency(next.s));
  else box(2, t('Next payment'), '—', '');

  $('debts').replaceChildren(...open.map(row));
  $('empty').hidden = debts.length > 0;
  $('paidOff').hidden = !done.length;
  $('paidOffSum').textContent = t('Paid off ({0})', done.length);
  $('doneDebts').replaceChildren(...done.map(row));
  $('payBtn').disabled = !open.length;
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
  body.append(el('div', 'n', debt.name), el('div', 'meta', terms(debt)));
  const amt = el('div', 'amt');
  amt.append(el('b', '', money(s.left)), el('span', '', t('of {0}', money(debt.total))));
  const track = el('div', 'track'), fill = el('i');
  fill.style.width = (100 * s.paid / debt.total).toFixed(1) + '%';
  track.append(fill);
  body.append(amt, track);
  const stub = el('div', 'stub');
  if (s.done) stub.append(el('div', 'lab', t('Paid off')), el('div', 'd', date(debt.payments.map((p) => p.date).sort().at(-1))));
  else stub.append(el('div', 'lab', s.days < 0 ? t('Late') : t('Due')), el('div', 'd', date(s.nextDue)), el('div', 'rel', when(s.days)), el('div', 'bc'));
  a.append(body, stub);
  li.append(a);
  return li;
}

function renderDetail(debt, today) {
  const s = status(debt, today);
  $('title').textContent = debt.name;
  box(1, t('Left to pay'), money(s.left), t('{0} paid of {1}', money(s.paid), money(debt.total)));
  if (s.done) box(2, t('Next payment'), t('Paid off'), '');
  else box(2, s.days < 0 ? t('Late since') : t('Next payment'), date(s.nextDue), `${money(s.nextAmount)} · ${when(s.days)}`, urgency(s));
  $('dTerms').textContent = terms(debt);
  $('dBar').style.width = (100 * s.paid / debt.total).toFixed(1) + '%';
  const pays = [...debt.payments].sort((a, b) => b.date.localeCompare(a.date));
  $('history').replaceChildren(...pays.map((p) => {
    const li = el('li');
    const x = el('button', 'icon');
    x.type = 'button';
    x.setAttribute('aria-label', t('Remove payment'));
    x.innerHTML = '<svg><use href="#i-x"/></svg>';
    x.onclick = () => {
      if (!confirm(t('Remove the payment of {0} from {1}?', money(p.amount), date(p.date, true)))) return;
      debt.payments = debt.payments.filter((q) => q !== p);
      store();
      render();
    };
    li.append(el('span', 'hd', date(p.date, true)), el('b', '', money(p.amount)), x);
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
  for (const i of [df.total, df.installment]) delete i.dataset.pre;
  $('debtErr').textContent = '';
  if (debt) {
    df.name.value = debt.name;
    df.kind.value = debt.kind;
    fillMoney(df.total, debt.total);
    if (debt.installment) fillMoney(df.installment, debt.installment);
    df.due.value = debt.due;
  } else df.due.value = dayKey();
  debtForm.dataset.kind = df.kind.value;
  debtDlg.showModal();
}
$('addBtn').onclick = $('firstBtn').onclick = () => openDebt(null);
$('editBtn').onclick = () => openDebt(current());
for (const r of df.kind) r.onchange = () => { debtForm.dataset.kind = df.kind.value; };

debtForm.onsubmit = (ev) => {
  const kind = df.kind.value;
  const total = readMoney(df.total), installment = kind === 'monthly' ? readMoney(df.installment) : undefined;
  const err = (msg) => { ev.preventDefault(); $('debtErr').textContent = msg; };
  if (!df.name.value.trim()) return err(t('Give the debt a name.'));
  if (!total) return err(t('Type the amount left to pay.'));
  if (kind === 'monthly' && !installment) return err(t('Type how much you pay each month.'));
  if (!df.due.value) return err(t('Pick a date.'));
  const fields = { name: df.name.value.trim(), kind, total, installment, due: df.due.value };
  if (editing) {
    if (total < editing.payments.reduce((s, p) => s + p.amount, 0)) return err(t('That is less than you have already paid on it.'));
    Object.assign(editing, fields);
  } else debts.push({ id: uid(), ...fields, payments: [], created: dayKey() });
  store();
  render();
};

// ---------- Log a payment ----------

const payDlg = $('payDlg'), payForm = $('payForm'), pf = payForm.elements;

// The typed payment in bani; a euro figure within a cent of what is due or left counts as exactly that.
function payAmount(debt) {
  const s = status(debt, dayKey()), amount = readMoney(pf.amount);
  return eur() ? snap(amount, [s.nextAmount, s.left], fx.rate) : amount;
}

function payHint() {
  const debt = debts.find((d) => d.id === pf.debt.value);
  if (!debt) return;
  const s = status(debt, dayKey());
  const amount = payAmount(debt) || 0;
  const over = amount > s.left;
  $('payHint').textContent = over ? '' : t('{0} left now, {1} after this payment.', money(s.left), money(s.left - amount));
  $('payErr').textContent = over ? t('That is more than is left on this debt ({0}).', money(s.left)) : '';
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
  fillMoney(pf.amount, s.nextAmount);
  payHint();
}
pf.debt.onchange = prefill;
pf.amount.oninput = payHint;

payForm.onsubmit = (ev) => {
  payHint(); // the hint must match the amount being saved, however it was typed
  const debt = debts.find((d) => d.id === pf.debt.value);
  const amount = payAmount(debt);
  const left = status(debt, dayKey()).left;
  const err = (msg) => { ev.preventDefault(); $('payErr').textContent = msg; };
  if (!amount) return err(t('Type the amount you paid.'));
  if (amount > left) return err(t('That is more than is left on this debt ({0}).', money(left)));
  if (!pf.date.value) return err(t('Pick a date.'));
  debt.payments.push({ id: uid(), amount, date: pf.date.value });
  store();
  render();
};

for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
// a tap on the dimmed backdrop closes the sheet
for (const d of [debtDlg, payDlg]) d.onclick = (ev) => { if (ev.target === d) d.close(); };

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
if (cur === 'eur') getRate().then(applyCur);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

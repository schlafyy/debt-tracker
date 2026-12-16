# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Plain HTML, CSS and JavaScript modules, no build step (the user's phone-web-app pattern: `index.html`, `app.js`, `logic.js`, `ro.js`, `test.mjs`). Hosted on GitHub Pages in the public repo schlafyy/debt-tracker; used as an iPhone home-screen app. Code is public; the user's data never leaves the phone.

## Users
One person, the owner, on their own iPhone. They open it when a payment is due or just made: to see what they owe, what is due next, and to log a payment.

## Product Purpose
Track personal debts until they are gone: enter each debt with what is owed and when it has to be paid, then type in each amount paid so the balance goes down. Success: the user always knows what is due next and how much is left, and sees each debt shrink to zero.

## Positioning
A private, single-person ledger: no accounts, no bank links, nothing sent anywhere. It handles both kinds of debt the user has: monthly installments (due the same day every month) and debts with one deadline.

## Operating Context
Used on an iPhone (Safari home-screen app), in short visits: right after paying, or when checking what's due. Amounts are in Romanian lei. Phone language may be English or Romanian.

## Capabilities and Constraints
- Debts: a name, the amount owed, and either a monthly or weekly payment (installments) or a single due date. A monthly or weekly payment may have no total (rent): it repeats until deleted and is left out of the total owed.
- Payments: an amount (and date) logged against a debt; the remaining balance decreases. A payment logged by mistake can be removed.
- Data lives in localStorage on the phone; backup to a file and restore, because clearing Safari data deletes everything.
- English and Romanian, following the phone's language; every UI string has a Romanian entry (test fails otherwise).
- Currency: each debt is in lei (RON) or euro, chosen when it is added; its amounts and payments stay in that currency. The total at the top adds both, in lei or euro by a switch, at the European Central Bank daily rate (fetched from api.frankfurter.dev once a day, last rate kept for offline). Fetching the rate sends nothing about the user.
- Undecided: reminders or notifications (not asked for), interest calculation (not asked for).

## Brand Commitments
Working name "Debt tracker" (not confirmed by the user).

## Evidence on Hand
No real debts or figures provided; do not invent example debts in shipped UI beyond an empty state.

## Product Principles
- The next payment due and the amount left are the first things on screen.
- Logging a payment takes a few taps, never a form hunt.
- Nothing leaves the phone; mistakes are reversible.
- Calm, factual tone: a debt tracker shouldn't scold or celebrate loudly.

# Debt tracker

A phone web app for keeping track of debts until they are paid off: what is left on each one, when the next payment is due, and every payment made.

Live: https://schlafyy.github.io/debt-tracker/

On an iPhone: open the link in Safari, Share, "Add to Home Screen".

## What it does

- **Debts:** a name, the amount left to pay, and either a monthly payment with its next date (installments) or a single due date.
- **Next due first:** the total left and the next payment sit at the top; debts are listed soonest first, amber when due within 3 days, red when late.
- **Payments:** "Log payment" picks the next debt and fills in what is due; the balance goes down. A full monthly payment moves that debt's next date a month on, so paying early counts. Paid-off debts move to their own list.
- **Mistakes:** any payment can be removed from a debt's page, and a debt can be edited or deleted.
- **Backup:** everything lives on the phone (localStorage). Save a backup file now and then, because clearing Safari's data deletes it.
- **Lei or euro:** the switch at the top shows and takes every amount in lei or €. Debts are kept in lei; euro uses the European Central Bank's daily rate (from frankfurter.dev, fetched once a day, the last one kept for offline). An untouched euro amount saves without rounding, and a typed one within a cent of what is due counts as exactly that.
- English and Romanian, following the phone's language.

## Develop

No build step. Serve the folder (`python -m http.server 8765`) and open it. `node test.mjs` checks the due-date maths and that every text has a Romanian version.

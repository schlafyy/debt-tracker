# Debt tracker

A phone web app for keeping track of debts until they are paid off: what is left on each one, when the next payment is due, and every payment made.

Live: https://schlafyy.github.io/debt-tracker/

On an iPhone: open the link in Safari, Share, "Add to Home Screen".

## What it does

- **Debts:** a name, the amount left to pay, and either a monthly or weekly payment with its next date (installments) or a single due date.
- **Repeating payments with no end** (like rent every Monday): leave the amount left to pay empty. The app tracks each week or month as due, paid or late; these are left out of the total at the top.
- **Next due first:** the total left and the next payment sit at the top; debts are listed soonest first, amber when due within 3 days, red when late.
- **Payments:** "Log payment" picks the next debt and fills in what is due; the balance goes down. A full monthly payment moves that debt's next date a month on, so paying early counts. Paid-off debts move to their own list.
- **Due this week / this month:** under the total, counting anything already late. Tap either to see each payment in it (date, debt, amount), and tap one to open that debt. Installment debts show their last payment date.
- **Price changes:** editing a weekly or monthly amount (rent going up) applies from the next payment on; weeks and months already paid stay paid.
- **Mistakes:** any payment can be removed from a debt's page, and a debt can be edited or deleted.
- **Backup:** everything lives on the phone (localStorage). Save a backup file now and then, because clearing Safari's data deletes it.
- **Lei and euro debts:** each debt is in lei or €, chosen when adding it; its amounts and payments stay in that currency. The total at the top adds both, shown in lei or € by the switch, at the European Central Bank's daily rate (from frankfurter.dev, fetched once a day, the last one kept for offline). A debt's currency is fixed once it has payments.
- English and Romanian, following the phone's language.

## Develop

No build step. Serve the folder (`python -m http.server 8765`) and open it. `node test.mjs` checks the due-date maths and that every text has a Romanian version.

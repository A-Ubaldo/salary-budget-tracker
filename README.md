# My Salary Budget

A mobile-friendly salary and budget tracker that can be hosted free with GitHub Pages and installed on a phone.

## Features
- Add each salary cutoff.
- Automatically carries the previous cutoff's remaining balance into the next salary.
- Record daily gastos with a date and description.
- Track bills to pay and personal ("for myself") allocations.
- Savings are cumulative across all cutoffs. New savings entries add to the running total.
- Switch between previous cutoffs to review their records.
- Export a JSON backup.
- Offline support after the first successful visit (via service worker).

## Publish with GitHub Pages
1. Sign in to GitHub and create a **new public repository** (for example, `salary-budget-tracker`).
2. Upload all files in this folder to the repository's root. Keep `index.html` at the root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then Save.
6. Wait for GitHub to publish the site. Your site address will look like `https://YOUR-USERNAME.github.io/salary-budget-tracker/`.

## Install on your phone
- Open the published GitHub Pages address in Chrome on Android.
- Open the browser menu (⋮), then choose **Install app** or **Add to Home screen**.
- On iPhone, open the site in Safari, tap Share, then **Add to Home Screen**.

## Important data note
Your records are stored in this browser on this device using local storage. They are not automatically synced between phones or browsers. Use **Export backup** regularly and keep the JSON file somewhere safe. Clearing browser site data may erase your records.

## Budget calculation
For each cutoff:
`Available = Salary + Previous remaining balance - Daily gastos - Bills - For myself - Savings`

The next cutoff's carried balance is calculated from the previous cutoff's remaining balance when the new salary is added. If you later edit or delete entries in an older cutoff, add a new cutoff only after reviewing the previous cutoff's balance.

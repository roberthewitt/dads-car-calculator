# Current

Compare two electricity tariffs using household usage and electric car charging schedules.

## Run locally

With Python 3 installed, run `python3 -m http.server 8000`, then visit http://localhost:8000. Alternatively, run `npm start` if you have Node.js and Python 3 installed. No account, package installation, or build is required.

## How to use

Replace the example data with your own. Enter annual household kWh excluding car charging, then allocate that usage across daily periods using percentages that add up to 100%. For each car, enter the kWh drawn from the grid per day and its usual charging window. Add each provider's daily standing charge in pence and unit rate periods in pence per kWh. Each tariff must cover the entire day exactly once; a period may cross midnight, and matching start and end times mean the full day. Usage is assumed to be evenly distributed within each usage or charging period. Multiple usage periods are additive.

The estimate repeats that same day 365 times and includes the standing charge. It does not account for seasonal variation, day-of-week pricing, discounts, export payments, or other fees. Use rates including VAT if you want VAT included in the estimate. Entries are stored in the browser's local storage and are not shared across browsers or devices.

Run calculation tests with `npm test`.

## GitHub Pages

This is a static site published from the `gh-pages` branch. To publish changes from your current branch, commit them and run `git push origin HEAD:gh-pages`. All URLs are relative, so it also works under a repository subpath.

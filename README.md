# Current

Compare two electricity tariffs using household usage and electric car charging schedules.

## Run locally

With Python 3 installed, run `python3 -m http.server 8000`, then visit http://localhost:8000. Alternatively, run `npm start` if you have Node.js and Python 3 installed. No account, package installation, or build is required.

## How to use

Replace the example data with your own. Enter annual household kWh excluding car charging, then allocate that usage across daily periods using percentages that add up to 100%. For each car, enter the kWh drawn from the grid per day and its usual charging window. Choose a published example or enter a custom tariff in either comparison slot. Each slot remembers edits separately. Add each provider's daily standing charge in pence and unit rate periods in pence per kWh. Each tariff must cover the entire day exactly once; a period may cross midnight, and matching start and end times mean the full day. Usage is assumed to be evenly distributed within each usage or charging period. Multiple usage periods are additive.

Published examples are snapshots checked on 26 December 2026, not live rates or offers. Octopus Go and Flexible Octopus use Yorkshire (region M) Direct Debit rates from [Octopus's product API](https://api.octopus.energy/v1/products/), using its fields labelled including VAT. The API currently reports identical inclusive and exclusive VAT figures, so confirm VAT with the supplier. E.ON Next Drive Smart, EDF GoElectric and British Gas EV Power contain only their advertised overnight rates: enter the missing daytime rate and standing charge from your own quote before comparing. Source links and eligibility notes appear alongside each example. Confirm the full rates, eligibility, VAT, exit fees and availability with the supplier; the calculator cannot model additional smart-charging windows, rewards or other conditional discounts.

The estimate repeats that same day 365 times and includes the standing charge. It does not account for seasonal variation, day-of-week pricing, discounts, export payments, or other fees. Use rates including VAT if you want VAT included in the estimate. Entries are stored in the browser's local storage and are not shared across browsers or devices.

Run calculation tests with `npm test`.

## GitHub Pages

This is a static site published from the `gh-pages` branch. To publish changes from your current branch, commit them and run `git push origin HEAD:gh-pages`. All URLs are relative, so it also works under a repository subpath.

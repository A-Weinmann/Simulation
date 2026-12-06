# Developer guide

## Data flow

`serve.py` exposes this directory on loopback. `app/app.js` loads the result CSV and JSON files, parses them in the browser, separates main/reference/material runs, calculates HPC utilities and scores, checks Pareto dominance, then draws SVG charts. No server-side simulation or data mutation occurs.

## Add a scenario

Add its input parameters to `config/scenarios.json`. Include an `id` and use the exact same ID in the results CSV's `szenario_info` column. To include it in the main ranking, add its run identifier to `MAIN_IDS` in `app/app.js`, or replace that list with a configurable run-group definition.

## Add an HPC

Add an object to `config/hpcs.json` with `id`, `field`, `name`, `domain`, `unit`, `target`, `direction`, `weight`, `active`, `ranking`, and `pareto`. Ensure `field` exists in the CSV. Main run scores recalculate when the object is included. For a zero target, add an explicit normalization rule in `utility()` and explain its scale.

## Add material data

Edit `config/constructions.json`. Each assembly `layers` entry is `[material name, thickness in mm]`, listed outside-to-inside for walls. Add material `lambda` (W/mK), `density` (kg/m³), `cp` (J/kgK), and `color` only when supplied data exists. The current view displays known exported capacity values without attempting to derive the effective dynamic thermal mass.

## Add a chart or calculation

Keep the calculation as a function operating on parsed rows; keep SVG composition in a separate renderer (`barChart`, `scatterChart`, or a new helper). A derived value must have its unit and formula added to the Methodology page and data quality notes. Do not treat time-series rows as independent scenarios.

## Change design and presentation

Edit `app/style.css` for design tokens/layout. The presentation deck is the `slides` array in `app/app.js`; it is keyboard navigable through the app controls.

## Move to another computer

Copy the whole project folder. Install Python 3.10+ if needed, run `SETUP.bat`, then `START.bat`. Browser-local imports are stored in that browser profile; to move imported results, download the source CSV and import it again on the other computer.

# Developer guide

## Data flow

`START.bat` prefers `serve.py` when Python 3.10+ is executable and falls back to `serve.js` when Node.js is available. Both local servers bind to loopback. `app/app.js` loads the result CSV and JSON files, parses them in the browser, separates main/reference/material runs, calculates HPC utilities and scores, checks Pareto dominance, then draws SVG charts. No server-side simulation or data mutation occurs.

## Add a scenario

Add its input parameters to `config/scenarios.json`. Include an `id` and use the same ID in the results CSV's `szenario_info` column (or use the run name `SIM_<ID>_F`). Main rows are registered dynamically from the scenario configuration; proposed candidates remain outside rankings until a matching result row is imported.

## Add an HPC

Add an object to `config/hpcs.json` with `id`, `field`, `name`, `domain`, `unit`, `target`, `ideal`, `direction`, `weight`, `active`, `ranking`, and `pareto`. `target` is a binding threshold; `ideal` is the theoretical reference. Set `target` to `null` when no binding threshold exists and provide `normalizationScale` for the displayed MCDA utility. Ensure `field` exists in the CSV.

## Add material data

Edit `config/constructions.json`. Each assembly `layers` entry is `[material name, thickness in mm]`, listed outside-to-inside for walls. Add material `lambda` (W/mK), `density` (kg/m�), `cp` (J/kgK), and `color` only when supplied data exists. The current view displays known exported capacity values without attempting to derive the effective dynamic thermal mass.

## Add a chart or calculation

Keep the calculation as a function operating on parsed rows; keep SVG composition in a separate renderer (`barChart`, `scatterChart`, or a new helper). A derived value must have its unit and formula added to the Methodology page and data quality notes. Do not treat time-series rows as independent scenarios.

## Simulation-based optimization and S07

`app/optimization.js` contains pure TOPSIS, Pareto, crossover, mutation, constraint and duplicate checks. The interface is in `app/optimization-ui.js`; allowed values and grouped design variables are in `config/optimization.json`. S01-S06 are generation 0. Candidates are stored locally in the browser and can be exported as CSV or JSON for Grasshopper. The app does not execute EnergyPlus or Radiance and must not assign predicted HPCs, fitness or TOPSIS scores to an unrun design. Import actual result rows to register a candidate as simulated, then inspect it against the fixed generation 0 reference before marking it validated.

The apartment area constraint is `width � depth = 21 m�`. Construction assemblies follow `config/constructions.json`; louver angles apply only to the louver shading system. Block spacing is not present in the supplied scenarios and is intentionally not fabricated. Edit design domains in `config/optimization.json` only when their provenance is known.

## Change design and presentation

Edit `app/style.css` for design tokens/layout. The presentation deck is the `slides` array in `app/app.js`; it is keyboard navigable through the app controls.

## Move to another computer

Copy the whole project folder. Install Python 3.10+ if needed, run `SETUP.bat`, then `START.bat`. Browser-local imports are stored in that browser profile; to move imported results, download the source CSV and import it again on the other computer.


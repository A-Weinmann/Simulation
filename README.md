# SIM Building Performance Platform

An offline-first, local web app for the THA Simulation in AEC Assignment 2. It presents the supplied annual simulation summary, scenario definitions, HPC target checks, a configurable weighted comparison, a six-criterion Pareto set, and the agreed construction library.

## Start on Windows 11

1. Extract this folder anywhere on the computer.
2. Run `SETUP.bat` once to check for Python 3.10+ or Node.js 18+.
3. Run `START.bat`. It starts a local server and opens the browser at `http://127.0.0.1:8765/app/`. Python is used when available; Node.js is the fallback.
4. Close the terminal or press Ctrl+C to stop.

No cloud account, network access, package installation, or third-party library is needed. The server binds to loopback only.

## Current functions

- Overview cards and dynamic result interpretation
- Scenario configuration and result matrix
- Six configurable high-performance criteria
- Target-attainment table and target-based utilities
- Discipline weight profiles and custom weights
- Seeded 2,000-sample ranking robustness analysis across domain weights
- Pareto dominance across active HPCs
- Separate thermal energy, electrical lighting demand, daylight and thermal-comfort pages
- Parallel-coordinate and scatterplot-matrix views, selectable-axis Pareto comparison and custom charts
- HPC normalization choices, contribution breakdown, ranking robustness and weight-space views
- Construction variant mapping, wall layer drawings and exported material properties
- Separate free-running C00/C03/C05 material sensitivity study
- A1 reference versus updated A2 S01 comparison with an explicit comparability caveat
- S07 design-optimization workflow: TOPSIS, Pareto analysis, two-parent selection, grouped crossover, constrained mutation, generation register and CSV/JSON handoff
- Proposed designs receive no predicted HPC or fitness values; an imported actual simulation is required before they enter the shared charts and rankings
- Folder import with file inventory; schema-matched hourly and sensor CSVs produce monthly energy bars and non-interpolated spatial point maps
- THA-inspired rose/charcoal color scheme with system-aware light/dark mode and a manual toggle
- Full-screen chart and result-card view: double-click a plot or table, or use its Expand button; return with Back or Escape
- Scenario inspection from the top selector, scenario matrix, or parallel-coordinate line; the detail card shows all configured construction inputs and HPC target checks
- Pairwise scenario comparison with a six-run variation summary, changed-input flags, and annual result deltas (absolute and relative where defined)
- Data-quality and provenance report
- CSV results import, browser-local persistence and CSV downloads
- Custom two-axis chart builder
- English presentation mode with keyboard controls
- Dark appearance and browser print/PDF

The app uses standard HTML, CSS and JavaScript with Python's built-in or Node.js's built-in HTTP server. Charts are drawn as native SVG, so the interface remains offline.

## Included data and provenance

`data/raw/results/A2_Ergebnisse_final.csv` is the available current result source (semicolon separated). It has six heated main scenarios, one active-cooling reference and three free-running material-study rows. The scenario/HPC settings and construction assumptions are editable JSON under `config/`.

The construction layer and material values shown in `config/constructions.json` were transcribed from the user-provided summary. The full A2 archive, EPW archive and Grasshopper v31 reference are identified in the project Library, but their contents have not yet been staged in this application folder. The app therefore distinguishes confirmed annual summaries from source files still to import. Select an extracted project folder to inventory files and load the annual summary; CSVs matching the hourly or sensor schemas below also populate the corresponding views.

## Configuration and extension

- Add scenario rows to `config/scenarios.json`; result IDs are matched by `szenario_info`.
- Add or change an HPC in `config/hpcs.json`. `field` must match a result CSV column.
- Add assemblies and materials to `config/constructions.json`.
- Import a replacement semicolon or comma separated results CSV with the header row. The browser maps columns by their names and keeps the selected results in that browser's local storage.
- `app/app.js` contains core parsing, scoring and SVG helpers. `app/enhancements.js` adds the expanded analysis pages, folder inventory, auxiliary CSV parsers, charts, theme handling and visual presentation slides.
- Hourly CSV schema: `run,timestamp,operative_C,heating_kWh_m2,lighting_kWh_m2`. Monthly energy charts sum imported interval values by calendar month.
- Sensor CSV schema: `run,x_m,y_m,UDI_pct,DA_pct`. Sensor maps display measured coordinates only and never interpolate empty space.
- The A1/A2 view uses the prior A1 dashboard's baseline values. Validate those figures against the final A1 export before formal publication.

## Method notes

- Generation 0 is S01-S06. Result rows are matched dynamically against configured scenarios, so an imported simulated candidate can join the complete population.
- Discipline weights start at one third each; two active criteria within a discipline split that domain weight equally.
- Max criteria use `min(value / target, 1)`. Positive-target min criteria use `min(target / value, 1)`. Overheating has no binding threshold; its MCDA utility uses `exp(-value / 10 Kh/a)`, an explicit scale assumption. HPC thresholds and theoretical ideal references are stored separately.
- Weight robustness uses 2,000 uniform Dirichlet(1,1,1) domain-weight samples with seed 20261206. Top-rank frequency is only stability over that selected weight space.
- Missing values are not interpreted as zero; incomplete scenarios do not receive a score.
- Pareto dominance is a weak dominance check across all active HPCs.
- Classical TOPSIS ranks simulated rows using vector normalization, configured weights, observed positive/negative ideals and Euclidean distances. A separate target-based TOPSIS option is labeled as a modified method.
- S07 is a proposed design input set, not a computed performance optimum. The browser app does not run EnergyPlus or Radiance; simulation and validation happen after Grasshopper runs and result import.
- Candidate domains and parameter groups are defined in `config/optimization.json`. Room width and depth remain coupled to the documented 21 m² apartment area. Block spacing is not configured because it was not present in the supplied scenarios.

## Known limitations in this build

- ZIP extraction is not implemented in the browser. Extract archives first and select the extracted folder.
- Hourly energy and sensor rows are imported when their header columns match the documented schemas. EPW parsing, occupancy schedules, adaptive filtering, hot/cold-week selection, duration curves and timestamped operative-temperature profiles are not implemented yet.
- Hourly and sensor archives are expected in the Library but have not yet been imported here. The corresponding views remain empty until their CSV files are selected.
- D01 and D02 have total thicknesses only; their layer details were not available in the supplied text.
- AW02 U-value is represented as a preliminary range; AW03 is a preliminary estimate. AW01/AW04 export values are displayed as supplied.
- Grasshopper v31 file linkage to the exported result table is not independently verified.

## Project layout

```text
SIM_BuildingPerformancePlatform/
├── START.bat
├── SETUP.bat
├── README.md
├── serve.py
├── app/                 # browser interface and visualization code
├── config/              # editable scenarios, HPCs, assemblies/materials
├── data/raw/results/    # current result summary
├── docs/                # inventory and developer notes
└── exports/             # suggested destination for exported files
```

### Open the offline version

Open `SIM_Offline.html` in your browser. The generated page includes the annual CSV,
configurations, styles and scripts. It does not need a local server or a network connection.
To regenerate it from this source, run `node build-offline.js`.

Use the scenario buttons to highlight several runs. “Selected scenarios” hides other
runs in the views while keeping the calculation population fixed. The Scenario Explorer
shows the selected designs side by side. The Design Optimization page shows the observed
S07 reference, its sources and the TOPSIS distances.

For spatial views, import CSV files with `run,x_m,y_m,UDI_pct,DA_pct`.
Temperature and profile views read `run,timestamp` plus the relevant columns:
`operative_C,outdoor_C,occupancy_frac,sleep_frac,lighting_frac`.
Supply timestamps with an explicit UTC offset and schedule values as fractions from 0 to 1.

### TypeScript and chart display settings

The browser source is in `src/`. The `app/*.js` files are generated browser
scripts and are checked in so the local server can start without a build.
Run `node build.js` with Node.js 24+ after editing TypeScript. The build strips
type annotations and preserves the existing script load order. It does not
perform a full project type check. `node build-offline.js` also builds the
scripts before packaging a self-contained HTML file.

The chart toolbar contains the global scenario selection and the toggle for
charts without data. Display settings contains the theme, palette and chart
categories. The browser remembers display preferences when local storage is
available. Missing-data charts default to hidden. Charts that need a setting,
such as the depth axis, remain accessible if their source data is present.

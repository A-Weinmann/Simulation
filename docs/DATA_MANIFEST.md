# Data manifest

| File | Role | Provenance / version | Notes |
|---|---|---|---|
| `data/raw/results/A2_Ergebnisse_final.csv` | Current annual simulation results | Library item modified 2026-12-04 | 10 data rows; semicolon separator; 6 main rows, 1 active-cooling reference, 3 free-running material rows |
| `config/scenarios.json` | Main scenario inputs | User-provided master prompt dated 2026-12-06 | Contains S01–S06 matrix; editable |
| `config/hpcs.json` | Six standard HPC definitions and targets | User-provided master prompt dated 2026-12-06 | Editable fields, target, direction, weight and inclusion flags |
| `config/constructions.json` | Construction mapping, supplied layer descriptions and material assumptions | User-provided construction summary in this conversation | Four planned assemblies are not currently used; export CSV could not be downloaded into workspace |
| `A2_Datenpaket_Adrian.zip` | Expected raw data archive | Library item dated 2026-12-06 | Listed but unavailable locally: signed download failed due DNS resolution |
| `SIM_A02_Script_v31.gh` | Expected simulation implementation | Library item dated 2026-12-06 | Listed but not independently inspected in this workspace |
| EPW / hourly / sensor / schedule files | Weather and time-/space-resolved analysis inputs | Expected in ZIP package | Not present locally; dependent analyses are explicitly marked unavailable |

The content of the annual result CSV was read from the saved source and copied without changing its 10 data rows. The app does not claim that EnergyPlus or Grasshopper was executed during this work.

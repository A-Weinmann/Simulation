const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const sourcePath = path.join(__dirname, '..', 'app', 'app.js');
const source = fs.readFileSync(sourcePath, 'utf8') +
  '\n;globalThis.__api={parseCSV,FALLBACK_CSV,mainRows,matRows,utility,scored,pareto,mergeResultRows,state,DEFAULT_HPCS};';
const context = {
  console,
  document: { addEventListener() {} },
  localStorage: { getItem() { return null; }, setItem() {} },
};
vm.createContext(context);
vm.runInContext(source, context, { filename: sourcePath });
const api = context.__api;

const resultPath = path.join(__dirname, '..', 'data', 'raw', 'results', 'A2_Ergebnisse_final.csv');
const resultText = fs.readFileSync(resultPath, 'utf8');
api.state.rows = api.parseCSV(resultText);
assert.equal(api.state.rows.length, 10, 'CSV parser keeps all ten source rows');
assert.equal(api.mainRows().length, 6, 'main group has exactly six scenario runs');
assert.equal(api.matRows().length, 3, 'material study remains a separate three-run group');
assert.equal(api.parseCSV(api.FALLBACK_CSV).length, api.state.rows.length, 'standalone fallback includes the same number of rows');
const configRoot = path.join(__dirname, '..', 'config');
const scenarios = JSON.parse(fs.readFileSync(path.join(configRoot, 'scenarios.json'), 'utf8'));
const hpcs = JSON.parse(fs.readFileSync(path.join(configRoot, 'hpcs.json'), 'utf8'));
const constructions = JSON.parse(fs.readFileSync(path.join(configRoot, 'constructions.json'), 'utf8'));
assert.equal(scenarios.length, 6, 'editable scenario configuration has six main scenarios');
assert.equal(hpcs.length, 6, 'editable HPC configuration has six criteria');
assert.deepEqual(constructions.variants.filter(v => v.active).map(v => v.id), ['C00', 'C03', 'C05'], 'only the agreed three systems are active in main scenarios');
assert.equal(constructions.assemblies.length, 10, 'material library has four exterior walls, four partitions and two slabs');
assert.equal(api.utility(api.mainRows()[0], api.DEFAULT_HPCS[0]), 1, 'target utility caps a better-than-target minimum');
assert.ok(api.scored().every(row => row.complete && Number.isFinite(row.score)), 'complete main rows receive finite scores');
assert.ok(api.pareto().some(row => !row.dominated), 'Pareto procedure identifies a non-dominated alternative');
assert.equal(api.DEFAULT_HPCS.find(h => h.id === 'HPC06').target, null, 'overheating ideal is not treated as a binding threshold');
api.state.scenarios.push({id:'S07',study:'main'});
api.state.rows.push({...api.mainRows()[0],name:'SIM_S07_F',szenario_info:'S07'});
assert.ok(api.mainRows().some(row => row.id === 'S07'), 'a newly configured, actually imported scenario is registered dynamically');
api.state.scenarios.pop();api.state.rows.pop();
const appended=api.mergeResultRows(api.state.rows,[{name:'SIM_S07_F',szenario_info:'S07',heizen_kWh_m2:20}]);
assert.equal(appended.length,11,'importing only S07 preserves all original result rows and appends the new result');

const changed = api.mainRows().map(row => ({ ...row }));
changed[0].UDI_mittel = '';
api.state.rows = api.state.rows.map(row => row.name === changed[0].name ? changed[0] : row);
assert.equal(api.scored().find(row => row.id === 'S01').complete, false, 'missing active criteria are not silently scored');

console.log('SIM smoke tests passed: parse, grouping, target utility, scoring completeness and Pareto selection.');


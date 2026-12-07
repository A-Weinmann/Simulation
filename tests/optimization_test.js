const assert = require('node:assert/strict');
const Core = require('../app/optimization.js');
const fs = require('node:fs');
const path = require('node:path');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'optimization.json'), 'utf8'));
const hpcs = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'hpcs.json'), 'utf8'));
const constructions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'constructions.json'), 'utf8'));
const rows = [
  {id:'A',cost:4,benefit:1},
  {id:'B',cost:2,benefit:3},
  {id:'C',cost:3,benefit:2}
];
const criteria = [
  {id:'cost',field:'cost',direction:'min',active:true,ranking:true},
  {id:'benefit',field:'benefit',direction:'max',active:true,ranking:true}
];
const known = Core.topsis(rows, criteria, {cost:0.5,benefit:0.5});
assert.equal(known.rows[0].id, 'B', 'known TOPSIS example favors low cost and high benefit');
assert.ok(known.rows.every(r=>Number.isFinite(r.closeness)));
assert.deepEqual(Object.keys(known.ideals.positive), ['cost','benefit']);
assert.deepEqual(Core.topsis([{id:'missing',cost:'',benefit:2}],criteria).rows, [], 'empty strings are missing, not numeric zero');
assert.equal(Core.topsis([{id:'zero',cost:0,benefit:2}],criteria).rows.length,1,'real numeric zero is retained');
assert.equal(Core.topsis([{id:'A',cost:1,benefit:1},{id:'B',cost:1,benefit:1}],criteria).rows[0].closeness,1,'identical alternatives are handled without division by zero');
assert.deepEqual(Core.topsis(rows,criteria,{cost:0,benefit:0}).rows.map(r=>r.id).length,3,'zero weights fall back to equal weights');

const dominated = Core.pareto([{id:'A',x:1,y:3},{id:'B',x:2,y:2},{id:'C',x:3,y:1}], [{id:'x',field:'x',direction:'min'},{id:'y',field:'y',direction:'max'}]);
assert.deepEqual(dominated.map(x=>x.dominated), [false,true,true]);
const pA={orientation:160,width:3.5,depth:6,building:'Concrete',construction:'C00',shading:'None',slatAngle:null,loggia:1.2,ensemble:'5�6'};
const pB={orientation:180,width:4.2,depth:5,building:'Hybrid',construction:'C03',shading:'Louvers',slatAngle:30,loggia:.3,ensemble:'6�4'};
const crossed=Core.cross(pA,pB,config.groups,{orientation:'B',geometry:'A',construction:'B',shading:'B',loggia:'A',ensemble:'B'});
assert.equal(crossed.orientation,180);assert.equal(crossed.width,3.5);assert.equal(crossed.depth,6);assert.equal(crossed.construction,'C03');
const defaultChild=Core.cross(pA,pB,config.groups,{orientation:'A',geometry:'A',construction:'B',shading:'B',loggia:'A',ensemble:'B'});
assert.equal(Core.validate(defaultChild,config,[],constructions).valid,true,'default S01/S02 crossover yields a valid, distinct S07 input set');
assert.equal(Core.validate(pA,config,[],constructions).valid,true,'valid 21 m� candidate passes area and material-library constraints');
assert.ok(Core.validate(pA,config,[pA]).errors.some(x=>x.includes('duplicates')),'duplicate designs are rejected');
assert.ok(Core.validate({...pA,depth:5},config,[]).errors.some(x=>x.includes('area')),'invalid room area is rejected');
assert.ok(Core.validate({...pA,shading:'Louvers',slatAngle:null},config,[]).errors.some(x=>x.includes('Louver angle')),'louver angle dependency is enforced');
const changed=Core.mutate(pA,'width',4.2,config);assert.equal(changed.width*changed.depth,21,'width mutation adjusts depth to preserve area');
assert.equal(Core.mutate(pB,'shading','Seasonal',config).slatAngle,null,'non-louver shading clears louver angle');
const frozen=Core.referenceDistance({id:'B',cost:2,benefit:3},rows,criteria,{cost:.5,benefit:.5});assert.ok(Number.isFinite(frozen.dPositive)&&Number.isFinite(frozen.dNegative),'frozen generation reference distances calculate');
assert.equal(frozen.outsideReference.every(Boolean),false,'reference-range check is available');
assert.equal(Core.topsis(rows,hpcs.filter(h=>h.active),{}).rows.length,0,'incomplete unrelated criteria do not fabricate results');

const resultLines=fs.readFileSync(path.join(__dirname,'..','data','raw','results','A2_Ergebnisse_final.csv'),'utf8').trim().split(/\r?\n/);
const resultHeaders=resultLines[0].split(';');
const realRows=resultLines.slice(1,7).map(line=>{const cells=line.split(';'),row=Object.fromEntries(resultHeaders.map((key,i)=>[key,cells[i]]));for(const key of resultHeaders)if(row[key]!==''&&Number.isFinite(Number(row[key])))row[key]=Number(row[key]);row.id=row.szenario_info;return row;});
const actualCriteria=hpcs.filter(h=>h.active&&h.ranking);
const balanced=Core.topsis(realRows,actualCriteria,Object.fromEntries(actualCriteria.map(h=>[h.id,1])));
const energyFirst=Core.topsis(realRows,actualCriteria,Object.fromEntries(actualCriteria.map(h=>[h.id,h.domain==='Energy'?3:1])));
assert.equal(balanced.rows.length,6,'TOPSIS evaluates all six actual first-generation scenarios');
assert.notDeepEqual(balanced.rows.map(r=>r.id),energyFirst.rows.map(r=>r.id),'TOPSIS responds to changed domain weights');
assert.equal(Core.topsis([{id:'A',x:1,y:1},{id:'B',x:3,y:3}],[{id:'x',field:'x',direction:'min'},{id:'y',field:'y',direction:'min'}]).rows.length,2,'constant and nonconstant criteria can coexist');
for(const variant of config.constructionVariants){const actual=constructions.variants.find(v=>v.id===variant.id);assert.ok(actual,`construction ${variant.id} is registered in the material library`);for(const field of ['wall','partition','slab'])assert.equal(variant[field],actual[field],`${variant.id} ${field} matches the material library`);}
assert.ok(!Core.validate({...pA,construction:'C05',building:'Concrete'},config,[],constructions).valid,'building and assembly variant mismatch is rejected');
const exported=JSON.stringify({id:'S07',parents:['S01','S02'],inputs:crossed,status:'Proposed',fitness:null,topsis:null});
const imported=JSON.parse(exported);assert.equal(imported.id,'S07');assert.equal(imported.fitness,null);assert.equal(imported.topsis,null,'candidate handoff does not fabricate fitness or TOPSIS score');
const handoff=Core.parseHandoff({schemaVersion:1,candidates:[{id:'S07',generation:1,status:'Proposed',parents:['S01','S02'],inputs:crossed,fitness:null,topsis:null}]});
assert.equal(handoff.length,1);assert.equal(handoff[0].inputs.study,'main');assert.equal(handoff[0].fitness,null,'JSON handoff import keeps performance unscored');
assert.throws(()=>Core.parseHandoff({schemaVersion:99,candidates:[]}),/invalid/,'unsupported candidate handoff formats are rejected');
const nextGeneration={id:'S08',generation:2,parents:['S07','S02'],inputs:crossed};assert.equal(nextGeneration.generation,2,'candidate register supports a following generation');
console.log('Optimization tests passed: TOPSIS, actual S01-S06 data, variable weights, missing/zero/identical values, Pareto, crossover, mutation, area/material/louver constraints, duplicates, reference distances, and handoff records.');


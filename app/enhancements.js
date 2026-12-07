/* Modular extensions for the scientific analysis interface. */
const EXTRA_SOURCE_FILES = [
  {path:'A2_Datenpaket_Adrian.zip', category:'Simulation data archive', state:'Available in Library � import extracted folder'},
  {path:'DEU_BY_Augsburg.AP.108520_TMYx.zip', category:'Weather archive', state:'Available in Library � extract EPW first'},
  {path:'SIM_A02_Script_v31.gh', category:'Simulation reference', state:'Available in Library � not executed by this app'}
];
let importedInventory = [];
let importedHourly = [];
let importedSensors = [];
let scenarioCompareA='S01';
let scenarioCompareB='S02';
state.normalization=safeGet('normalization')||'target';

function svgWrappedLabel(text,x,y,maxChars=14,anchor='middle',className='axis-label'){
  const words=String(text).split(/\s+/).flatMap(word=>{if(word.length<=maxChars)return[word];if(word.includes('-'))return word.split('-').map((part,i,a)=>i<a.length-1?`${part}-`:part);return word.match(new RegExp(`.{1,${maxChars}}`,'g'));}),lines=[];let line='';for(const word of words){if(line&&`${line} ${word}`.length>maxChars){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);
  const first=y-(lines.length-1)*5;return `<text class="${className}" text-anchor="${anchor}" x="${x}" y="${first}">${lines.map((part,i)=>`<tspan x="${x}" dy="${i?11:0}">${esc(part)}</tspan>`).join('')}</text>`;
}
function setFocusScenario(id){state.focus=id;const s=$('#focusScenario');if(s)s.value=id;renderAll();}
function enhancedParallelChart(id, rows, dimensions) {
  const el=document.getElementById(id);
  if(!el)return;
  if(!rows.length||dimensions.length<2){el.innerHTML='<div class="empty-state"><div><b>Not enough data</b>Import additional scenarios or criteria.</div></div>';return;}
  const w=Math.max(1120,dimensions.length*138),h=470,L=70,R=70,T=88,B=68,iw=w-L-R,ih=h-T-B,xAt=i=>L+iw*i/(dimensions.length-1);
  const prepared=dimensions.map(([key,label,mode])=>{
    const vals=rows.map(r=>r[key]).filter(v=>v!==null&&v!==undefined&&v!=='');
    if(mode==='category'){const cats=[...new Set(vals.map(String))];return{key,label,kind:'category',cats};}
    const nums=vals.map(Number).filter(Number.isFinite);
    if(!nums.length)return{key,label,kind:'numeric',min:0,max:1,direction:mode};
    let min=Math.min(...nums),max=Math.max(...nums);
    if(min===max){const pad=Math.abs(min)*.05||1;min-=pad;max+=pad;}
    return{key,label,kind:'numeric',min,max,direction:mode};
  });
  let axes='',paths='';
  prepared.forEach((d,i)=>{
    const x=xAt(i);
    axes+=`<line class="axis" x1="${x}" x2="${x}" y1="${T}" y2="${T+ih}"/>${svgWrappedLabel(d.label,x,T-42,16,'middle','axis-label parallel-title')}`;
    if(d.kind==='category'){
      d.cats.forEach((c,j)=>{const y=T+ih*(1-j/Math.max(1,d.cats.length-1));axes+=`<line class="parallel-tick" x1="${x-4}" x2="${x+4}" y1="${y}" y2="${y}"/>${svgWrappedLabel(c,x+8,y+3,13,'start','axis-label parallel-category')}`;});
    }else{
      for(let k=0;k<=2;k++){const y=T+ih*k/2,v=d.max-(d.max-d.min)*k/2;axes+=`<line class="parallel-tick" x1="${x-4}" x2="${x+4}" y1="${y}" y2="${y}"/><text class="axis-label parallel-value" text-anchor="end" x="${x-8}" y="${y+4}">${fmt(v,Math.abs(v)<10?1:0)}</text>`;}
      if(d.direction==='min'||d.direction==='max')axes+=`<text class="axis-label parallel-better" text-anchor="middle" x="${x}" y="${h-6}">${d.direction==='min'?' better':' better'}</text>`;
    }
  });
  rows.forEach(r=>{
    const pts=prepared.map((d,i)=>{
      const v=r[d.key];
      if(d.kind==='category'){const n=d.cats.indexOf(String(v));return`${xAt(i)},${T+ih*(1-n/Math.max(1,d.cats.length-1))}`;}
      const n=Number(v);if(!Number.isFinite(n))return null;
      let p=(n-d.min)/(d.max-d.min);if(d.direction==='min')p=1-p;
      return`${xAt(i)},${T+ih*(1-p)}`;
    });
    if(pts.some(p=>!p))return;
    paths+=`<polyline class="parallel-line ${r.id===state.focus?'selected':''}" data-scenario="${esc(r.id)}" role="button" tabindex="0" aria-label="Select ${esc(r.id)}" points="${pts.join(' ')}" stroke="${color(r.id)}"><title>${esc(r.id)} � ${prepared.map(d=>`${esc(d.label)}: ${esc(r[d.key])}`).join(' � ')}</title></polyline>`;
  });
  el.innerHTML=`<div class="chart-wrap parallel-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Parallel coordinates chart; select a line to inspect its scenario">${axes}${paths}</svg></div><div class="parallel-note">Each line is one scenario. Select a line or scenario label to inspect it. Category positions are arbitrary and have no ranking meaning; numeric axes are scaled independently.</div><div class="legend scenario-legend">${rows.map(r=>`<button type="button" class="scenario-pick ${r.id===state.focus?'is-active':''}" data-scenario="${esc(r.id)}" aria-pressed="${r.id===state.focus}" title="Show details for ${esc(r.id)}"><i style="background:${color(r.id)}"></i>${r.id}</button>`).join('')}</div>`;
  el.querySelectorAll('.parallel-line').forEach(line=>{line.addEventListener('click',()=>setFocusScenario(line.dataset.scenario));line.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFocusScenario(line.dataset.scenario);}});});
  el.querySelectorAll('.scenario-pick').forEach(button=>button.addEventListener('click',()=>setFocusScenario(button.dataset.scenario)));
}

function renderDesign(){
  const rows=mainRows(),paretoRows=pareto(),joined=rows.map(r=>({...state.scenarios.find(s=>s.id===r.id),...r}));
  enhancedParallelChart('parallelInputs',joined,[['orientation','Orientation �'],['width','Width m'],['depth','Depth m'],['building','Construction','category'],['shading','Shading','category'],['heizen_kWh_m2','Heating kWh/m�a','min'],['licht_kWh_m2','Lighting kWh/m�a','min'],['UDI_mittel','Mean UDI %','max'],['komfort_20_26_prozent','Comfort %','max'],['Kh_ueber_26C_DIN4108','Overheating Kh/a','min']]);
  enhancedParallelChart('parallelHpcs',rows,state.hpcs.filter(h=>h.active&&h.ranking).map(h=>[h.field,h.name,h.direction]));
  const xField=$('#paretoX')?.value||'heizen_kWh_m2',yField=$('#paretoY')?.value||'UDI_mittel';
  const withStatus=rows.map(r=>({...r,dominated:paretoRows.find(p=>p.id===r.id)?.dominated}));
  scatterChart('paretoChart',withStatus,xField,yField,{xLabel:metricLabel(xField),yLabel:metricLabel(yField),highlight:state.focus,paretoSet:true});
  $('#paretoList').innerHTML=table([{label:'Status',render:r=>`<span class="badge ${r.dominated?'warn':'pass'}">${r.dominated?'Dominated':'Pareto set'}</span>`},{label:'Scenario',render:r=>`<span class="color-dot" style="background:${color(r.id)}"></span><b>${r.id}</b>`},{label:'Heating',render:r=>`${fmt(r.heizen_kWh_m2,2)} kWh/m�a`},{label:'UDI',render:r=>`${fmt(r.UDI_mittel,1)}%`},{label:'sDA',render:r=>`${fmt(r.sDA_prozent,1)}%`},{label:'Overheat',render:r=>`${fmt(r.Kh_ueber_26C_DIN4108,2)} Kh/a`}],paretoRows);
  const fields=Object.keys(rows[0]||{}).filter(k=>typeof rows[0]?.[k]==='number'),opts=fields.map(k=>`<option value="${k}">${k}</option>`).join('');
  $('#builderX').innerHTML=opts;$('#builderY').innerHTML=opts;$('#builderX').value='heizen_kWh_m2';$('#builderY').value='UDI_mittel';if(state.customChart)drawCustom();
}
function metricLabel(key){return({heizen_kWh_m2:'Heating demand � kWh/m�a',licht_kWh_m2:'Lighting electricity � kWh/m�a',gesamt_kWh_m2:'Reported total � kWh/m�a',UDI_mittel:'Mean UDI � %',sDA_prozent:'sDA 300/50 � %',komfort_20_26_prozent:'Comfort � % occupied hours',Kh_ueber_26C_DIN4108:'Overheating indicator � Kh/a'})[key]||key;}
function renderEnergy(){const rows=mainRows();barChart('energyChart',rows,'heizen_kWh_m2',{max:80,unit:'kWh/m�a'});barChart('electricityChart',rows,'licht_kWh_m2',{max:20,unit:'kWh/m�a'});barChart('reportedTotalChart',rows,'gesamt_kWh_m2',{max:90,unit:'kWh/m�a'});}
function renderDaylight(){multiBarChart('daylightChart',mainRows(),[{field:'UDI_mittel',name:'Mean UDI',unit:'%',color:'#6b9f9e'},{field:'sDA_prozent',name:'sDA 300/50',unit:'%',color:'#8097b3'}],100,50);}

function assemblyLayerStats(assembly){
  const materials=state.constructions.materials||[];
  return(assembly.layers||[]).reduce((sum,[name,mm])=>{
    const material=materials.find(m=>name===m.name)||materials.find(m=>name.includes(m.name));
    if(!material)return sum;
    const d=Number(mm)/1000,lambda=Number(material.lambda),rho=Number(material.density),cp=Number(material.cp);
    if(lambda>0)sum.r+=d/lambda;
    sum.mass+=d*rho;sum.capacity+=d*rho*cp/1000;return sum;
  },{r:0,mass:0,capacity:0});
}
function renderMaterials(){
  const variants=state.constructions.variants||[],assemblies=state.constructions.assemblies||[];
  $('#variantCards').innerHTML=variants.map(v=>`<article class="variant-card ${v.active?'active':''}"><small>${v.id} � ${v.active?'SIMULATED':'PLANNED � NOT SIMULATED'}</small><b>${esc(v.name)}</b><span>${v.wall} � ${v.partition} � ${v.slab}</span><span>${v.used_in?.length?`Used in ${v.used_in.join(' / ')}`:'Not used in current scenarios'}</span></article>`).join('');
  $('#assemblySelect').innerHTML=assemblies.map(a=>`<option value="${a.id}">${a.id} � ${a.name}${a.status.includes('Planned')?' � planned':''}</option>`).join('');
  if(!assemblies.some(a=>a.id===$('#assemblySelect').value))$('#assemblySelect').value='AW01';
  renderAssembly();
  const walls=assemblies.filter(a=>a.type==='Exterior wall'&&a.status.includes('EnergyPlus export'));
  barChart('uChart',walls,'u_value',{max:.2,unit:'W/(m�K)'});
  const capacityRows=assemblies.filter(a=>Number.isFinite(Number(a.heat_capacity_kj_m2k))).map(a=>({...a,id:a.id,capacity:Number(a.heat_capacity_kj_m2k)}));
  barChart('capacityChart',capacityRows,'capacity',{max:700,unit:'kJ/(m�K)',labelKey:'id',colorById:false});
  $('#assemblyTable').innerHTML=table([{label:'ID',key:'id'},{label:'Component',key:'type'},{label:'Assembly',key:'name'},{label:'Status',render:a=>`<span class="badge ${a.status.includes('Planned')?'warn':'pass'}">${esc(a.status)}</span>`},{label:'Thickness',render:a=>`${fmt(a.thickness_mm,0)} mm`},{label:'U-value',render:a=>a.u_value?`${fmt(a.u_value,3)} W/(m�K)`:a.u_value_range?`${fmt(a.u_value_range[0],2)}-${fmt(a.u_value_range[1],2)} preliminary`:'-'},{label:'Capacity',render:a=>Number.isFinite(Number(a.heat_capacity_kj_m2k))?`${fmt(a.heat_capacity_kj_m2k,1)} kJ/(m�K)`:'-'}],assemblies,'material-table');
  $('#materialsTable').innerHTML=table([{label:'Material',render:m=>`<i class="material-dot" style="background:${m.color}"></i>${esc(m.name)}`},{label:'? � W/(m�K)',render:m=>fmt(m.lambda,3)},{label:'? � kg/m�',render:m=>fmt(m.density,0)},{label:'c � J/(kg�K)',render:m=>fmt(m.cp,0)}],state.constructions.materials||[],'material-table');
}
function renderAssembly(){
  const a=state.constructions.assemblies.find(x=>x.id===$('#assemblySelect').value);if(!a)return;
  const materials=state.constructions.materials||[],stats=assemblyLayerStats(a);
  const layers=(a.layers||[]).map(([name,th])=>{
    const m=materials.find(x=>x.name===name)||materials.find(x=>name.includes(x.name)),d=Number(th)/1000;
    const r=m&&Number(m.lambda)>0?d/Number(m.lambda):null;
    return`<div class="layer"><span class="layer-color" style="background:${m?.color||'#b9c1bc'}"></span><div class="layer-info"><b>${esc(name)}</b><span>${fmt(th,0)} mm${m?` � ? ${fmt(m.lambda,3)} � R ${fmt(r,3)} m�K/W`:''}</span></div></div>`;
  }).join('');
  const u=a.u_value?`${fmt(a.u_value,3)} W/(m�K)`:a.u_value_range?`${fmt(a.u_value_range[0],2)}-${fmt(a.u_value_range[1],2)} W/(m�K) � preliminary`:'Not reported';
  const cap=Number.isFinite(Number(a.heat_capacity_kj_m2k))?`${fmt(a.heat_capacity_kj_m2k,1)} kJ/(m�K) � export`:'Not reported';
  const calculated=stats.mass?`<div class="assembly-props"><div><small>Simplified layer R sum</small><b>${fmt(stats.r,2)} m�K/W</b></div><div><small>Layer mass � calculated</small><b>${fmt(stats.mass,1)} kg/m�</b></div><div><small>Layer capacity � calculated</small><b>${fmt(stats.capacity,1)} kJ/(m�K)</b></div><div><small>Heat capacity � export</small><b>${cap}</b></div></div>`:'';
  const note=a.id==='AW04'?'The timber-frame layer is an equivalent material. Its simplified R sum does not resolve parallel timber and insulation paths; the exported U-value is retained.':a.type==='Floor / ceiling slab'?'The current source provides total thickness and exported heat capacity, but not layer details.':'Calculated layer sums use the exported ?, ? and c values; U-values shown above remain the reported simulation or planning values.';
  $('#assemblyView').innerHTML=`<div class="assembly-total"><span>${esc(a.type)} � ${esc(a.status)}</span><b>${fmt(a.thickness_mm,0)} mm</b></div>${layers?`<div class="assembly">${layers}</div>`:'<div class="empty-state"><div><b>Layer detail not included</b>Only the total thickness and export properties are available for this assembly.</div></div>'}<div class="assembly-props"><div><small>U-value</small><b>${u}</b></div><div><small>Area heat capacity</small><b>${cap}</b></div></div>${calculated}<p class="footnote">${note}</p>`;
}

function renderTernary(){
  const el=$('#ternaryPlot'),hs=state.hpcs.filter(h=>h.active&&h.ranking),rows=mainRows().filter(r=>hs.every(h=>utility(r,h)!==null));if(!el)return;
  if(!rows.length){el.innerHTML='<div class="empty-state">No complete scenarios for this analysis.</div>';return;}
  const domains=['Energy','Daylight','Thermal comfort'],vertices=[[34,238],[326,238],[180,22]],samples=[];let seed=20261206;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return(seed+1)/4294967297;};
  for(let i=0;i<2000;i++){
    let w=domains.map(()=>-Math.log(Math.max(rand(),1e-12))),sum=w.reduce((a,b)=>a+b,0);w=w.map(v=>v/sum);
    const scores=rows.map(r=>{let score=0;hs.forEach(h=>{const n=hs.filter(x=>x.domain===h.domain).length;score+=utility(r,h)*(w[domains.indexOf(h.domain)]||0)/(n||1);});return{id:r.id,score};}).sort((a,b)=>b.score-a.score);
    const x=w.reduce((a,v,j)=>a+v*vertices[j][0],0),y=w.reduce((a,v,j)=>a+v*vertices[j][1],0);samples.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="${color(scores[0].id)}" opacity=".55"><title>Energy ${fmt(w[0]*100,1)}% � Daylight ${fmt(w[1]*100,1)}% � Thermal ${fmt(w[2]*100,1)}% � winner ${scores[0].id}</title></circle>`);
  }
  el.innerHTML=`<div class="chart-wrap"><svg viewBox="0 0 360 280" role="img" aria-label="Ternary weight sensitivity chart"><polygon points="34,238 326,238 180,22" fill="none" class="axis"/><line x1="107" y1="130" x2="253" y2="130" class="gridline"/><line x1="143" y1="184" x2="216" y2="76" class="gridline"/><line x1="217" y1="184" x2="144" y2="76" class="gridline"/>${samples.join('')}<text class="chart-label" x="14" y="260">Energy</text><text class="chart-label" x="286" y="260">Daylight</text><text class="chart-label" x="147" y="14">Thermal</text></svg></div><div class="legend">${rows.map(r=>`<span><i style="background:${color(r.id)}"></i>${r.id}</span>`).join('')}</div>`;
}
function renderBumpChart(){
  const el=$('#bumpChart'),rows=mainRows(),hs=state.hpcs.filter(h=>h.active&&h.ranking),profiles=[['Balanced',{Energy:1/3,Daylight:1/3,'Thermal comfort':1/3}],['Energy first',{Energy:.6,Daylight:.2,'Thermal comfort':.2}],['Daylight first',{Energy:.2,Daylight:.6,'Thermal comfort':.2}],['Comfort first',{Energy:.2,Daylight:.2,'Thermal comfort':.6}]];if(!el)return;
  if(!rows.length){el.innerHTML='<div class="empty-state">No main scenarios available.</div>';return;}
  const ranks=Object.fromEntries(rows.map(r=>[r.id,[]]));
  profiles.forEach(([,weights])=>{const ranked=rows.map(r=>{let s=0;hs.forEach(h=>{const n=hs.filter(x=>x.domain===h.domain).length;s+=utility(r,h)*(weights[h.domain]||0)/(n||1);});return{id:r.id,s};}).sort((a,b)=>b.s-a.s);ranked.forEach((r,i)=>ranks[r.id].push(i+1));});
  const w=640,h=230,L=55,R=24,T=22,B=45,iw=w-L-R,ih=h-T-B,lines=rows.map(r=>{const points=ranks[r.id].map((rank,i)=>`${L+iw*i/(profiles.length-1)},${T+ih*(rank-1)/Math.max(1,rows.length-1)}`).join(' ');return`<polyline points="${points}" fill="none" stroke="${color(r.id)}" stroke-width="2.5"/><text class="chart-label" x="${L+iw+6}" y="${T+ih*(ranks[r.id][3]-1)/Math.max(1,rows.length-1)+3}">${r.id}</text>`;}).join('');
  const axes=profiles.map((p,i)=>`<line class="axis" x1="${L+iw*i/(profiles.length-1)}" x2="${L+iw*i/(profiles.length-1)}" y1="${T}" y2="${T+ih}"/><text class="chart-label" text-anchor="middle" x="${L+iw*i/(profiles.length-1)}" y="${h-9}">${p[0]}</text>`).join('');
  el.innerHTML=`<div class="chart-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Scenario ranking by weight profile">${axes}${lines}</svg></div><div class="footnote">Ranks are recalculated from the active HPCs for each profile. Rank 1 is at the top.</div>`;
}
function renderContributions(){
  const row=mainRows().find(r=>r.id===state.focus)||mainRows()[0];if(!row)return;
  $('#contributionScenario').textContent=row.id;const weights=groupWeights();
  $('#hpcContributionTable').innerHTML=table([{label:'HPC',render:h=>`<b>${h.id}</b> � ${esc(h.name)}`},{label:'Domain',key:'domain'},{label:'Exported value',render:h=>`${fmt(Number(row[h.field]),h.unit==='%'?2:2)} ${esc(h.unit)}`},{label:'Target',render:h=>`${h.direction==='min'?'=':'='} ${h.target===null||h.target===undefined?`No binding limit � ideal ${h.ideal??'-'}`:h.target} ${esc(h.unit)}`},{label:'Target utility',render:h=>{const u=utility(row,h);return u===null?'-':fmt(u*100,1)+' / 100';}},{label:'Weight',render:h=>fmt((weights[h.id]||0)*100,2)+'%'},{label:'Weighted contribution',render:h=>fmt((utility(row,h)||0)*(weights[h.id]||0)*100,2)}],state.hpcs.filter(h=>h.active&&h.ranking));
}
function utility(row,h){
  const raw=row[h.field];if(raw===null||raw===undefined||raw==='')return null;const v=Number(raw);if(!Number.isFinite(v))return null;
  if(state.normalization==='minmax'){
    const values=mainRows().map(r=>Number(r[h.field])).filter(Number.isFinite);if(!values.length)return null;
    const lo=Math.min(...values),hi=Math.max(...values);if(hi===lo)return 1;
    return h.direction==='min'?(hi-v)/(hi-lo):(v-lo)/(hi-lo);
  }
  if(h.direction==='max')return h.target>0?Math.min(v/h.target,1):v===0?1:0;
  if(h.target===null||h.target===undefined||h.target===0)return Math.exp(-Math.max(0,v)/(Number(h.normalizationScale)||10));
  if(v<=0)return 1;return Math.min(h.target/v,1);
}

function renderDataCatalogue(){
  const inv=[...EXTRA_SOURCE_FILES,...importedInventory];
  $('#dataInventory').innerHTML=table([{label:'File',key:'path'},{label:'Detected role',key:'category'},{label:'Size',render:f=>f.size?`${(f.size/1024/1024).toFixed(2)} MB`:'-'},{label:'State',render:f=>`<span class="badge ${f.imported?'pass':'warn'}">${esc(f.state)}</span>`}],inv);
  const categories=new Set(importedInventory.map(f=>f.category));
  const modules=[
    ['Annual scenario comparison','Ready','Annual result CSV � six main scenarios and annual summary outputs.'],
    ['Monthly and hourly energy',importedHourly.length?'Ready':'Needs time series','Load profiles with timestamps and energy columns.'],
    ['Spatial daylight maps',importedSensors.length?'Ready':'Needs sensor data','Sensor coordinates and per-sensor UDI/DA results.'],
    ['Thermal trends and hot/cold weeks','Needs temperature series','Timestamped operative temperatures; outdoor temperatures improve context.'],
    ['Weather and occupancy','Needs EPW and schedules','EPW archive plus occupancy, lighting and dimming schedules.'],
    ['Assignment 1 vs Assignment 2','Ready � baseline values entered','A1 metrics compared with updated A2 S01; confirm against the final A1 export.']
  ];
  const statusByCat={'Monthly and hourly energy':importedHourly.length?'Parsed � monthly sums available':categories.has('Hourly/time-series')?'Files found � schema review needed':'Source files expected in the data archive','Spatial daylight maps':importedSensors.length?'Parsed � sensor points plotted':categories.has('Sensor/grid')?'Files found � schema review needed':'Source files expected in the data archive','Thermal trends and hot/cold weeks':categories.has('Hourly/time-series')?'Hourly file inventoried; seasonal views need timestamp review':'Source files expected in the data archive','Weather and occupancy':categories.has('Weather')&&categories.has('Schedules')?'Files found � schema review needed':'Archive available � import extracted EPW/schedule files','Assignment 1 vs Assignment 2':'Reference values are provisional until checked against the final A1 export'};
  $('#analysisModules').innerHTML=modules.map(([name,status,need])=>`<article class="module-card"><h3>${esc(name)}</h3><p>${esc(need)}</p><div class="status-row"><span class="badge ${status==='Ready'?'pass':'warn'}">${esc(status)}</span><span class="caption">${esc(statusByCat[name]||'')}</span></div></article>`).join('');
}
function renderHourlyCharts(){
  const host=$('#hourlyCharts');if(!host)return;
  if(!importedHourly.length){host.innerHTML='<div class="empty-state"><div>Import a CSV with run, timestamp, operative_C, heating_kWh_m2 and lighting_kWh_m2 columns.</div></div>';return;}
  const runs=[...new Set(importedHourly.map(r=>String(r.run)))],selected=$('#hourlyRun')?.value||runs[0];const valid=importedHourly.filter(r=>r._date&&String(r.run)===selected);const byMonth=new Map();
  valid.forEach(r=>{const key=`${r._date.getFullYear()}-${String(r._date.getMonth()+1).padStart(2,'0')}`;if(!byMonth.has(key))byMonth.set(key,{heating:0,lighting:0,count:0,op:0});const x=byMonth.get(key);x.heating+=Number(r.heating_kWh_m2)||0;x.lighting+=Number(r.lighting_kWh_m2)||0;x.op+=Number(r.operative_C)||0;x.count++;});
  const months=[...byMonth.entries()].sort((a,b)=>a[0].localeCompare(b[0]));const max=Math.max(1,...months.map(([,v])=>v.heating+v.lighting));const tmin=Math.min(15,...months.map(([,v])=>v.op/v.count)),tmax=Math.max(30,...months.map(([,v])=>v.op/v.count));const W=760,H=240,L=54,T=20,B=46,step=(W-L-20)/Math.max(months.length,1),barW=Math.min(34,step*.32);let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly heating and lighting energy and mean operative temperature for ${esc(selected)}">`;
  for(let i=0;i<=4;i++){const y=T+(H-T-B)*i/4,val=max*(1-i/4);svg+=`<line class="gridline" x1="${L}" x2="${W-8}" y1="${y}" y2="${y}"/><text class="axis-label" x="${L-8}" y="${y+4}" text-anchor="end">${fmt(val,1)}</text>`;}
  let tempPoints=[];months.forEach(([m,v],i)=>{const x=L+step*i+step/2,bh=v.heating/max*(H-T-B),bl=v.lighting/max*(H-T-B),temp=v.op/v.count,ty=T+(tmax-temp)/(tmax-tmin||1)*(H-T-B);tempPoints.push(`${x},${ty}`);svg+=`<rect x="${x-barW}" y="${H-B-bh}" width="${barW-1}" height="${bh}" fill="var(--accent)"><title>${m} heating: ${fmt(v.heating,2)} kWh/m�</title></rect><rect x="${x+1}" y="${H-B-bl}" width="${barW-1}" height="${bl}" fill="var(--teal)"><title>${m} lighting: ${fmt(v.lighting,2)} kWh/m�</title></rect><circle cx="${x}" cy="${ty}" r="3.5" fill="var(--orange)"><title>${m} mean operative temperature: ${fmt(temp,1)} �C</title></circle><text class="axis-label" text-anchor="middle" x="${x}" y="${H-18}">${m.slice(5)}</text>`;});if(tempPoints.length>1)svg+=`<polyline points="${tempPoints.join(' ')}" fill="none" stroke="var(--orange)" stroke-width="2"/>`;svg+='</svg>';
  host.innerHTML=`<label class="caption">Run <select id="hourlyRun">${runs.map(r=>`<option ${r===selected?'selected':''}>${esc(r)}</option>`).join('')}</select></label><div class="chart-wrap">${svg}</div><div class="legend"><span><i style="background:var(--accent)"></i>Heating � monthly sum</span><span><i style="background:var(--teal)"></i>Lighting � monthly sum</span><span><i style="background:var(--orange)"></i>Mean operative temperature</span></div><p class="footnote">Monthly bars sum imported interval values. Temperature line shows monthly means on a separate visual scale. ${valid.length.toLocaleString()} rows � ${runs.length} run(s).</p>`;$('#hourlyRun')?.addEventListener('change',renderHourlyCharts);
}
function renderSensorCharts(){
  const host=$('#sensorCharts');if(!host)return;
  if(!importedSensors.length){host.innerHTML='<div class="empty-state"><div>Import a CSV with run, x_m, y_m, UDI_pct and DA_pct columns.</div></div>';return;}
  const runs=[...new Set(importedSensors.map(r=>String(r.run)))],pick=runs[0],rows=importedSensors.filter(r=>String(r.run)===pick),metric=$('#sensorMetric')?.value||'UDI_pct';
  const xs=rows.map(r=>Number(r.x_m)),ys=rows.map(r=>Number(r.y_m)),vs=rows.map(r=>Number(r[metric]));const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);const W=700,H=330,L=54,R=20,T=18,B=38;const sx=x=>L+(x-xmin)/(xmax-xmin||1)*(W-L-R),sy=y=>H-B-(y-ymin)/(ymax-ymin||1)*(H-T-B);let circles='';rows.forEach(r=>{const v=Math.max(0,Math.min(100,Number(r[metric])||0)),h=v/100;const fill=`hsl(${Math.round(5+115*h)} 68% 46%)`;circles+=`<circle cx="${sx(Number(r.x_m))}" cy="${sy(Number(r.y_m))}" r="7" fill="${fill}" stroke="white" stroke-width="1"><title>${esc(String(r.run))} � x ${r.x_m} m � y ${r.y_m} m � ${metric}: ${fmt(v,1)}%</title></circle>`;});
  host.innerHTML=`<div class="data-chart-controls"><label class="caption">Run <select id="sensorRun">${runs.map(r=>`<option ${r===pick?'selected':''}>${esc(r)}</option>`).join('')}</select></label><label class="caption">Metric <select id="sensorMetric"><option value="UDI_pct" ${metric==='UDI_pct'?'selected':''}>UDI (%)</option><option value="DA_pct" ${metric==='DA_pct'?'selected':''}>DA (%)</option></select></label></div><div class="chart-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sensor-point map; points are not interpolated"><line class="axis" x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}"/><line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H-B}"/>${circles}<text class="axis-label" x="${W/2}" y="${H-5}" text-anchor="middle">x (m)</text><text class="axis-label" transform="translate(14 ${H/2}) rotate(-90)" text-anchor="middle">y (m)</text></svg></div><div class="legend"><span><i style="background:hsl(5 68% 46%)"></i>0%</span><span><i style="background:hsl(120 68% 46%)"></i>100%</span></div><p class="footnote">${rows.length} sensor points. Coordinates are plotted directly; no spatial interpolation is applied.</p>`;
  $('#sensorRun')?.addEventListener('change',renderSensorCharts);$('#sensorMetric')?.addEventListener('change',renderSensorCharts);
}
function renderA1A2(){
  const el=$('#a1a2Comparison');if(!el)return;const a1={heizen_kWh_m2:31.6,licht_kWh_m2:14.8,UDI_mittel:57.1,sDA_prozent:77.1,komfort_20_26_prozent:99.98};const s01=mainRows().find(r=>r.id==='S01');
  const defs=[['Heating demand','heizen_kWh_m2','kWh/m�a','lower'],['Lighting demand','licht_kWh_m2','kWh/m�a','lower'],['Mean UDI','UDI_mittel','%','higher'],['sDA 300/50','sDA_prozent','%','higher'],['Comfort 20-26 �C','komfort_20_26_prozent','%','higher']];
  el.innerHTML=`<article class="card table-card"><div class="card-head"><div><span class="eyebrow">A1 REFERENCE VS UPDATED A2 BASELINE</span><h3>Annual values side by side</h3></div></div><div class="table-scroll"><table><thead><tr><th>Metric</th><th>A1 reference</th><th>A2 S01</th><th>Difference (A2 - A1)</th></tr></thead><tbody>${defs.map(([label,key,unit])=>{const old=a1[key],now=Number(s01?.[key]);return `<tr><td>${label}</td><td>${fmt(old,2)} ${unit}</td><td>${fmt(now,2)} ${unit}</td><td>${fmt(now-old,2)} ${unit}</td></tr>`;}).join('')}</tbody></table></div><p class="footnote">A1 values: heating 31.6, lighting 14.8 kWh/m�a, mean UDI 57.1%, sDA 77.1%, comfort 99.98%. Values transcribed from the earlier project dashboard reference; confirm against the final A1 export before formal publication.</p></article>`;
}
function renderScenarioDetails(){
  const el=$('#selectedScenarioDetails');if(!el)return;const id=state.focus||'S01',s=state.scenarios.find(x=>x.id===id),r=mainRows().find(x=>x.id===id);if(!s){el.innerHTML='<div class="empty-state">Select one of the six main scenarios.</div>';return;}
  const variant=state.constructions.variants.find(x=>x.id===s.construction),wall=state.constructions.assemblies.find(x=>x.id===variant?.wall),partition=state.constructions.assemblies.find(x=>x.id===variant?.partition),slab=state.constructions.assemblies.find(x=>x.id===variant?.slab);
  const inputs=[['Orientation',`${fmt(s.orientation,0)}�`],['Room dimensions',`${fmt(s.width,1)} � ${fmt(s.depth,1)} m`],['Building system',s.building],['Construction variant',`${s.construction} � ${variant?.name||'-'}`],['Exterior wall',`${variant?.wall||'-'} � ${wall?.name||''}`],['Partition wall',`${variant?.partition||'-'} � ${partition?.name||''}`],['Floor / ceiling',`${variant?.slab||'-'} � ${slab?.name||''}`],['Shading',`${s.shading}${s.slatAngle?` � ${s.slatAngle}� slat angle`:''}`],['Loggia depth',`${fmt(s.loggia,1)} m`],['Ensemble',s.ensemble]];
  const outputs=r?state.hpcs.filter(h=>h.active&&h.ranking).map(h=>{const raw=r[h.field],value=raw===''||raw===null||raw===undefined?NaN:Number(raw),met=Number.isFinite(value)&&h.target!==null&&h.target!==undefined&&(h.direction==='min'?value<=h.target:value>=h.target);return[h.name,`${fmt(value,2)} ${h.unit} ? ${h.target===null||h.target===undefined?`no binding threshold ? ideal ${h.ideal??'-'}`:`target ${h.direction==='min'?'=':'='} ${h.target} ${h.unit} ? ${met?'Met':'Missed'}`}`];}):[['Simulation results','Not imported ? proposal only']];
  if(r)outputs.push(['Cooling demand',`${fmt(r.kuehlen_kWh_m2,2)} kWh/m?a`],['Reported total',`${fmt(r.gesamt_kWh_m2,2)} kWh/m?a ? as exported`],['Mean DA',`${fmt(r.DA_mittel,2)}%`],['Occupied hours >26 ?C',`${fmt(r.h_ueber_26C_belegt,0)} h`],['Maximum operative temperature',`${fmt(r.T_op_max_C,2)} ?C`]);  const grid=items=>items.map(([a,b])=>`<div><small>${esc(a)}</small><b>${esc(String(b))}</b></div>`).join('');el.innerHTML=`<div class="scenario-detail-top"><div><span class="eyebrow">SELECTED SCENARIO</span><h3>${esc(id)} <span class="badge ${r?'pass':'warn'}">${r?'Simulated':'Proposed � not simulated'}</span></h3></div><p>Change the highlighted run using the Scenario selector above, a line in the parallel plot or its legend.</p></div><div class="scenario-detail-columns"><section><h4>What it contains</h4><div class="scenario-detail-grid">${grid(inputs)}</div></section><section><h4>${r?'Reported annual performance':'Performance not available'}</h4><div class="scenario-detail-grid">${grid(outputs)}</div></section></div><p class="footnote">Scenario inputs come from the configuration file; performance values come from the annual results export. The reported total is shown as exported and is not assumed to be electricity demand.</p>`;
}
function renderScenarioVariationSummary(){
  const el=$('#scenarioVariationSummary');if(!el)return;const fields=[['Orientation','orientation','�'],['Width','width',' m'],['Depth','depth',' m'],['Building system','building',''],['Construction','construction',''],['Shading','shading',''],['Slat angle','slatAngle','�'],['Loggia','loggia',' m'],['Ensemble','ensemble','']];
  el.innerHTML=fields.map(([label,key,unit])=>{const values=[...new Set(state.scenarios.map(s=>s[key]===null||s[key]===''||s[key]===undefined?'None':String(s[key])))];return `<div class="variation-chip ${values.length>1?'varies':'constant'}" title="${esc(values.join(' � '))}"><small>${esc(label)}</small><b>${values.length>1?`${values.length} values`:'Constant'}</b><span>${esc(values.join(' � '))}${unit}</span></div>`;}).join('');
}
function renderPairComparison(){
  const panel=$('#pairComparisonPanel'),selA=$('#compareScenarioA'),selB=$('#compareScenarioB');if(!panel||!selA||!selB)return;
  const currentA=selA.value||scenarioCompareA,currentB=selB.value||scenarioCompareB;
  if(selA.options.length!==state.scenarios.length||selA.options.length===0){const options=state.scenarios.map(s=>`<option value="${esc(s.id)}">${esc(s.id)}</option>`).join('');selA.innerHTML=options;selB.innerHTML=options;}
  selA.value=state.scenarios.some(s=>s.id===currentA)?currentA:(state.scenarios[0]?.id||'');selB.value=state.scenarios.some(s=>s.id===currentB)?currentB:(state.scenarios[1]?.id||state.scenarios[0]?.id||'');scenarioCompareA=selA.value;scenarioCompareB=selB.value;
  const a=state.scenarios.find(s=>s.id===scenarioCompareA),b=state.scenarios.find(s=>s.id===scenarioCompareB),ra=mainRows().find(r=>r.id===scenarioCompareA),rb=mainRows().find(r=>r.id===scenarioCompareB);if(!a||!b)return;
  const variant=s=>state.constructions.variants.find(v=>v.id===s.construction),assembly=(s,key)=>{const v=variant(s),id=v?.[key],item=state.constructions.assemblies.find(x=>x.id===id);return `${id||'-'}${item?.name?` � ${item.name}`:''}`;};
  const inputs=[['Orientation',`${fmt(a.orientation,0)}�`,`${fmt(b.orientation,0)}�`],['Room width',`${fmt(a.width,1)} m`,`${fmt(b.width,1)} m`],['Room depth',`${fmt(a.depth,1)} m`,`${fmt(b.depth,1)} m`],['Building system',a.building,b.building],['Construction variant',`${a.construction} � ${variant(a)?.name||''}`,`${b.construction} � ${variant(b)?.name||''}`],['Exterior wall',assembly(a,'wall'),assembly(b,'wall')],['Partition wall',assembly(a,'partition'),assembly(b,'partition')],['Floor / ceiling',assembly(a,'slab'),assembly(b,'slab')],['Shading',`${a.shading}${a.slatAngle?` � ${a.slatAngle}�`:''}`,`${b.shading}${b.slatAngle?` � ${b.slatAngle}�`:''}`],['Loggia depth',`${fmt(a.loggia,1)} m`,`${fmt(b.loggia,1)} m`],['Ensemble',a.ensemble,b.ensemble]];
  const changed=inputs.filter(([,x,y])=>String(x)!==String(y));$('#pairInputTable').innerHTML=table([{label:'Design input',key:0},{label:scenarioCompareA,key:1},{label:scenarioCompareB,key:2},{label:'Comparison',render:r=>String(r[1])===String(r[2])?'<span class="badge pass">Same</span>':'<span class="badge warn">Changed</span>'}],inputs.map(x=>({0:x[0],1:x[1],2:x[2]})),'pair-table');
  const metrics=[['Heating demand','heizen_kWh_m2','kWh/m�a','energy'],['Lighting electricity','licht_kWh_m2','kWh/m�a','energy'],['Reported total','gesamt_kWh_m2','kWh/m�a','energy'],['Cooling demand','kuehlen_kWh_m2','kWh/m�a','energy'],['Mean UDI','UDI_mittel','%','percent'],['Mean DA','DA_mittel','%','percent'],['sDA 300/50','sDA_prozent','%','percent'],['Comfort 20-26 �C','komfort_20_26_prozent','%','percent'],['Occupied hours >26 �C','h_ueber_26C_belegt','h','energy'],['Overheating indicator','Kh_ueber_26C_DIN4108','Kh/a','energy'],['Maximum operative temperature','T_op_max_C','�C','energy'],['Winter minimum operative temperature','T_op_min_winter_C','�C','energy'],['Mean daily amplitude','amplitude_mittel_K','K','energy'],['Peak shift','spitzenverschiebung_h','h','energy']];
  const resultRows=metrics.map(([label,key,unit,kind])=>{const av=Number(ra?.[key]),bv=Number(rb?.[key]),delta=bv-av;let diff='-';if(Number.isFinite(av)&&Number.isFinite(bv)){if(kind==='percent')diff=`${fmt(delta,2)} percentage points`;else diff=`${delta>0?'+':''}${fmt(delta,2)} ${unit}${av!==0?` (${delta>0?'+':''}${fmt(delta/Math.abs(av)*100,1)}%)`:''}`;}return {label,av:Number.isFinite(av)?`${fmt(av,2)} ${unit}`:'-',bv:Number.isFinite(bv)?`${fmt(bv,2)} ${unit}`:'-',diff};});
  $('#pairResultTable').innerHTML=table([{label:'Reported metric',key:'label'},{label:scenarioCompareA,key:'av'},{label:scenarioCompareB,key:'bv'},{label:'? B - A',key:'diff'}],resultRows,'pair-table');
  const outputChanges=resultRows.filter(r=>r.diff!=='-'&&!/^0(?:\.00)? /.test(r.diff)).length;$('#pairSummary').innerHTML=`<b>${esc(scenarioCompareA)}  ${esc(scenarioCompareB)}</b><span>${changed.length} of ${inputs.length} design inputs differ � ${outputChanges} reported metrics differ.</span><small>These are descriptive differences between complete scenarios, not isolated effects of individual parameters.</small>`;
}
function enhanceScenarioTable(){
  document.querySelectorAll('#scenarioTable tbody tr').forEach(row=>{const id=row.querySelector('.scenario-id')?.textContent.trim();if(!id||!mainRows().some(r=>r.id===id))return;row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label',`Select scenario ${id} and show its inputs and results`);row.title=`Select ${id}`;row.classList.toggle('scenario-selected-row',id===state.focus);row.onclick=()=>setFocusScenario(id);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFocusScenario(id);}};});
}
function candidateData(){
  const get=id=>document.getElementById(id)?.value??'';const construction=get('candConstruction');const variant=state.constructions.variants.find(v=>v.id===construction);
  return {run_id:'SIM_S07_HYPOTHESIS',status:'not_simulated',orientation_deg:Number(get('candOrientation')),width_m:Number(get('candWidth')),depth_m:Number(get('candDepth')),building_system:variant?.name||construction,construction_variant:construction,shading:get('candShading'),louver_angle_deg:get('candSlat')===''?'':Number(get('candSlat')),loggia_depth_m:Number(get('candLoggia')),ensemble:get('candEnsemble'),basis:'S02 daylight-focused geometry + editable construction/shading hypothesis; no performance prediction'};
}
function renderCandidate(){
  const el=$('#candidateSummary');if(!el)return;const d=candidateData();const fields=[['Orientation','orientation',d.orientation_deg,'�'],['Width','width',d.width_m,'m'],['Depth','depth',d.depth_m,'m'],['Construction','construction',d.construction_variant,''],['Shading','shading',d.shading,''],['Louver angle','slatAngle',d.louver_angle_deg,'�'],['Loggia','loggia',d.loggia_depth_m,'m'],['Ensemble','ensemble',d.ensemble,'']];
  el.innerHTML=`<div class="candidate-current"><span>Current draft</span><b>SIM_S07_HYPOTHESIS</b><em>Not simulated � not ranked</em></div><div class="candidate-evidence-grid">${fields.map(([label,key,value,unit])=>{const sources=state.scenarios.filter(s=>String(s[key]??'')===String(value??'')).map(s=>s.id);return `<div><small>${label}</small><b>${esc(String(value))}${unit?` ${unit}`:''}</b><span>${sources.length?`Observed in ${sources.join(', ')}`:'Unobserved combination'}</span></div>`;}).join('')}</div>`;
}
function renderScatterMatrix(){
  const el=$('#scatterMatrix'),rows=mainRows(),dims=[['heizen_kWh_m2','Heating'],['licht_kWh_m2','Lighting'],['UDI_mittel','UDI'],['sDA_prozent','sDA'],['komfort_20_26_prozent','Comfort'],['Kh_ueber_26C_DIN4108','Overheat']];if(!el)return;
  if(rows.length<2){el.innerHTML='<div class="empty-state">At least two main scenarios are needed.</div>';return;}
  const n=dims.length,cell=78,left=54,top=22,w=left+n*cell+8,h=top+n*cell+28;let body='';
  dims.forEach(([key,label],j)=>{body+=`<text class="chart-label" text-anchor="middle" x="${left+j*cell+cell/2}" y="14">${label}</text>`;});
  dims.forEach(([yKey,yLabel],i)=>dims.forEach(([xKey,xLabel],j)=>{
    const x0=left+j*cell,y0=top+i*cell;body+=`<rect x="${x0}" y="${y0}" width="${cell-3}" height="${cell-3}" fill="none" class="axis"/>`;
    if(i===j){body+=`<text class="chart-label" text-anchor="middle" x="${x0+(cell-3)/2}" y="${y0+cell/2}">${yLabel}</text>`;return;}
    const xv=rows.map(r=>Number(r[xKey])).filter(Number.isFinite),yv=rows.map(r=>Number(r[yKey])).filter(Number.isFinite);if(!xv.length||!yv.length)return;
    let xmin=Math.min(...xv),xmax=Math.max(...xv),ymin=Math.min(...yv),ymax=Math.max(...yv);if(xmin===xmax)xmax=xmin+1;if(ymin===ymax)ymax=ymin+1;
    rows.forEach(r=>{const x=Number(r[xKey]),y=Number(r[yKey]);if(!Number.isFinite(x)||!Number.isFinite(y))return;const px=x0+7+(x-xmin)/(xmax-xmin)*(cell-17),py=y0+cell-10-(y-ymin)/(ymax-ymin)*(cell-17);body+=`<circle class="point" cx="${px}" cy="${py}" r="3" fill="${color(r.id)}"><title>${esc(r.id)} � ${xLabel}: ${fmt(x,2)} � ${yLabel}: ${fmt(y,2)}</title></circle>`;});
  }));
  dims.forEach(([key,label],i)=>{body+=`<text class="chart-label" text-anchor="end" x="${left-7}" y="${top+i*cell+cell/2+3}">${label}</text>`;});
  el.innerHTML=`<div class="chart-wrap matrix-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Scatterplot matrix for six annual HPC values">${body}</svg></div><div class="legend">${rows.map(r=>`<span><i style="background:${color(r.id)}"></i>${r.id}</span>`).join('')}</div>`;
}
function renderAll(){
  renderFocus();renderKpis();renderTables();enhanceScenarioTable();renderOverview();renderEvaluation();renderDesign();renderScatterMatrix();renderEnergy();renderDaylight();renderComfort();renderMaterials();renderMaterialStudy();renderQuality();
  renderTernary();renderBumpChart();renderContributions();renderDataCatalogue();renderHourlyCharts();renderSensorCharts();renderA1A2();renderCandidate();renderScenarioDetails();renderScenarioVariationSummary();renderPairComparison();$('#dataStatus').textContent=`${state.rows.length} runs � ${mainRows().length} main`;
  window.SimOptimization?.render();
  const normLabel=state.normalization==='minmax'?'Min-max within the six main scenarios':'Target-based utility';
  if($('#normalizationNote'))$('#normalizationNote').textContent=state.normalization==='minmax'?'Scores use the observed range in this six-scenario set; target attainment remains in the HPC matrix.':'Scores compare each value with its stated HPC target; overheating uses the documented exponential scale.';
  const scoreSub=$('#kpis .kpi:last-child .kpi-sub');if(scoreSub)scoreSub.textContent=`${normLabel} � not a global optimum`;
  const scoreInsight=$('#insights .insight:nth-child(4) span');if(scoreInsight)scoreInsight.textContent=`${fmt(scored()[0]?.score*100,1)} / 100 under ${normLabel.toLowerCase()} and current weights. A different weighting may change the order.`;
  const methodUtility=$('#page-method .method-card:nth-child(2) p');if(methodUtility)methodUtility.textContent=state.normalization==='minmax'?'Min-max scores use the observed main-scenario range: lower-is-better values are reversed, higher-is-better values are scaled directly to 0-1. If all values match, utility is 1. HPC target attainment is shown separately.':'Max criteria use min(value / target, 1). Positive-target min criteria use min(target / value, 1). A zero target for overheating uses exp(-value / 10 Kh/a), an explicit scale assumption. Utilities are capped at 1 and shown per criterion.';
  const manifest=$('#manifest');if(manifest&&!manifest.querySelector('.library-source-note'))manifest.insertAdjacentHTML('beforeend','<p class="footnote library-source-note">The complete A2 data archive, Augsburg EPW archive and Grasshopper v31 reference are identified in Library. Time-resolved analyses are pending until their extracted files are imported into this local app.</p>');
}
function setPage(name){
  $$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));$$('#nav a').forEach(a=>a.classList.toggle('active',a.dataset.page===name));
  const labels={overview:'Building performance, made legible.',explorer:'Six configurations, one design space.',candidate:'Prepare a candidate for the next run.',evaluation:'A score you can inspect.',design:'Compare inputs and outcomes.',energy:'Thermal and electrical demand.',daylight:'Useful daylight and spatial coverage.',comfort:'Comfort is more than a mean.',materials:'Construction systems and their layers.',sensitivity:'A controlled comparison of three systems.',quality:'Know what the data can support.',data:'What is loaded, and what it enables.',comparison:'Compare the two assignments.',method:'Every result has a method.'};
  $('#pageTitle').textContent=labels[name]||'Building performance';$('#crumb').textContent=`SIMULATION / ${name.toUpperCase()}`;window.scrollTo(0,0);
}

function categorizeFile(path,header=''){
  const n=path.toLowerCase(),h=header.toLowerCase();
  if(/a1|assignment.?1/.test(n))return'A1 reference';
  if(/sensor|grid|udi.*sensor|daylight.*point/.test(n)||/sensor.?x|sensor.?y|coordinate/.test(h))return'Sensor/grid';
  if(/schedule|occup|lighting|presence|dimming/.test(n)||/occup|schedule|lighting power/.test(h))return'Schedules';
  if(/epw|weather|climate/.test(n)||n.endsWith('.epw'))return'Weather';
  if(/hour|time.?series|hourly|monthly|interval/.test(n)||/timestamp|date.?time|operative temperature/.test(h))return'Hourly/time-series';
  if(/aufbauten|construction|material|schichten/.test(n))return'Construction/material';
  if(/ergebnisse|results|summary/.test(n)||/heizen_kwh_m2/.test(h))return'Annual results';
  return'Other CSV/data';
}
async function importDataFolder(files){
  const all=Array.from(files||[]).filter(f=>!f.name.startsWith('.'));
  if(!all.length)return;
  const inventory=[];let resultCandidate=null;const hourlyCandidates=[],sensorCandidates=[];
  for(const file of all){
    const path=file.webkitRelativePath||file.name;
    let header='';if(/\.(csv|epw|txt)$/i.test(file.name)){try{header=(await file.slice(0,4096).text()).split(/\r?\n/,1)[0];}catch{}}
    const category=categorizeFile(path,header);
    inventory.push({path,category,size:file.size,state:'Indexed locally',imported:category==='Annual results'});
    if(category==='Annual results')resultCandidate=file;
    if(/run/i.test(header)&&/timestamp/i.test(header)&&/operative_C/i.test(header)&&/heating_kWh_m2/i.test(header)&&/lighting_kWh_m2/i.test(header))hourlyCandidates.push(file);
    if(/run/i.test(header)&&/x_m/i.test(header)&&/y_m/i.test(header)&&/UDI_pct/i.test(header)&&/DA_pct/i.test(header))sensorCandidates.push(file);
  }
  importedInventory=inventory;safeSet('datasetInventory',JSON.stringify(inventory));
  if(resultCandidate){const text=await resultCandidate.text(),parsed=parseCSV(text);if(parsed.length){state.rows=mergeResultRows(state.rows,parsed);state.source=`${resultCandidate.name} (merged with existing runs where needed)`;state.study='main';safeSet('results',csv(state.rows,[...new Set(state.rows.flatMap(r=>Object.keys(r)))]));$('#studyFilter').value='main';}}
  if(hourlyCandidates.length){importedHourly=(await Promise.all(hourlyCandidates.map(async f=>parseCSV(await f.text())))).flat().map(r=>({...r,_date:new Date(r.timestamp)})).filter(r=>Number.isFinite(r._date.getTime()));safeSet('hourlyData',JSON.stringify(importedHourly));}
  if(sensorCandidates.length){importedSensors=(await Promise.all(sensorCandidates.map(async f=>parseCSV(await f.text())))).flat();safeSet('sensorData',JSON.stringify(importedSensors));}
  renderAll();
  alert(`${all.length} files indexed. ${resultCandidate?'Annual results loaded.':'No annual results CSV detected.'} ${importedHourly.length?`${importedHourly.length} hourly rows parsed.`:'No matching hourly schema detected.'} ${importedSensors.length?`${importedSensors.length} sensor rows parsed.`:'No matching sensor schema detected.'}`);
}

function applyTheme(dark){document.body.classList.toggle('theme-dark',dark);safeSet('dark',String(dark));const b=$('#themeBtn');if(b){b.textContent=dark?'':'?';b.title=dark?'Switch to light mode':'Switch to dark mode';b.setAttribute('aria-label',b.title);}}
if(safeGet('dark')==='true'||(safeGet('dark')===null&&window.matchMedia?.('(prefers-color-scheme: dark)').matches))document.body.classList.add('theme-dark');
document.addEventListener('DOMContentLoaded',()=>{
  importedInventory=JSON.parse(safeGet('datasetInventory')||'[]');
  importedHourly=JSON.parse(safeGet('hourlyData')||'[]').map(r=>({...r,_date:new Date(r.timestamp)}));importedSensors=JSON.parse(safeGet('sensorData')||'[]');
  const explorer=$('#page-explorer');if(explorer&&!$('#selectedScenarioDetails')){const detail=document.createElement('article');detail.className='card scenario-detail-card';detail.id='selectedScenarioDetails';const notice=explorer.querySelector('.limitation');if(notice)explorer.insertBefore(detail,notice);else explorer.append(detail);const overview=document.createElement('article');overview.className='card scenario-variation-card';overview.innerHTML='<div class="card-head"><div><span class="eyebrow">ALL SIX MAIN SCENARIOS</span><h3>Which inputs vary?</h3></div></div><div class="scenario-variation-grid" id="scenarioVariationSummary"></div>';const matrix=explorer.querySelector('.table-card');if(matrix)matrix.after(overview);else explorer.insertBefore(overview,detail);const pair=document.createElement('article');pair.className='card table-card pair-comparison-card';pair.id='pairComparisonPanel';pair.innerHTML='<div class="card-head"><div><span class="eyebrow">PAIRWISE COMPARISON</span><h3>Compare two scenarios</h3></div><div class="pair-selectors"><label>Scenario A<select id="compareScenarioA"></select></label><span aria-hidden="true"></span><label>Scenario B<select id="compareScenarioB"></select></label></div></div><div id="pairSummary" class="pair-summary"></div><div class="pair-tables"><section><h4>Design inputs</h4><div class="table-scroll" id="pairInputTable"></div></section><section><h4>Reported performance � B - A</h4><div class="table-scroll" id="pairResultTable"></div></section></div><p class="footnote">Input and result differences are descriptive. Because several settings change together, this comparison cannot attribute a result change to one setting.</p>';overview.after(pair);}
  const dataPage=$('#page-data');if(dataPage&&!$('#hourlyCharts')){const panels=document.createElement('div');panels.className='grid two';panels.innerHTML='<article class="card chart-card"><div class="card-head"><div><span class="eyebrow">HOURLY IMPORT</span><h3>Monthly energy from time series</h3></div></div><div id="hourlyCharts"></div></article><article class="card chart-card"><div class="card-head"><div><span class="eyebrow">RADIANCE SENSOR IMPORT</span><h3>Spatial daylight maps</h3></div></div><div id="sensorCharts"></div></article>';$('#analysisModules')?.after(panels);}
  const norm=$('#normalizationMode');if(norm){norm.value=state.normalization;norm.addEventListener('change',()=>{state.normalization=norm.value;safeSet('normalization',state.normalization);renderAll();});}
  $('#folderImport')?.addEventListener('change',e=>importDataFolder(e.target.files));
  $('#compareScenarioA')?.addEventListener('change',e=>{scenarioCompareA=e.target.value;renderPairComparison();});$('#compareScenarioB')?.addEventListener('change',e=>{scenarioCompareB=e.target.value;renderPairComparison();});
  ['candOrientation','candWidth','candDepth','candConstruction','candShading','candSlat','candLoggia','candEnsemble'].forEach(id=>$('#'+id)?.addEventListener('change',renderCandidate));
  $('#exportCandidate')?.addEventListener('click',()=>download('SIM_S07_Hypothesis.csv',csv([candidateData()],Object.keys(candidateData()))));
  $('#paretoY')?.addEventListener('change',renderDesign);
  $('#assemblySelect')?.addEventListener('change',renderAssembly);
  $('#downloadAssemblies')?.addEventListener('click',()=>download('SIM_Construction_Assemblies.csv',csv(state.constructions.assemblies,Object.keys(state.constructions.assemblies[0]||{}))));
  $('#matDeltaField')?.addEventListener('change',renderMaterialDelta);
  $('#settingsBtn')?.addEventListener('click',()=>{location.hash='evaluation';setTimeout(()=>$('#weightsPanel')?.scrollIntoView({behavior:'smooth'}),30);});
  document.addEventListener('change',e=>{if(e.target?.id==='fileImport'&&e.target.files?.length){e.stopImmediatePropagation();const fs=Array.from(e.target.files);if(fs.length>1||/hour|sensor|grid|udi/i.test(fs[0].name)){importDataFolder(fs);}else importFile(fs[0]);}},true);
  document.addEventListener('click',e=>{if(e.target?.closest('#themeBtn')){e.stopImmediatePropagation();applyTheme(!document.body.classList.contains('theme-dark'));}},true);
});

const visualSlides=[
  {title:'The scenario matrix',sub:'Six simulated design variants. Inputs change together; this comparison does not isolate a single cause.',selector:'#scenarioTable'},
  {title:'Inputs and outcomes',sub:'Parallel coordinates connect the design choices to reported performance.',selector:'#parallelInputs'},
  {title:'Heating demand',sub:'Annual thermal demand is shown separately from electrical end uses.',selector:'#energyChart'},
  {title:'Daylight performance',sub:'Annual UDI and sDA are compared; spatial maps require sensor coordinates.',selector:'#daylightChart'},
  {title:'Thermal comfort',sub:'Reported occupied-hour compliance and overheating indicators for the six main runs.',selector:'#page-comfort .grid.two'},
  {title:'Construction systems',sub:'Exported and planned assemblies are distinguished; total capacity is not dynamic effective mass.',selector:'#capacityChart'},
  {title:'Pareto trade-offs',sub:'The displayed two-axis view sits alongside dominance calculated across active HPCs.',selector:'#paretoChart'},
  {title:'Ranking robustness',sub:'Weights change the preferred scenario; frequencies describe only the sampled weight space.',selector:'#weightSensitivity'}
];
function showSlide(){
  const s=visualSlides[slideIndex%visualSlides.length],host=$('#presContent'),source=document.querySelector(s.selector);
  $('#presCount').textContent=`SIM � PRESENTATION MODE   ${String(slideIndex+1).padStart(2,'0')} / ${String(visualSlides.length).padStart(2,'0')}`;
  host.innerHTML=`<div class="pres-content"><div class="eyebrow">AUGSBURG � DESIGN EXPLORATION</div><h2>${esc(s.title)}</h2><p>${esc(s.sub)}</p></div>`;
  if(source){const clone=source.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));clone.classList.add('pres-visual');host.appendChild(clone);}
  else host.insertAdjacentHTML('beforeend','<div class="pres-visual"><div class="empty-state">This view needs its source data.</div></div>');
}
function renderMaterialStudy(){
  const rows=matRows();
  $('#materialKpis').innerHTML=rows.map(r=>`<article class="kpi"><div class="kpi-label">${r.id} � FREE-RUNNING</div><div class="kpi-main"><strong>${fmt(r.T_op_max_C,2)}�C</strong><span>max operative</span></div><div class="kpi-sub">${fmt(r.Kh_ueber_26C_DIN4108,2)} Kh/a overheat � winter min ${fmt(r.T_op_min_winter_C,2)}�C</div></article>`).join('');
  barChart('materialHeat',rows,'Kh_ueber_26C_DIN4108',{max:60,unit:'Kh/a',colorById:false});barChart('materialMin',rows,'T_op_min_winter_C',{max:12,unit:'�C',colorById:false});
  $('#materialStudyTable').innerHTML=table([{label:'Run',key:'name'},{label:'System',render:r=>({C00:'Concrete',C03:'Hybrid timber frame',C05:'Timber frame'}[r.id]||r.id)},{label:'Cooling',render:r=>`${fmt(r.kuehlen_kWh_m2,2)} kWh/m�a`},{label:'Comfort 20-26 �C',render:r=>`${fmt(r.komfort_20_26_prozent,2)}%`},{label:'Occupied overheat',render:r=>`${fmt(r.h_ueber_26C_belegt,0)} h`},{label:'Annual overheat indicator',render:r=>`${fmt(r.Kh_ueber_26C_DIN4108,2)} Kh/a`},{label:'Mean daily amplitude',render:r=>`${fmt(r.amplitude_mittel_K,2)} K`},{label:'Peak shift',render:r=>`${fmt(r.spitzenverschiebung_h,2)} h`}],rows);
  renderMaterialDelta();
}
function renderMaterialDelta(){
  const rows=matRows(),base=rows.find(r=>r.id==='C00'),field=$('#matDeltaField')?.value||'Kh_ueber_26C_DIN4108',el=$('#materialDeltaChart');if(!el)return;
  if(!base||!rows.length){el.innerHTML='<div class="empty-state">The three free-running summary runs are required.</div>';return;}
  const points=rows.map(r=>({id:r.id,value:Number(r[field])-Number(base[field])})).filter(p=>Number.isFinite(p.value));
  if(!points.length){el.innerHTML='<div class="empty-state">The selected metric is not present in the material-study result rows.</div>';return;}
  const max=Math.max(1,...points.map(p=>Math.abs(p.value))*1.15),w=640,h=230,L=48,R=18,T=20,B=40,iw=w-L-R,ih=h-T-B,zero=T+ih/2;
  const grid=`<line class="axis" x1="${L}" x2="${w-R}" y1="${zero}" y2="${zero}"/><text class="axis-label" x="${L-7}" y="${zero+3}" text-anchor="end">0</text>`;
  const bars=points.map((p,i)=>{const slot=iw/points.length,bw=Math.min(70,slot*.58),x=L+i*slot+(slot-bw)/2,barH=Math.abs(p.value)/max*(ih*.44),y=p.value>=0?zero-barH:zero;return`<g><title>${p.id}: ${fmt(p.value,2)} relative to C00</title><rect class="bar" x="${x}" y="${y}" width="${bw}" height="${barH}" fill="${color(p.id)}"/><text class="chart-value" text-anchor="middle" x="${x+bw/2}" y="${p.value>=0?y-5:y+barH+13}">${p.value>0?'+':''}${fmt(p.value,2)}</text><text class="chart-label" text-anchor="middle" x="${x+bw/2}" y="${h-15}">${p.id}</text></g>`;}).join('');
  el.innerHTML=`<div class="chart-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Material study differences from concrete C00">${grid}${bars}</svg></div>`;
}

let expandedCard=null,expandedPlaceholder=null,expandedFocus=null,expandedOverlay=null;
function closeExpandedCard(){
  if(!expandedCard||!expandedPlaceholder)return;
  expandedPlaceholder.parentNode?.insertBefore(expandedCard,expandedPlaceholder);expandedPlaceholder.remove();expandedCard.classList.remove('is-expanded');expandedOverlay?.remove();
  const focus=expandedFocus;expandedCard=null;expandedPlaceholder=null;expandedFocus=null;expandedOverlay=null;focus?.focus();
}
function openExpandedCard(card,focusTarget){
  if(!card||expandedCard)return;
  expandedCard=card;expandedFocus=focusTarget||card.querySelector('.plot-expand-action');expandedPlaceholder=document.createComment('plot-card-original-position');card.parentNode.insertBefore(expandedPlaceholder,card);
  const title=card.querySelector('.card-head h3')?.textContent?.trim()||'Plot';expandedOverlay=document.createElement('section');expandedOverlay.className='plot-fullscreen';expandedOverlay.setAttribute('role','dialog');expandedOverlay.setAttribute('aria-modal','true');expandedOverlay.setAttribute('aria-label',`${title} in fullscreen`);
  expandedOverlay.innerHTML=`<header class="plot-fullscreen-top"><div><span class="eyebrow">EXPANDED VIEW</span><h2>${esc(title)}</h2></div><button type="button" class="button primary plot-fullscreen-back" aria-label="Back to dashboard"> Back</button></header><div class="plot-fullscreen-body"></div>`;
  document.body.append(expandedOverlay);expandedOverlay.querySelector('.plot-fullscreen-body').append(card);card.classList.add('is-expanded');expandedOverlay.querySelector('.plot-fullscreen-back').addEventListener('click',closeExpandedCard);expandedOverlay.querySelector('.plot-fullscreen-back').focus();
}
function enhanceExpandableCards(root=document){
  root.querySelectorAll('.chart-card,.table-card').forEach(card=>{
    if(card.dataset.expandReady==='true'||card.closest('#presentation'))return;const head=card.querySelector('.card-head');if(!head)return;card.dataset.expandReady='true';
    const button=document.createElement('button');button.type='button';button.className='plot-expand-action';button.title='Open this view fullscreen';button.setAttribute('aria-label',`Open ${card.querySelector('.card-head h3')?.textContent?.trim()||'plot'} fullscreen`);button.innerHTML='<span aria-hidden="true">?</span><span class="expand-label">Expand</span>';button.addEventListener('click',()=>openExpandedCard(card,button));head.append(button);
  });
}
document.addEventListener('DOMContentLoaded',()=>{
  enhanceExpandableCards();
  const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)enhanceExpandableCards(node);})));observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
  document.addEventListener('dblclick',event=>{if(event.target.closest('button,input,select,a'))return;const card=event.target.closest('.chart-card,.table-card');if(!card||card.closest('#presentation'))return;openExpandedCard(card);});
  document.addEventListener('keydown',event=>{if(expandedCard&&event.key==='Escape'){event.preventDefault();closeExpandedCard();}});
});


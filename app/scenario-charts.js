// Generated from src/scenario-charts.ts by build.js.
/* One scenario selection for every view. Ranking and axis domains retain their full population. */
const scenarioSelection                                              = {
  ids: new Set(),
  selectedOnly: false
};

function s07IdealRow(rows) {
  const criteria = state.hpcs.filter(h => h.active && h.ranking);
  const base = rows.filter(r => /^S0[1-6]$/.test(r.id));
  const ideal = window.SimOptimizationCore.idealPoints(base, criteria);
  return Object.fromEntries([
    ['id', 'S07'], ['isIdeal', true],
    ...criteria.map(h => [h.field, ideal.positive[h.id]])
  ]);
}

function selectableScenarios() {
  return mainRows().map(r => r.id);
}

function scenarioToggle(id        ) {
  if (!selectableScenarios().includes(id)) return;
  const ids = scenarioSelection.ids;
  if (ids.has(id)) ids.delete(id);
  else ids.add(id);
  if (!ids.size) scenarioSelection.selectedOnly = false;
  updateScenarioViews();
}

function plotButton(id        ) {
  return '<button type="button" class="scenario-pick" data-plot-toggle="' + esc(id) +
    '" aria-pressed="false"><i style="background:' + color(id) + '"></i>' + esc(id) + '</button>';
}

function installPlotControls(available) {
  document.querySelectorAll(".chart-card").forEach(card => {
    if (card.closest("#presentation")) return;
    const ids = [...new Set([...card.querySelectorAll("[data-plot-scenario]")].flatMap(mark => mark.dataset.plotScenario.split(" ")))].filter(id => available.includes(id));
    const current = card.querySelector(".card-scenario-controls");
    if (current?.dataset.scenarios === ids.join(",")) return;
    current?.remove();
    if (!ids.length || card.querySelector(".scenario-legend")) return;
    card.querySelector(".card-head")?.insertAdjacentHTML("afterend",
      '<div class="legend scenario-legend card-scenario-controls" data-scenarios="' + ids.join(",") + '">' + ids.map(plotButton).join("") + "</div>");
  });
}

function updateScenarioViews() {
  const {ids, selectedOnly} = scenarioSelection;
  const available = selectableScenarios();
  const toolbar = document.querySelector('#scenarioChoices');
  if (toolbar && toolbar.dataset.scenarios !== available.join(',')) {
    toolbar.dataset.scenarios = available.join(',');
    toolbar.innerHTML = available.map(plotButton).join('');
  }
  const mode = document.querySelector('#scenarioDisplayMode');
  if (mode) {
    mode.value = selectedOnly ? 'selected' : 'all';
    mode.options[1].disabled = !ids.size;
  }
  installPlotControls(available);
  document.querySelectorAll('[data-plot-toggle]').forEach(button => {
    const active = ids.has(button.dataset.plotToggle);
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-plot-scenario]').forEach(mark => {
    const keys = mark.dataset.plotScenario.split(' ').filter(Boolean);
    const applies = keys.some(id => available.includes(id));
    const active = keys.some(id => ids.has(id));
    mark.classList.toggle('plot-mark-active', active);
    mark.classList.toggle('plot-mark-muted', applies && ids.size > 0 && !active);
    mark.classList.toggle('plot-mark-hidden', selectedOnly && !active && (applies || keys.some(id => /^S\d+$/.test(id))));
    if (mark.hasAttribute('aria-pressed')) mark.setAttribute('aria-pressed', String(active));
  });
  renderSelectedComparison(available.filter(id => ids.has(id)));
  refreshPlotVisibility();
}

function renderSelectedComparison(ids          ) {
  const panel = document.querySelector('#selectedComparison');
  if (!panel) return;
  const scenarios = ids.map(id => state.scenarios.find(s => s.id === id)).filter(Boolean);
  const rows = mainRows();
  const fields = [
    ['Orientation', 'orientation', '°'], ['Room width', 'width', 'm'],
    ['Room depth', 'depth', 'm'], ['Building system', 'building'],
    ['Construction', 'construction'], ['Shading', 'shading'],
    ['Louver angle', 'slatAngle', '°'], ['Loggia depth', 'loggia', 'm'],
    ['Ensemble', 'ensemble']
  ].map(([label, key, unit]) => [label, s => s[key] == null || s[key] === '' ?
    '—' : [s[key], unit].filter(Boolean).join(' ')]);
  state.hpcs.filter(h => h.active).forEach(h => {
    fields.push([h.name, s => {
      const raw = rows.find(row => row.id === s.id)?.[h.field];
      return raw == null || raw === '' ? '—' : fmt(Number(raw), 2) + ' ' + h.unit;
    }]);
  });
  const matrix = fields.map(([label, value]) => ({label, values: scenarios.map(value)}));
  panel.innerHTML = scenarios.length ? table([
    {label:'Parameter / result', key:'label'},
    ...scenarios.map((s, i) => ({label: s.id, render: row => esc(row.values[i])})),
    {label:'Comparison', render: row => new Set(row.values).size > 1 ?
      '<span class="badge warn">Differs</span>' : '—'}
  ], matrix) : '<p class="footnote">Select one or more scenarios above to compare their inputs and annual results.</p>';
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('.filters')?.insertAdjacentHTML('afterend',
    '<section class="scenario-toolbar" aria-label="Scenario comparison">' +
    '<label for="scenarioDisplayMode">Show in plots</label>' +
    '<select id="scenarioDisplayMode"><option value="all">All scenarios</option>' +
    '<option value="selected">Selected scenarios</option></select>' +
    '<div id="scenarioChoices" class="scenario-legend"></div>' +
    '<button type="button" id="clearScenarioChoices" class="text-button">Clear selection</button></section>');
  initPlotSettings({read: safeGet, write: safeSet});
  document.querySelector('#pairComparisonPanel')?.insertAdjacentHTML('beforebegin',
    '<article class="card table-card selected-comparison"><div class="card-head">' +
    '<h3>Selected scenarios side by side</h3></div><div class="table-scroll" id="selectedComparison"></div></article>');
  document.querySelector('#scenarioDisplayMode')?.addEventListener('change', event => {
    scenarioSelection.selectedOnly = event.target.value === 'selected';
    updateScenarioViews();
  });
  document.querySelector('#clearScenarioChoices')?.addEventListener('click', () => {
    scenarioSelection.ids.clear();
    scenarioSelection.selectedOnly = false;
    updateScenarioViews();
  });
  document.addEventListener('keydown', event => {
    if (event.target.matches?.('polyline[data-plot-toggle]') && ['Enter',' '].includes(event.key)) {
      event.preventDefault();
      scenarioToggle(event.target.dataset.plotToggle);
    }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-plot-toggle]');
    if (button && event.detail < 2) scenarioToggle(button.dataset.plotToggle);
  });
  window.refreshScenarioHighlights=updateScenarioViews;
  const refresh = renderAll;
  renderAll = function () {
    refresh();
    updateScenarioViews();
  };
  for (const id of ['paretoX', 'paretoY', 'buildChart']) {
    document.getElementById(id)?.addEventListener(id === 'buildChart' ? 'click' : 'change',
      () => queueMicrotask(updateScenarioViews));
  }
  updateScenarioViews();
});

function scenarioOf(run         ) {
  return String(run).match(/(?:^|[^A-Z0-9])([SC]\d{2})(?=$|[^A-Z0-9])/i)?.[1].toUpperCase() || String(run);
}

function numericValue(row                         , key        )                {
  const value = row[key];
  return value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
}

function detailCard(page        , id        , heading        , controls = '') {
  document.getElementById('page-' + page)?.insertAdjacentHTML('beforeend',
    '<article class="card chart-card detail-chart"><div class="card-head"><h3>' + heading +
    '</h3>' + controls + '</div><div id="' + id + '"></div></article>');
}

function emptyDetail(id        , message        , availability                    = 'missing') {
  setChartAvailability(id, availability);
  document.getElementById(id).innerHTML = '<div class="empty-state">' + esc(message) + '</div>';
}

                                                                                                            
                                                                                                                                                
function timePlot(series              , {xLabel, unit, domain, tick, fixedY}                 ) {
  const points = series.flatMap(s => s.points);
  if (!points.length) return '<div class="empty-state">No matching values for this period.</div>';
  const W = 680, H = 275, L = 65, R = 22, T = 18, B = 53;
  const [x0, x1] = domain || points.reduce(([lo,hi],[v])=>[Math.min(lo,v),Math.max(hi,v)],[Infinity,-Infinity]);
  const observedY=points.reduce(([lo,hi],[,v])=>[Math.min(lo,v),Math.max(hi,v)],[Infinity,-Infinity]);
  const [y0, y1] = fixedY || (observedY[0]===observedY[1]?[observedY[0]-1,observedY[1]+1]:observedY);
  const x = n => L + (n-x0)/(x1-x0||1)*(W-L-R);
  const y = n => H-B - (n-y0)/(y1-y0||1)*(H-B-T);
  let axes = '';
  for(let i=0;i<=4;i++) {
    const xv=x0+(x1-x0)*i/4, yv=y0+(y1-y0)*i/4;
    axes += '<line class="gridline" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(yv)+'" y2="'+y(yv)+'"/>'+
      '<text class="axis-label" text-anchor="end" x="'+(L-8)+'" y="'+(y(yv)+4)+'">'+fmt(yv,1)+'</text>'+
      '<text class="axis-label" text-anchor="middle" x="'+x(xv)+'" y="'+(H-32)+'">'+esc(tick?tick(xv):fmt(xv,1))+'</text>';
  }
  const lines=series.filter(s=>s.points.length).map(s=>{
    const coordinates=s.points.map(([u,v])=>x(u)+','+y(v)).join(' ');
    return '<g data-plot-scenario="'+esc(s.id)+'"><title>'+esc(s.name)+' · '+esc(unit)+'</title>'+
      '<polyline class="scenario-series" points="'+coordinates+'" stroke="'+s.color+'"'+(s.dashed?' stroke-dasharray="6 4"':'')+'/>'+
      (s.points.length===1?'<circle cx="'+x(s.points[0][0])+'" cy="'+y(s.points[0][1])+'" r="4" fill="'+s.color+'"/>':'')+'</g>';
  }).join('');
  return '<div class="chart-wrap"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(unit+' by '+xLabel)+'">'+
    axes+lines+'<text class="axis-label" text-anchor="middle" x="'+(W/2)+'" y="'+(H-5)+'">'+esc(xLabel)+
    '</text><text class="axis-label" text-anchor="middle" transform="translate(14 '+(H/2)+' ) rotate(-90)">'+esc(unit)+
    '</text></svg></div><div class="legend">'+series.filter(s=>s.points.length).map(s=>
      '<span data-plot-scenario="'+esc(s.id)+'"><i style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+'</div>';
}

function renderSpatialComparison() {
  const metric = document.getElementById('mapMetric').value;
  const depth = document.getElementById('depthAxis').value;
  const groups = new Map();
  for (const row of importedSensors) {
    const x=numericValue(row,'x_m'), y=numericValue(row,'y_m'), v=numericValue(row,metric);
    if (x==null||y==null||v==null||v<0||v>100) continue;
    const run=String(row.run);
    if (!groups.has(run)) groups.set(run,[]);
    groups.get(run).push({x,y,v});
  }
  if (!groups.size) {
    emptyDetail('spatialComparison','Import a sensor CSV with run, x_m, y_m, UDI_pct and DA_pct.');
    emptyDetail('daylightDepth','Import sensor coordinates and choose the axis that runs away from the façade.');
    return;
  }
  const all=[...groups.values()].flat();
  const [xmin,xmax,ymin,ymax]=all.reduce(([xl,xh,yl,yh],p)=>[Math.min(xl,p.x),Math.max(xh,p.x),Math.min(yl,p.y),Math.max(yh,p.y)],[Infinity,-Infinity,Infinity,-Infinity]);
  const span=Math.max(1,xmax-xmin,ymax-ymin);
  const hue = (value        ) => 'color-mix(in srgb, ' + seriesColor(0) + ' ' + (15 + value * 0.85) + '%, var(--paper))';
  setChartAvailability('spatialComparison', 'available');
  document.getElementById('spatialComparison').innerHTML='<div class="scenario-chart-pair">'+
    [...groups].map(([run,points])=>'<div class="spatial-panel" data-plot-scenario="'+esc(scenarioOf(run))+'"><h4>'+esc(run)+'</h4>'+
      '<div class="chart-wrap"><svg viewBox="0 0 300 290" role="img" aria-label="'+esc(run+' sensor map')+'">'+
      points.map(p=>'<circle cx="'+(40+(p.x-xmin)/span*218)+'" cy="'+(244-(p.y-ymin)/span*218)+'" r="5" fill="'+hue(p.v)+'"><title>'+
      esc('x '+p.x+' m · y '+p.y+' m · '+fmt(p.v,1)+'%')+'</title></circle>').join('')+
      '<text class="axis-label" x="125" y="270">x (m)</text><text class="axis-label" x="10" y="19">y (m)</text></svg></div></div>').join('')+
    '</div><p class="footnote">Shared color scale and coordinate scale. Points represent actual sensors.</p><div class="legend">'+
    [0,25,50,75,100].map(v=>'<span><i style="background:'+hue(v)+'"></i>'+v+'%</span>').join('')+'</div>';
  if (!depth) {
    emptyDetail('daylightDepth','Choose the sensor coordinate that runs away from the façade.', 'configure');
    return;
  }
  const series=[...groups].map(([run,points])=>{
    const bins=new Map();
    for(const point of points) {
      const m=Math.round(point[depth]*2)/2;
      const bin=bins.get(m)||{sum:0,count:0};
      bin.sum+=point.v;bin.count++;bins.set(m,bin);
    }
    const id=scenarioOf(run);
    return {id,name:run,color:color(id),points:[...bins].sort((a,b)=>a[0]-b[0]).map(([m,b])=>[m,b.sum/b.count])};
  });
  setChartAvailability('daylightDepth', 'available');
  document.getElementById('daylightDepth').innerHTML=timePlot(series,{
    xLabel:depth+' coordinate (m) · 0.5 m bins',unit:metric==='UDI_pct'?'Mean UDI (%)':'Mean DA (%)',fixedY:[0,100]
  });
}

function renderTimeComparison() {
  const group = new Map();
  for(const row of importedHourly) {
    const run=String(row.run);
    if(!group.has(run))group.set(run,[]);
    group.get(run).push(row);
  }
  const monthlySeries=[...group].flatMap(([run,rows])=>[
    ['heating_kWh_m2','Heating',false],['lighting_kWh_m2','Lighting',true]
  ].map(([field,label,dashed])=>{
    const months=new Map();
    for(const row of rows){
      const value=numericValue(row,field);
      if(value==null)continue;
      const month=Date.UTC(row._date.getUTCFullYear(),row._date.getUTCMonth(),1);
      months.set(month,(months.get(month)||0)+value);
    }
    const id=scenarioOf(run);
    return {id,name:run+' · '+label,color:color(id),dashed,points:[...months].sort((a,b)=>a[0]-b[0])};
  }));
  const hasMonthly = monthlySeries.some(s=>s.points.length);
  setChartAvailability('monthlyEnergy', hasMonthly ? 'available' : 'missing');
  document.getElementById('monthlyEnergy').innerHTML=hasMonthly
    ? timePlot(monthlySeries,{unit:'Monthly energy (kWh/m²)',xLabel:'Month · UTC',tick:t=>new Date(t).toISOString().slice(0,7)})
    : '<div class="empty-state">Import interval heating_kWh_m2 or lighting_kWh_m2 with run and timestamp.</div>';
  const day=86400000;
  for(const [id,control,columns,unit] of [
    ['temperatureWeeks','temperatureStart',[['operative_C','Operative','°C'],['outdoor_C','Outdoor','°C']],'Temperature (°C)'],
    ['occupancyProfiles','profileStart',[['occupancy_frac','Occupied','%'],['sleep_frac','Asleep','%'],['lighting_frac','Lighting','%']],'Schedule (%)']
  ]) {
    const input=document.getElementById(control);
    const weeks=id==='temperatureWeeks'?[['Winter',input],['Summer',document.getElementById('summerStart')]]:[['',input]];
    const relevant=[...group.values()].flat().filter(row=>columns.some(([key])=>numericValue(row,key)!=null));
    if(!relevant.length) {
      emptyDetail(id,id==='temperatureWeeks'?'Import run, timestamp, operative_C and optional outdoor_C.':'Import run, timestamp and schedule fractions occupancy_frac, sleep_frac or lighting_frac (0–1).');
      continue;
    }
    setChartAvailability(id, 'configure');
    const host = document.getElementById(id);
    host.innerHTML=weeks.map(([season,field])=>{
      const dates=relevant.map(row=>row._date).sort((a,b)=>a-b);
      const preferred=dates.find(d=>season==='Summer'?d.getMonth()===6:d.getMonth()===0);
      if(!field.value && (preferred||season!=='Summer'))field.value=(preferred||dates[0]).toISOString().slice(0,10);
      if(!field.value)return '<p class="footnote">Choose the start date for the '+season.toLowerCase()+' week.</p>';
      const start=Date.parse(field.value), duration=id==='temperatureWeeks'?7*day:day;
      const series=[...group].flatMap(([run,rows])=>columns.map(([key,label,dimension],i)=>{
        const id=scenarioOf(run);
        const points=rows.map(row=>[Number(row._date),numericValue(row,key)])
          .filter(([t,v])=>t>=start&&t<start+duration&&v!=null&&(dimension!=='%'||(v>=0&&v<=1)))
          .sort((a,b)=>a[0]-b[0]).map(([t,v])=>[t,dimension==='%'?v*100:v]);
        return {id,name:run+' · '+label,color:i===1&&dimension==='°C'?'var(--muted)':color(id),dashed:i>0,points};
      }));
      return (season?'<h4>'+season+' week</h4>':'')+timePlot(series,{
        unit,domain:[start,start+duration],xLabel:field.value+' · UTC',
        tick:t=>new Date(t).toISOString().slice(duration===day?11:5,duration===day?16:10),
        fixedY:id==='occupancyProfiles'?[0,100]:undefined
      });
    }).join('');
    if (host.querySelector('svg')) setChartAvailability(id, 'available');
  }
}

function renderAssignmentChart() {
  const refs={heizen_kWh_m2:31.6,licht_kWh_m2:14.8,UDI_mittel:57.1,sDA_prozent:77.1,komfort_20_26_prozent:99.98};
  const rows=mainRows().map(r=>({id:r.id,...Object.fromEntries(Object.entries(refs).map(([field,value])=>[
    field,numericValue(r,field)==null?null:100*numericValue(r,field)/value
  ]))}));
  const defs=state.hpcs.filter(h=>refs[h.field]).map((h,i)=>({
    field:h.field,name:h.id+' · '+h.name,color:['#759db7','#c17a60','#719d72','#9d83aa','#bc965a'][i]
  }));
  const max=Math.max(100,...rows.flatMap(row=>defs.map(d=>row[d.field]||0)))*1.12;
  multiBarChart('assignmentChart',rows,defs,max,100);
}

document.addEventListener('DOMContentLoaded',()=>{
  detailCard('daylight','spatialComparison','Daylight sensor maps',
    '<label>Metric <select id="mapMetric"><option value="UDI_pct">UDI</option><option value="DA_pct">DA</option></select></label>');
  detailCard('daylight','daylightDepth','Daylight along room depth',
    '<label>Depth axis <select id="depthAxis"><option value="">Choose x or y</option><option value="x">x</option><option value="y">y</option></select></label>');
  detailCard('comfort','temperatureWeeks','Operative and outdoor temperatures',
    '<div class="pair-selectors"><label>Winter week <input type="date" id="temperatureStart"></label>'+
    '<label>Summer week <input type="date" id="summerStart"></label></div>');
  detailCard('energy','monthlyEnergy','Monthly heating and lighting energy');
  detailCard('energy','occupancyProfiles','Occupancy, sleep and lighting profile',
    '<label>Day <input type="date" id="profileStart"></label>');
  detailCard('comparison','assignmentChart','A2 scenario performance · A1 = 100');
  for(const id of ['mapMetric','depthAxis','temperatureStart','summerStart','profileStart']) {
    document.getElementById(id).addEventListener('change',()=>{
      renderSpatialComparison();
      renderTimeComparison();
      updateScenarioViews();
    });
  }
  const refresh=renderAll;
  renderAll=function(){
    refresh();
    renderSpatialComparison();
    renderTimeComparison();
    renderAssignmentChart();
    updateScenarioViews();
  };
  renderSpatialComparison();
  renderTimeComparison();
});

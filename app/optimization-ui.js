// Generated from src/optimization-ui.ts by build.js.
(function () {
  'use strict';
  const Core = window.SimOptimizationCore;
  if (!Core) return;
  let cfg                                                                                                                                            = null, candidates = [], activeCandidate = null, coreResult = null, paretoStatus = {}, frozenReference = null;
  const get = id => document.getElementById(id);
  const safeParse = (text, fallback) => { try { return text ? JSON.parse(text) : fallback; } catch { return fallback; } };
  const persist = () => { try { localStorage.setItem('simOptimizationCandidates', JSON.stringify(candidates)); localStorage.setItem('simOptimizationConfig', JSON.stringify(cfg)); if(frozenReference)localStorage.setItem('simOptimizationReference',JSON.stringify(frozenReference)); } catch {} };
  const fmtOpt = (v, d=2) => Core.validNumber(v) ? Number(v).toLocaleString('en-US',{maximumFractionDigits:d}) : '—';
  const escOpt = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label = k => ({orientation:'Orientation',width:'Width',depth:'Depth',building:'Building system',construction:'Construction',shading:'Shading',slatAngle:'Louver angle',loggia:'Loggia depth',ensemble:'Ensemble'})[k]||k;
  const display = (k,v) => v == null || v === '' ? '—' : ['width','depth','loggia'].includes(k) ? `${v} m` : k==='orientation'||k==='slatAngle' ? `${v}°` : String(v);
  const byId = id => state.scenarios.find(s=>s.id===id);
  const simulatedParents = () => mainRows();
  const initialPopulationRows = () => mainRows().filter(r=>cfg.initialPopulation.includes(r.id));
  function lockInitialReference(){
    frozenReference=frozenReference||safeParse(localStorage.getItem('simOptimizationReference'),null);
    if(frozenReference)return;
    const rows=initialPopulationRows(),criteria=state.hpcs.filter(h=>h.active&&h.ranking);
    if(rows.length<cfg.initialPopulation.length||!criteria.length||rows.some(r=>criteria.some(h=>Core.valueOf(r,h.field)===null)))return;
    frozenReference={scenarioIds:rows.map(r=>r.id),rows:rows.map(r=>({...r})),criteria:criteria.map(h=>({...h})),weights:currentWeights(),normalization:'vector normalization on complete Generation 0 decision matrix',ideal:Core.idealPoints(rows,criteria),createdAt:new Date().toISOString()};
    persist();
  }
  const currentWeights = () => {
    const active=state.hpcs.filter(h=>h.active&&h.ranking),counts={};
    active.forEach(h=>counts[h.domain]=(counts[h.domain]||0)+1);
    const total=Object.values(state.weights||{}).reduce((a,b)=>a+Number(b||0),0)||1;
    return Object.fromEntries(active.map(h=>[h.id,(Number(state.weights?.[h.domain]||0)/total)/(counts[h.domain]||1)]));
  };
  const runOptimization = () => {
    const rows=simulatedParents(), hs=state.hpcs.filter(h=>h.active&&h.ranking);
    coreResult=Core.topsis(rows,hs,currentWeights(),'classical');
    const mod=Core.topsis(rows,hs,currentWeights(),'target');
    const pareto=Core.pareto(rows,hs);paretoStatus=Object.fromEntries(pareto.map(r=>[r.id,!r.dominated]));
    return {rows,hs,mod,pareto};
  };
  function groupOptions(parentA,parentB){
    const seedFromB=new Set(['construction','shading','ensemble']);
    return cfg.groups.map(g=>`<label class="opt-group-row"><span>${escOpt(g.label)}</span><select data-group="${escOpt(g.id)}"><option value="A" ${seedFromB.has(g.id)?'':'selected'}>Take from ${escOpt(parentA.id)}</option><option value="B" ${seedFromB.has(g.id)?'selected':''}>Take from ${escOpt(parentB.id)}</option></select></label>`).join('');
  }
  function domainSelect(id,field,selected){
    const values=cfg.allowed[field]||[];
    return `<label>${escOpt(label(field))}<select id="${id}">${values.map(v=>`<option value="${escOpt(v)}" ${String(v)===String(selected)?'selected':''}>${escOpt(v)}</option>`).join('')}</select></label>`;
  }
  function installMarkup(){
    const page=get('page-candidate'); if(!page)return;
    page.innerHTML=`
      <div class="section-heading"><div><div class="eyebrow">SIMULATION-BASED MULTI-CRITERIA DESIGN OPTIMIZATION</div><h2>S07 · Ideal from S01–S06</h2><p>See who supplies each best observed HPC value and how close each simulation comes to the combined reference.</p></div></div>
      <div class="candidate-status" id="optS07Summary"></div>
      <div class="opt-section-grid">
        <article class="card"><div class="card-head"><div><span class="eyebrow">1 · THEORETICAL AND OBSERVED IDEAL</span><h3>Ideal point by criterion</h3></div></div><div class="table-scroll" id="optIdealTable"></div><p class="footnote">Theoretical ideals are reference values. TOPSIS ideals are calculated from the complete simulated population.</p></article>
        <article class="card"><div class="card-head"><div><span class="eyebrow">2 · SIMULATED POPULATION</span><h3>TOPSIS and Pareto ranking</h3></div><select id="optMethod"><option value="classical">Classical TOPSIS</option><option value="target">Modified target-based TOPSIS</option></select></div><div class="table-scroll" id="optRankTable"></div><div class="footnote" id="optMathNote"></div><div id="optMatrixDetails"></div></article>
      </div>
      <article class="card chart-card"><div class="card-head"><h3>TOPSIS distances to the two ideals</h3></div><div id="optDistanceChart"></div><p class="footnote">D+ measures distance to the positive ideal. D− measures distance to the negative ideal. Distances use the weighted normalized criteria and have no unit.</p></article><details class="opt-handoff"><summary>Prepare input variants for the next simulation round</summary><article class="card opt-parents"><div class="card-head"><div><span class="eyebrow">3 · PARENT SELECTION</span><h3>Choose two simulated alternatives</h3></div><div class="pair-selectors"><label>Parent A<select id="optParentA"></select></label><label>Parent B<select id="optParentB"></select></label></div></div><div class="opt-parent-cards" id="optParentCards"></div></article>
      <div class="opt-section-grid">
        <article class="card"><div class="card-head"><div><span class="eyebrow">4 · CONTROLLED CROSSOVER</span><h3>Choose the source for each parameter group</h3></div></div><div id="optGroups" class="opt-groups"></div></article>
        <article class="card"><div class="card-head"><div><span class="eyebrow">5 · CONTROLLED MUTATION</span><h3>Change one design parameter</h3></div></div><div class="opt-mutation"><label>Parameter<select id="optMutationField"><option value="orientation">Orientation</option><option value="width">Room width (depth adjusts to 21 m²)</option><option value="construction">Construction system</option><option value="shading">Shading system</option><option value="slatAngle">Louver angle</option><option value="loggia">Loggia depth</option><option value="ensemble">Building ensemble</option></select></label><div id="optMutationValue"></div><button class="button secondary" id="optApplyMutation">Apply mutation to preview</button></div><p class="footnote">Domains are editable in config/optimization.json. Block spacing is not present in the supplied scenario inputs, so it is not guessed or mutated.</p></article>
      </div>
      <article class="card"><div class="card-head"><div><span class="eyebrow">6 · CANDIDATE GENERATION</span><h3>Proposed input configuration</h3></div><div class="opt-actions"><button class="button secondary" id="optResetPreview">Reset preview</button><button class="button primary" id="optGenerate">Create next candidate</button></div></div><div id="optPreview"></div><div id="optValidation" class="opt-validation"></div></article>
      <article class="card"><div class="card-head"><div><span class="eyebrow">7 · GENERATIONS AND SIMULATION HANDOFF</span><h3>Candidate register</h3></div><div class="opt-actions"><label class="button secondary" for="optImportJson">Import candidate JSON</label><input id="optImportJson" type="file" accept=".json,application/json" hidden><button class="button secondary" id="optExportCsv">Export CSV</button><button class="button secondary" id="optExportJson">Export JSON</button></div></div><div class="table-scroll" id="optCandidates"></div><p class="footnote">Generation 0 contains the six imported simulations. Proposed candidates have no fitness or TOPSIS score. Export the candidate brief, run it in Grasshopper, then import annual results.</p></article>
      </details><article class="card"><div class="card-head"><div><span class="eyebrow">8 · S07 VALIDATION</span><h3>Compare the imported simulation with its reference</h3></div></div><div class="table-scroll" id="optValidationTable"></div><div id="optReferenceDistance" class="opt-validation"></div></article>
      <article class="card"><div class="eyebrow">METHOD</div><h3>What is and is not optimized here</h3><div class="opt-method-note"><p>TOPSIS mathematically ranks simulated alternatives; Pareto analysis identifies non-dominated alternatives. Crossover and mutation prepare feasible input combinations for the next simulation generation. Since this browser app does not execute EnergyPlus or Radiance, it does not calculate candidate fitness, predict HPCs or claim that S07 is a validated optimum.</p><p>After S07 results are imported, the dashboard recalculates the complete population and displays the differences to the fixed Generation 0 reference and the updated population ranking.</p></div></article>`;
    const methodGrid=document.querySelector('#page-method .method-grid');
    if(methodGrid&&!methodGrid.querySelector('[data-optimization-method]'))methodGrid.insertAdjacentHTML('beforeend','<article class="card method-card" data-optimization-method><span class="method-num">07</span><h3>Simulation-based optimization</h3><p>Generation 0 contains the imported S01–S06 results. TOPSIS ranks complete simulated alternatives after vector normalization and weighting; Pareto analysis identifies non-dominated solutions. Parent selection, controlled crossover and mutation prepare feasible candidates. Proposed candidates have no fitness or predicted HPC values. Only imported EnergyPlus/Radiance results allow an updated ranking and S07 validation. The 21 m² area constraint couples width and depth. The method is a prepared evolutionary simulation workflow; no simulation-in-the-loop genetic algorithm is claimed.</p></article>');
  }
  function fillParentSelects(){
    const scored=coreResult?.rows||[],opts=scored.map((r,i)=>`<option value="${escOpt(r.id)}">${escOpt(r.id)} · TOPSIS #${i+1} (${fmtOpt(r.closeness,3)})${paretoStatus[r.id]?' · Pareto':''}</option>`).join('');
    ['optParentA','optParentB'].forEach(id=>{const el=get(id);if(el)el.innerHTML=opts;});
    if(get('optParentA'))get('optParentA').value=scored[0]?.id||'';
    if(get('optParentB'))get('optParentB').value=scored.find(r=>r.id!==scored[0]?.id)?.id||scored[0]?.id||'';
    const a=byId(get('optParentA')?.value),b=byId(get('optParentB')?.value);if(a&&b&&get('optGroups'))get('optGroups').innerHTML=groupOptions(a,b);
  }
  function renderIdealAndRanking(){
    const {rows,hs,mod}=runOptimization(); if(!rows.length)return;
    const useMode=get('optMethod')?.value||'classical', result=useMode==='target'?mod:coreResult;
    lockInitialReference();
    const base=initialPopulationRows(), ideal=Core.idealPoints(base,hs);
    const closest=Core.topsis(base,hs,currentWeights(),'classical').rows[0];
    const sources=[...new Set(Object.values(ideal.sources).map(source=>source.positive).filter(Boolean))];
    get('optS07Summary').innerHTML=closest
      ? '<b>S07 is the combined observed HPC reference</b><span>Criterion leaders: '+sources.map(escOpt).join(', ') +
        '. Highest classical TOPSIS score among S01–S06: <strong>'+escOpt(closest.id)+'</strong> ('+fmtOpt(closest.closeness,4)+
        '). An S07 design needs its own simulation to establish its performance.</span>'
      : '<b>S07 reference pending</b><span>Load complete S01–S06 annual results to compare simulated alternatives.</span>';
    multiBarChart('optDistanceChart', result.rows, [
      {field:'dPositive',name:'D+ · positive ideal',color:'#ca795f'},
      {field:'dNegative',name:'D− · negative ideal',color:'#5c9896'}
    ], Math.max(.001,...result.rows.flatMap(row=>[row.dPositive,row.dNegative]))*1.12);
    get('optIdealTable').innerHTML=table([
      {label:'HPC',render:h=>`<b>${escOpt(h.id)}</b> · ${escOpt(h.name)}`},{label:'Direction',render:h=>h.direction==='min'?'Minimize':'Maximize'},
      {label:'Binding threshold',render:h=>Core.validNumber(h.target)?`${fmtOpt(h.target,2)} ${escOpt(h.unit)}`:'No binding threshold'},
      {label:'Theoretical ideal',render:h=>Core.validNumber(h.ideal)?`${fmtOpt(h.ideal,2)} ${escOpt(h.unit)}`:'Not configured'},
      {label:'Generation 0 positive ideal',render:h=>`${fmtOpt(ideal.positive[h.id],2)} ${escOpt(h.unit)}`},
      {label:'Positive from',render:h=>escOpt(ideal.sources[h.id]?.positive||'—')},
      {label:'Generation 0 negative ideal',render:h=>`${fmtOpt(ideal.negative[h.id],2)} ${escOpt(h.unit)}`},
      {label:'Negative from',render:h=>escOpt(ideal.sources[h.id]?.negative||'—')}
    ],hs);
    get('optRankTable').innerHTML=table([
      {label:'Rank',render:(r,i)=>i+1},{label:'Scenario',render:r=>`<b>${escOpt(r.id)}</b>`},{label:'TOPSIS score',render:r=>fmtOpt(r.closeness,4)},
      {label:'D⁺',render:r=>fmtOpt(r.dPositive,4)},{label:'D⁻',render:r=>fmtOpt(r.dNegative,4)},
      {label:'Pareto',render:r=>paretoStatus[r.id]?'<span class="badge pass">Non-dominated</span>':'<span class="badge warn">Dominated</span>'},
      {label:'MCDA rank',render:r=>scored().findIndex(s=>s.id===r.id)+1}
    ],result.rows);
    get('optMathNote').textContent=useMode==='target'
      ? 'Modified target-based TOPSIS uses configured ideal references and observed worst values. D⁺ and D⁻ are Euclidean distances in the weighted normalized space; C = D⁻ / (D⁺ + D⁻).'
      : 'Classical TOPSIS: vector-normalize the full decision matrix, multiply by current discipline weights, calculate D⁺ and D⁻ to observed positive/negative ideals, then C = D⁻ / (D⁺ + D⁻). Missing HPC rows are excluded, never treated as zero.';
    const matrixHtml=(title,matrix)=>`<h4>${title}</h4>${table([{label:'Scenario',render:(r,i)=>escOpt(rows[i]?.id)},...hs.map((h,j)=>({label:h.id,render:(r,i)=>fmtOpt(matrix[i]?.[j],4)}))],matrix.map((values,i)=>({i,values})))}`;
    get('optMatrixDetails').innerHTML=`<details class="opt-math-details"><summary>Show decision matrix and calculation steps</summary>${matrixHtml('Decision matrix',result.decisionMatrix||[])}${matrixHtml('Vector-normalized matrix',result.normalizedMatrix||[])}${matrixHtml('Weighted normalized matrix',result.weightedMatrix||[])}</details>`;
    fillParentSelects(); renderParentCards(); renderIdealRankCompare(); renderValidation();
  }
  function renderIdealRankCompare(){
    const el=get('optIdealTable'); if(!el)return;
    const ideal=frozenReference?.ideal||Core.idealPoints(initialPopulationRows(),state.hpcs.filter(h=>h.active&&h.ranking));
    // The full criterion-wise origin and the method text below keep this table tied to actual imported data.
  }
  function parentCard(id){
    const s=byId(id), row=mainRows().find(r=>r.id===id), rank=coreResult?.rows.findIndex(r=>r.id===id), construction=state.constructions.variants.find(v=>v.id===s?.construction);
    if(!s||!row)return '<div class="empty-state">No complete simulated result for this parent.</div>';
    const assemblies=construction?`${construction.wall} · ${construction.partition} · ${construction.slab}`:'Assembly mapping unavailable';
    const layerText=construction?[construction.wall,construction.partition,construction.slab].map(id=>{const a=state.constructions.assemblies.find(x=>x.id===id);return a?`${a.id}: ${a.layers.map(l=>`${l[0]} ${l[1]} mm`).join(' / ')||a.name}`:id;}).join(' | '):'';
    const inputs=[['Orientation',display('orientation',s.orientation)],['Room',`${display('width',s.width)} × ${display('depth',s.depth)}`],['Construction',`${s.construction} · ${construction?.name||s.building}`],['Assembly mapping',assemblies],['Shading',`${s.shading}${s.slatAngle?` · ${s.slatAngle}°`:''}`],['Loggia',display('loggia',s.loggia)],['Ensemble',s.ensemble]];
    const outputs=state.hpcs.filter(h=>h.active&&h.ranking).map(h=>`${h.id}: ${fmtOpt(row[h.field],2)} ${h.unit}`).join(' · ');
    return `<div class="opt-parent-card"><div><b>${escOpt(id)}</b><span>${paretoStatus[id]?'Pareto non-dominated':'Pareto dominated'} · TOPSIS rank ${rank<0?'—':rank+1}</span></div><div class="opt-parent-inputs">${inputs.map(([k,v])=>`<small><b>${escOpt(k)}</b>${escOpt(v)}</small>`).join('')}</div><details><summary>Assembly layers</summary><p>${escOpt(layerText)}</p></details><p>${escOpt(outputs)}</p></div>`;
  }
  function renderParentCards(){const a=get('optParentA')?.value,b=get('optParentB')?.value;if(get('optParentCards'))get('optParentCards').innerHTML=parentCard(a)+parentCard(b);if(get('optGroups')&&byId(a)&&byId(b))get('optGroups').innerHTML=groupOptions(byId(a),byId(b));}
  function parentValues(){
    const a=byId(get('optParentA')?.value),b=byId(get('optParentB')?.value); if(!a||!b)return null;
    const source=Object.fromEntries(cfg.groups.map(g=>[g.id,get('optGroups')?.querySelector(`[data-group="${g.id}"]`)?.value||'A']));
    return {a,b,source,child:Core.cross(a,b,cfg.groups,source)};
  }
  function populateMutation(){
    const field=get('optMutationField')?.value,el=get('optMutationValue'),values=cfg?.allowed?.[field]||[];if(!el)return;
    el.innerHTML=`<label>New value<select id="optMutationChoice">${values.map(v=>`<option value="${escOpt(v)}">${escOpt(v)}${['orientation','slatAngle'].includes(field)?'°':['width','depth','loggia'].includes(field)?' m':''}</option>`).join('')}</select></label>`;
  }
  let preview=null;
  function currentExisting(){return [...state.scenarios.filter(s=>s.study==='main'),...candidates.map(c=>c.inputs)];}
  function validationMessage(candidate){
    const v=Core.validate(candidate,cfg,currentExisting(),state.constructions);
    return {v,html:v.valid?'<span class="badge pass">Physically and configurationally valid · 21 m²</span>':`<span class="badge warn">${v.errors.map(escOpt).join('<br>')}</span>`};
  }
  function renderPreview(){
    const values=parentValues();if(!values)return;
    if(!preview)preview=values.child;
    const {v,html}=validationMessage(preview);
    const fields=['orientation','width','depth','building','construction','shading','slatAngle','loggia','ensemble'];
    const diffs=Core.differences(preview,values.a);
    const construction=cfg.constructionVariants.find(c=>c.id===preview.construction);
    get('optPreview').innerHTML=`<div class="opt-candidate-preview"><div class="opt-input-grid">${fields.map(f=>`<div><small>${escOpt(label(f))}</small><b>${escOpt(display(f,preview[f]))}</b><span>${values.source&&f!=='slatAngle'?`Source: ${escOpt(values.source[cfg.groups.find(g=>g.fields.includes(f))?.id||'orientation']==='B'?values.b.id:values.a.id)}`:'Derived or conditional value'}</span></div>`).join('')}</div><div class="opt-preview-foot"><span>Parent A: ${escOpt(values.a.id)} · Parent B: ${escOpt(values.b.id)}</span><span>${diffs.length} input fields differ from Parent A</span></div><p class="footnote">Construction assignment: ${escOpt(construction?.assembly||'unmapped')}.</p><p class="footnote">Scientific reason: prepare a new, testable design combination; no performance response is extrapolated from parent results.</p></div>`;
    get('optValidation').innerHTML=html;
    get('optGenerate').disabled=!v.valid;
  }
  function mutationApplied(){
    const vals=parentValues();if(!vals)return;
    if(!preview)preview=vals.child;
    const field=get('optMutationField').value, raw=get('optMutationChoice').value;
    const val=['orientation','slatAngle','width','depth','loggia'].includes(field)?Number(raw):raw;
    preview=Core.mutate(preview,field,val,cfg);renderPreview();
  }
  function newCandidateId(){
    const used=new Set([...state.scenarios.map(s=>s.id),...candidates.map(c=>c.id)]);
    let n=cfg.firstCandidateNumber;while(n===99||used.has(`${cfg.candidatePrefix}${String(n).padStart(2,'0')}`))n++;
    return `${cfg.candidatePrefix}${String(n).padStart(2,'0')}`;
  }
  function generateCandidate(){
    const vals=parentValues();if(!vals)return;
    if(!preview)preview=vals.child;
    const check=Core.validate(preview,cfg,currentExisting(),state.constructions);if(!check.valid){renderPreview();return;}
    const id=newCandidateId(),generation=Math.max(Number(byId(vals.a.id)?.generation)||0,Number(byId(vals.b.id)?.generation)||0)+1,differences=Core.differences(preview,vals.a),item={id,generation,status:'Proposed',parents:[vals.a.id,vals.b.id],parentSources:vals.source,inputs:{...preview,study:'main',id,proposed:true,generation},differences,rationale:`Compare the selected crossover/mutation configuration from ${vals.a.id} and ${vals.b.id} in the next simulation round.`,createdAt:new Date().toISOString(),simulation:{}};
    candidates.push(item);state.scenarios.push(item.inputs);activeCandidate=id;persist();preview=null;renderAll();
    get('optValidation').innerHTML=`<span class="badge pass">${escOpt(id)} saved as Proposed · no predicted HPC or fitness score</span>`;
  }
  function candidateRows(){
    return candidates.map(c=>{
      const imported=mainRows().find(r=>r.id===c.id);
      if(imported&&c.status!=='Validated'){c.status='Simulated';c.simulation=Object.fromEntries(state.hpcs.filter(h=>h.active&&h.ranking).map(h=>[h.field,imported[h.field]]));}
      return c;
    });
  }
  function renderCandidates(){
    const list=candidateRows(); if(!get('optCandidates'))return;
    get('optCandidates').innerHTML=list.length?table([
      {label:'Generation / ID',render:c=>`G${c.generation} · <b>${escOpt(c.id)}</b>`},{label:'Parents',render:c=>c.parents.map(escOpt).join(' + ')},
      {label:'Status',render:c=>`<select class="opt-status" data-candidate="${escOpt(c.id)}">${['Proposed','Ready for Simulation','Simulated','Validated','Rejected'].map(s=>`<option ${c.status===s?'selected':''}>${s}</option>`).join('')}</select>`},
      {label:'Inputs changed',render:c=>c.differences.map(d=>escOpt(label(d.field))).join(', ')||'None'},
      {label:'Fitness / TOPSIS',render:c=>c.status==='Simulated'||c.status==='Validated'?`<span>Recalculated after import · ${fmtOpt(coreResult?.rows.find(r=>r.id===c.id)?.closeness,4)}</span>`:'Not available before simulation'},
      {label:'Action',render:c=>`<button class="text-button opt-focus" data-candidate="${escOpt(c.id)}">View validation</button>`}
    ],list):'<div class="empty-state"><div><b>No candidates generated</b>Select two simulated parents, choose crossover groups and create S07.</div></div>';
    get('optCandidates').querySelectorAll('.opt-status').forEach(el=>el.onchange=()=>{const c=candidates.find(x=>x.id===el.dataset.candidate);if(c&&!(c.status==='Simulated'&&el.value==='Proposed')){c.status=el.value;persist();renderCandidates();}});
    get('optCandidates').querySelectorAll('.opt-focus').forEach(el=>el.onclick=()=>{activeCandidate=el.dataset.candidate;renderValidation();get('optValidationTable').scrollIntoView({behavior:'smooth',block:'center'});});
  }
  function renderValidation(){
    const el=get('optValidationTable');if(!el||!cfg)return;
    lockInitialReference();const base=frozenReference?.rows||initialPopulationRows(),referenceHpcs=frozenReference?.criteria||state.hpcs.filter(h=>h.active&&h.ranking),referenceWeights=frozenReference?.weights||currentWeights(),candidate=candidates.find(c=>c.id===activeCandidate)||candidates[0],run=candidate&&mainRows().find(r=>r.id===candidate.id);
    const hs=state.hpcs.filter(h=>h.active&&h.ranking),ideal=frozenReference?.ideal||Core.idealPoints(base,referenceHpcs),best=Core.topsis(base,referenceHpcs,referenceWeights).rows[0],reference=run?Core.referenceDistance(run,base,referenceHpcs,referenceWeights):null;
    el.innerHTML=table([
      {label:'HPC',render:h=>`<b>${escOpt(h.id)}</b> · ${escOpt(h.name)}`},{label:'Theoretical ideal',render:h=>Core.validNumber(h.ideal)?`${fmtOpt(h.ideal,2)} ${escOpt(h.unit)}`:'—'},
      {label:'Generation 0 ideal',render:h=>{const r=base.find(x=>x.id===ideal.sources[h.id]?.positive);return `${fmtOpt(ideal.positive[h.id],2)} ${escOpt(h.unit)}${r?` · ${escOpt(r.id)}`:''}`;}},
      {label:'Candidate simulation',render:h=>run?`${fmtOpt(run[h.field],2)} ${escOpt(h.unit)}`:'Pending import'},
      {label:'Difference vs TOPSIS leader',render:h=>{if(!run||!best)return'—';const v=Number(run[h.field])-Number(best[h.field]);return `${v>0?'+':''}${fmtOpt(v,2)} ${escOpt(h.unit)} · ${escOpt(best.id)}`;}}
    ],hs);
    get('optReferenceDistance').innerHTML=reference?`<b>Frozen Generation 0 reference:</b> D⁺ ${fmtOpt(reference.dPositive,4)} · D⁻ ${fmtOpt(reference.dNegative,4)} · closeness ${fmtOpt(reference.closeness,4)}. ${reference.outsideReference.some(Boolean)?'At least one candidate result lies outside the original Generation 0 range; distances are retained as a frozen-reference comparison and do not by themselves prove improvement.':'Normalization, weights and ideal points are fixed to Generation 0.'}`:'Distances to the frozen Generation 0 ideal are pending actual simulation results.';
    if(candidate&&get('optValidation'))get('optValidation').innerHTML=run?`<span class="badge ${candidate.status==='Validated'?'pass':'warn'}">${escOpt(candidate.id)} results imported · review the criteria differences, then set status to Validated</span>`:`<span class="badge warn">${escOpt(candidate.id)} has no imported simulation result yet. HPC values remain empty.</span>`;
  }
  function exportCandidateSet(format){
    const payload={schemaVersion:1,generation:Math.max(0,...candidates.map(c=>c.generation)),method:'Simulation-based multi-criteria optimization preparation',candidates:candidates.map(c=>({id:c.id,generation:c.generation,status:c.status,parents:c.parents,parentSources:c.parentSources,inputs:c.inputs,differences:c.differences,rationale:c.rationale,fitness:null,topsis:null})),note:'No performance prediction. Run the inputs in Grasshopper, then import actual annual results.'};
    if(format==='json')download('SIM_S07_Optimization_Handoff.json',JSON.stringify(payload,null,2),'application/json');
    else {
      const cols=['candidate_id','generation','status','parent_A','parent_B','orientation','width','depth','building','construction','shading','slatAngle','loggia','ensemble','assembly_mapping','differences','rationale','fitness','topsis'];
      const rows=payload.candidates.map(c=>({candidate_id:c.id,generation:c.generation,status:c.status,parent_A:c.parents[0],parent_B:c.parents[1],...c.inputs,assembly_mapping:cfg.constructionVariants.find(v=>v.id===c.inputs.construction)?.assembly||'',differences:c.differences.map(x=>`${x.field}:${x.from}->${x.to}`).join('|'),rationale:c.rationale,fitness:'',topsis:''}));
      download('SIM_S07_Optimization_Handoff.csv',csv(rows,cols));
    }
  }
  async function importCandidateHandoff(file){
    if(!file)return;
    try{
      const imported=Core.parseHandoff(JSON.parse(await file.text())).filter(c=>c.id!=='S99');
      imported.forEach(c=>{const index=candidates.findIndex(x=>x.id===c.id);if(index>=0)candidates[index]={...candidates[index],...c};else candidates.push(c);if(!state.scenarios.some(s=>s.id===c.id))state.scenarios.push(c.inputs);});
      persist();render();if(typeof renderAll==='function')renderAll();
      alert(`${imported.length} candidate record(s) imported. No performance values were added.`);
    }catch(error){alert(`Candidate import failed: ${error.message}`);}
  }
  function render(){
    if(!cfg||!get('page-candidate'))return;
    renderIdealAndRanking();renderParentCards();renderPreview();renderCandidates();renderValidation();
  }
  function renderAll(){render();}
  async function init(){
    installMarkup();
    try {const response=await loadProjectFile('/config/optimization.json'); if(response.ok)cfg=await response.json();} catch {}
    cfg=cfg||safeParse(localStorage.getItem('simOptimizationConfig'),null);
    if(!cfg)return;
    candidates=safeParse(localStorage.getItem('simOptimizationCandidates'),[]).filter(c=>c.id!=='S99');frozenReference=safeParse(localStorage.getItem('simOptimizationReference'),null);
    candidates.forEach(c=>{if(!state.scenarios.some(s=>s.id===c.id))state.scenarios.push(c.inputs);});
    const method=get('optMethod');method?.addEventListener('change',()=>{coreResult=Core.topsis(simulatedParents(),state.hpcs.filter(h=>h.active&&h.ranking),currentWeights(),method.value);renderAll();});
    get('optParentA')?.addEventListener('change',()=>{preview=null;renderParentCards();renderPreview();});
    get('optParentB')?.addEventListener('change',()=>{preview=null;renderParentCards();renderPreview();});
    get('optGroups')?.addEventListener('change',()=>{preview=null;renderPreview();});
    get('optMutationField')?.addEventListener('change',populateMutation);
    get('optApplyMutation')?.addEventListener('click',mutationApplied);
    get('optResetPreview')?.addEventListener('click',()=>{preview=null;renderPreview();});
    get('optGenerate')?.addEventListener('click',generateCandidate);
    get('optExportCsv')?.addEventListener('click',()=>exportCandidateSet('csv'));
    get('optExportJson')?.addEventListener('click',()=>exportCandidateSet('json'));
    get('optImportJson')?.addEventListener('change',e=>importCandidateHandoff(e.target.files?.[0]));
    populateMutation();render();
    if(typeof renderAll==='function')renderAll();
  }
  window.SimOptimization={render,refresh:renderAll,core:Core};
  document.addEventListener('DOMContentLoaded',init);
})();

// Generated from src/optimization.ts by build.js.
                                                             
                                                        
                                                                                                                                                                                                   
                                               
                                       
                                                                                                                                                                                       
                                             
                                                                                                            
                                                                                                                                                                                             
                                                    
                                                                                                                  ;
                                                                          
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SimOptimizationCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const validNumber = (value          )          => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  const valueOf = (row              , field        )                => validNumber(row?.[field]) ? Number(row[field]) : null;
  const normalizedWeights = (criteria                , weights                   = {})           => {
    const raw = criteria.map(c => Math.max(0, Number(weights[c.id] ?? c.weight ?? 1)));
    const total = raw.reduce((a, b) => a + b, 0);
    return raw.map(w => total > 0 ? w / total : 1 / Math.max(1, criteria.length));
  };

  function idealPoints(rows          , criteria                )              {
    const {positive, negative, sources}              = {positive: {}, negative: {}, sources: {}};
    for (const c of criteria) {
      const values = rows.map(r => ({ id: r.id, value: valueOf(r, c.field) })).filter((x)                                   => x.value !== null);
      if (!values.length) { positive[c.id] = negative[c.id] = null; sources[c.id] = { positive: null, negative: null }; continue; }
      const best = values.reduce((a, b) => c.direction === 'min' ? (a.value <= b.value ? a : b) : (a.value >= b.value ? a : b));
      const worst = values.reduce((a, b) => c.direction === 'min' ? (a.value >= b.value ? a : b) : (a.value <= b.value ? a : b));
      positive[c.id] = best.value; negative[c.id] = worst.value;
      sources[c.id] = { positive: best.id, negative: worst.id };
    }
    return { positive, negative, sources };
  }

  function topsis(rows          , criteria                , weights                   = {}, mode           = 'classical') {
    const hs = criteria.filter(c => c.active !== false && c.ranking !== false);
    const complete = rows.filter(r => hs.every(c => valueOf(r, c.field) !== null));
    if (!hs.length || !complete.length) return { rows: [], criteria: hs, weights: {}, ideals: { positive: {}, negative: {}, sources: {} }, mode };
    const ws = normalizedWeights(hs, weights), matrix = complete.map(r => hs.map(c => valueOf(r, c.field) ));
    const denom = hs.map((_, j) => Math.sqrt(matrix.reduce((s, row) => s + row[j] ** 2, 0)));
    const normalized = matrix.map(row => row.map((v, j) => denom[j] ? v / denom[j] : 0));
    const weighted = normalized.map(row => row.map((v, j) => v * ws[j]));
    const ideals              = mode === 'target' ? { positive: {}, negative: {}, sources: {} } : idealPoints(complete, hs);
    hs.forEach((c, j) => {
      if (mode === 'target') {
        const desired = validNumber(c.ideal) ? Number(c.ideal) : (validNumber(c.target) ? Number(c.target) : null);
        const observed = matrix.map(row => row[j]);
        if (desired === null) { ideals.positive[c.id] = null; ideals.negative[c.id] = null; ideals.sources[c.id] = { positive: 'No target', negative: 'Observed range' }; return; }
        const max = Math.max(...observed), min = Math.min(...observed);
        ideals.positive[c.id] = (desired / (denom[j] || 1)) * ws[j];
        ideals.negative[c.id] = ((c.direction === 'min' ? max : min) / (denom[j] || 1)) * ws[j];
        ideals.sources[c.id] = { positive: 'Configured ideal/target', negative: 'Observed worst value' };
      }
    });
    const vectors = weighted;
    const p = hs.map((c, j) => mode === 'target' ? ideals.positive[c.id] : (c.direction === 'min' ? Math.min(...vectors.map(v => v[j])) : Math.max(...vectors.map(v => v[j]))));
    const n = hs.map((c, j) => mode === 'target' ? ideals.negative[c.id] : (c.direction === 'min' ? Math.max(...vectors.map(v => v[j])) : Math.min(...vectors.map(v => v[j]))));
    const ranked = complete.map((r, i) => {
      const dPositive = Math.sqrt(vectors[i].reduce((s, v, j) => s + (p[j] === null ? 0 : (v - p[j] ) ** 2), 0));
      const dNegative = Math.sqrt(vectors[i].reduce((s, v, j) => s + (n[j] === null ? 0 : (v - n[j] ) ** 2), 0));
      const closeness = dPositive + dNegative === 0 ? 1 : dNegative / (dPositive + dNegative);
      return { ...r, dPositive, dNegative, closeness, weighted: vectors[i], normalized: normalized[i] };
    }).sort((a, b) => b.closeness - a.closeness);
    return { rows: ranked, criteria: hs, weights: Object.fromEntries(hs.map((c, i) => [c.id, ws[i]])), ideals, mode, decisionMatrix: matrix, normalizedMatrix: normalized, weightedMatrix: weighted };
  }

  function pareto(rows          , criteria                ) {
    const hs = criteria.filter(c => c.active !== false && c.pareto !== false);
    return rows.filter(r => hs.every(c => valueOf(r, c.field) !== null)).map(b => ({ ...b, dominated: rows.some(a => a !== b && hs.every(c => c.direction === 'min' ? valueOf(a,c.field) <= valueOf(b,c.field) : valueOf(a,c.field) >= valueOf(b,c.field)) && hs.some(c => c.direction === 'min' ? valueOf(a,c.field) < valueOf(b,c.field) : valueOf(a,c.field) > valueOf(b,c.field))) }));
  }

  function cross(parentA              , parentB              , groups               , from                            = {})               {
    const child               = {};
    for (const group of groups) {
      const chosen = from[group.id] === 'B' ? parentB : parentA;
      for (const key of group.fields) child[key] = chosen[key] ?? null;
    }
    return child;
  }

  function mutate(candidate              , field        , value          , config                    )               {
    const next = { ...candidate, [field]: value };
    if (field === 'width') next.depth = Number((Number(config.apartmentAreaM2) / Number(value)).toFixed(4));
    if (field === 'depth') next.width = Number((Number(config.apartmentAreaM2) / Number(value)).toFixed(4));
    if (field === 'construction') {
      const variant = config.constructionVariants.find(v => v.id === value);
      if (variant) next.building = variant.building;
    }
    if (field === 'shading' && value !== 'Louvers') next.slatAngle = null;
    if (field === 'shading' && value === 'Louvers' && !validNumber(next.slatAngle)) next.slatAngle = config.allowed.slatAngle[0];
    return next;
  }

  function validate(candidate              , config                    , existing                 = [], constructionLibrary                                             = null) {
    const errors = [], area = Number(candidate.width) * Number(candidate.depth);
    if (!Number.isFinite(area) || Math.abs(area - config.apartmentAreaM2) > 0.01) errors.push(`Room area must equal ${config.apartmentAreaM2} m².`);
    const variant = config.constructionVariants.find(v => v.id === candidate.construction);
    if (!variant) errors.push('Unknown construction variant.');
    else if (candidate.building !== variant.building) errors.push('Building type does not match the selected construction variant.');
    if(variant&&constructionLibrary?.variants){const registered=constructionLibrary.variants.find(v=>v.id===variant.id);if(!registered||(['wall','partition','slab']         ).some(k=>registered[k]!==variant[k]))errors.push('Construction assembly mapping does not match the material library.');}
    if (candidate.shading === 'Louvers' && !config.allowed.slatAngle.includes(Number(candidate.slatAngle))) errors.push('Louver angle is required and must be an allowed value for the louver shading system.');
    if (candidate.shading !== 'Louvers' && candidate.slatAngle !== null && candidate.slatAngle !== undefined && candidate.slatAngle !== '') errors.push('Louver angle must be empty unless Louvers shading is selected.');
    for (const field of ['orientation','width','depth','construction','shading','loggia','ensemble']) {
      const options = config.allowed[field];
      if (options && !options.some(v => String(v) === String(candidate[field]))) errors.push(`${field} is outside the configured design domain.`);
    }
    const key = fingerprint(candidate);
    if (existing.some(x => fingerprint(x) === key)) errors.push('This input configuration duplicates an existing simulated or proposed design.');
    return { valid: errors.length === 0, errors, area };
  }

  function fingerprint(x              )         {
    const keys = ['orientation','width','depth','construction','shading','slatAngle','loggia','ensemble'];
    return JSON.stringify(keys.map(k => x?.[k] ?? null));
  }

  function differences(candidate              , parent              ) {
    const keys = ['orientation','width','depth','construction','shading','slatAngle','loggia','ensemble'];
    return keys.filter(k => String(candidate[k] ?? '') !== String(parent?.[k] ?? '')).map(field => ({ field, from: parent?.[field] ?? null, to: candidate[field] ?? null }));
  }

  function referenceDistance(candidate              , referenceRows          , criteria                , weights                   = {}) {
    const hs=criteria.filter(c=>c.active!==false&&c.ranking!==false);
    if(!hs.length||!hs.every(c=>valueOf(candidate,c.field)!==null)||!referenceRows.length||referenceRows.some(r=>!hs.every(c=>valueOf(r,c.field)!==null)))return null;
    const ws=normalizedWeights(hs,weights),den=hs.map(c=>Math.sqrt(referenceRows.reduce((s,r)=>s+valueOf(r,c.field) **2,0)));
    const ref=referenceRows.map(r=>hs.map((c,j)=>(den[j]?valueOf(r,c.field) /den[j]:0)*ws[j]));
    const candidateVector=hs.map((c,j)=>(den[j]?valueOf(candidate,c.field) /den[j]:0)*ws[j]);
    const positive=hs.map((c,j)=>c.direction==='min'?Math.min(...ref.map(r=>r[j])):Math.max(...ref.map(r=>r[j])));
    const negative=hs.map((c,j)=>c.direction==='min'?Math.max(...ref.map(r=>r[j])):Math.min(...ref.map(r=>r[j])));
    const dPositive=Math.sqrt(candidateVector.reduce((s,v,j)=>s+(v-positive[j])**2,0)),dNegative=Math.sqrt(candidateVector.reduce((s,v,j)=>s+(v-negative[j])**2,0));
    return {dPositive,dNegative,closeness:dPositive+dNegative?dNegative/(dPositive+dNegative):1,normalization:den,weights:Object.fromEntries(hs.map((c,i)=>[c.id,ws[i]])),positive,negative,outsideReference:hs.map((c,j)=>{const v=valueOf(candidate,c.field) ,vals=referenceRows.map(r=>valueOf(r,c.field) );return (c.direction==='min'?v<Math.min(...vals):v>Math.max(...vals));})};
  }

  function parseHandoff(payload                    ) {
    if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.candidates))throw new Error('Unsupported or invalid optimization handoff.');
    const allowedStatus=new Set(['Proposed','Ready for Simulation','Simulated','Validated','Rejected']);
    return payload.candidates.filter(c=>c&&/^S\d{2,}$/.test(c.id)&&c.inputs&&Array.isArray(c.parents)).map(c=>({...c,status:allowedStatus.has(c.status)?c.status:'Proposed',fitness:null,topsis:null,inputs:{...c.inputs,id:c.id,study:'main',generation:Number(c.generation)||1,proposed:true}}));
  }

  return { validNumber, valueOf, normalizedWeights, idealPoints, topsis, pareto, cross, mutate, validate, fingerprint, differences, referenceDistance, parseHandoff };
});

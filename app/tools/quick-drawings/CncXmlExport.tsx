'use client';
import {useMemo,useState} from 'react';
import {cncXmlParts,cncXmlPartIssues,cncXmlContour,downloadCncXmlPanel,downloadCncXmlJob,downloadCncXmlProject,cncResolvedMaterial,downloadCncManufacturingPacket,type CncMaterialMapping,type CncXmlOptions,type CncXmlPart} from '../../../lib/quickDrawCncXml';
import {featureDescription} from '../../../lib/quickDrawMachining';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export default function CncXmlExport({design}:{design:ReferenceDesign}){
 const [selected,setSelected]=useState(''),[length,setLength]=useState('2440'),[width,setWidth]=useState('1220');
 const [materials,setMaterials]=useState<Record<string,CncMaterialMapping>>({});
 const [notice,setNotice]=useState('');
 const result=useMemo(()=>{try{return {parts:cncXmlParts(design),error:''};}catch(e){return {parts:[],error:e instanceof Error?e.message:'Unable to prepare XML.'};}},[design]);
 if(!result.parts.length)return <p role="alert">{result.error||'No panels in this drawing.'}</p>;
 const options:CncXmlOptions={sheetLength:Number(length),sheetWidth:Number(width),fallbackMaterial:'',materials};
 const part=result.parts.find(p=>p.id===selected)??result.parts[0],p=part.panel,{length:x,width:y,thickness:t}=p.part;
 const issues=cncXmlPartIssues(part,options),blocked=result.parts.filter(p=>cncXmlPartIssues(p,options).length);
 const missing=result.parts.filter(p=>!cncResolvedMaterial(p,options).name);
 const groups=Array.from(new Map(result.parts.map(p=>[p.materialKey,p])).values());
 const mapped=cncResolvedMaterial(part,options);
 const setMapping=(p:CncXmlPart,field:'name'|'code',value:string)=>{
  const prior=cncResolvedMaterial(p,options);
  setMaterials(m=>({...m,[p.materialKey]:{...(m[p.materialKey]??prior),[field]:value}}));setNotice('');
 };
 const contour=(()=>{try{return cncXmlContour(p);}catch{return null;}})();
 const project=design.name||'Quick drawing';
 const run=(parts:CncXmlPart[],action:()=>void)=>{
  setNotice('');
  const invalid=parts.find(p=>cncXmlPartIssues(p,options).length);
  if(invalid){setNotice(invalid.name+': '+cncXmlPartIssues(invalid,options)[0]);return;}
  try{action();setNotice('Processor XML downloaded. Verify the generated BPP before cutting.');}catch(e){setNotice(e instanceof Error?e.message:'Unable to export XML.');}
 };
 return <div className="dj-quick-fields">
  <strong>{result.parts.length} panels · {result.parts.length-blocked.length} pass XML input checks</strong>
  <small>{result.parts.reduce((n,p)=>n+p.panel.operations.length+p.panel.legacyHoles.length,0)} saved machining features in job</small>
  <label>Panel<select value={part.id} onChange={e=>{setSelected(e.target.value);setNotice('');}}>{result.parts.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {p.name} · {p.panel.part.length} × {p.panel.part.width} mm</option>)}</select></label>
  <small>{x} × {y} × {t} mm · {mapped.name||'Material unassigned'}</small>
  {(p.operations.length+p.legacyHoles.length)>0&&<details><summary>Saved machining · {p.operations.length+p.legacyHoles.length}</summary>{p.operations.map(op=><small key={op.id} style={{display:'block',marginTop:4}}>{featureDescription(op,t)}</small>)}{p.legacyHoles.map((h,i)=><small key={'legacy-'+i} style={{display:'block',marginTop:4}}>Through hole · Ø {h.diameter} · X {h.x} Y {h.y} mm</small>)}</details>}
  <details open={missing.length>0}>
   <summary>Materials · {missing.length?missing.length+' panels unassigned':groups.length+' stock groups'}</summary>
   {groups.map(g=>{const value=materials[g.materialKey]??cncResolvedMaterial(g,options),count=result.parts.filter(p=>p.materialKey===g.materialKey).length;return <div key={g.materialKey} className="dj-quick-fields" style={{marginTop:8}}>
    <small>{g.panel.part.thickness} mm · {g.finishName} · {count} {count===1?'panel':'panels'}</small>
    <label>Processor core material<input value={value.name} placeholder="Exact stock name" onChange={e=>setMapping(g,'name',e.target.value)}/></label>
    <label>Material code (optional)<input value={value.code} placeholder="Processor stock code" onChange={e=>setMapping(g,'code',e.target.value)}/></label>
   </div>;})}
   <small>Drawing stock names are used by default. Confirm the exact processor material for each thickness and finish.</small>
  </details>
  <details>
   <summary>Stock size · {length||'—'} × {width||'—'} mm</summary>
   <div className="dj-reference-dimensions" style={{marginTop:8}}>
    <label>Length (mm)<input type="number" min="1" step=".05" value={length} onChange={e=>{setLength(e.target.value);setNotice('');}}/></label>
    <label>Width (mm)<input type="number" min="1" step=".05" value={width} onChange={e=>{setWidth(e.target.value);setNotice('');}}/></label>
   </div>
  </details>
  {issues.length>0&&<p role="alert" style={{margin:0}}>{issues[0]}</p>}
  {blocked.length>0&&<details><summary>{blocked.length} of {result.parts.length} panels require review</summary>{blocked.map(p=><div key={p.id} style={{marginTop:8}}><strong>{p.name}</strong>{cncXmlPartIssues(p,options).map((s,i)=><small key={i} style={{display:'block'}}>{s}</small>)}</div>)}</details>}
  <div className="dj-reference-actions" style={{display:'grid',gridTemplateColumns:'1fr',gap:6}}>
   <button type="button" onClick={()=>{try{const count=downloadCncManufacturingPacket(result.parts,options,project);setNotice('Workshop review ZIP downloaded: '+count+' XMLs, panel schedule and all saved machining details.');}catch(e){setNotice(e instanceof Error?e.message:'Could not prepare workshop pack.');}}}>Download workshop pack (ZIP)</button>
   <button type="button" disabled={blocked.length>0} onClick={()=>run(result.parts,()=>downloadCncXmlProject(result.parts,options,project))}>Download job XML</button>
   <button type="button" disabled={issues.length>0} onClick={()=>run([part],()=>downloadCncXmlPanel(part,options,project))}>Download selected panel XML</button>
   <button type="button" disabled={blocked.length>0} onClick={()=>run(result.parts,()=>downloadCncXmlJob(result.parts,options,project))}>Download individual XMLs (ZIP)</button>
  </div>
  {notice&&<p role="status" style={{margin:0}}>{notice}</p>}
  <small>Processor trial only. The workshop pack includes every panel and all explicit features, plus XML for panels passing input checks. Verify stock and simulate the BPP; nested cutting is not validated.</small>
  {contour&&<details><summary>Panel preview & machining details</summary>
   <svg role="img" aria-label="Panel contour and requested midpoint start" viewBox={[-x*.06,-y*.09,x*1.12,y*1.18].join(' ')} style={{width:'100%',maxHeight:180,background:'#18242c',border:'1px solid #536673',marginTop:8}}>
    <g transform={'translate(0 '+y+') scale(1 -1)'} fill="none" stroke="#62d4a0" strokeWidth={Math.max(x,y)/250}>
     {contour.segments.map((s,i)=>s.kind==='line'?<line key={i} x1={s.start[0]} y1={s.start[1]} x2={s.end[0]} y2={s.end[1]}/>:<path key={i} d={'M '+s.start.join(' ')+' A '+Math.hypot(s.start[0]-s.centre[0],s.start[1]-s.centre[1])+' '+Math.hypot(s.start[0]-s.centre[0],s.start[1]-s.centre[1])+' 0 0 0 '+s.end.join(' ')}/>)}
     {p.legacyHoles.map((h,i)=><circle key={i} cx={h.x} cy={h.y} r={h.diameter/2} stroke="#ffb35a"/>)}
     {p.operations.map(op=>op.kind==='circle'?<circle key={op.id} cx={op.x} cy={op.y} r={op.diameter/2} stroke="#ffb35a"/>:op.kind==='rectangle'||op.kind==='groove'?<rect key={op.id} x={op.x-op.width/2} y={op.y-op.height/2} width={op.width} height={op.height} stroke="#ffb35a"/>:null)}
     <circle cx={contour.start[0]} cy={contour.start[1]} r={Math.max(x,y)/75} fill="#ffb35a" stroke="none"/>
    </g>
   </svg>
   <small style={{display:'block'}}>Requested midpoint: X {Number(contour.start[0].toFixed(2))}, Y {Number(contour.start[1].toFixed(2))} mm. Longest straight edge: {Number(contour.longestEdge.toFixed(2))} mm.</small>
   <small style={{display:'block'}}>Face A: {p.faceA} · {p.datum}</small>
   <small style={{display:'block'}}>Largest panel listed first. Saved Dissect drilling is retained. Hardware visuals alone do not define drill holes. Nested toolpaths are not included.</small>
  </details>}
 </div>;
}

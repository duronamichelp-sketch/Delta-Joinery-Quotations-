'use client';
import {useMemo,useState} from 'react';
import {cncXmlParts,cncXmlPartIssues,cncXmlContour,downloadCncXmlPanel,downloadCncXmlJob,downloadCncXmlProject,type CncXmlOptions,type CncXmlPart} from '../../../lib/quickDrawCncXml';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export default function CncXmlExport({design}:{design:ReferenceDesign}){
 const [selected,setSelected]=useState(''),[length,setLength]=useState('2440'),[width,setWidth]=useState('1220'),[material,setMaterial]=useState('');
 const [notice,setNotice]=useState('');
 const result=useMemo(()=>{try{return {parts:cncXmlParts(design),error:''};}catch(e){return {parts:[],error:e instanceof Error?e.message:'Unable to prepare XML.'};}},[design]);
 if(!result.parts.length)return <p role="alert">{result.error||'No panels in this drawing.'}</p>;
 const options:CncXmlOptions={sheetLength:Number(length),sheetWidth:Number(width),fallbackMaterial:material,allowUnassignedMaterial:true};
 const part=result.parts.find(p=>p.id===selected)??result.parts[0],p=part.panel,{length:x,width:y,thickness:t}=p.part;
 const issues=cncXmlPartIssues(part,options),blocked=result.parts.filter(p=>cncXmlPartIssues(p,options).length);
 const missing=result.parts.filter(p=>!p.material);
 const namedMaterials=Array.from(new Set(result.parts.map(p=>p.material).filter(Boolean)));
 const contour=(()=>{try{return cncXmlContour(p);}catch{return null;}})();
 const project=design.name||'Quick drawing';
 const run=(parts:CncXmlPart[],action:()=>void,combined=false)=>{
  setNotice('');
  const invalid=parts.find(p=>cncXmlPartIssues(p,options).length);
  if(invalid){setNotice(invalid.name+': '+cncXmlPartIssues(invalid,options)[0]);return;}
  const unassigned=parts.some(p=>!p.material&&!material.trim());
  if(unassigned&&!window.confirm('Download review XML with unassigned material? Maxime must map the actual stock in the processor before generating a BPP. Do not cut from an unverified program.'))return;
  if(combined&&!unassigned&&!window.confirm('Download an ordered list of boards, not a nested sheet? Verify the generated BPP and simulate all toolpaths before cutting.'))return;
  try{action();setNotice(unassigned?'Review XML downloaded — material must be assigned in processor.':'XML download prepared.');}catch(e){setNotice(e instanceof Error?e.message:'Unable to export XML.');}
 };
 return <div className="dj-quick-fields">
  <strong>{result.parts.length} {result.parts.length===1?'panel':'panels'}</strong>
  <label>Panel<select value={part.id} onChange={e=>{setSelected(e.target.value);setNotice('');}}>{result.parts.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {p.name} · {p.panel.part.length} × {p.panel.part.width} mm</option>)}</select></label>
  <small>{x} × {y} × {t} mm · {part.material||material.trim()||'Material unassigned'}</small>
  {missing.length>0&&<label>Material for {missing.length} unnamed {missing.length===1?'panel':'panels'} (optional for review)
   <input value={material} list="dj-cnc-materials" placeholder="Enter processor material name" onChange={e=>{setMaterial(e.target.value);setNotice('');}}/>
   <datalist id="dj-cnc-materials">{namedMaterials.map(name=><option key={name} value={name}/>)}</datalist>
   {!material.trim()&&<small>Leave blank to download a marked review file and assign material in the processor.</small>}
  </label>}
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
   <button type="button" disabled={blocked.length>0} onClick={()=>run(result.parts,()=>downloadCncXmlProject(result.parts,options,project),true)}>Download job XML</button>
   <button type="button" disabled={issues.length>0} onClick={()=>run([part],()=>downloadCncXmlPanel(part,options,project))}>Download selected panel XML</button>
   <button type="button" disabled={blocked.length>0} onClick={()=>run(result.parts,()=>downloadCncXmlJob(result.parts,options,project))}>Download individual XMLs (ZIP)</button>
  </div>
  {notice&&<p role="status" style={{margin:0}}>{notice}</p>}
  <small>Processor trial only. Confirm stock and simulate the BPP before cutting. Multi-panel nesting clearance is not validated.</small>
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
   <small style={{display:'block'}}>Largest panel listed first. No automatic hardware drilling or nested toolpaths are included.</small>
  </details>}
 </div>;
}

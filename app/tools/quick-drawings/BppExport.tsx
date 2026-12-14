'use client';
import {useMemo,useState} from 'react';
import {quickDrawBpp,downloadBppFile,downloadBppJob,downloadBppValidation} from '../../../lib/quickDrawBpp';
import {inspectBpp,compareBppReference,bppProfile} from '../../../lib/quickDrawBppValidation';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

export default function BppExport({design}:{design:ReferenceDesign}){
 const [selected,setSelected]=useState('');
 const [ack,setAck]=useState(false);
 const [message,setMessage]=useState('');
 const [reference,setReference]=useState('');
 const result=useMemo(()=>{try{return {job:quickDrawBpp(design),error:''};}catch(e){return {job:null,error:e instanceof Error?e.message:'Unable to prepare BPP files.'};}},[design]);
 if(!result.job)return <p role="alert">{result.error}</p>;
 const job=result.job,part=job.parts.find(p=>p.id===selected)??job.parts[0];
 const validation=inspectBpp(part.content);
 const failures=job.parts.flatMap(p=>inspectBpp(p.content).errors.map(e=>p.id+': '+e));
 const comparison=reference?compareBppReference(part.content,reference):null;
 function run(action:()=>void){try{action();setMessage('Download prepared.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to download BPP.');}}
 return <div className="dj-quick-fields">
  <strong>BiesseWorks BPP · geometry only</strong>
  <p>{job.parts.length} physical panels. Each panel has its own .bpp file in millimetres, including the outline, selected corner radii and explicitly drawn holes or Dissect features with face/depth reference layers. All files are labelled GEOMETRY ONLY.</p>
  <p role="note">These are editable BPP geometry files, not ready-to-run CNC machining programs. Manually specified Dissect depths and faces are labelled references. Hinges, fixings, toolpaths, cutter compensation, feed rates and workholding are not automatically programmed. LED underside grooves are reference geometry. The operator must verify the model, software version, origin, faces, tooling and workholding in BiesseWorks, then simulate and dry-run before cutting.</p>
  {job.warnings.slice(0,-2).map((w,i)=><small key={i}>{w}</small>)}
  <label>Choose panel<select value={part.id} onChange={e=>setSelected(e.target.value)}>{job.parts.map(p=><option key={p.id} value={p.id}>{p.id} · {p.label} · {p.length} × {p.width} × {p.thickness} mm</option>)}</select></label>
  <strong>{part.length} × {part.width} × {part.thickness} mm</strong>
  {part.notes.map((n,i)=><small key={i}>{n}</small>)}
  <section className="dj-quick-fields" aria-label="BPP validation">
   <strong>{bppProfile}</strong>
   <p role="status">{validation.errors.length?'Validation failed — export blocked':'Selected panel passed static geometry validation'} · {failures.length?'Job has validation errors':'All panels passed static checks'}</p>
   {validation.checks.map(check=><small key={check}>✓ {check}</small>)}
   {validation.errors.map((error,i)=><p role="alert" key={i}>{error}</p>)}
   {validation.warnings.map((warning,i)=><small key={i}>{warning}</small>)}
   {validation.length>0&&validation.width>0&&<svg role="img" aria-label="BPP geometry preview with start and end points" viewBox={[-validation.length*.04,-validation.width*.08,validation.length*1.08,validation.width*1.16].join(' ')} style={{width:'100%',maxHeight:280,background:'#18242c',border:'1px solid #536673'}}>
    <g transform={'translate(0 '+validation.width+') scale(1 -1)'}>
     {validation.paths.map((path,i)=><g key={i} fill="none" stroke={i===0?'#62d4a0':'#ffb35a'} strokeWidth={Math.max(validation.length,validation.width)/350}>
      {path.circle&&<circle cx={path.circle.centre[0]} cy={path.circle.centre[1]} r={path.circle.radius}/>}
      {path.segments.map((seg,j)=>seg.kind==='arc'&&seg.centre?<path key={j} strokeDasharray="5 3" d={'M '+seg.start.join(' ')+' A '+Math.hypot(seg.start[0]-seg.centre[0],seg.start[1]-seg.centre[1])+' '+Math.hypot(seg.start[0]-seg.centre[0],seg.start[1]-seg.centre[1])+' 0 0 0 '+seg.end.join(' ')}/>:<line key={j} x1={seg.start[0]} y1={seg.start[1]} x2={seg.end[0]} y2={seg.end[1]}/>)}
      {path.start&&<circle cx={path.start[0]} cy={path.start[1]} r={Math.max(validation.length,validation.width)/100} fill="#62d4a0"/>}
     </g>)}
    </g>
   </svg>}
   <small>Green: panel outline and start marker. Orange: additional reference geometry. Dashed arcs are illustrative; sweep requires operator verification.</small>
   <details><summary>Geometry coordinates and face/depth layers</summary>{validation.paths.map((p,i)=><div key={i}><strong>{p.id} · {p.layer}</strong>{p.circle?<p>Centre {p.circle.centre.join(', ')} mm · diameter {p.circle.radius*2} mm</p>:p.segments.map((s,j)=><small key={j} style={{display:'block'}}>{j+1}. {s.kind} · {s.start.join(', ')} → {s.end.join(', ')} mm{s.centre?' · centre '+s.centre.join(', '):''}</small>)}</div>)}</details>
   <label>Compare with operator reference BPP<input type="file" accept=".bpp" onChange={async e=>{const f=e.target.files?.[0];if(!f){setReference('');return;}if(f.size>2000000){setMessage('Reference file is too large.');return;}try{setReference(await f.text());}catch{setMessage('Unable to read reference BPP.');}}}/></label>
   {comparison&&<div role="status"><p>{comparison.matching?'Reference structural checks match':'Reference structural differences found'}</p>{[...comparison.referenceErrors,...comparison.missingVariables.map(v=>'Missing reference variable '+v),...comparison.missingCommands.map(v=>'Missing reference command '+v)].map((s,i)=><small key={i} style={{display:'block'}}>{s}</small>)}<small>Structural comparison does not certify machine compatibility or identical geometry.</small></div>}
   <button type="button" onClick={()=>run(()=>downloadBppValidation(job))}>Download validation report</button>
  </section>
  <label className="dj-reference-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand that these files need CNC operator setup and verification before machining.</label>
  <div className="dj-reference-actions">
   <button type="button" disabled={!ack||validation.errors.length>0} onClick={()=>run(()=>downloadBppFile(part))}>Download selected .BPP</button>
   <button type="button" disabled={!ack||failures.length>0} onClick={()=>run(()=>downloadBppJob(job))}>Download all .BPP files (ZIP)</button>
  </div>
  {message&&<small role="status">{message}</small>}
  <small>The ZIP also contains a panel schedule and machining limitations. The same Dissect geometry is included in DXF and the workshop PDF.</small>
 </div>;
}

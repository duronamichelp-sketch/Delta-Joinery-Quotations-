'use client';
import {useMemo,useState} from 'react';
import {quickDrawBpp,downloadBppFile,downloadBppJob} from '../../../lib/quickDrawBpp';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

export default function BppExport({design}:{design:ReferenceDesign}){
 const [selected,setSelected]=useState('');
 const [ack,setAck]=useState(false);
 const [message,setMessage]=useState('');
 const result=useMemo(()=>{try{return {job:quickDrawBpp(design),error:''};}catch(e){return {job:null,error:e instanceof Error?e.message:'Unable to prepare BPP files.'};}},[design]);
 if(!result.job)return <p role="alert">{result.error}</p>;
 const job=result.job,part=job.parts.find(p=>p.id===selected)??job.parts[0];
 function run(action:()=>void){try{action();setMessage('Download prepared.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to download BPP.');}}
 return <div className="dj-quick-fields">
  <strong>BiesseWorks BPP · geometry only</strong>
  <p>{job.parts.length} physical panels. Each panel has its own .bpp file in millimetres, including the outline, selected corner radii and explicitly drawn holes or Dissect features with face/depth reference layers. All files are labelled GEOMETRY ONLY.</p>
  <p role="note">These are editable BPP geometry files, not ready-to-run CNC machining programs. Manually specified Dissect depths and faces are labelled references. Hinges, fixings, toolpaths, cutter compensation, feed rates and workholding are not automatically programmed. LED underside grooves are reference geometry. The operator must verify the model, software version, origin, faces, tooling and workholding in BiesseWorks, then simulate and dry-run before cutting.</p>
  {job.warnings.slice(0,-2).map((w,i)=><small key={i}>{w}</small>)}
  <label>Choose panel<select value={part.id} onChange={e=>setSelected(e.target.value)}>{job.parts.map(p=><option key={p.id} value={p.id}>{p.id} · {p.label} · {p.length} × {p.width} × {p.thickness} mm</option>)}</select></label>
  <strong>{part.length} × {part.width} × {part.thickness} mm</strong>
  {part.notes.map((n,i)=><small key={i}>{n}</small>)}
  <label className="dj-reference-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand that these files need CNC operator setup and verification before machining.</label>
  <div className="dj-reference-actions">
   <button type="button" disabled={!ack} onClick={()=>run(()=>downloadBppFile(part))}>Download selected .BPP</button>
   <button type="button" disabled={!ack} onClick={()=>run(()=>downloadBppJob(job))}>Download all .BPP files (ZIP)</button>
  </div>
  {message&&<small role="status">{message}</small>}
  <small>The ZIP also contains a panel schedule and machining limitations. The same Dissect geometry is included in DXF and the workshop PDF.</small>
 </div>;
}

'use client';
import {useMemo,useState} from 'react';
import {cncXmlParts,cncXmlPartIssues,cncXmlContour,downloadCncXmlPanel,downloadCncXmlJob,downloadCncXmlProject,type CncXmlOptions} from '../../../lib/quickDrawCncXml';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export default function CncXmlExport({design}:{design:ReferenceDesign}){
 const [selected,setSelected]=useState(''),[length,setLength]=useState('2440'),[width,setWidth]=useState('1220'),[material,setMaterial]=useState('');
 const [ack,setAck]=useState(false),[notice,setNotice]=useState('');
 const result=useMemo(()=>{try{return {parts:cncXmlParts(design),error:''};}catch(e){return {parts:[],error:e instanceof Error?e.message:'Unable to prepare XML.'};}},[design]);
 if(!result.parts.length)return <p role="alert">{result.error||'No panels in this drawing.'}</p>;
 const options:CncXmlOptions={sheetLength:Number(length),sheetWidth:Number(width),fallbackMaterial:material};
 const part=result.parts.find(p=>p.id===selected)??result.parts[0],p=part.panel,{length:x,width:y,thickness:t}=p.part;
 const issues=cncXmlPartIssues(part,options),blocked=result.parts.filter(p=>cncXmlPartIssues(p,options).length);
 const contour=(()=>{try{return cncXmlContour(p);}catch{return null;}})();
 const run=(action:()=>void)=>{try{action();setNotice('XML compatibility trial downloaded.');}catch(e){setNotice(e instanceof Error?e.message:'Unable to export XML.');}};
 return <div className="dj-quick-fields">
  <strong>bCAD XML 2.7 — processor compatibility trial</strong>
  <p>Based on Maxime's XML and BPP example. The post-processor generates the actual BPP. No tool numbers, machining feeds, entry angles, or executable toolpaths are generated here.</p>
  <div className="dj-reference-dimensions">
   <label>Stock length (mm)<input type="number" min="1" step=".05" value={length} onChange={e=>{setLength(e.target.value);setAck(false);}}/></label>
   <label>Stock width (mm)<input type="number" min="1" step=".05" value={width} onChange={e=>{setWidth(e.target.value);setAck(false);}}/></label>
  </div>
  <label>Core material name for panels without a named material<input value={material} onChange={e=>{setMaterial(e.target.value);setAck(false);}} placeholder="Exact material name in the processor"/></label>
  <label>Choose panel (largest blank area first)<select value={part.id} onChange={e=>{setSelected(e.target.value);setAck(false);}}>{result.parts.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {p.name} · {p.panel.part.length} × {p.panel.part.width} mm</option>)}</select></label>
  <strong>{part.name} · {x} × {y} × {t} mm</strong>
  <small>Material: {part.material||material||'Not specified'} · Face A: {p.faceA} · {p.datum}</small>
  {contour&&<><svg role="img" aria-label="Panel contour and requested midpoint start" viewBox={[-x*.06,-y*.09,x*1.12,y*1.18].join(' ')} style={{width:'100%',maxHeight:280,background:'#18242c',border:'1px solid #536673'}}>
   <g transform={'translate(0 '+y+') scale(1 -1)'} fill="none" stroke="#62d4a0" strokeWidth={Math.max(x,y)/250}>
    {contour.segments.map((s,i)=>s.kind==='line'?<line key={i} x1={s.start[0]} y1={s.start[1]} x2={s.end[0]} y2={s.end[1]}/>:<path key={i} d={'M '+s.start.join(' ')+' A '+Math.hypot(s.start[0]-s.centre[0],s.start[1]-s.centre[1])+' '+Math.hypot(s.start[0]-s.centre[0],s.start[1]-s.centre[1])+' 0 0 0 '+s.end.join(' ')}/>)}
    {p.legacyHoles.map((h,i)=><circle key={i} cx={h.x} cy={h.y} r={h.diameter/2} stroke="#ffb35a"/>)}
    {p.operations.map(op=>op.kind==='circle'?<circle key={op.id} cx={op.x} cy={op.y} r={op.diameter/2} stroke="#ffb35a"/>:op.kind==='rectangle'||op.kind==='groove'?<rect key={op.id} x={op.x-op.width/2} y={op.y-op.height/2} width={op.width} height={op.height} stroke="#ffb35a"/>:null)}
    <circle cx={contour.start[0]} cy={contour.start[1]} r={Math.max(x,y)/75} fill="#ffb35a" stroke="none"/>
   </g>
  </svg><small>Orange dot: requested external contour entry at X {Number(contour.start[0].toFixed(2))}, Y {Number(contour.start[1].toFixed(2))} mm (longest straight edge: {Number(contour.longestEdge.toFixed(2))} mm). Verify the generated BPP actually uses this point.</small></>}
  {issues.map((s,i)=><p key={i} role="alert">{s}</p>)}
  <p role="status">{result.parts.length} physical panel(s) · {blocked.length} blocked by unsupported geometry/material/stock checks.</p>
  <p role="note">The job ZIP contains one XML per panel, largest first. The combined XML is an ordered board list for the processor, not a nested sheet. Automatic hardware drilling is not added. Do not cut a shared-sheet job until Maxime approves entry, spacing, tool clearance and workholding in the processor.</p>
  {blocked.length>0&&<details><summary>Panels requiring review</summary>{blocked.map(p=><div key={p.id}><strong>{p.name}</strong>{cncXmlPartIssues(p,options).map((s,i)=><small key={i} style={{display:'block'}}>{s}</small>)}</div>)}</details>}
  <label className="dj-reference-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I confirm material and stock dimensions and understand this is a processor-import trial, not a machining program.</label>
  <div className="dj-reference-actions">
   <button type="button" disabled={!ack||issues.length>0} onClick={()=>run(()=>downloadCncXmlPanel(part,options,design.name||'Quick drawing'))}>Download selected XML</button>
   <button type="button" disabled={!ack||blocked.length>0} onClick={()=>run(()=>downloadCncXmlJob(result.parts,options,design.name||'Quick drawing'))}>Download job XMLs (ZIP)</button>
   <button type="button" disabled={!ack||blocked.length>0} onClick={()=>{if(window.confirm('This combined XML is for processor compatibility testing only. It has no approved shared-sheet clearance or machining order. Maxime must inspect and simulate the resulting toolpaths before cutting. Continue?'))run(()=>downloadCncXmlProject(result.parts,options,design.name||'Quick drawing'));}}>Download combined job XML (trial)</button>
  </div>
  {notice&&<p role="status">{notice}</p>}
 </div>;
}

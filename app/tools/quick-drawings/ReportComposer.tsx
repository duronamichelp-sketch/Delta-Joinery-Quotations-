'use client';

import {useEffect,useMemo,useState,type MutableRefObject} from 'react';
import {ALL_SECTIONS,sectionOptions,sectionIndices,sectionName,scopeReport,type ReportImage,type ReportPlan} from '../../../lib/quickDrawReport';
import {unitDimensions,type ReferenceDesign} from '../../../lib/quickDrawings';
import type {WorkspaceCapture,ReportAngle} from './Workspace3D';

type Props={design:ReferenceDesign;plan:ReportPlan;activeUnit:number;captureRef:MutableRefObject<WorkspaceCapture|null>;showDoors:boolean;onShowDoors:(value:boolean)=>void;transparentWalls:boolean;onAssign:(indices:number[],name:string)=>void;onClose:()=>void};
const angles:{value:ReportAngle;label:string}[]=[{value:'current',label:'Current 3D angle'},{value:'front-left',label:'Front left'},{value:'front-right',label:'Front right'},{value:'rear',label:'Rear'},{value:'front',label:'Front'},{value:'top',label:'Top'}];

export default function ReportComposer({design,plan,activeUnit,captureRef,showDoors,onShowDoors,transparentWalls,onAssign,onClose}:Props){
 const units=useMemo(()=>plan.items.map(item=>item.unit),[plan]);
 const scopes=useMemo(()=>sectionOptions(units),[units]);
 const [selected,setSelected]=useState<number[]>(units[activeUnit]?[activeUnit]:[]);
 const [name,setName]=useState('');
 const [reportScope,setReportScope]=useState(ALL_SECTIONS);
 const [viewScope,setViewScope]=useState(ALL_SECTIONS);
 const [angle,setAngle]=useState<ReportAngle>('current');
 const [exploded,setExploded]=useState(false);
 const [includeRoom,setIncludeRoom]=useState(false);
 const [technical,setTechnical]=useState(true);
 const [images,setImages]=useState<ReportImage[]>([]);
 const [preview,setPreview]=useState<ReportImage|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [refresh,setRefresh]=useState(0);
 const viewLabel=scopes.find(scope=>scope.value===viewScope)?.label??'Full project';
 const reportLabel=scopes.find(scope=>scope.value===reportScope)?.label??'Full project';
 const caption=viewLabel+' · '+(exploded?'Exploded 3D':'Assembled 3D')+' · '+angles.find(a=>a.value===angle)?.label+(showDoors?'':' · Fronts hidden');
 useEffect(()=>{
  let stopped=false;let attempt=0;let timer:ReturnType<typeof setTimeout>;
  setPreview(null);setError('');
  const render=()=>{
   if(stopped)return;
   try{
    const image=captureRef.current?.({indices:viewScope===ALL_SECTIONS?undefined:sectionIndices(units,viewScope),angle,exploded,includeRoom});
    if(image){setPreview({...image,caption});return;}
    if(++attempt<25){timer=setTimeout(render,160);return;}
    setError('The 3D view is not available. Return to the workspace, finish any placement and try again.');
   }catch(e){setError(e instanceof Error?e.message:'Could not render the 3D preview.');}
  };
  timer=setTimeout(render,100);
  return ()=>{stopped=true;clearTimeout(timer);};
 },[captureRef,units,viewScope,angle,exploded,includeRoom,caption,refresh,showDoors]);
 function assign(value:string){
  if(!selected.length)return;
  onAssign(selected,value);
  setImages([]);setPreview(null);
  if(value.trim()){const scope='section:'+value.trim();setReportScope(scope);setViewScope(scope);}
  else{setReportScope(ALL_SECTIONS);setViewScope(ALL_SECTIONS);}
  setName('');setSelected([]);
 }
 function changeReport(scope:string){setReportScope(scope);setViewScope(scope);setImages([]);}
 async function output(print:boolean){
  if(busy||(!images.length&&!preview))return;
  const printWindow=print?window.open('','_blank'):null;
  if(print&&!printWindow){setError('Allow pop-ups to open the printable PDF, or choose Download PDF.');return;}
  if(printWindow)printWindow.document.title='Preparing workshop PDF';
  setBusy(true);setError('');
  try{
   const chosen=images.length?images:preview?[preview]:[];
   const scope=reportScope===ALL_SECTIONS?{design,plan}:scopeReport(design,plan,sectionIndices(units,reportScope));
   const size=unitDimensions(scope.design);if(!size)throw new Error('Invalid section dimensions.');
   const {exportQuickDrawing}=await import('../../../lib/quickDrawingPdf');
   await exportQuickDrawing(scope.design,size,showDoors,transparentWalls,undefined,{images:chosen,technical,scopeLabel:reportLabel,plan:scope.plan,printWindow:printWindow??undefined});
  }catch(e){printWindow?.close();setError(e instanceof Error?e.message:'Could not produce the PDF.');}
  finally{setBusy(false);}
 }
 return <div className="dj-report-composer">
  <div className="dj-report-sections">
   <h3>1. Define sections</h3>
   <p>Select the placed panels, units and worktops that belong together.</p>
   <div className="dj-reference-actions"><button type="button" onClick={()=>setSelected(units.map((_,i)=>i))}>Select all</button><button type="button" onClick={()=>setSelected([])}>Clear selection</button></div>
   <div className="dj-report-object-list">{units.map((unit,i)=><label key={i} className="dj-report-object"><input type="checkbox" checked={selected.includes(i)} onChange={event=>setSelected(current=>event.target.checked?[...current,i]:current.filter(n=>n!==i))}/><span><strong>{unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(i+1))}</strong><small>{unit.width} × {unit.height} × {unit.depth} mm · {sectionName(unit)||'Unassigned'}</small></span></label>)}</div>
   <label>Section name<input maxLength={70} value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Shelving unit 1" list="report-sections"/><datalist id="report-sections">{scopes.filter(s=>s.value.startsWith('section:')).map(s=><option key={s.value} value={s.label}/>)}</datalist></label>
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={!selected.length||!name.trim()||busy} onClick={()=>assign(name)}>Assign {selected.length||''} to section</button><button type="button" disabled={!selected.length||busy} onClick={()=>assign('')}>Remove from section</button></div>
   <small>Section names are saved with the drawing when you save the project. To rename a section, select its components and assign the new name.</small>
   <h3>2. Report contents</h3>
   <label>Report for<select value={reportScope} disabled={busy} onChange={event=>changeReport(event.target.value)}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
   <label className="dj-reference-check"><input type="checkbox" checked={technical} onChange={event=>setTechnical(event.target.checked)}/> Include technical drawings, machining, material &amp; fixing schedules</label>
   <small>{sectionIndices(units,reportScope).length} placed component(s) in this report.</small>
  </div>
  <div className="dj-report-preview">
   <h3>3. Choose 3D images</h3>
   <div className="dj-report-controls">
    <label>Show<select value={viewScope} disabled={reportScope!==ALL_SECTIONS||busy} onChange={event=>setViewScope(event.target.value)}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
    <label>Camera angle<select value={angle} onChange={event=>setAngle(event.target.value as ReportAngle)}>{angles.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}</select></label>
    <label>Assembly<select value={exploded?'exploded':'assembled'} onChange={event=>setExploded(event.target.value==='exploded')}><option value="assembled">Assembled</option><option value="exploded">Exploded</option></select></label>
   </div>
   <label className="dj-reference-check"><input type="checkbox" checked={showDoors} onChange={event=>onShowDoors(event.target.checked)}/> Show doors / drawer fronts</label>
   <label className="dj-reference-check"><input type="checkbox" checked={includeRoom} disabled={exploded||viewScope!==ALL_SECTIONS} onChange={event=>setIncludeRoom(event.target.checked)}/> Include room in full-project view</label>
   <div className="dj-report-image">{preview?<img src={preview.data} alt={preview.caption}/>:<p role="status">{error||'Rendering 3D preview…'}</p>}</div>
   <div className="dj-reference-actions"><button type="button" onClick={()=>setRefresh(i=>i+1)}>Refresh image</button><button className="dj-reference-primary" type="button" disabled={!preview||busy||images.length>=30||images.some(i=>i.caption===preview.caption)} onClick={()=>preview&&setImages(current=>[...current,preview])}>Add image to PDF</button></div>
   <h3>Selected images ({images.length})</h3>
   {images.length?<ol className="dj-report-images">{images.map((image,index)=><li key={image.caption}><img src={image.data} alt=""/><span>{image.caption}</span><button type="button" aria-label={'Remove '+image.caption} onClick={()=>setImages(current=>current.filter((_,i)=>i!==index))}>Remove</button></li>)}</ol>:<p className="dj-report-help">If no images are added, the current preview will be used. Add multiple images to print different sections and angles.</p>}
   {error&&<p role="alert" className="dj-reference-error">{error}</p>}
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={busy||(!images.length&&!preview)} onClick={()=>void output(false)}>{busy?'Preparing PDF…':'Download PDF'}</button><button type="button" disabled={busy||(!images.length&&!preview)} onClick={()=>void output(true)}>Open printable PDF</button><button type="button" onClick={onClose}>Done</button></div>
  </div>
 </div>;
}

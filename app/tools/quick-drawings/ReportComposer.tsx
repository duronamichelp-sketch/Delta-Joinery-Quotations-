'use client';

import {useEffect,useMemo,useState,type MutableRefObject} from 'react';
import {ALL_SECTIONS,sectionOptions,sectionIndices,sectionName,scopeReport,type ReportImage,type ReportPlan} from '../../../lib/quickDrawReport';
import {unitDimensions,type ReferenceDesign} from '../../../lib/quickDrawings';
import {reportDimensionChoices,reportObjectName,visibleReportIndices} from '../../../lib/quickDrawReportDimensions';
import type {WorkspaceCapture,ReportAngle} from './Workspace3D';

type Props={design:ReferenceDesign;plan:ReportPlan;activeUnit:number;hiddenIndices?:number[];captureRef:MutableRefObject<WorkspaceCapture|null>;showDoors:boolean;onShowDoors:(value:boolean)=>void;transparentWalls:boolean;onAssign:(indices:number[],name:string)=>void;onClose:()=>void};
const angles:{value:ReportAngle;label:string}[]=[{value:'current',label:'Current 3D angle'},{value:'front-left',label:'Front left'},{value:'front-right',label:'Front right'},{value:'rear',label:'Rear'},{value:'front',label:'Front'},{value:'top',label:'Top'},{value:'side',label:'Side'},{value:'bottom',label:'Bottom'}];

export default function ReportComposer({design,plan,activeUnit,hiddenIndices,captureRef,showDoors,onShowDoors,transparentWalls,onAssign,onClose}:Props){
 const units=useMemo(()=>plan.items.map(item=>item.unit),[plan]);
 const scopes=useMemo(()=>sectionOptions(units),[units]);
 const [selected,setSelected]=useState<number[]>(units[activeUnit]?[activeUnit]:[]);
 const [name,setName]=useState('');
 const [reportScope,setReportScope]=useState(ALL_SECTIONS);
 const [viewScope,setViewScope]=useState(ALL_SECTIONS);
 const [angle,setAngle]=useState<ReportAngle>('current');
 const [exploded,setExploded]=useState(false);
 const [includeRoom,setIncludeRoom]=useState(false);
 const [images,setImages]=useState<ReportImage[]>([]);
 const [preview,setPreview]=useState<ReportImage|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [refresh,setRefresh]=useState(0);
 const [hidden,setHidden]=useState<number[]>(()=>[...(hiddenIndices??[])]);
 const [dimensionIds,setDimensionIds]=useState<string[]>([]);
 useEffect(()=>{if(!scopes.some(s=>s.value===reportScope))setReportScope(ALL_SECTIONS);if(!scopes.some(s=>s.value===viewScope))setViewScope(ALL_SECTIONS);},[scopes,reportScope,viewScope]);
 const scopeIndices=useMemo(()=>sectionIndices(units,viewScope),[units,viewScope]);
 const visibleIndices=useMemo(()=>visibleReportIndices(scopeIndices,hidden),[scopeIndices,hidden]);
 const dimensionOptions=useMemo(()=>reportDimensionChoices(plan,visibleIndices,design.measurements??[],includeRoom&&!exploded&&viewScope===ALL_SECTIONS),[plan,visibleIndices,design.measurements,includeRoom,exploded,viewScope]);
 const eligibleIds=useMemo(()=>new Set(dimensionOptions.map(d=>d.id)),[dimensionOptions]);
 const selectedDimensions=useMemo(()=>dimensionIds.filter(id=>eligibleIds.has(id)),[dimensionIds,eligibleIds]);
 const dimensionGroups=useMemo(()=>Array.from(new Set(dimensionOptions.map(d=>d.group))),[dimensionOptions]);

 const viewLabel=scopes.find(scope=>scope.value===viewScope)?.label??'Full project';
 const reportLabel=scopes.find(scope=>scope.value===reportScope)?.label??'Full project';
 const caption=viewLabel+' · '+(exploded?'Exploded 3D':'Assembled 3D')+' · '+angles.find(a=>a.value===angle)?.label+(showDoors?'':' · Fronts hidden')+(visibleIndices.length<scopeIndices.length?' · '+visibleIndices.length+' of '+scopeIndices.length+' components':'')+(selectedDimensions.length?' · '+selectedDimensions.length+' dimensions':'');
 const imageKey=JSON.stringify([viewScope,angle,exploded,includeRoom,showDoors,visibleIndices,selectedDimensions]);
 useEffect(()=>{
  let stopped=false;let attempt=0;let timer:ReturnType<typeof setTimeout>;
  setPreview(null);setError('');
  if(!visibleIndices.length){setError('Show at least one unit or panel to create an image.');return;}
  const render=()=>{
   if(stopped)return;
   try{
    const image=captureRef.current?.({indices:visibleIndices,angle,exploded,includeRoom:includeRoom&&!exploded&&viewScope===ALL_SECTIONS,dimensionIds:selectedDimensions});
    if(image){setPreview({...image,caption,key:imageKey});return;}
    if(++attempt<25){timer=setTimeout(render,160);return;}
    setError('The 3D view is not available. Return to the workspace, finish any placement and try again.');
   }catch(e){setError(e instanceof Error?e.message:'Could not render the 3D preview.');}
  };
  timer=setTimeout(render,100);
  return ()=>{stopped=true;clearTimeout(timer);};
 },[captureRef,viewScope,angle,exploded,includeRoom,caption,refresh,showDoors,visibleIndices,selectedDimensions,imageKey]);
 function assign(value:string){
  if(!selected.length)return;
  onAssign(selected,value);
  setPreview(null);setHidden([]);setDimensionIds([]);
  if(value.trim()){const scope='section:'+value.trim();setViewScope(scope);}
  else{setViewScope(ALL_SECTIONS);}
  setName('');setSelected([]);
 }
 function changeReport(scope:string){setReportScope(scope);}
 async function output(print:boolean){
  if(busy||!images.length)return;
  const printWindow=print?window.open('','_blank'):null;
  if(print&&!printWindow){setError('Allow pop-ups to open the printable PDF, or choose Download PDF.');return;}
  if(printWindow)printWindow.document.title='Preparing workshop PDF';
  setBusy(true);setError('');
  try{
   const chosen=images;
   const scope=reportScope===ALL_SECTIONS?{design,plan}:scopeReport(design,plan,sectionIndices(units,reportScope));
   const size=unitDimensions(scope.design);if(!size)throw new Error('Invalid section dimensions.');
   const {exportQuickDrawing}=await import('../../../lib/quickDrawingPdf');
   await exportQuickDrawing(scope.design,size,showDoors,transparentWalls,undefined,{images:chosen,scopeLabel:reportLabel,plan:scope.plan,materialPlan:plan,materialIndices:sectionIndices(units,reportScope),printWindow:printWindow??undefined});
  }catch(e){printWindow?.close();setError(e instanceof Error?e.message:'Could not produce the PDF.');}
  finally{setBusy(false);}
 }
 return <div className="dj-report-composer">
  <div className="dj-report-sections">
   <h3>Group components</h3>
   <p>Select the placed panels, units and worktops that belong together.</p>
   <div className="dj-reference-actions"><button type="button" onClick={()=>setSelected(units.map((_,i)=>i))}>Select all</button><button type="button" onClick={()=>setSelected([])}>Clear selection</button></div>
   <div className="dj-report-object-list">{units.map((unit,i)=><label key={i} className="dj-report-object"><input type="checkbox" checked={selected.includes(i)} onChange={event=>setSelected(current=>event.target.checked?[...current,i]:current.filter(n=>n!==i))}/><span><strong>{unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(i+1))}</strong><small>{unit.width} × {unit.height} × {unit.depth} mm · {sectionName(unit)||'Unassigned'}</small></span></label>)}</div>
   <label>Section name<input maxLength={70} value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Shelving unit 1" list="report-sections"/><datalist id="report-sections">{scopes.filter(s=>s.value.startsWith('section:')).map(s=><option key={s.value} value={s.label}/>)}</datalist></label>
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={!selected.length||!name.trim()||busy} onClick={()=>assign(name)}>Assign {selected.length||''} to section</button><button type="button" disabled={!selected.length||busy} onClick={()=>assign('')}>Remove from section</button></div>
   <small>Section names are saved with the drawing when you save the project. To rename a section, select its components and assign the new name.</small>
   <h3>Material &amp; fixings</h3>
   <label>Breakdown for<select value={reportScope} disabled={busy} onChange={event=>changeReport(event.target.value)}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>

   <small>{sectionIndices(units,reportScope).length} placed component(s) in the material and fixing lists.</small>
  </div>
  <div className="dj-report-preview">
   <h3>Image preview</h3>
   <div className="dj-report-controls">
    <label>Show<select value={viewScope} disabled={busy} onChange={event=>{setViewScope(event.target.value);setHidden([]);setDimensionIds([]);}}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
    <label>Camera angle<select value={angle} onChange={event=>setAngle(event.target.value as ReportAngle)}>{angles.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}</select></label>
    <label>Assembly<select value={exploded?'exploded':'assembled'} onChange={event=>setExploded(event.target.value==='exploded')}><option value="assembled">Assembled</option><option value="exploded">Exploded</option></select></label>
   </div>
   <label className="dj-reference-check"><input type="checkbox" checked={showDoors} onChange={event=>onShowDoors(event.target.checked)}/> Show doors / drawer fronts</label>
   <label className="dj-reference-check"><input type="checkbox" checked={includeRoom} disabled={exploded||viewScope!==ALL_SECTIONS} onChange={event=>setIncludeRoom(event.target.checked)}/> Include room in full-project view</label>
   <div className="dj-report-image">{preview?<img src={preview.data} alt={preview.caption}/>:<p role="status">{error||'Rendering 3D preview…'}</p>}</div>
   <div className="dj-reference-actions"><button type="button" onClick={()=>setRefresh(i=>i+1)}>Refresh image</button><button className="dj-reference-primary" type="button" disabled={!preview||preview.key!==imageKey||busy||images.length>=30||images.some(i=>i.key===preview.key)} onClick={()=>preview&&setImages(current=>[...current,preview])}>Add image to PDF</button></div>
   <details className="dj-report-option-box">
    <summary>Show / hide individual components ({visibleIndices.length}/{scopeIndices.length})</summary>
    <div className="dj-reference-actions"><button type="button" onClick={()=>setHidden([])}>Show all</button><button type="button" onClick={()=>setHidden(scopeIndices)}>Hide all</button></div>
    <div className="dj-report-object-list">{scopeIndices.map(index=><label key={index} className="dj-report-object"><input type="checkbox" checked={!hidden.includes(index)} onChange={event=>setHidden(current=>event.target.checked?current.filter(i=>i!==index):Array.from(new Set([...current,index])))}/><span><strong>{reportObjectName(units[index],index)}</strong><small>{sectionName(units[index])||'Unassigned'} · {!hidden.includes(index)?'Visible':'Hidden'}</small></span><button type="button" onClick={event=>{event.preventDefault();setHidden(scopeIndices.filter(i=>i!==index));}}>Show only</button></label>)}</div>
    <small>Visual only. Hidden components remain in the drawing and its selected material breakdown.</small>
   </details>
   <details className="dj-report-option-box">
    <summary>Measurements on this image ({selectedDimensions.length})</summary>
    {exploded&&<p>Exploded images list the original assembled dimensions, not the artificial gaps between parts.</p>}<>
     <div className="dj-reference-actions"><button type="button" onClick={()=>setDimensionIds(['overall:width','overall:height','overall:depth'])}>Overall dimensions</button><button type="button" onClick={()=>setDimensionIds([])}>Clear measurements</button></div>
     <div className="dj-report-dimension-list">{dimensionGroups.map(group=><fieldset key={group}><legend>{group}</legend>{dimensionOptions.filter(d=>d.group===group).map(d=><label key={d.id} className="dj-reference-check"><input type="checkbox" checked={selectedDimensions.includes(d.id)} disabled={!selectedDimensions.includes(d.id)&&selectedDimensions.length>=20} onChange={event=>setDimensionIds(current=>event.target.checked?Array.from(new Set([...current.filter(id=>eligibleIds.has(id)),d.id])):current.filter(id=>id!==d.id))}/>{d.label}</label>)}</fieldset>)}</div>
     <small>Select up to 20 measurements per image. Saved measurements are drawn only when both reference points are visible.</small>
    </>
   </details>


   {Boolean(preview?.missingDimensions?.length)&&<p role="status" className="dj-report-help">{preview!.missingDimensions!.length} selected measurement(s) could not be resolved because their reference points are not visible.</p>}
  </div>
  <div className="dj-report-selection">
   <h3>Print queue ({images.length})</h3>
   {images.length?<ol className="dj-report-images">{images.map((image,index)=><li key={image.key??image.caption}><img src={image.data} alt=""/><span>{image.caption}</span><div className="dj-report-queue-actions"><button type="button" aria-label="Move image up" disabled={index===0||busy} onClick={()=>setImages(current=>{const next=[...current];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}>↑</button><button type="button" aria-label="Move image down" disabled={index===images.length-1||busy} onClick={()=>setImages(current=>{const next=[...current];[next[index+1],next[index]]=[next[index],next[index+1]];return next;})}>↓</button><button type="button" aria-label={'Remove '+image.caption} onClick={()=>setImages(current=>current.filter((_,i)=>i!==index))}>Remove</button></div></li>)}</ol>:<p className="dj-report-help">Add the images you want to print. Only these images appear in the PDF, followed by the material and fixing breakdown.</p>}
  </div>
  <div className="dj-report-footer">
   {error&&<p role="alert" className="dj-reference-error">{error}</p>}
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={busy||!images.length} onClick={()=>void output(false)}>{busy?'Preparing PDF…':'Download PDF'}</button><button type="button" disabled={busy||!images.length} onClick={()=>void output(true)}>Open printable PDF</button><button type="button" onClick={onClose}>Done</button></div>
  </div>
 </div>;
}

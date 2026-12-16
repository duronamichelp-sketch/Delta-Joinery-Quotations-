'use client';

import {useEffect,useMemo,useRef,useState,type MutableRefObject,type PointerEvent} from 'react';
import {ALL_SECTIONS,sectionOptions,sectionIndices,sectionName,scopeReport,type ReportImage,type ReportPlan} from '../../../lib/quickDrawReport';
import {shelfMm,unitDimensions,type ReferenceDesign,type DrawingMeasure,type CornerAnchor} from '../../../lib/quickDrawings';
import {reportDimensionChoices,reportObjectName,visibleReportIndices} from '../../../lib/quickDrawReportDimensions';
import type {WorkspaceCapture,ReportAngle,ReportCaptureOptions,WorkspaceImage} from './Workspace3D';
import {defaultReportOrbit,reportImagePoint,type ReportOrbit} from '../../../lib/quickDrawCamera';
import type {MeasureMode} from './cornerMeasure';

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
 const [inspector,setInspector]=useState<'visibility'|'dimensions'|'groups'>('dimensions');
 const [dimensionGroup,setDimensionGroup]=useState('Visible assembly');
 const [objectQuery,setObjectQuery]=useState('');
 const [queueOpen,setQueueOpen]=useState(true);
 const [inspectorOpen,setInspectorOpen]=useState(true);
 const [orbit,setOrbit]=useState<ReportOrbit>(defaultReportOrbit);
 const [dragging,setDragging]=useState(false);
 const [panMode,setPanMode]=useState(false);
 const previewCanvas=useRef<HTMLCanvasElement>(null);
 const [manualMode,setManualMode]=useState(false);
 const [snapMode,setSnapMode]=useState<MeasureMode>('smart');
 const [manualMeasures,setManualMeasures]=useState<(DrawingMeasure&{distance:number})[]>([]);
 const [pending,setPending]=useState<NonNullable<WorkspaceImage['picked']>|null>(null);
 const [measureNotice,setMeasureNotice]=useState('');
 const pointer=useRef<{id:number;x:number;y:number;lastX:number;lastY:number;dragged:boolean;pan:boolean}|null>(null);
 const manualCounter=useRef(0);
 const orbitRef=useRef(orbit);orbitRef.current=orbit;
 const lastOrbitRender=useRef(0);
 useEffect(()=>{if(!scopes.some(s=>s.value===reportScope))setReportScope(ALL_SECTIONS);if(!scopes.some(s=>s.value===viewScope))setViewScope(ALL_SECTIONS);},[scopes,reportScope,viewScope]);
 const allMeasurements=useMemo(()=>[...(design.measurements??[]),...manualMeasures],[design.measurements,manualMeasures]);
 const scopeIndices=useMemo(()=>sectionIndices(units,viewScope),[units,viewScope]);
 const visibleIndices=useMemo(()=>visibleReportIndices(scopeIndices,hidden),[scopeIndices,hidden]);
 const dimensionOptions=useMemo(()=>reportDimensionChoices(plan,visibleIndices,allMeasurements,includeRoom&&!exploded&&viewScope===ALL_SECTIONS).map(d=>{const manual=manualMeasures.find(m=>'saved:'+m.id===d.id);return manual?{...d,group:'Manual measurements',label:'Manual · '+shelfMm(manual.distance)+' mm'}:d;}),[plan,visibleIndices,allMeasurements,manualMeasures,includeRoom,exploded,viewScope]);
 const eligibleIds=useMemo(()=>new Set(dimensionOptions.map(d=>d.id)),[dimensionOptions]);
 const selectedDimensions=useMemo(()=>dimensionIds.filter(id=>eligibleIds.has(id)),[dimensionIds,eligibleIds]);
 const dimensionGroups=useMemo(()=>Array.from(new Set(dimensionOptions.map(d=>d.group))),[dimensionOptions]);
 const activeDimensionGroup=dimensionGroup==='__selected__'||dimensionGroups.includes(dimensionGroup)?dimensionGroup:'Visible assembly';
 const shownDimensions=dimensionOptions.filter(d=>activeDimensionGroup==='__selected__'?selectedDimensions.includes(d.id):d.group===activeDimensionGroup);
 const matches=(index:number)=>{const unit=units[index];return (reportObjectName(unit,index)+' '+sectionName(unit)).toLowerCase().includes(objectQuery.trim().toLowerCase());};
 const toggleDimension=(id:string)=>setDimensionIds(current=>current.includes(id)?current.filter(v=>v!==id):current.filter(v=>eligibleIds.has(v)).length<20?[...current.filter(v=>eligibleIds.has(v)),id]:current);
 const switchInspector=(tab:'visibility'|'dimensions'|'groups')=>{setInspector(tab);setObjectQuery('');setInspectorOpen(true);};

 const viewLabel=scopes.find(scope=>scope.value===viewScope)?.label??'Full project';
 const reportLabel=scopes.find(scope=>scope.value===reportScope)?.label??'Full project';
 const caption=viewLabel+' · '+(exploded?'Exploded 3D':'Assembled 3D')+' · '+angles.find(a=>a.value===angle)?.label+(showDoors?'':' · Fronts hidden')+(visibleIndices.length<scopeIndices.length?' · '+visibleIndices.length+' of '+scopeIndices.length+' components':'')+(selectedDimensions.length?' · '+selectedDimensions.length+' dimensions':'');
 const imageKey=JSON.stringify([viewScope,angle,exploded,includeRoom,showDoors,visibleIndices,selectedDimensions,orbit,manualMeasures,pending?.anchor,dragging]);
 const captureOptions:ReportCaptureOptions={indices:visibleIndices,angle,exploded,includeRoom:includeRoom&&!exploded&&viewScope===ALL_SECTIONS,dimensionIds:selectedDimensions,orbit,manualMeasurements:manualMeasures,pendingAnchor:pending?.anchor,previewSize:dragging};
 useEffect(()=>{setPending(null);setMeasureNotice('');},[viewScope,exploded,showDoors,includeRoom,hidden]);
 useEffect(()=>{if(exploded)setManualMode(false);},[exploded]);
 useEffect(()=>{
  if(dragging)return;
  let stopped=false;let attempt=0;let timer:ReturnType<typeof setTimeout>;
  setError('');
  if(!visibleIndices.length){setPreview(null);setError('Show at least one unit or panel to create an image.');return;}
  const render=()=>{
   if(stopped)return;
   try{
    const target=previewCanvas.current;
    const image=target?captureRef.current?.({...captureOptions,target}):null;
    if(image){setPreview({...image,caption,key:imageKey});return;}
    if(++attempt<25){timer=setTimeout(render,160);return;}
    setError('The 3D view is not available. Return to the workspace, finish any placement and try again.');
   }catch(e){setError(e instanceof Error?e.message:'Could not render the 3D preview.');}
  };
  timer=setTimeout(render,20);
  return ()=>{stopped=true;clearTimeout(timer);};
 },[captureRef,imageKey,caption,refresh]);
 function zoomBy(factor:number){setOrbit(v=>({...v,zoom:Math.min(3,Math.max(.45,v.zoom*factor))}));}
 function beginPointer(event:PointerEvent<HTMLDivElement>){
  if(event.button>2||pointer.current)return;
  event.preventDefault();
  pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,dragged:false,pan:panMode||event.shiftKey||event.button!==0};
  event.currentTarget.setPointerCapture(event.pointerId);
 }
 function movePointer(event:PointerEvent<HTMLDivElement>){
  const p=pointer.current;if(!p||p.id!==event.pointerId)return;
  if(!p.dragged&&Math.hypot(event.clientX-p.x,event.clientY-p.y)<5)return;
  p.dragged=true;setDragging(true);
  const dx=event.clientX-p.lastX,dy=event.clientY-p.lastY;p.lastX=event.clientX;p.lastY=event.clientY;
  const current=orbitRef.current,r=event.currentTarget.getBoundingClientRect();
  const w=Math.min(r.width,r.height*1.5),h=w/1.5;
  const next=p.pan?{...current,panX:(current.panX??0)-dx/Math.max(1,w)/current.zoom,panY:(current.panY??0)+dy/Math.max(1,h)/current.zoom}:{...current,yaw:current.yaw-dx*.006,pitch:Math.max(-2.8,Math.min(2.8,current.pitch-dy*.006))};
  orbitRef.current=next;setOrbit(next);
  // A low-resolution render is throttled during the gesture; a full-resolution
  // image is regenerated when the pointer is released.
  if(Date.now()-lastOrbitRender.current>=32){
   lastOrbitRender.current=Date.now();
   try{const target=previewCanvas.current;if(target)captureRef.current?.({...captureOptions,orbit:next,previewSize:true,target});}catch{/* final capture restores the preview */}
  }
 }
 function finishPointer(event:PointerEvent<HTMLDivElement>){
  const p=pointer.current;if(!p||p.id!==event.pointerId)return;
  pointer.current=null;setDragging(false);
  if(p.pan||p.dragged||event.type!=='pointerup'||!manualMode||exploded||!preview||preview.key!==imageKey)return;
  const r=event.currentTarget.getBoundingClientRect();
  const point=reportImagePoint(event.clientX-r.left,event.clientY-r.top,r.width,r.height,preview.width,preview.height);
  if(!point){setMeasureNotice('Choose a point on the drawing.');return;}
  if(!pending&&selectedDimensions.length>=20){setMeasureNotice('Clear a dimension before adding another (20 maximum).');return;}
  try{
   const hit=captureRef.current?.({...captureOptions,pick:{...point,mode:snapMode},previewSize:false,target:previewCanvas.current??undefined})?.picked;
   if(!hit){setMeasureNotice('No visible surface at that point. Try another point or change snapping mode.');return;}
   if(!pending){setPending(hit);setMeasureNotice('First point selected. Pick the second point.');return;}
   const distance=Math.hypot(...hit.point.map((v,i)=>v-pending.point[i]));
   if(distance<.001){setMeasureNotice('Choose a different second point.');return;}
   const id='report-'+Date.now().toString(36)+'-'+(++manualCounter.current);
   const item={id,from:pending.anchor,to:hit.anchor,distance};
   setManualMeasures(current=>[...current,item]);setDimensionIds(current=>[...current.filter(v=>eligibleIds.has(v)),'saved:'+id]);
   setPending(null);setMeasureNotice(shelfMm(distance)+' mm · measurement added');setDimensionGroup('__selected__');
  }catch(e){setMeasureNotice(e instanceof Error?e.message:'Could not measure this point.');}
 }
 function addImage(){
  try{const image=captureRef.current?.({...captureOptions,previewSize:false});if(!image?.data)throw new Error('Could not capture print image.');setImages(current=>[...current,{...image,caption,key:imageKey}]);setQueueOpen(true);}catch(e){setError(e instanceof Error?e.message:'Could not capture image.');}
 }
 function removeReportMeasure(id:string){setManualMeasures(current=>current.filter(m=>'saved:'+m.id!==id));setDimensionIds(current=>current.filter(v=>v!==id));}
 function assign(value:string){
  if(!selected.length)return;
  onAssign(selected,value);
  setPreview(null);setHidden([]);setDimensionIds([]);setOrbit(defaultReportOrbit);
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
 return <div className={'dj-report-composer dj-report-technical'+(!inspectorOpen?' dj-report-inspector-closed':'')}>
  <div className="dj-report-toolbar">
   <div className="dj-report-tool-fields">
    <button type="button" className="dj-report-inspector-toggle" aria-pressed={inspectorOpen} onClick={()=>setInspectorOpen(v=>!v)}>{inspectorOpen?'Hide tools':'Show tools'}</button>
    <label>View<select value={viewScope} disabled={busy} onChange={event=>{setViewScope(event.target.value);setHidden([]);setDimensionIds([]);setDimensionGroup('Visible assembly');}}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
    <label>Angle<select value={angle} onChange={event=>{setAngle(event.target.value as ReportAngle);setOrbit(defaultReportOrbit);}}>{angles.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}</select></label>
    <label>Assembly<select value={exploded?'exploded':'assembled'} onChange={event=>setExploded(event.target.value==='exploded')}><option value="assembled">Assembled</option><option value="exploded">Exploded</option></select></label>
    <label className="dj-report-inline-check"><input type="checkbox" checked={showDoors} onChange={event=>onShowDoors(event.target.checked)}/> Fronts</label>
    <label className="dj-report-inline-check"><input type="checkbox" checked={includeRoom} disabled={exploded||viewScope!==ALL_SECTIONS} onChange={event=>setIncludeRoom(event.target.checked)}/> Room</label>
   </div>
   <div className="dj-report-toolbar-actions"><button type="button" aria-pressed={manualMode} disabled={exploded} onClick={()=>{setManualMode(v=>!v);setPending(null);setMeasureNotice('');switchInspector('dimensions');}}>{manualMode?'Measuring':'Measure points'}</button><button type="button" aria-pressed={panMode} onClick={()=>setPanMode(v=>!v)} title="Drag to move drawing">Pan</button><button type="button" onClick={()=>zoomBy(.8)} aria-label="Zoom out">−</button><button type="button" onClick={()=>zoomBy(1.25)} aria-label="Zoom in">+</button><button type="button" onClick={()=>{setOrbit(defaultReportOrbit);setRefresh(i=>i+1);}} title="Fit drawing" aria-label="Fit drawing">↻</button><button className="dj-reference-primary" type="button" disabled={!preview||preview.key!==imageKey||busy||dragging||Boolean(pending)||images.length>=30||images.some(i=>i.key===preview.key)} onClick={addImage}>+ Add image</button></div>
  </div>
  {inspectorOpen&&<aside className="dj-report-inspector">
   <div className="dj-report-tabs" role="group" aria-label="Drawing tools">
    <button type="button" aria-pressed={inspector==='dimensions'} onClick={()=>switchInspector('dimensions')}>Dimensions {selectedDimensions.length?('('+selectedDimensions.length+')'):''}</button>
    <button type="button" aria-pressed={inspector==='visibility'} onClick={()=>switchInspector('visibility')}>Objects</button>
    <button type="button" aria-pressed={inspector==='groups'} onClick={()=>switchInspector('groups')}>Groups</button>
   </div>
   {inspector==='dimensions'?<>
    <div className="dj-report-inspector-head">{manualMode&&<div className="dj-report-manual-options"><label>Snap<select value={snapMode} onChange={e=>setSnapMode(e.target.value as MeasureMode)}><option value="smart">Corners, edges, faces</option><option value="corners">Corners only</option><option value="free">Free point</option></select></label><small>{pending?'Select second point':'Click two points on geometry. Drag to orbit.'}</small>{pending&&<button type="button" onClick={()=>{setPending(null);setMeasureNotice('');}}>Cancel first point</button>}</div>}<label>Measure<select value={activeDimensionGroup} onChange={e=>setDimensionGroup(e.target.value)}>{dimensionGroups.map(group=><option key={group} value={group}>{group}</option>)}<option value="__selected__">Selected measurements ({selectedDimensions.length})</option></select></label>
     <div className="dj-report-compact-actions"><button type="button" onClick={()=>setDimensionIds(['overall:width','overall:height','overall:depth'])}>Overall W/H/D</button><button type="button" onClick={()=>setDimensionIds([])}>Clear</button></div>
    </div>
    <div className="dj-report-inspector-list">{shownDimensions.length?shownDimensions.map(d=><div key={d.id} className="dj-report-measure-choice"><label className="dj-report-dimension-row"><input type="checkbox" checked={selectedDimensions.includes(d.id)} disabled={!selectedDimensions.includes(d.id)&&selectedDimensions.length>=20} onChange={()=>toggleDimension(d.id)}/><span>{d.label}</span></label>{manualMeasures.some(m=>'saved:'+m.id===d.id)&&<button type="button" title="Remove manual measurement" aria-label="Remove manual measurement" onClick={()=>removeReportMeasure(d.id)}>×</button>}</div>):<small>No measurements selected.</small>}</div>
    <small className="dj-report-inspector-note">{exploded?'Exploded views show the actual assembled measurements.':selectedDimensions.length+' / 20 selected · mm'}</small>
   </>:<>
    <div className="dj-report-inspector-head">
     <input type="search" aria-label="Find component" placeholder="Find component…" value={objectQuery} onChange={e=>setObjectQuery(e.target.value)}/>
     <div className="dj-report-compact-actions">{inspector==='visibility'?<><button type="button" onClick={()=>setHidden([])}>Show all</button><button type="button" onClick={()=>setHidden(scopeIndices)}>Hide all</button><small>{visibleIndices.length}/{scopeIndices.length}</small></>:<><button type="button" onClick={()=>setSelected(units.map((_,i)=>i))}>Select all</button><button type="button" onClick={()=>setSelected([])}>Clear</button><small>{selected.length} selected</small></>}</div>
    </div>
    <div className="dj-report-inspector-list">{(inspector==='visibility'?scopeIndices:units.map((_,i)=>i)).filter(matches).map(index=>{const unit=units[index];return <div key={index} className="dj-report-compact-object"><label><input type="checkbox" checked={inspector==='visibility'?!hidden.includes(index):selected.includes(index)} onChange={event=>{if(inspector==='visibility')setHidden(current=>event.target.checked?current.filter(i=>i!==index):Array.from(new Set([...current,index])));else setSelected(current=>event.target.checked?Array.from(new Set([...current,index])):current.filter(i=>i!==index));}}/><span><strong>{reportObjectName(unit,index)}</strong><small>{inspector==='visibility'?sectionName(unit)||'Unassigned':[unit.width,unit.height,unit.depth].map(v=>shelfMm(Number(v))).join(' × ')+' mm · '+(sectionName(unit)||'Unassigned')}</small></span></label>{inspector==='visibility'&&<button type="button" onClick={()=>setHidden(scopeIndices.filter(i=>i!==index))} title="Show only this component">Only</button>}</div>;})}</div>
    {inspector==='groups'?<div className="dj-report-inspector-head"><label>Section name<input maxLength={70} value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Shelving unit" list="report-sections"/><datalist id="report-sections">{scopes.filter(s=>s.value.startsWith('section:')).map(s=><option key={s.value} value={s.label}/>)}</datalist></label><div className="dj-report-compact-actions"><button type="button" className="dj-reference-primary" disabled={!selected.length||!name.trim()||busy} onClick={()=>assign(name)}>Assign section</button><button type="button" disabled={!selected.length||busy} onClick={()=>assign('')}>Ungroup</button></div><small>Save the drawing to retain section names.</small></div>:<small className="dj-report-inspector-note">Visual only. Hidden components remain in the material breakdown.</small>}
   </>}
  </aside>}
  <section className="dj-report-stage" aria-label="Drawing preview">
   <div className="dj-report-stage-info"><strong>{viewLabel}</strong><span>{angles.find(a=>a.value===angle)?.label} · {exploded?'Exploded':'Assembled'} · {visibleIndices.length} objects</span></div>
   <div className={'dj-report-image dj-report-interactive'+(manualMode?' is-measuring':'')+(panMode?' is-panning':'')+(dragging?' is-orbiting':'')} onPointerDown={beginPointer} onPointerMove={movePointer} onPointerUp={finishPointer} onPointerCancel={finishPointer} onLostPointerCapture={finishPointer} onContextMenu={e=>e.preventDefault()} onWheel={e=>zoomBy(Math.exp(-e.deltaY*.0015))}><canvas ref={previewCanvas} aria-label={caption} style={{visibility:preview?'visible':'hidden'}}/>{!preview&&<p role="status">{error||'Rendering 3D preview…'}</p>}</div>
   <div className="dj-report-stage-status"><span>{panMode?'Drag to pan · scroll to zoom':manualMode?'Click two points · drag to orbit · right-drag to pan':'Drag to orbit · right/Shift-drag to pan · scroll to zoom'}</span>{measureNotice&&<span role="status">{measureNotice}</span>}{Boolean(preview?.missingDimensions?.length)&&<span role="status">{preview!.missingDimensions!.length} measurement(s) unavailable in this view</span>}</div>
  </section>
  <div className="dj-report-filmstrip">
   <div className="dj-report-filmstrip-header"><button type="button" aria-expanded={queueOpen} onClick={()=>setQueueOpen(v=>!v)}>{queueOpen?'▾':'▸'} Print queue ({images.length})</button>{!images.length&&<small>Add views to include them in the PDF.</small>}</div>
   {queueOpen&&images.length>0&&<ol className="dj-report-shot-list">{images.map((image,index)=><li key={image.key??image.caption}><div className="dj-report-shot-image"><img src={image.data} alt={image.caption}/><span>{index+1}</span></div><small title={image.caption}>{image.caption}</small><div className="dj-report-queue-actions"><button type="button" aria-label="Move image earlier" disabled={index===0||busy} onClick={()=>setImages(current=>{const next=[...current];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}>←</button><button type="button" aria-label="Move image later" disabled={index===images.length-1||busy} onClick={()=>setImages(current=>{const next=[...current];[next[index+1],next[index]]=[next[index],next[index+1]];return next;})}>→</button><button type="button" aria-label={'Remove '+image.caption} onClick={()=>setImages(current=>current.filter((_,i)=>i!==index))}>×</button></div></li>)}</ol>}
  </div>
  <div className="dj-report-footer">
   <label>Material &amp; fixings<select value={reportScope} disabled={busy} onChange={event=>changeReport(event.target.value)}>{scopes.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
   {error&&<p role="alert" className="dj-reference-error">{error}</p>}
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={busy||!images.length} onClick={()=>void output(false)}>{busy?'Preparing PDF…':'Download PDF'}</button><button type="button" disabled={busy||!images.length} onClick={()=>void output(true)}>Print PDF</button><button type="button" onClick={onClose}>Done</button></div>
  </div>
 </div>;
}



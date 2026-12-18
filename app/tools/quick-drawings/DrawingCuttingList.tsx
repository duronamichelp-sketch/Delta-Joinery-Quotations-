'use client';
import {useMemo,useRef,useState} from 'react';
import SheetDrawing from '../cutting-list/SheetDrawing';
import PieceNameField from './PieceNameField';
import {canTurnPlacement,fmt,partEdges,partEdgeLabels,positionFromCorner,startCorners,turnPlacement,type Placement,type Position,type StartCorner} from '../../../lib/cuttingList';
import {panelLabels,stickerEdging,workshopLabelLayout,validateLabelLayout,type LabelLayout,type WorkshopSticker} from '../../../lib/panelLabels';
import {drawingCutResult,drawingCutSignature,type DrawingCutBatch,type DrawingCutPreferences,type DrawingCutResult,type DrawingCutSetup} from '../../../lib/drawingCuttingList';
import {printDrawingCutReport} from '../../../lib/drawingCutPrint';

const stockSizes=[['2440','1220'],['2500','1250'],['2800','2070'],['3050','1220'],['3050','1525']];
const mm=(value:string|number)=>String(Number(value));
export default function DrawingCuttingList({project,batches,setup,onChange,onRename,onPrintStickers}:{project:string;batches:DrawingCutBatch[];setup:DrawingCutSetup;onChange:(setup:DrawingCutSetup)=>void;onRename:(unitIndex:number,panelKey:string,name:string)=>void;onPrintStickers:(labels:WorkshopSticker[],layout:LabelLayout)=>Promise<void>}){
 const [batchIndex,setBatchIndex]=useState(0),[sheetIndex,setSheetIndex]=useState(0),[selectedId,setSelectedId]=useState(''),[notice,setNotice]=useState(''),[query,setQuery]=useState('');
 const [printing,setPrinting]=useState(false);
 const [customSheet,setCustomSheet]=useState(false),[labelLayout,setLabelLayout]=useState<LabelLayout>(workshopLabelLayout),[showLabelLayout,setShowLabelLayout]=useState(false);
 const cache=useRef(new Map<string,DrawingCutResult>());
 const results=useMemo(()=>batches.map(batch=>{const result=drawingCutResult(batch,project,setup[batch.id],cache.current.get(batch.id));cache.current.set(batch.id,result);return result;}),[batches,project,setup]);
 const result=results[batchIndex]??results[0];
 if(!result)return <p>No physical panels to cut.</p>;
 const {batch,settings,preferences,automatic,bounds,sheets}=result;
 const sheet=sheets[Math.min(sheetIndex,Math.max(0,sheets.length-1))],selected=sheet?.find(p=>p.id===selectedId);
 const selectedPart=batch.parts.find(p=>p.id===selectedId||p.id+':0'===selectedId);
 const totalSheets=results.reduce((n,r)=>n+r.sheets.length,0),totalParts=batches.reduce((n,b)=>n+b.parts.length,0),totalUnplaced=results.reduce((n,r)=>n+r.automatic.missing.length,0);
 const stockKey=settings.length+'x'+settings.width,knownStock=stockSizes.some(([l,w])=>l+'x'+w===stockKey);
 const corner=settings.startCorner??'top-left';
 const visibleParts=batch.parts.filter(p=>!query.trim()||(p.assemblyRef+' '+p.name).toLowerCase().includes(query.toLowerCase().trim()));
 function chooseBatch(index:number){setBatchIndex(index);setSheetIndex(0);setSelectedId('');setCustomSheet(false);setQuery('');setNotice('');}
 function updatePreferences(patch:Partial<DrawingCutPreferences>){
  const next={...preferences,...patch},signature=drawingCutSignature(batch,next);
  onChange({...setup,[batch.id]:{preferences:next,signature,positions:signature===result.signature?result.positions:{}}});
  if(signature!==result.signature){setSheetIndex(0);setSelectedId('');}setNotice('');
 }
 function recordPlacement(piece:Placement,at:Position){
  const base=automatic.sheets[piece.sheet]?.find(p=>p.id===piece.id);if(!base)return;
  const point=positionFromCorner({...piece,...at},bounds,corner);
  const quarterTurns=(piece.quarterTurns-base.quarterTurns+4)%4;
  onChange({...setup,[batch.id]:{preferences,signature:result.signature,positions:{...result.positions,[piece.id]:{...point,quarterTurns}}}});
  setNotice('');
 }
 function selectPart(id:string){
  const index=sheets.findIndex(s=>s.some(p=>p.id===id+':0'));
  if(index<0){setSelectedId(id);setNotice('This panel could not be placed on the current sheet stock.');return;}
  setSelectedId(id+':0');setSheetIndex(index);setNotice('');
 }
 function turn(){
  if(!selected||!sheet)return;
  const rotated=turnPlacement(selected,sheet,bounds);
  if(rotated)recordPlacement(rotated,rotated);else setNotice('Not enough clear space to rotate this panel. Move it first.');
 }
 async function labels(all:boolean){
  if(printing)return;setPrinting(true);
  try{
   const chosen=all?results:[result];
   if(chosen.some(r=>r.automatic.missing.length))throw new Error('Resolve unplaced panels before printing stickers.');
   await onPrintStickers(chosen.flatMap(r=>panelLabels(r.settings,r.sheets)),labelLayout);setNotice('Sticker print preview opened.');
  }catch(e){setNotice(e instanceof Error?e.message:'Could not open stickers.');}finally{setPrinting(false);}
 }
 function report(){
  try{printDrawingCutReport(project,results);setNotice('Cutting plan print preview opened.');}catch(e){setNotice(e instanceof Error?e.message:'Could not open the cutting plan.');}
 }
 const numberField=(title:string,key:'length'|'width'|'kerf'|'trim')=><label>{title}<input type="number" step=".05" min={key==='width'||key==='length'?1:0} value={preferences[key]} onChange={event=>updatePreferences({[key]:event.target.value})}/></label>;
 return <div className="dj-drawing-cutting">
  <div className="dj-drawing-cut-top">
   <div className="dj-drawing-cut-summary"><div><small>Project</small><strong>{project}</strong></div><div><small>Panels</small><strong>{totalParts}</strong></div><div><small>Sheets</small><strong>{totalSheets}</strong></div><div><small>Materials</small><strong>{batches.length}</strong></div>{totalUnplaced>0&&<div className="dj-drawing-cut-alert"><small>Unplaced</small><strong>{totalUnplaced}</strong></div>}</div>
   <div className="dj-drawing-cut-actions"><button type="button" onClick={()=>setShowLabelLayout(v=>!v)} aria-expanded={showLabelLayout}>Sticker layout</button><button type="button" disabled={printing||totalUnplaced>0||!validateLabelLayout(labelLayout)} onClick={()=>labels(true)}>Print all stickers</button><button type="button" className="dj-reference-primary" onClick={report}>Print / Save PDF</button></div>
  </div>
  {showLabelLayout&&<div className="dj-drawing-cut-calibration">
   {([['columns','Columns'],['rows','Rows'],['width','Width (mm)'],['height','Height (mm)'],['left','Left margin'],['top','Top margin'],['gapX','X gap'],['gapY','Y gap'],['start','First position']] as const).map(([key,title])=><label key={key}>{title}<input type="number" step={['columns','rows','start'].includes(key)?1:.05} value={Number.isFinite(labelLayout[key])?labelLayout[key]:''} onChange={e=>setLabelLayout(l=>({...l,[key]:e.target.value===''?NaN:Number(e.target.value)}))}/></label>)}
   {!validateLabelLayout(labelLayout)&&<small role="alert">Sticker positions must fit A4.</small>}
  </div>}
  <div className="dj-drawing-cut-controls">
   <label className="dj-drawing-cut-material">Material<select value={batchIndex} onChange={e=>chooseBatch(Number(e.target.value))}>{results.map((r,i)=><option value={i} key={r.batch.id}>{r.batch.title} — {r.sheets.length} sheet{r.sheets.length===1?'':'s'}</option>)}</select></label>
   <label>Sheet size<select value={customSheet||!knownStock?'custom':stockKey} onChange={e=>{const value=e.target.value;setCustomSheet(value==='custom');if(value!=='custom'){const [length,width]=value.split('x');updatePreferences({length,width});}}}>{stockSizes.map(([l,w])=><option value={l+'x'+w} key={l+'x'+w}>{l} × {w} mm</option>)}<option value="custom">Custom</option></select></label>
   {(customSheet||!knownStock)&&<>{numberField('Length (mm)','length')}{numberField('Width (mm)','width')}</>}
   {numberField('Kerf (mm)','kerf')}{numberField('Trim (mm)','trim')}
   <label>Start corner<select value={corner} onChange={e=>updatePreferences({startCorner:e.target.value as StartCorner})}>{Object.entries(startCorners).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
   <label>Sheet grain<button type="button" role="switch" aria-checked={settings.grainEnabled!==false} onClick={()=>updatePreferences({grainEnabled:settings.grainEnabled===false})}>{settings.grainEnabled===false?'Off':'On →'}</button></label>
  </div>
  <div className="dj-drawing-cut-main">
   <section className="dj-drawing-cut-schedule">
    <div className="dj-drawing-cut-section-head"><div><strong>Panel schedule</strong><small>{batch.parts.length} physical panels · {sheets.length} sheets</small></div><input aria-label="Search panels" placeholder="Search reference or panel" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="dj-drawing-cut-table-scroll"><table><thead><tr><th>Ref</th><th>Panel / edging</th><th>Length</th><th>Width</th></tr></thead><tbody>
     {visibleParts.map(part=>{const sides=stickerEdging(partEdges.filter(e=>part.edgingSides?.includes(e)),part.edgingSizes);return <tr key={part.id} className={selectedPart?.id===part.id?'is-selected':''}><td><button type="button" aria-label={'Locate '+part.assemblyRef+' '+part.name} onClick={()=>selectPart(part.id)}>{part.assemblyRef}</button></td><td><button type="button" className="dj-drawing-cut-name" onClick={()=>selectPart(part.id)}>{part.name}</button><small>{partEdges.filter(e=>sides[e]).map(e=>partEdgeLabels[e]+': '+sides[e]).join(' · ')||'No edging'}{part.grain?' · Grain '+(part.grainAxis==='width'?'width':'length'):''}</small></td><td>{mm(part.length)}</td><td>{mm(part.width)}</td></tr>;})}
     {!visibleParts.length&&<tr><td colSpan={4}>No matching panels.</td></tr>}
    </tbody></table></div>
    <div className="dj-drawing-cut-foot"><small>Dimensions in mm · taken from the drawing. Edit panels and edging in Dissect.</small><button type="button" disabled={printing||!sheets.length||automatic.missing.length>0||!validateLabelLayout(labelLayout)} onClick={()=>labels(false)}>Print batch stickers</button></div>
   </section>
   <section className="dj-drawing-cut-stage">
    <div className="dj-drawing-cut-section-head"><div><strong>Sheet layout</strong><small>{batch.title} · {result.waste.toFixed(1)}% estimated waste</small></div><div className="dj-drawing-cut-actions">
     <select aria-label="Sheet to preview" disabled={!sheets.length} value={Math.min(sheetIndex,Math.max(0,sheets.length-1))} onChange={e=>{setSheetIndex(Number(e.target.value));setSelectedId('');setNotice('');}}>{sheets.length?sheets.map((_,i)=><option value={i} key={i}>Sheet {i+1} / {sheets.length}</option>):<option value={0}>No sheets</option>}</select>
     <button type="button" disabled={!selected||!canTurnPlacement(selected)} onClick={turn}>Rotate 90°</button><button type="button" disabled={!Object.keys(result.positions).length} onClick={()=>{onChange({...setup,[batch.id]:{preferences,signature:result.signature,positions:{}}});setSelectedId('');setNotice('Automatic layout restored.');}}>Reset layout</button>
    </div></div>
    {automatic.usableL>0&&automatic.usableW>0?<div className="dj-drawing-cut-board"><SheetDrawing key={batch.id+':'+sheetIndex} sheet={sheet??[]} settings={settings} label="Drawing cutting sheet" onMove={sheet?(piece,position)=>recordPlacement(piece,position):undefined} selectedPanel={selectedId} onSelect={id=>{setSelectedId(id);setNotice('');}} compactLabels/></div>:<div className="dj-drawing-cut-board dj-drawing-cut-empty">Enter valid sheet dimensions, kerf and trim.</div>}
    <div className="dj-drawing-cut-stage-status">{selectedPart?<><strong>{selectedPart.assemblyRef} · {selectedPart.name}</strong><PieceNameField key={selectedPart.id+':'+selectedPart.name} name={selectedPart.name} onRename={name=>onRename(selectedPart.unitIndex,selectedPart.panelKey,name)}/><small>{mm(selectedPart.length)} × {mm(selectedPart.width)} mm {selected?.grain?' · Grain locked':''}</small></>:<small>Click a reference to locate it; drag panels to adjust the layout. Purple marks indicate edging.</small>}</div>
    {automatic.missing.length>0&&<div className="dj-drawing-cut-alert" role="alert"><strong>Unplaced panels</strong>{automatic.missing.map((issue,i)=><small key={i}>{issue}</small>)}</div>}
   </section>
  </div>
  <div className="dj-drawing-cut-footer"><small>Sheet settings and manual layouts stay with the drawing. Save the drawing to retain them in your account.</small>{notice&&<span role="status">{notice}</span>}</div>
 </div>;
}

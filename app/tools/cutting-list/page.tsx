'use client';
import {useStaffTranslation} from '../../staffLanguage';
import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {isTeamRoute, teamHref} from '../../../lib/workspaceRoutes';
import DesktopSidebar from '../../DesktopSidebar';
import EdgeBandSizePicker from '../EdgeBandSizePicker';
import { useDeltaAccount } from '../../CloudSync';
import { cuttingHandoffKey, type CuttingHandoff } from '../../../lib/joineryDrawings';
import { canTurnPlacement, edgesOnSheet, edgingDescription, edgingSizesOnSheet, fmt, optimize, partEdges, partEdgeLabels as edgeLabels, positionFromCorner, restorePositions, snapPosition, startCorners, ticks, turnPlacement, type EdgeBandSize, type Part, type PartEdge, type Placement, type PlacementEdit, type Position, type Settings, type StartCorner } from '../../../lib/cuttingList';
import {printPanelLabels,validateLabelLayout,workshopLabelLayout,type LabelLayout} from '../../../lib/panelLabels';
import SheetDrawing from './SheetDrawing';
import './cutting-list.css';

const initial:Settings={project:'New Project',material:'18mm MFC',length:'2440',width:'1220',kerf:'3.20',trim:'5'};
const sheetSizes = [
 {length:'2440',width:'1220'},
 {length:'2500',width:'1250'},
 {length:'2800',width:'2070'},
 {length:'3050',width:'1220'},
 {length:'3050',width:'1525'},
];
const sheetSizeKey=(size:{length:string;width:string})=>Number(size.length)+'x'+Number(size.width);
const grainOption=(part:Part)=>part.grain?(part.grainAxis==='width'?'width':'length'):'none';

type MovePanel=(piece:Placement,position:Position)=>void;
export default function CuttingList(){
 const tr=useStaffTranslation();

 const team=isTeamRoute(usePathname());
 const email=useDeltaAccount()?.email;
 const [settings,setSettings]=useState<Settings>(initial);
 const [customSheet,setCustomSheet]=useState(false);
 const [parts,setParts]=useState<Part[]>([]);
 const [positions,setPositions]=useState<Record<string,PlacementEdit>>({});
 const [selectedPanelId,setSelectedPanelId]=useState<string|null>(null);
 const [layoutNotice,setLayoutNotice]=useState('');
 const [selected,setSelected]=useState(0);
 const [saved,setSaved]=useState<string[]>([]);
 const [notice,setNotice]=useState('');
 const [showLabels,setShowLabels]=useState(false);
 const [labelLayout,setLabelLayout]=useState<LabelLayout>(workshopLabelLayout);
 const [importedBatches,setImportedBatches]=useState<{material:string;parts:Part[]}[]>([]);
 const [batchIndex,setBatchIndex]=useState(0);
 useEffect(()=>{const refresh=()=>{try{const all=JSON.parse(localStorage.getItem('dj_cutting_projects')||'{}');setSaved(Object.keys(all));}catch{setSaved([])}};refresh();const onSync=(e:Event)=>{if((e as CustomEvent).detail==='dj_cutting_projects')refresh()};window.addEventListener('dj-cloud-received',onSync);return()=>window.removeEventListener('dj-cloud-received',onSync)},[]);
 useEffect(()=>{
  if(!email)return;
  try{
   const pending=sessionStorage.getItem(cuttingHandoffKey);
   if(!pending)return;
   sessionStorage.removeItem(cuttingHandoffKey);
   const importList=JSON.parse(pending) as CuttingHandoff & {source?:string;batches?:{material:string;parts:Part[]}[]};
   if(importList.accountEmail!==email||!Array.isArray(importList.parts)||typeof importList.project!=='string'||typeof importList.material!=='string')return;
   const batches=importList.batches??[];
   const grainEnabled=importList.parts.some(part=>part.grain)||batches.some(batch=>batch.parts.some(part=>part.grain));
   setSettings({...initial,project:importList.project,material:importList.material,grainEnabled});
   setParts(importList.parts);
   setImportedBatches(batches);
   setBatchIndex(0);
   setNotice('Panels imported from '+(importList.source??'Joinery Drawings')+'. Review material, grain and sizes before cutting.');
  }catch{setNotice('Unable to import the drawing.');}
 },[email]);
 const grainEnabled=settings.grainEnabled!==false;
 const automatic=useMemo(()=>optimize(settings,parts),[settings,parts]);
 const batchResults=useMemo(()=>importedBatches.map((batch,i)=>({material:batch.material,result:optimize(settings,i===batchIndex?parts:batch.parts)})),[importedBatches,batchIndex,settings,parts]);
 const corner=settings.startCorner??'top-left';
 const bounds=useMemo(()=>({usableL:automatic.usableL,usableW:automatic.usableW,kerf:ticks(settings.kerf)}),[automatic,settings.kerf]);
 const sheets=useMemo(()=>automatic.sheets.map(sheet=>restorePositions(sheet,positions,bounds)
  .map(piece=>({...piece,...positionFromCorner(piece,bounds,corner)}))),[automatic,positions,bounds,corner]);
 const recordPlacement=(piece:Placement)=>{
  const base=automatic.sheets[piece.sheet]?.find(item=>item.id===piece.id);
  if(!base)return;
  const point=positionFromCorner(piece,bounds,corner);
  const quarterTurns=(piece.quarterTurns-base.quarterTurns+4)%4;
  setPositions(previous=>({...previous,[piece.id]:{...point,quarterTurns}}));
 };
 const movePanel:MovePanel=(piece,position)=>recordPlacement({...piece,...position});
 const selectPanel=(id:string)=>{
  setSelectedPanelId(id);
  setLayoutNotice('');
 };
 const updateParts=(update:(items:Part[])=>Part[])=>{
  setPositions({});
  setParts(update);
 };
 const changeSetting=(key:Exclude<keyof Settings,'grainEnabled'|'startCorner'>,value:string)=>{
  if(key!=='project'&&key!=='material')setPositions({});
  setSettings(previous=>({...previous,[key]:value}));
 };
 const changePart=(id:string,key:'name'|'length'|'width'|'qty'|'rotate',value:string|boolean)=>(key==='name'?setParts:updateParts)(ps=>ps.map(p=>p.id===id?{...p,[key]:value}:p));
 const changeEdging=(id:string,edge:PartEdge,checked:boolean)=>setParts(items=>items.map(part=>{
  if(part.id!==id)return part;
  const edgingSides=partEdges.filter(side=>side===edge?checked:part.edgingSides?.includes(side));
  const edgingSizes={...part.edgingSizes};
  if(!checked)delete edgingSizes[edge];
  return {...part,edging:edgingSides.length>0,edgingSides,edgingSizes};
 }));
 const changeBandSize=(id:string,edge:PartEdge,size?:EdgeBandSize)=>setParts(items=>items.map(part=>{
  if(part.id!==id)return part;
  const edgingSizes={...part.edgingSizes};
  if(size)edgingSizes[edge]=size;
  else delete edgingSizes[edge];
  return {...part,edgingSizes};
 }));
 const changeGrain=(id:string,option:string)=>updateParts(items=>items.map(part=>part.id===id?{
  ...part,
  grain:option!=='none',
  grainAxis:option==='width'?'width':undefined,
 }:part));
 const matchingSheet=sheetSizes.find(size=>sheetSizeKey(size)===sheetSizeKey(settings));
 const selectedSheetSize=!customSheet&&matchingSheet?sheetSizeKey(matchingSheet):'custom';
 const selectSheet=(value:string)=>{
  const size=sheetSizes.find(item=>sheetSizeKey(item)===value);
  setCustomSheet(!size);
  if(size){
   setPositions({});
   setSettings(current=>({...current,...size}));
  }
 };
 const save=()=>{const n=settings.project.trim();if(!n){setNotice('Enter a project name');return}try{const all=JSON.parse(localStorage.getItem('dj_cutting_projects')||'{}');all[n]={settings,parts,positions};localStorage.setItem('dj_cutting_projects',JSON.stringify(all));setSaved(Object.keys(all));setNotice('Saved — syncing with your cloud account')}catch{setNotice('Unable to save project')}};
 const load=(name:string)=>{try{const all=JSON.parse(localStorage.getItem('dj_cutting_projects')||'{}');const obj=all[name];if(obj?.settings&&Array.isArray(obj.parts)){setImportedBatches([]);setBatchIndex(0);setSettings(obj.settings);setCustomSheet(false);setParts(obj.parts);setPositions(obj.positions&&typeof obj.positions==='object'?obj.positions:{});setSelected(0);setSelectedPanelId(null);setLayoutNotice('');setNotice('Loaded '+name)}}catch{setNotice('Unable to load project')}};
 const count=parts.reduce((a,p)=>a+(Number(p.qty)||0),0);
 const actual=sheets.flat().reduce((a,p)=>a+p.w*p.h,0);
 const sheetArea=ticks(settings.length)*ticks(settings.width);
 const waste=sheets.length*sheetArea?100*(1-actual/(sheets.length*sheetArea)):0;
 const selectedSheetIndex=Math.min(selected,Math.max(0,sheets.length-1));
 const selectedSheet=sheets[selectedSheetIndex];
 const selectedPanel=selectedSheet?.find(piece=>piece.id===selectedPanelId);
 const canTurn=selectedPanel&&canTurnPlacement(selectedPanel);
 const turnPanel=()=>{
  if(!selectedPanel||!selectedSheet||!canTurn)return;
  const turned=turnPlacement(selectedPanel,selectedSheet,bounds);
  if(!turned){
   setLayoutNotice('There isn’t enough room to turn this piece here. Move it to a clear space first.');
   return;
  }
  recordPlacement(turned);
  setLayoutNotice('');
 };
 const field=(title:string,key:Exclude<keyof Settings,'grainEnabled'|'startCorner'>)=>{
  const numeric=key!=='project'&&key!=='material';
  return <label className="dj-cut-field">
   {tr(title)}
   <input type={numeric?'number':'text'} step={numeric?'0.05':undefined} min={numeric?'0':undefined} value={settings[key]} onChange={event=>changeSetting(key,event.target.value)}/>
  </label>;
 };
 return <main className="rev-shell dj-full-desktop dj-functional dj-cutting-page dj-unified-page">
  <DesktopSidebar active="tools"/>
  <div className="rev-phone rev-inner dj-unified-content">
   <header className="dj-page-header dj-cut-heading">
    <div><h1>{tr("Cutting List")}</h1></div>
    <div className="dj-cut-actions">
     <button className="dj-cut-button dj-cut-primary" type="button" onClick={save}>{tr("Save project")}</button>
     <button className="dj-cut-button" type="button" onClick={()=>window.print()}>{tr("Print / Save PDF")}</button>
     <button className="dj-cut-button" type="button" onClick={()=>setShowLabels(v=>!v)}>{tr("Print labels")}</button>
     <Link className="dj-cut-button" href={team?teamHref('/tools/measurements'):'/tools/measurements'}>{tr("Measurements")}</Link>
    </div>
   </header>
   {showLabels&&<section className="dj-cut-panel" aria-label={tr("Label layout")}>
    <h2>{tr("A4 panel labels")}</h2>
    <p>{tr("Workshop sticker template: panel reference, name, cutting dimensions, material, project and assigned edging. Confirm alignment on plain paper before using adhesive labels. Print at actual size, 100%, with headers and footers disabled.")}</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(125px,1fr))',gap:8}}>
    {([['columns','Columns'],['rows','Rows'],['width','Label width'],['height','Label height'],['left','Left margin'],['top','Top margin'],['gapX','Horizontal gap'],['gapY','Vertical gap'],['start','First label position']] as const).map(([key,label])=><label key={key} className="dj-cut-field">{tr(label)}<input type="number" step={key==='columns'||key==='rows'||key==='start'?1:.05} value={Number.isFinite(labelLayout[key])?labelLayout[key]:''} onChange={e=>{const n=e.target.value===''?NaN:Number(e.target.value);setLabelLayout(l=>({...l,[key]:n}));}}/></label>)}
    </div>
    <p>{sheets.flat().length} {tr("placed panels in the current material batch")}</p>
    {!validateLabelLayout(labelLayout)&&<p role="alert">{tr("The label layout must fit an A4 sheet.")}</p>}
    {automatic.missing.length>0&&<p role="alert">{tr("Some panels could not be placed. Resolve these before printing labels.")}</p>}
    <button type="button" className="dj-cut-button" disabled={!validateLabelLayout(labelLayout)||!sheets.flat().length||automatic.missing.length>0} onClick={()=>{try{printPanelLabels(settings,sheets,labelLayout);}catch(error){setNotice(error instanceof Error?error.message:'Unable to print labels');}}}>{tr("Preview / Print labels")}</button>
    <button type="button" className="dj-cut-button" onClick={()=>setShowLabels(false)}>{tr("Close")}</button>
   </section>}
   {importedBatches.length>0&&<section className="dj-cut-panel"><h2>{tr("Drawing sheet requirements")}</h2><p>{batchResults.reduce((sum,b)=>sum+b.result.sheets.length,0)} sheets total using current sheet dimensions{batchResults.some(b=>b.result.missing.length)?' — some panels cannot be placed; check each group.':''}</p><p>Board types are not specified by Quick Draw. Review material and grain before ordering. Each thickness is packed separately.</p><div className="dj-cut-actions">{batchResults.map((batch,i)=><button key={i} type="button" className="dj-cut-button" aria-pressed={i===batchIndex} onClick={()=>{if(i===batchIndex)return;setImportedBatches(previous=>previous.map((b,j)=>j===batchIndex?{...b,parts,material:settings.material}:b));setBatchIndex(i);setSettings(s=>({...s,material:importedBatches[i].material}));setParts(importedBatches[i].parts);setPositions({});setSelected(0);setSelectedPanelId(null);}}>{batch.material}: {batch.result.sheets.length} sheets{batch.result.missing.length?' (check sizes)':''}</button>)}</div></section>}
   <section className="dj-cut-panel dj-cut-settings" aria-label="Sheet settings">
    {field('Project name','project')}{field('Material','material')}
    <label className="dj-cut-field">Sheet size
     <select value={selectedSheetSize} onChange={event=>selectSheet(event.target.value)}>
      {sheetSizes.map(size=><option key={sheetSizeKey(size)} value={sheetSizeKey(size)}>{size.length} × {size.width} mm</option>)}
      <option value="custom">{tr("Custom size")}</option>
     </select>
    </label>
    {selectedSheetSize==='custom'&&<>{field('Sheet length (mm)','length')}{field('Sheet width (mm)','width')}</>}
    {field('Blade kerf (mm)','kerf')}{field('Trim per edge (mm)','trim')}
   </section>
   <div className="dj-cut-workspace">
    <section className="dj-cut-panel">
     <div className="dj-cut-section-header">
      <h2>{tr("Cutting list items")}</h2>
      <button className="dj-cut-button" type="button" onClick={()=>updateParts(items=>[...items,{id:crypto.randomUUID(),name:'',length:'500',width:'300',qty:'1',grain:false,rotate:true}])}>{tr("Add piece")}</button>
     </div>
     <p className="dj-cut-help">{tr(grainEnabled?'Sheet grain runs left to right. Choose which side of each piece follows the grain.':'Grain is off. Pieces can rotate when Allow rotation is selected.')}</p>
     <datalist id="dj-panel-names">{["Top panel","Bottom panel","Left panel","Right panel","Side panel","Back panel","Fixed shelf","Adjustable shelf","Door","Drawer front","Drawer side","Drawer back","Drawer bottom","Divider","Plinth","Filler","End panel","Worktop","Rail"].map(name=><option key={name} value={name}/>)}</datalist>
      <div className="dj-cut-table-wrap">
      <table className="dj-cut-parts">
       <thead><tr>{['Part name','Length (mm)','Width (mm)','Qty','Part grain','Rotate','Edging'].map(heading=><th key={heading} scope="col">{tr(heading)}</th>)}<th scope="col" aria-label="Actions"/></tr></thead>
       <tbody>{parts.map(part=>{
        const grainLocked=grainEnabled&&part.grain;
        const name=part.name||'part';
        const edges=partEdges.filter(edge=>part.edgingSides?.includes(edge));
        return <tr key={part.id}>
         {([
          ['name','Part name'],['length','Length (mm)'],['width','Width (mm)'],['qty','Quantity'],
         ] as const).map(([key,title])=><td key={key}>
          <span className="dj-cut-field-label">{title}</span>
          <input aria-label={title} value={part[key]} placeholder={key==='name'?'Select or type panel name':undefined} list={key==='name'?'dj-panel-names':undefined} data-cut-cell={key} type={key==='name'?'text':'number'} step={key==='qty'?'1':'0.05'} onFocus={event=>event.currentTarget.select()} onKeyDown={event=>{
            if(event.altKey||event.ctrlKey||event.metaKey)return;
            const keys=['name','length','width','qty'];
            const row=event.currentTarget.closest('tr');
            if(!row)return;
            const col=keys.indexOf(key);
            let target:HTMLInputElement|null=null;
            if(event.key==='ArrowUp'||event.key==='ArrowDown'){
             if(key==='name')return;
             const next=event.key==='ArrowUp'?row.previousElementSibling:row.nextElementSibling;
             target=next?.querySelector<HTMLInputElement>('[data-cut-cell="'+key+'"]')??null;
            }else if(event.key==='ArrowLeft'||event.key==='ArrowRight'||event.key==='Enter'){
             if(key==='name'&&event.key!=='Enter')return;
             const next=col+(event.key==='ArrowLeft'?-1:1);
             target=row.querySelector<HTMLInputElement>('[data-cut-cell="'+keys[next]+'"]');
             if(event.key==='Enter'&&col===3)target=row.nextElementSibling?.querySelector<HTMLInputElement>('[data-cut-cell="name"]')??null;
            }else return;
            if(target){event.preventDefault();target.focus();}
           }} onChange={event=>changePart(part.id,key,event.target.value)}/>
          {key==='name'&&part.assemblyRef&&<small style={{display:'block',fontWeight:600,marginTop:3}}>Assembly {part.assemblyRef}</small>}
         </td>)}
         <td className="dj-cut-grain-field">
          <span className="dj-cut-field-label">{tr("Part grain")}</span>
          <select aria-label={'Grain for '+name} value={grainEnabled?grainOption(part):'none'} disabled={!grainEnabled} onChange={event=>changeGrain(part.id,event.target.value)}>
           <option value="none">{tr("No grain")}</option>
           <option value="length">{tr("Along length")}</option>
           <option value="width">{tr("Along width")}</option>
          </select>
         </td>
         <td><label className="dj-cut-part-check">
          <input aria-label={'Allow rotation for '+name} type="checkbox" checked={!grainLocked&&part.rotate} disabled={grainLocked} onChange={event=>changePart(part.id,'rotate',event.target.checked)}/>
          <span className="dj-cut-field-label">{tr("Allow rotation")}</span>
         </label></td>
         <td className="dj-cut-edging-field">
          <span className="dj-cut-field-label">{tr("Edging")}</span>
          <details className="dj-cut-edging">
           <summary aria-label={'Edging for '+name+(edges.length?', '+edges.length+' selected':'')}>{edges.length?edges.length+(edges.length===1?' edge':' edges'):part.edging?'Assign edges':'Choose edges'}</summary>
           <div className="dj-cut-edge-options" role="group" aria-label={'Edges for '+name}>
            {partEdges.map(edge=><div key={edge}>
             <label className="dj-cut-part-check">
              <input type="checkbox" checked={edges.includes(edge)} onChange={event=>changeEdging(part.id,edge,event.target.checked)}/>
              {edgeLabels[edge]} <span>({edge==='top'||edge==='bottom'?'length':'width'})</span>
             </label>
             {edges.includes(edge)&&<EdgeBandSizePicker label={edgeLabels[edge]+' edging size'} emptyLabel="Size not specified"
              size={part.edgingSizes?.[edge]} onChange={size=>changeBandSize(part.id,edge,size)}/>}
            </div>)}
           </div>
          </details>
         </td>
         <td><button className="dj-cut-button dj-cut-remove" type="button" onClick={()=>updateParts(items=>items.filter(item=>item.id!==part.id))} aria-label={'Remove '+name}>{tr("Remove")}</button></td>
        </tr>;
       })}</tbody>
      </table>
     </div>
     <dl className="dj-cut-metrics">
      {([['Sheets required',sheets.length],['Pieces requested',count],['Estimated waste',waste.toFixed(1)+'%']] as const).map(([label,value])=><div key={label}><dt>{tr(label)}</dt><dd>{value}</dd></div>)}
     </dl>
     {automatic.missing.length>0&&<div className="dj-cut-warning"><strong>Pieces that could not be placed</strong><ul>{automatic.missing.map((issue,index)=><li key={index}>{issue}</li>)}</ul></div>}
     <p className="dj-cut-help">{tr("Check the kerf, trim and cutting order before cutting.")}</p>
    </section>
    <section className="dj-cut-panel">
     <div className="dj-cut-section-header">
      <h2>{tr("Sheet layout")}</h2>
      <div className="dj-cut-actions">
       <button className="dj-cut-button dj-cut-grain-toggle" type="button" role="switch" aria-label={tr("Sheet grain")} aria-checked={grainEnabled} onClick={()=>{setPositions({});setSettings(previous=>({...previous,grainEnabled:!grainEnabled}));}}>
        Sheet grain <span>{tr(grainEnabled?'On':'Off')}</span>
       </button>
       {selectedSheet&&<select className="dj-cut-sheet-select" aria-label="Sheet to preview" value={selectedSheetIndex} onChange={event=>setSelected(Number(event.target.value))}>
        {sheets.map((_,index)=><option value={index} key={index}>Sheet {index+1} of {sheets.length}</option>)}
       </select>}
      </div>
     </div>
     <div className="dj-cut-layout-controls">
      <label className="dj-cut-field">Cutting start corner
       <select value={corner} onChange={event=>{
        const startCorner=event.target.value as StartCorner;
        setSettings(previous=>({...previous,startCorner}));
       }}>
        {Object.entries(startCorners).map(([value,name])=><option key={value} value={value}>{tr(name)}</option>)}
       </select>
      </label>
      <button className="dj-cut-button" type="button" disabled={!canTurn} onClick={turnPanel}>{tr("Turn 90°")}</button>
     </div>
     {selectedPanel&&<p className="dj-cut-help">{tr("Selected piece")} <strong>{selectedPanel.name}</strong>{selectedPanel.grain?' · Grain locked':''}</p>}
     {layoutNotice&&<p className="dj-cut-help" role="status">{layoutNotice}</p>}
     {automatic.usableL>0&&<SheetDrawing key={selectedSheetIndex} sheet={selectedSheet??[]} settings={settings} label={selectedSheet?'Cutting plan for selected sheet':'Blank sheet'} onMove={selectedSheet?movePanel:undefined} selectedPanel={selectedPanel?.id} onSelect={selectedSheet?selectPanel:undefined}/>}
     {selectedSheet&&<p className="dj-cut-help">Select a piece to turn it, or drag it to move it. Red means it won’t fit there.</p>}
     {selectedSheet?.some(piece=>piece.edgingSides.length>0)&&<p className="dj-cut-help">Purple lines mark the edges to band.</p>}
     {!selectedSheet&&parts.length>0&&<p className="dj-cut-help">No pieces fit on the sheet yet.</p>}
     {selectedSheet&&<>
      <h3>{tr("Sheet breakdown")}</h3>
      <p className="dj-cut-help">Dimensions along × across the sheet</p>
      <ul className="dj-cut-breakdown">{selectedSheet.map((part,index)=><li key={index}><span>{part.name}</span><strong>{fmt(part.w)} × {fmt(part.h)} mm</strong></li>)}</ul>
     </>}
    </section>
   </div>
   <section className="dj-cut-panel dj-cut-saved">
    <h2>{tr("Saved cutting lists")}</h2>
    <div className="dj-cut-actions">
     {saved.map(name=><button className="dj-cut-button" key={name} type="button" onClick={()=>load(name)}>{name}</button>)}
     {saved.length===0&&<p className="dj-cut-help">{tr("No saved projects yet.")}</p>}
    </div>
    {notice&&<p className="dj-cut-help" role="status">{notice}</p>}
   </section>
 <div className="dj-cut-print">
 <div className="dj-print-head"><div><strong>DELTA JOINERY</strong><small>{tr("BESPOKE INTERIORS · WORKSHOP CUTTING PLAN")}</small></div><div>{tr("Project:")} <b>{settings.project}</b></div></div>
 <h1>{tr("Cutting List")}</h1>
 <div className="dj-print-metrics"><span>{tr("Material")} <b>{settings.material}</b></span><span>{tr("Sheet")} <b>{settings.length} × {settings.width} mm</b></span><span>{tr("Start corner")} <b>{tr(startCorners[corner])}</b></span><span>{tr("Sheet grain")} <b>{tr(grainEnabled?'On':'Off')}</b></span><span>{tr("Blade kerf")} <b>{settings.kerf} mm</b></span><span>{tr("Trim per edge")} <b>{settings.trim} mm</b></span><span>{tr("Sheets")} <b>{sheets.length}</b></span><span>{tr("Pieces")} <b>{count}</b></span></div>
 <h2>{tr("Parts schedule")}</h2>
 <table className="dj-print-table"><thead><tr><th>{tr("Part")}</th><th>{tr("Length (mm)")}</th><th>{tr("Width (mm)")}</th><th>{tr("Qty")}</th><th>{tr("Part grain")}</th><th>{tr("Edging")}</th></tr></thead><tbody>{parts.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.length}</td><td>{p.width}</td><td>{p.qty}</td><td>{tr(grainEnabled&&p.grain?(p.grainAxis==='width'?'Along width':'Along length'):'No grain')}</td><td>{edgingDescription(partEdges.filter(edge=>p.edgingSides?.includes(edge)),p.edgingSizes)||(p.edging?'Edges not specified':'None')}</td></tr>)}</tbody></table>
 {automatic.missing.length>0&&<p style={{color:'#963d25'}}>Unplaced pieces: {automatic.missing.join('; ')}</p>}
 <div className="dj-print-note">{tr("Measurements calculated in 0.05 mm increments. Confirm the sheet size, kerf and cutting order before cutting. Check grain direction when grain is enabled.")}</div>
 {sheets.map((sheet,index)=><section className={index===0&&parts.length<=6&&sheet.length<=8?"dj-print-sheet dj-first-sheet":"dj-print-sheet"} key={index}><div className="dj-print-sheet-header"><b>Sheet {index+1} of {sheets.length}</b><span>{settings.length} × {settings.width} mm · {settings.material}</span></div>
 <SheetDrawing sheet={sheet} settings={settings} label={'Sheet '+(index+1)+' cutting layout'}/>
 {sheet.some(piece=>piece.edgingSides.length>0)&&<p>Purple lines mark the edges to band.</p>}
 <table className="dj-print-table"><thead><tr><th>{tr("Piece")}</th><th>{tr("Along sheet")}</th><th>{tr("Across sheet")}</th></tr></thead><tbody>{sheet.map((p,i)=><tr key={i}><td>{p.name}</td><td>{fmt(p.w)} mm</td><td>{fmt(p.h)} mm</td></tr>)}</tbody></table>
 </section>)}
 </div>
 </div></main>
}

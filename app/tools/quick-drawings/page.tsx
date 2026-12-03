'use client';

import {useEffect,useState} from 'react';
import DesktopSidebar from '../../DesktopSidebar';
import {useDeltaAccount} from '../../CloudSync';
import {read} from '../../../lib/data';
import {drawingsKey, type JoineryDrawing} from '../../../lib/joineryDrawings';
import {fromTemplate,templates,unitDimensions,unitView,type ReferenceDesign,type UnitType,type View} from '../../../lib/quickDrawings';
import './quick-drawings.css';

type SavedDrawing = JoineryDrawing & {reference?:ReferenceDesign};
const views = { front:'Front', side:'Side', isometric:'Isometric' } as const;

function Preview({size,view,showDoors}:{size:NonNullable<ReturnType<typeof unitDimensions>>;view:View;showDoors:boolean}) {
 const image=unitView(size,view,showDoors);
 const gutter=Math.max(image.width,image.height)*0.13;
 const font=gutter*0.26;
 return <svg className="dj-reference-svg" role="img" aria-label={views[view]+' drawing with dimensions'}
  viewBox={`${-gutter} ${-gutter*0.5} ${image.width+2*gutter} ${image.height+gutter*1.6}`}>
  {image.faces.map((face,index)=><polygon key={index} points={face.points.map(point=>point.join(',')).join(' ')}
   fill={face.fill} stroke="#28474f" strokeWidth="1.35" strokeDasharray={face.dashed?'4 3':undefined} vectorEffect="non-scaling-stroke"/>)}
  <g stroke="#3b626a" fill="none" strokeWidth="1.15" vectorEffect="non-scaling-stroke">
   <path d={`M0 ${image.height+gutter*.35}H${image.width} M0 ${image.height+gutter*.22}v${gutter*.26} M${image.width} ${image.height+gutter*.22}v${gutter*.26}`}/>
   {view!=='isometric'&&<path d={`M${-gutter*.47} 0V${size.height} M${-gutter*.6} 0h${gutter*.26} M${-gutter*.6} ${size.height}h${gutter*.26}`}/>}
  </g>
  <g fill="#203d46" textAnchor="middle" fontSize={font} fontWeight="650">
   <text x={image.width/2} y={image.height+gutter*.72}>{view==='isometric'? `${size.width} × ${size.height} × ${size.depth} mm` : `${view==='side'?size.depth:size.width} mm`}</text>
   {view!=='isometric'&&<text transform={`translate(${-gutter*.67} ${size.height/2}) rotate(-90)`}>{size.height} mm</text>}
  </g>
 </svg>;
}

export default function QuickDrawings(){
 const account=useDeltaAccount();
 const [design,setDesign]=useState(()=>fromTemplate('cabinet'));
 const [saved,setSaved]=useState<Record<string,SavedDrawing>>({});
 const [view,setView]=useState<View>('isometric');
 const [showDoors,setShowDoors]=useState(true);
 const [busy,setBusy]=useState(false);
 const [dirty,setDirty]=useState(false);
 const [notice,setNotice]=useState('');
 const size=unitDimensions(design);
 useEffect(()=>{
  const refresh=()=>setSaved(read<Record<string,SavedDrawing>>(drawingsKey,{}));
  const synced=(event:Event)=>{if((event as CustomEvent).detail===drawingsKey)refresh();};
  refresh();
  window.addEventListener('dj-cloud-received',synced);
  return ()=>window.removeEventListener('dj-cloud-received',synced);
 },[]);
 function change(key:keyof ReferenceDesign,value:string){
  setDesign(current=>({...current,[key]:value}));
  setDirty(true);
 }
 function open(next:ReferenceDesign){
  if(dirty&&!window.confirm('Discard the unsaved changes to this drawing?'))return;
  setDesign(next);
  setNotice('');
  setDirty(false);
 }
 async function save(){
  if(!account||!size||busy)return;
  if(!design.name.trim()){setNotice('Enter a drawing name before saving.');return;}
  const next={...design,id:design.id||crypto.randomUUID(),name:design.name.trim()};
  const record={id:next.id,name:next.name,panels:[],hardware:[],reference:next};
  setBusy(true);
  try{
   await account.saveTool(drawingsKey,{...read<Record<string,SavedDrawing>>(drawingsKey,{}),[next.id]:record});
   setDesign(next);
   setDirty(false);
   setNotice('Drawing saved.');
  }catch{setNotice('Could not save this drawing. Please try again.');}
  finally{setBusy(false);}
 }
 async function download(){
  if(!size||busy)return;
  setBusy(true);
  try{
   const {exportQuickDrawing}=await import('../../../lib/quickDrawingPdf');
   await exportQuickDrawing(design,size,showDoors);
  }catch{setNotice('Could not download the PDF. Please try again.');}
  finally{setBusy(false);}
 }
 return <main className="dj-desktop dj-unified-page dj-reference">
  <DesktopSidebar active="tools"/>
  <div className="dj-unified-content dj-reference-content">
   <header className="dj-page-header dj-reference-header">
    <h1>Quick Drawings</h1>
    <div className="dj-reference-actions">
     <button type="button" disabled={busy} onClick={()=>open(fromTemplate(design.type))}>New drawing</button>
     <button type="button" className="dj-reference-primary" disabled={busy||!size||!account} onClick={save}>Save drawing</button>
     <button type="button" disabled={busy||!size} onClick={download}>Download PDF</button>
    </div>
   </header>
   <div className="dj-reference-grid">
    <fieldset className="dj-reference-card dj-reference-controls" disabled={busy}>
     <label>Unit type<select value={design.type} onChange={event=>{
      const preset=fromTemplate(event.target.value as UnitType);
      setDesign(current=>({...preset,id:current.id,name:current.name,notes:current.notes}));
      setDirty(true);
     }}>{Object.entries(templates).map(([type,preset])=><option key={type} value={type}>{preset.label}</option>)}</select></label>
     <label>Drawing name<input value={design.name} placeholder="Job or client name" maxLength={100} onChange={event=>change('name',event.target.value)}/></label>
     <div className="dj-reference-dimensions">
      {(['width','height','depth','thickness','shelves'] as const).map(key=><label key={key}>
       {{width:'Width (mm)',height:'Height (mm)',depth:'Depth (mm)',thickness:'Panel thickness (mm)',shelves:'Shelves'}[key]}
       <input type="number" min={key==='shelves'?0:1} max={key==='shelves'?20:10000}
        step={key==='shelves'?1:'any'} value={design[key]} onChange={event=>change(key,event.target.value)}/>
      </label>)}
      <label>Doors<select value={design.doors} onChange={event=>change('doors',event.target.value)}>
       <option value="0">None</option><option value="1">Single</option><option value="2">Double</option>
      </select></label>
     </div>
     <label>Job notes<textarea value={design.notes} maxLength={360} rows={3} onChange={event=>change('notes',event.target.value)}/></label>
     <label>Saved drawings<select value={saved[design.id]?.reference?design.id:''} onChange={event=>{
      const next=saved[event.target.value]?.reference;
      if(next)open(next);
     }}><option value="">Open a saved drawing</option>
      {Object.values(saved).filter(item=>item.reference).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
     </select></label>
     {notice&&<p role="status">{notice}</p>}
    </fieldset>
    <section className="dj-reference-card">
     <div className="dj-reference-viewbar">
      <div className="dj-reference-actions" aria-label="Drawing view">
       {Object.entries(views).map(([key,title])=><button type="button" key={key} aria-pressed={key===view} onClick={()=>setView(key as View)}>{title}</button>)}
      </div>
      {Number(design.doors)>0&&<label className="dj-reference-check"><input type="checkbox" checked={showDoors} onChange={event=>setShowDoors(event.target.checked)}/> Show doors</label>}
     </div>
     {size?<Preview size={size} view={view} showDoors={showDoors}/>:<p className="dj-reference-error" role="status">Enter valid sizes and leave room for the panel thickness and shelves.</p>}
    </section>
   </div>
  </div>
 </main>;
}

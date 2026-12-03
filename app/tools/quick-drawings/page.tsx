'use client';

import {useEffect,useRef,useState,type PointerEvent} from 'react';
import DesktopSidebar from '../../DesktopSidebar';
import {useDeltaAccount} from '../../CloudSync';
import {read} from '../../../lib/data';
import {drawingsKey, type JoineryDrawing} from '../../../lib/joineryDrawings';
import {fromTemplate,layoutTools,makePiece,pieceFits,templates,unitDimensions,unitView,type DrawingPoint,type LayoutPiece,type PieceType,type ReferenceDesign,type UnitDimensions,type UnitType,type View} from '../../../lib/quickDrawings';
import './quick-drawings.css';

type SavedDrawing = JoineryDrawing & {reference?:ReferenceDesign};
const manualDrawingEnabled = false;
const views = { front:'Front', side:'Side', isometric:'Isometric' } as const;

function Preview({size,view,showDoors,pieces,tool,selected,onAdd}:{
 size:UnitDimensions;view:View;showDoors:boolean;pieces:LayoutPiece[];tool:PieceType|null;
 selected:string;onAdd:(piece:LayoutPiece)=>void;
}){
 const image=unitView(size,view,showDoors,pieces);
 const gesture=useRef<{origin:DrawingPoint;pointer:number;clientX:number;clientY:number}|null>(null);
 const [anchor,setAnchor]=useState<DrawingPoint|null>(null);
 const [draft,setDraft]=useState<Omit<LayoutPiece,'id'>|null>(null);
 const [feedback,setFeedback]=useState('');
 const drawing=view==='front'&&tool!==null;
 const selectedPiece=view==='front'?pieces.find(piece=>piece.id===selected):undefined;
 function point(event:PointerEvent<SVGSVGElement>){
  const matrix=event.currentTarget.getScreenCTM();
  if(!matrix)return null;
  const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  return {x,y};
 }
 function cancelPoint(){
  gesture.current=null;
  setAnchor(null);
  setDraft(null);
  setFeedback('');
 }
 function start(event:PointerEvent<SVGSVGElement>){
  if(view!=='front'||!tool||event.button!==0||gesture.current)return;
  const origin=point(event);
  if(!origin||origin.x<0||origin.y<0||origin.x>size.width||origin.y>size.height){
   setFeedback(anchor?'Pick the end point inside the unit.':'Start inside the unit outlined on the front view.');
   return;
  }
  event.preventDefault();
  event.currentTarget.focus({preventScroll:true});
  event.currentTarget.setPointerCapture(event.pointerId);
  gesture.current={origin,pointer:event.pointerId,clientX:event.clientX,clientY:event.clientY};
  setFeedback('');
 }
 function update(event:PointerEvent<SVGSVGElement>){
  const active=gesture.current;
  const origin=anchor??active?.origin;
  if((active&&active.pointer!==event.pointerId)||!origin||!tool)return;
  const end=point(event);
  if(end)setDraft(makePiece(tool,origin,end,size));
 }
 function finish(event:PointerEvent<SVGSVGElement>){
  const active=gesture.current;
  if(!active||active.pointer!==event.pointerId)return;
  gesture.current=null;
  if(event.type!=='pointerup'||!tool){setDraft(null);return;}
  const dragged=Math.hypot(event.clientX-active.clientX,event.clientY-active.clientY)>=4;
  if(!anchor&&!dragged){setAnchor(active.origin);setDraft(null);return;}
  const end=point(event);
  const item=end&&makePiece(tool,anchor??active.origin,end,size);
  if(!item){
   setFeedback('Move the end point farther away to give the piece a size.');
   setAnchor(anchor??active.origin);
   setDraft(null);
   return;
  }
  cancelPoint();
  onAdd({...item,id:crypto.randomUUID()});
 }
 const gutter=Math.max(image.width,image.height)*0.13;
 const font=gutter*0.26;
 return <>
  {drawing&&<div className="dj-reference-draw-status">
   <p role="status">{feedback||(anchor?'Choose the end point inside the unit.':`Draw a ${layoutTools[tool].toLowerCase()} by dragging inside the unit, or click or tap a start and end point.`)}</p>
   {anchor&&<button type="button" onClick={cancelPoint}>Cancel point</button>}
  </div>}
  <svg className={drawing?'dj-reference-svg dj-reference-drawing':'dj-reference-svg'} role="img"
  tabIndex={drawing?0:undefined} onKeyDown={event=>{if(event.key==='Escape')cancelPoint();}}
  onPointerDown={start} onPointerMove={update}
  onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} aria-label={views[view]+' drawing with dimensions'}
  viewBox={`${-gutter} ${-gutter*0.5} ${image.width+2*gutter} ${image.height+gutter*1.6}`}>
  {image.faces.map((face,index)=><polygon key={index} points={face.points.map(point=>point.join(',')).join(' ')}
   fill={face.fill} stroke="#28474f" strokeWidth="1.35" strokeDasharray={face.dashed?'4 3':undefined} vectorEffect="non-scaling-stroke"/>)}
  {[selectedPiece,draft].map((piece,index)=>piece&&<rect key={index} x={piece.x} y={piece.y} width={piece.width} height={piece.height}
   fill={index?'#9bd8e4':'none'} fillOpacity=".55" stroke={pieceFits(piece,size)?'#176d8b':'#9e302a'}
   strokeWidth="2" strokeDasharray={index?'5 3':undefined} vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
  {anchor&&<circle cx={anchor.x} cy={anchor.y} r={font*.33} fill="#176d8b" stroke="#f8fbfa" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
  <g stroke="#3b626a" fill="none" strokeWidth="1.15" vectorEffect="non-scaling-stroke">
   <path d={`M0 ${image.height+gutter*.35}H${image.width} M0 ${image.height+gutter*.22}v${gutter*.26} M${image.width} ${image.height+gutter*.22}v${gutter*.26}`}/>
   {view!=='isometric'&&<path d={`M${-gutter*.47} 0V${size.height} M${-gutter*.6} 0h${gutter*.26} M${-gutter*.6} ${size.height}h${gutter*.26}`}/>}
  </g>
  <g fill="#203d46" textAnchor="middle" fontSize={font} fontWeight="650">
   <text x={image.width/2} y={image.height+gutter*.72}>{view==='isometric'? `${size.width} × ${size.height} × ${size.depth} mm` : `${view==='side'?size.depth:size.width} mm`}</text>
   {view!=='isometric'&&<text transform={`translate(${-gutter*.67} ${size.height/2}) rotate(-90)`}>{size.height} mm</text>}
  </g>
 </svg>
 </>;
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
 const [tool,setTool]=useState<PieceType|null>(null);
 const [selected,setSelected]=useState('');
 const size=unitDimensions(design);
 const pieces=design.custom?(design.pieces??[]):[];
 const selectedPiece=pieces.find(piece=>piece.id===selected);
 const invalidPiece=Boolean(size&&pieces.some(piece=>!pieceFits(piece,size)));
 const hasDoors=design.custom?pieces.some(piece=>piece.type==='door'):Number(design.doors)>0;
 function setPieces(items:LayoutPiece[]){
  setDesign(current=>({...current,pieces:items}));
  setDirty(true);
 }
 useEffect(()=>{
  const refresh=()=>setSaved(read<Record<string,SavedDrawing>>(drawingsKey,{}));
  const synced=(event:Event)=>{if((event as CustomEvent).detail===drawingsKey)refresh();};
  refresh();
  window.addEventListener('dj-cloud-received',synced);
  return ()=>window.removeEventListener('dj-cloud-received',synced);
 },[]);
 function change(key:Exclude<keyof ReferenceDesign,'custom'|'pieces'>,value:string){
  setDesign(current=>({...current,[key]:value}));
  setDirty(true);
 }
 function changeLayout(custom:boolean){
  if(custom===Boolean(design.custom)){
   if(custom)setView('front');
   return;
  }
  setDesign(current=>({...current,custom}));
  setTool(custom?'shelf':null);
  setShowDoors(!custom);
  setSelected('');
  setView(custom?'front':'isometric');
  setDirty(true);
 }
 function open(next:ReferenceDesign){
  if(dirty&&!window.confirm('Discard the unsaved changes to this drawing?'))return;
  setDesign(next);
  setTool(next.custom?'shelf':null);
  setShowDoors(!next.custom);
  setSelected('');
  setView(next.custom?'front':'isometric');
  setNotice('');
  setDirty(false);
 }
 async function save(){
  if(!account||!size||invalidPiece||busy)return;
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
  if(!size||invalidPiece||busy)return;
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
     <button type="button" className="dj-reference-primary" disabled={busy||!size||invalidPiece||!account} onClick={save}>Save drawing</button>
     <button type="button" disabled={busy||!size||invalidPiece} onClick={download}>Download PDF</button>
    </div>
   </header>
   <div className="dj-reference-grid">
    <fieldset className="dj-reference-card dj-reference-controls" disabled={busy}>
     <label>Unit type<select value={design.type} onChange={event=>{
      const preset=fromTemplate(event.target.value as UnitType);
      setDesign(current=>({...preset,id:current.id,name:current.name,notes:current.notes,custom:current.custom,pieces:current.pieces}));
      setDirty(true);
     }}>{Object.entries(templates).map(([type,preset])=><option key={type} value={type}>{preset.label}</option>)}</select></label>
     {manualDrawingEnabled&&<label>Layout<select value={design.custom?'custom':'preset'} onChange={event=>changeLayout(event.target.value==='custom')}>
      <option value="preset">Preset layout</option><option value="custom">Draw your own</option>
     </select></label>}
     <label>Drawing name<input value={design.name} placeholder="Job or client name" maxLength={100} onChange={event=>change('name',event.target.value)}/></label>
     <div className="dj-reference-dimensions">
      {(['width','height','depth','thickness','shelves'] as const).filter(key=>!design.custom||key!=='shelves').map(key=><label key={key}>
       {{width:'Width (mm)',height:'Height (mm)',depth:'Depth (mm)',thickness:'Panel thickness (mm)',shelves:'Shelves'}[key]}
       <input type="number" min={key==='shelves'?0:1} max={key==='shelves'?20:10000}
        step={key==='shelves'?1:'any'} value={design[key]} onChange={event=>change(key,event.target.value)}/>
      </label>)}
      {!design.custom&&<label>Doors<select value={design.doors} onChange={event=>change('doors',event.target.value)}>
       <option value="0">None</option><option value="1">Single</option><option value="2">Double</option>
      </select></label>}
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
       {manualDrawingEnabled&&(!design.custom||view!=='front')&&<button type="button" className="dj-reference-primary" disabled={busy}
        onClick={()=>changeLayout(true)}>{design.custom?'Return to drawing':'Draw your own'}</button>}
       {Object.entries(views).map(([key,title])=><button type="button" key={key} aria-pressed={key===view} onClick={()=>setView(key as View)}>{title}</button>)}
      </div>
      {hasDoors&&<label className="dj-reference-check"><input type="checkbox" checked={showDoors} onChange={event=>setShowDoors(event.target.checked)}/> Show doors</label>}
     </div>
     {manualDrawingEnabled&&design.custom&&<div className="dj-reference-custom">
      <div className="dj-reference-actions" aria-label="Drawing tools">
       {Object.entries(layoutTools).map(([key,title])=><button type="button" key={key} disabled={!size||busy}
        aria-pressed={key===tool&&view==='front'} onClick={()=>{
         setTool(key as PieceType);
         setView('front');
         setShowDoors(key==='door');
        }}>{title}</button>)}
      </div>
     </div>}
     {size?<Preview key={`${view}:${tool}:${size.width}:${size.height}:${size.thickness}`} size={size} view={view} showDoors={showDoors} pieces={pieces} tool={manualDrawingEnabled&&!busy?tool:null}
      selected={selected} onAdd={piece=>{setPieces([...pieces,piece]);setSelected(piece.id);}}/>
      :<p className="dj-reference-error" role="status">Enter valid sizes and leave room for the panel thickness and shelves.</p>}
     {invalidPiece&&<p role="status">A component is outside the unit. Adjust its position or size before saving or downloading.</p>}
     {manualDrawingEnabled&&design.custom&&pieces.length>0&&<fieldset className="dj-reference-pieces" disabled={busy}>
      <label>Edit component<select value={selected} onChange={event=>{setSelected(event.target.value);setView('front');}}>
       <option value="">Select a component</option>
       {pieces.map((piece,index)=><option value={piece.id} key={piece.id}>{index+1}. {layoutTools[piece.type]}</option>)}
      </select></label>
      {selectedPiece&&<>
       <div className="dj-reference-dimensions" key={selectedPiece.id}>
        {(['x','y','width','height'] as const).map(key=><label key={key}>
         {{x:'From left (mm)',y:'From top (mm)',width:'Component width (mm)',height:'Component height (mm)'}[key]}
         <input type="number" step=".05" min={0} defaultValue={selectedPiece[key]} key={selectedPiece[key]} onBlur={event=>{
          const value=Number(event.target.value);
          if(!event.target.value||!Number.isFinite(value)||value<0){
           event.target.value=String(selectedPiece[key]);return;
          }
          setPieces(pieces.map(piece=>piece.id===selected?{...piece,[key]:value}:piece));
         }} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/>
        </label>)}
       </div>
       <button type="button" onClick={()=>{setPieces(pieces.filter(piece=>piece.id!==selected));setSelected('');}}>Remove component</button>
      </>}
     </fieldset>}
    </section>
   </div>
  </div>
 </main>;
}

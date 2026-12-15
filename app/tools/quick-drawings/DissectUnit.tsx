'use client';
import {useState,type PointerEvent,type ReactNode} from 'react';
import MachiningPresets from './MachiningPresets';
import HardwareDrilling from './HardwareDrilling';
import {hardwareReferencePositions,type HardwarePosition} from '../../../lib/quickDrawHardwareDrilling';
import DissectPanel3D,{uprightDatum} from './DissectPanel3D';
import {machiningPanels,validateFeature,panelMachiningIssues,featureDepth,featureDescription,featureLabel,featureSize,centreDimensions,centreDimensionText,type MachiningPanel,type MachiningOperation,type MachiningKind,type MachiningFace,type PanelMachiningMap} from '../../../lib/quickDrawMachining';
import type {ReferenceDesign,UnitDimensions} from '../../../lib/quickDrawings';
type Values={kind:MachiningKind;face:MachiningFace;purpose:string;x:string;y:string;diameter:string;width:string;height:string;through:boolean;depth:string;edged:boolean};
const round=(n:number)=>String(Math.round(n*20)/20);
function defaults(panel:MachiningPanel,face:MachiningFace='A'):Values{return {kind:'circle',face,purpose:'',x:'',y:'',diameter:'5',width:'60',height:'40',through:false,depth:round(Math.min(9,panel.part.thickness/2)),edged:false};}
function asOperation(v:Values,id:string):MachiningOperation{return {id,kind:v.kind,face:v.face,purpose:v.purpose.trim().slice(0,60),x:v.x.trim()?Number(v.x):NaN,y:v.y.trim()?Number(v.y):NaN,diameter:Number(v.diameter),width:Number(v.width),height:Number(v.height),through:v.kind!=='mark'&&v.through,depth:v.kind==='mark'?0:Number(v.depth),edged:v.kind!=='mark'&&v.edged};}
function Feature({op,h,colour,selected,onPick}:{op:MachiningOperation;h:number;colour:string;selected?:boolean;onPick?:()=>void}){
 const y=h-op.y,props={fill:colour,fillOpacity:selected ? .35 : .17,stroke:colour,strokeWidth:selected?2.5:1.6,vectorEffect:'non-scaling-stroke' as const,style:{cursor:onPick?'pointer':'default'},onPointerDown:(e:PointerEvent<SVGElement>)=>{if(onPick){e.stopPropagation();onPick();}}};
 if(![op.x,op.y].every(Number.isFinite))return null;
 if(op.kind==='circle')return op.diameter>0?<circle cx={op.x} cy={y} r={op.diameter/2} {...props}/>:null;
 if(op.kind==='mark')return <g onPointerDown={props.onPointerDown} style={props.style}><path d={'M '+(op.x-4)+' '+y+' h 8 M '+op.x+' '+(y-4)+' v 8'} fill="none" stroke={colour} strokeWidth={2} vectorEffect="non-scaling-stroke"/><circle cx={op.x} cy={y} r={7} fill="transparent"/></g>;
 return op.width>0&&op.height>0?<rect x={op.x-op.width/2} y={y-op.height/2} width={op.width} height={op.height} {...props}/>:null;
}
// Use a single selected feature for dimension guides so multiple hardware
// bores do not clutter the drawing. Values remain in the CNC reference datum.
function CentreGuides({panel,point,margin}:{panel:MachiningPanel;point:{x:number;y:number};margin:number}){
 const d=centreDimensions(panel,point),x=d.left,y=d.height-d.bottom;
 if(![x,y].every(Number.isFinite)||x<0||x>d.width||y<0||y>d.height)return null;
 const fs=margin*.32,offset=margin*.42;
 const ink='#1554a0';
 return <g pointerEvents="none">
  <g stroke={ink} strokeWidth="1.1" fill="none" strokeDasharray="3 2" vectorEffect="non-scaling-stroke">
   <path d={'M 0 '+y+' H '+d.width+' M '+x+' 0 V '+d.height}/>
   <path d={'M 0 '+y+' V '+(-offset)+' M '+x+' '+y+' V '+(-offset)+' M '+d.width+' '+y+' V '+(-offset)+' M '+x+' 0 H '+(d.width+offset)+' M '+x+' '+y+' H '+(d.width+offset)+' M '+x+' '+d.height+' H '+(d.width+offset)}/>
  </g>
  <g fill="#e1e6ec" stroke="#101820" strokeWidth={fs*.12} paintOrder="stroke" fontSize={fs} textAnchor="middle">
   <text x={x/2} y={-offset}>{round(d.left)}</text><text x={(x+d.width)/2} y={-offset}>{round(d.right)}</text>
   <text x={d.width+offset*.9} y={y/2} transform={'rotate(-90 '+(d.width+offset*.9)+' '+(y/2)+')'}>{round(d.top)}</text>
   <text x={d.width+offset*.9} y={(y+d.height)/2} transform={'rotate(-90 '+(d.width+offset*.9)+' '+((y+d.height)/2)+')'}>{round(d.bottom)}</text>
  </g>
  <circle cx={x} cy={y} r={Math.max(1,margin*.055)} fill="#ff9c36" stroke={ink} vectorEffect="non-scaling-stroke"/>
 </g>;
}
function PanelEditor({panel,hardwarePositions,hardwareSettings,onChange}:{panel:MachiningPanel;hardwarePositions:HardwarePosition[];hardwareSettings:ReactNode;onChange:(operations:MachiningOperation[],signature:string)=>void}){
 const [values,setValues]=useState<Values>(()=>defaults(panel,panel.part.name==='Doors'?'B':'A'));
 const [editing,setEditing]=useState<string|null>(null);
 const [choice,setChoice]=useState(''),[detailsOpen,setDetailsOpen]=useState(false);
 const [horizontalEdge,setHorizontalEdge]=useState<'left'|'right'>('left'),[verticalEdge,setVerticalEdge]=useState<'near'|'far'>('near');
 const [error,setError]=useState('');
 const [view,setView]=useState<'3d'|'2d'>('3d');
 const [dimensionId,setDimensionId]=useState('');
 const {part}=panel,w=part.length,h=part.width;
 const vertical=uprightDatum(panel),displayW=vertical?h:w,displayH=vertical?w:h;
 const issues=panelMachiningIssues(panel),pending=asOperation(values,editing??'draft'),problem=validateFeature(panel,pending),preview=Boolean(choice)&&problem===null,margin=Math.max(w,h)*.07;
 const visible=panel.operations.filter(o=>o.face===values.face||o.through);
 const hardwareVisible=hardwarePositions.filter(p=>p.face===values.face);
 const centreOptions=[...visible.map(op=>({id:op.id,x:op.x,y:op.y,label:featureLabel(op)})),...panel.legacyHoles.map((o,i)=>({...o,id:'legacy-'+i,label:'Through hole '+(i+1)+' · Dia '+round(o.diameter)+' mm'})),...hardwareVisible.map(p=>({id:p.id,x:p.x,y:p.y,label:p.label.split(' — ')[0]+' (reference)'}))];
 const dimensionPoint=Number.isFinite(pending.x)&&Number.isFinite(pending.y)?pending:undefined;
 const datum=centreDimensions(panel,{x:0,y:0});
 const displayedX=vertical?values.y:values.x,displayedY=vertical?values.x:values.y;
 const shownX=displayedX.trim()&&horizontalEdge==='right'?round(datum.width-Number(displayedX)):displayedX;
 const shownY=displayedY.trim()&&verticalEdge==='far'?round(datum.height-Number(displayedY)):displayedY;
 const validSize=values.kind==='mark'||(values.kind==='circle'?Number(values.diameter)>0:Number(values.width)>0&&Number(values.height)>0)&&(values.through||Number(values.depth)>0);
 function set<K extends keyof Values>(key:K,value:Values[K]){setValues(v=>({...v,[key]:value}));setError('');}
 function edit(op:MachiningOperation){setChoice('existing');setDetailsOpen(false);setDimensionId(op.id);setEditing(op.id);setError('');setValues({kind:op.kind,face:op.face,purpose:op.purpose,x:String(op.x),y:String(op.y),diameter:String(op.diameter),width:String(op.width),height:String(op.height),through:op.through,depth:String(op.depth),edged:Boolean(op.edged)});}
 function reset(){setEditing(null);setChoice('');setDimensionId('');setValues(defaults(panel,values.face));setDetailsOpen(false);setError('');}
 function chooseLocation(id:string){
  setDimensionId(id);
  if(!id){setValues(v=>({...v,x:'',y:''}));return;}
  const loc=centreOptions.find(o=>o.id===id);if(!loc)return;
  setValues(v=>({...v,x:String(loc.x),y:String(loc.y)}));setError('');
 }
 function setLocation(axis:'horizontal'|'vertical',value:string){
  const n=Number(value),reverse=axis==='horizontal'?horizontalEdge==='right':verticalEdge==='far',limit=axis==='horizontal'?datum.width:datum.height;
  const coordinate=value.trim()&&reverse&&Number.isFinite(n)?round(limit-n):value;
  setDimensionId('');
  set(axis==='horizontal'?(vertical?'y':'x'):(vertical?'x':'y'),coordinate);
 }
 function apply(){
  if(!choice)return;
  const previous=editing?panel.operations.find(o=>o.id===editing):undefined;
  const op={...previous,...asOperation(values,editing??crypto.randomUUID())},issue=validateFeature(panel,op);if(issue){setError(issue);return;}
  const next=editing?panel.operations.map(o=>o.id===editing?op:o):[...panel.operations,op];
  onChange(next,panel.record?.signature??panel.signature);
  if(editing)reset();else{setDimensionId('');setValues(v=>({...v,x:'',y:''}));setError('');}
 }
 function positionAt(x:number,y:number){if(x>=0&&x<=w&&y>=0&&y<=h){setDimensionId('');setValues(v=>({...v,x:round(x),y:round(y)}));setError('');}}
 function position(e:PointerEvent<SVGSVGElement>){if(e.button!==0)return;const m=e.currentTarget.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());positionAt(vertical?w-p.y:p.x,vertical?p.x:h-p.y);}
 const fields=(values.kind==='circle'?[['diameter','Diameter (mm)']]:values.kind==='mark'?[]:[['width',vertical?'Height / X size (mm)':'Width / X size (mm)'],['height',vertical?'Width / Y size (mm)':'Height / Y size (mm)']]) as ['diameter'|'width'|'height',string][];
 const planView=<svg className="dj-dissect-plan" role="img" aria-label="Panel plan; click to set feature centre" viewBox={[-margin,-margin,displayW+2*margin,displayH+2*margin].join(' ')} onPointerDown={position} preserveAspectRatio="xMidYMid meet">
    <g transform={vertical?'matrix(0 -1 -1 0 '+h+' '+w+')':undefined}>
    <polygon points={panel.outline.map(([x,y])=>x+','+(h-y)).join(' ')} fill="#e1e6ec" stroke="#71839a" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
    {panel.legacyHoles.map((o,i)=><circle key={i} cx={o.x} cy={h-o.y} r={o.diameter/2} fill="#bcc5d0" stroke="#546577" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
    {hardwareVisible.map(p=><g key={p.id} pointerEvents="none"><circle cx={p.x} cy={h-p.y} r={p.diameter?p.diameter/2:Math.max(3,Math.min(w,h)*.012)} fill="none" stroke="#d86e11" strokeWidth="1.7" vectorEffect="non-scaling-stroke" strokeDasharray="4 2"/><path d={'M '+(p.x-3)+' '+(h-p.y)+' h 6 M '+p.x+' '+(h-p.y-3)+' v 6'} stroke="#d86e11" fill="none" vectorEffect="non-scaling-stroke"/></g>)}
    {visible.map(op=><Feature key={op.id} op={op} h={h} colour={op.kind==='mark'?'#9a5700':op.through?'#056b76':op.face==='B'?'#713abd':'#1f58a8'} selected={editing===op.id} onPick={()=>edit(op)}/>)}
    {preview&&<Feature op={pending} h={h} colour="#d86e11" selected/>}
    <circle cx="0" cy={h} r={margin*.14} fill="#d86e11"/>
    </g>
    {dimensionPoint&&<CentreGuides panel={panel} point={dimensionPoint} margin={margin}/>}
    <text x="0" y={displayH+margin*.55} fill="#d9e3ed" fontSize={margin*.32}>0,0</text>
    <text x={displayW/2} y={displayH+margin*.55} textAnchor="middle" fill="#d9e3ed" fontSize={margin*.38}>{vertical?'Y':'X'} → {round(displayW)} mm</text>
    <text x={-margin*.45} y={displayH/2} transform={'rotate(-90 '+(-margin*.45)+' '+(displayH/2)+')'} textAnchor="middle" fill="#d9e3ed" fontSize={margin*.38}>{vertical?'X':'Y'} → {round(displayH)} mm</text>
   </svg>;
 return <div className="dj-dissect-editor">
  <div className="dj-quick-fields dj-dissect-drawing">
   <div className="dj-dissect-view-toolbar">
    <strong>{panel.label} <small>{round(datum.width)} × {round(datum.height)} × {round(part.thickness)} mm</small></strong>
    <div className="dj-dissect-view-controls"><select aria-label="Machining face" value={values.face} onChange={e=>{const face=e.target.value as MachiningFace;setEditing(null);setChoice('');setDimensionId('');setValues(defaults(panel,face));setDetailsOpen(false);setError('');}}><option value="A">A — {panel.faceA}</option><option value="B">B — {panel.faceB}</option></select>
    <div className="dj-reference-actions"><button type="button" aria-pressed={view==='3d'} onClick={()=>setView('3d')}>3D</button><button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}>2D</button></div></div>
   </div>
   <div className="dj-dissect-canvas-wrap">{view==='3d'?<DissectPanel3D panel={panel} hardwarePositions={hardwarePositions} face={values.face} pending={preview?pending:undefined} onPosition={positionAt} onPick={edit} fallback={planView}/>:planView}</div>
   <div className="dj-dissect-drawing-note"><small>Click to set the centre. {view==='3d'?'Drag to rotate; scroll or pinch to zoom.':'Dimensions use the reference face datum.'}</small>{hardwareVisible.length>0&&<small className="dj-dissect-reference-note">{hardwareVisible.length} orange hardware references · confirm dimensions before machining</small>}</div>
  </div>
  <div className="dj-quick-fields dj-dissect-placement">
   <div className="dj-dissect-section-title"><strong>{editing?'Edit feature':'Place feature'}</strong>{editing&&<button type="button" onClick={reset}>Cancel</button>}</div>
   <MachiningPresets values={values} choice={choice} onApply={(shape,id,needsDetails)=>{setChoice(id);setValues(v=>({...v,...shape}));setDetailsOpen(needsDetails);setError('');}}/>
   <label>Location<select value={dimensionId} onChange={e=>chooseLocation(e.target.value)}><option value="">Click panel or enter dimensions</option>{centreOptions.map(o=><option key={o.id} value={o.id}>{o.label} · X {round(o.x)} / Y {round(o.y)}</option>)}</select></label>
   <div className="dj-dissect-location-fields">
    <label><select aria-label="Horizontal reference edge" value={horizontalEdge} onChange={e=>setHorizontalEdge(e.target.value as 'left'|'right')}><option value="left">From left (mm)</option><option value="right">From right (mm)</option></select><input aria-label="Horizontal centre location in millimetres" type="number" step=".05" min="0" max={datum.width} inputMode="decimal" value={shownX} placeholder="0.00" onChange={e=>setLocation('horizontal',e.target.value)}/></label>
    <label><select aria-label="Vertical reference edge" value={verticalEdge} onChange={e=>setVerticalEdge(e.target.value as 'near'|'far')}><option value="near">From {datum.nearLabel.toLowerCase()} (mm)</option><option value="far">From {datum.farLabel.toLowerCase()} (mm)</option></select><input aria-label="Vertical centre location in millimetres" type="number" step=".05" min="0" max={datum.height} inputMode="decimal" value={shownY} placeholder="0.00" onChange={e=>setLocation('vertical',e.target.value)}/></label>
   </div>
   {dimensionPoint&&<div className="dj-dissect-centre">{(()=>{const d=centreDimensions(panel,dimensionPoint);return <><span>Left <b>{round(d.left)}</b></span><span>Right <b>{round(d.right)}</b></span><span>{d.nearLabel} <b>{round(d.bottom)}</b></span><span>{d.farLabel} <b>{round(d.top)}</b></span></>;})()}</div>}
   {values.face==='B'&&<small>Reference coordinates stay the same as Face A; the 3D reverse view is mirrored.</small>}
   {choice&&<div className="dj-dissect-choice-summary"><small>{values.purpose||'Custom feature'}</small><strong>{validSize?featureSize(pending)+(values.kind==='mark'?'':values.through?' · Through panel':' · '+round(Number(values.depth))+' mm deep'):'Enter confirmed dimensions below'}</strong></div>}
   {choice&&<details className="dj-dissect-details" open={detailsOpen} onToggle={e=>setDetailsOpen(e.currentTarget.open)}>
    <summary>Machining details{!validSize?' · required':''}</summary>
    <div className="dj-quick-fields">
     <label>Shape<select value={values.kind} onChange={e=>{const kind=e.target.value as MachiningKind;setValues(v=>({...v,kind,through:kind==='mark'?false:v.through}));setError('');}}><option value="circle">Round hole / bore</option><option value="rectangle">Rectangular cut-out / pocket</option><option value="groove">Groove / channel</option><option value="mark">Location mark only</option></select></label>
     <label>Name / note<input value={values.purpose} onChange={e=>set('purpose',e.target.value)} maxLength={60}/></label>
     <div className="dj-reference-dimensions">{fields.map(([key,label])=><label key={key}>{label}<input type="number" min=".05" step=".05" inputMode="decimal" value={values[key]} onChange={e=>set(key,e.target.value)}/></label>)}</div>
     {values.kind!=='mark'&&<>
      <label className="dj-reference-check"><input type="checkbox" checked={values.through} onChange={e=>set('through',e.target.checked)}/> Through panel</label>
      <label>Depth (mm)<input type="number" min=".05" step=".05" max={part.thickness} inputMode="decimal" disabled={values.through} value={values.through?part.thickness:values.depth} onChange={e=>set('depth',e.target.value)}/></label>
      <label className="dj-reference-check"><input type="checkbox" checked={values.edged} onChange={e=>set('edged',e.target.checked)}/> Edge inside cut-out</label>
      <small>Material remaining: {preview?round(part.thickness-featureDepth(pending,part.thickness))+' mm':'—'}</small>
     </>}
     {(choice.startsWith('hinge:')||choice.startsWith('fixing:')||choice.startsWith('runner:'))&&<small>Catalogue names are not verified drilling templates. Enter the actual fitting dimensions, or choose a saved template. A location mark does not create a cut.</small>}
    </div>
   </details>}
   <button type="button" className="dj-reference-primary dj-dissect-place" disabled={!choice||!preview} onClick={apply}>{editing?'Update feature':values.kind==='mark'&&choice?'Place reference':'Place feature'}</button>
   {error&&<p role="alert" style={{color:'#ffb4a9'}}>{error}</p>}
   {choice&&dimensionPoint&&!preview&&<small role="status">{problem}</small>}
   {issues.length>0&&<details className="dj-dissect-details" open><summary>Review required ({issues.length})</summary><div className="dj-quick-fields" role="alert">{issues.map((s,i)=><small key={i}>{s}</small>)}<button type="button" disabled={panel.operations.some(op=>Boolean(validateFeature(panel,op)))} onClick={()=>onChange(panel.operations,panel.signature)}>Confirm reviewed dimensions and features</button></div></details>}
   <details className="dj-dissect-details"><summary>Features ({panel.operations.length} saved{hardwarePositions.length?' · '+hardwarePositions.length+' references':''})</summary>
    <div className="dj-quick-fields">
     {!panel.operations.length&&!hardwarePositions.length&&<small>No features on this panel.</small>}
     {hardwarePositions.map(p=><button type="button" className="dj-dissect-reference-item" key={p.id} onClick={()=>{setEditing(null);setDimensionId(p.id);setValues(v=>({...v,face:p.face,x:String(p.x),y:String(p.y)}));setView('2d');}}>{p.label.split(' — ')[0]} · {centreDimensionText(panel,p)}</button>)}
     {panel.operations.map((op,i)=><div key={op.id} className="dj-dissect-feature"><small>M{i+1} · {featureDescription(op,part.thickness)}</small><small>{centreDimensionText(panel,op)}</small><div className="dj-reference-actions"><button type="button" onClick={()=>edit(op)}>Edit</button><button type="button" onClick={()=>{onChange(panel.operations.filter(o=>o.id!==op.id),panel.record?.signature??panel.signature);if(editing===op.id)reset();}}>Delete</button></div></div>)}
    </div>
   </details>
   {hardwareSettings}
   <details className="dj-dissect-details"><summary>Datum &amp; export notes</summary><div className="dj-quick-fields"><small>{panel.datum} Both faces share the reference datum. Verify face and dimensions before cutting.</small><small>Save the drawing in Quick Draw. XML retains supported saved features; reverse-face processor mapping and unconfirmed hardware require review. Internal edging is a workshop/appearance reference.</small></div></details>
  </div>
 </div>;
}
export default function DissectUnit({unit,size,fillers,onChange}:{unit:ReferenceDesign;size:UnitDimensions;fillers:{height:number;width:number;thickness:number}[];onChange:(map:PanelMachiningMap)=>void}){
 const panels=machiningPanels(unit,size,fillers);
 const hardware=hardwareReferencePositions(unit,size,panels);
 const [selection,setSelection]=useState(panels.find(p=>p.part.name==='Doors'&&(p.operations.length||hardware[p.key]?.length))?.key??panels.find(p=>p.operations.length||hardware[p.key]?.length)?.key??panels[0]?.key??'');
 const selected=panels.find(p=>p.key===selection)??panels[0];
 const orphaned=Object.entries(unit.panelMachining??{}).filter(([key,record])=>record.operations.length&&!panels.some(p=>p.key===key));
 if(!selected)return <p>No physical panels are available.</p>;
 const change=(operations:MachiningOperation[],signature:string)=>{const map={...unit.panelMachining};if(operations.length)map[selected.key]={operations,signature,label:selected.label};else delete map[selected.key];onChange(map);};
 return <div className="dj-quick-fields dj-dissect">
  <label className="dj-dissect-panel-select">Panel<select value={selected.key} onChange={e=>setSelection(e.target.value)}>{panels.map(p=><option key={p.key} value={p.key}>{p.label} · {round(p.part.length)} × {round(p.part.width)} × {round(p.part.thickness)} mm · {p.operations.length} saved{hardware[p.key]?.length?' + '+hardware[p.key].length+' hardware positions':''}</option>)}</select></label>
  {orphaned.length>0&&<div className="dj-quick-fields"><strong>Removed panels — review before export</strong>{orphaned.map(([key,record])=><div key={key}><small>{record.label}: {record.operations.length} saved feature(s)</small><button type="button" onClick={()=>{if(!window.confirm('Delete machining saved for this removed panel?'))return;const map={...unit.panelMachining};delete map[key];onChange(map);}}>Delete removed panel records</button></div>)}</div>}
  <PanelEditor key={selected.key} panel={selected} hardwarePositions={hardware[selected.key]??[]} hardwareSettings={<HardwareDrilling unit={unit} size={size} fillers={fillers} onApply={(map,key)=>{onChange(map);setSelection(key);}}/>} onChange={change}/>
 </div>;
}

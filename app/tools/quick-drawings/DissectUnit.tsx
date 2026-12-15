'use client';
import {useState,type PointerEvent} from 'react';
import MachiningPresets from './MachiningPresets';
import HardwareDrilling from './HardwareDrilling';
import {hardwareReferencePositions,type HardwarePosition} from '../../../lib/quickDrawHardwareDrilling';
import DissectPanel3D,{uprightDatum} from './DissectPanel3D';
import {machiningPanels,validateFeature,panelMachiningIssues,featureDepth,featureDescription,centreDimensions,centreDimensionText,type MachiningPanel,type MachiningOperation,type MachiningKind,type MachiningFace,type PanelMachiningMap} from '../../../lib/quickDrawMachining';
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
function PanelEditor({panel,hardwarePositions,onChange}:{panel:MachiningPanel;hardwarePositions:HardwarePosition[];onChange:(operations:MachiningOperation[],signature:string)=>void}){
 const [values,setValues]=useState<Values>(()=>defaults(panel,panel.part.name==='Doors'?'B':'A'));
 const [editing,setEditing]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [view,setView]=useState<'3d'|'2d'>('3d');
 const [dimensionId,setDimensionId]=useState('');
 const {part}=panel,w=part.length,h=part.width;
 const vertical=uprightDatum(panel),displayW=vertical?h:w,displayH=vertical?w:h;
 const issues=panelMachiningIssues(panel),pending=asOperation(values,editing??'draft'),preview=validateFeature(panel,pending)===null,margin=Math.max(w,h)*.07;
 const visible=panel.operations.filter(o=>o.face===values.face||o.through);
 const hardwareVisible=hardwarePositions.filter(p=>p.face===values.face);
 const centreOptions=[...visible.map(op=>({id:op.id,x:op.x,y:op.y,label:featureDescription(op,part.thickness)})),...panel.legacyHoles.map((o,i)=>({...o,id:'legacy-'+i,label:'Through hole '+(i+1)+' · Dia '+round(o.diameter)+' mm'})),...hardwareVisible.map(p=>({id:p.id,x:p.x,y:p.y,label:p.label}))];
 const located=centreOptions.find(o=>o.id===dimensionId)??centreOptions.find(o=>o.id===editing)??centreOptions[0];
 const dimensionPoint=preview&&(!located||editing)?pending:located;
 function set<K extends keyof Values>(key:K,value:Values[K]){setValues(v=>({...v,[key]:value}));setError('');}
 function edit(op:MachiningOperation){setDimensionId(op.id);setEditing(op.id);setError('');setValues({kind:op.kind,face:op.face,purpose:op.purpose,x:String(op.x),y:String(op.y),diameter:String(op.diameter),width:String(op.width),height:String(op.height),through:op.through,depth:String(op.depth),edged:Boolean(op.edged)});}
 function reset(){setEditing(null);setValues(defaults(panel,values.face));setError('');}
 function apply(){
  const previous=editing?panel.operations.find(o=>o.id===editing):undefined;
  const op={...previous,...asOperation(values,editing??crypto.randomUUID())},issue=validateFeature(panel,op);if(issue){setError(issue);return;}
  const next=editing?panel.operations.map(o=>o.id===editing?op:o):[...panel.operations,op];
  onChange(next,panel.record?.signature??panel.signature);reset();
 }
 function positionAt(x:number,y:number){if(x>=0&&x<=w&&y>=0&&y<=h){setValues(v=>({...v,x:round(x),y:round(y)}));setError('');}}
 function position(e:PointerEvent<SVGSVGElement>){if(e.button!==0)return;const m=e.currentTarget.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());positionAt(vertical?w-p.y:p.x,vertical?p.x:h-p.y);}
 const fields=(values.kind==='circle'?[['diameter','Diameter (mm)']]:values.kind==='mark'?[]:[['width','X size / length (mm)'],['height','Y size / width (mm)']]) as ['diameter'|'width'|'height',string][];
 return <div className="dj-dissect-editor">
  <div className="dj-quick-fields">
   <strong>{panel.label} · {round(w)} × {round(h)} × {round(part.thickness)} mm</strong>
   <small>{panel.datum} Both faces use the same reference coordinates; the 3D reverse view is seen from behind. Verify actual orientation before CNC setup.</small>
   <label>Machining face<select value={values.face} onChange={e=>{setEditing(null);setValues(v=>({...v,face:e.target.value as MachiningFace}));setError('');}}><option value="A">A — {panel.faceA}</option><option value="B">B — {panel.faceB}</option></select></label>
   <div className="dj-reference-actions"><button type="button" aria-pressed={view==='3d'} onClick={()=>setView('3d')}>3D panel</button><button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}>2D precise view</button></div>
   {view==='3d'?<DissectPanel3D panel={panel} hardwarePositions={hardwarePositions} face={values.face} pending={preview?pending:undefined} onPosition={positionAt} onPick={edit} fallback={<svg className="dj-dissect-plan" role="img" aria-label="Panel plan; click to set feature centre" viewBox={[-margin,-margin,displayW+2*margin,displayH+2*margin].join(' ')} onPointerDown={position} preserveAspectRatio="xMidYMid meet">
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
   </svg>}/>:<svg className="dj-dissect-plan" role="img" aria-label="Panel plan; click to set feature centre" viewBox={[-margin,-margin,displayW+2*margin,displayH+2*margin].join(' ')} onPointerDown={position} preserveAspectRatio="xMidYMid meet">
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
   </svg>}

   {centreOptions.length>0&&<label>Centre dimensions<select value={located?.id??''} onChange={e=>{setDimensionId(e.target.value);setEditing(null);setView('2d');}}>{centreOptions.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>}
   {dimensionPoint&&<div className="dj-quick-fields"><strong>Feature centre location (mm)</strong><div className="dj-reference-dimensions">{(()=>{const d=centreDimensions(panel,dimensionPoint);return <><small>Left → centre: <b>{round(d.left)}</b></small><small>Right → centre: <b>{round(d.right)}</b></small><small>{d.nearLabel} → centre: <b>{round(d.bottom)}</b></small><small>{d.farLabel} → centre: <b>{round(d.top)}</b></small></>;})()}</div><small>Based on the labelled reference datum. Reverse-face viewing may mirror the visible sides. {view==='3d'?'Select 2D precise view for dimension guides.':''}</small></div>}
   {hardwareVisible.length>0&&<small style={{color:'#f5a347'}}>{hardwareVisible.length} automatic hardware position(s) on this face. Orange outlines are model references until the exact drilling specification is confirmed.</small>}
   <small>Click the panel to position a feature, or enter its exact X/Y centre. Click an existing feature to edit it. {vertical?'X runs vertically; Y runs across the panel.':'X runs across; Y runs vertically.'} The panel is upright in both views.</small>
  </div>
  <div className="dj-quick-fields">
   <strong>{editing?'Edit feature':'Add machining feature'}</strong>
   <MachiningPresets values={values} onApply={preset=>{setEditing(null);setValues(v=>({...v,...preset,x:'',y:''}));setError('');}}/>
   <small>Coordinates locate the centre of the cut-out. Large holes are allowed within the panel outline.</small>
   <label>Type<select value={values.kind} onChange={e=>{const kind=e.target.value as MachiningKind;setValues(v=>({...v,kind,through:kind==='mark'?false:v.through}));setError('');}}><option value="circle">Round hole / bore</option><option value="rectangle">Rectangular cut-out / pocket</option><option value="groove">Groove / channel</option><option value="mark">Location mark only</option></select></label>
   <label>Purpose / operator note<input value={values.purpose} onChange={e=>set('purpose',e.target.value)} maxLength={60} placeholder="e.g. Hinge cup, shelf support, socket"/></label>
   <div className="dj-reference-dimensions">
    <label>Centre X {vertical?'(height, mm)':'(across, mm)'}<input type="number" step=".05" min="0" max={w} inputMode="decimal" value={values.x} onChange={e=>set('x',e.target.value)}/></label>
    <label>Centre Y {vertical?'(across, mm)':'(height, mm)'}<input type="number" step=".05" min="0" max={h} inputMode="decimal" value={values.y} onChange={e=>set('y',e.target.value)}/></label>
    {fields.map(([key,label])=><label key={key}>{label}<input type="number" min=".05" step=".05" inputMode="decimal" value={values[key]} onChange={e=>set(key,e.target.value)}/></label>)}
   </div>
   {values.kind!=='mark'&&<>
    <label className="dj-reference-check"><input type="checkbox" checked={values.through} onChange={e=>set('through',e.target.checked)}/> Through entire panel</label>
    <label>Depth from selected face (mm)<input type="number" min=".05" step=".05" max={part.thickness} inputMode="decimal" disabled={values.through} value={values.through?part.thickness:values.depth} onChange={e=>set('depth',e.target.value)}/></label>
    <label className="dj-reference-check"><input type="checkbox" checked={values.edged} onChange={event=>set('edged',event.target.checked)}/> Apply matching edging inside cut-out</label>
    <small>Unchecked: exposed {panel.core==='same'?'material':panel.core} core. Edging is an appearance and workshop reference; it does not change CNC cut dimensions. Blind pocket floors stay raw.</small>
    <small>Material remaining: {preview?round(part.thickness-featureDepth(pending,part.thickness))+' mm':'—'}</small>
   </>}
   <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" onClick={apply}>{editing?'Update feature':'Add feature'}</button>{editing&&<button type="button" onClick={reset}>Cancel edit</button>}</div>
   {error&&<p role="alert" style={{color:'#ffb4a9'}}>{error}</p>}
   {issues.length>0&&<div className="dj-quick-fields" role="alert"><strong>Review required before CNC export</strong>{issues.map((s,i)=><small key={i}>{s}</small>)}<button type="button" disabled={panel.operations.some(op=>Boolean(validateFeature(panel,op)))} onClick={()=>onChange(panel.operations,panel.signature)}>Confirm reviewed dimensions and features</button></div>}
   {hardwarePositions.length>0&&<details><summary>Automatic hardware positions ({hardwarePositions.length})</summary>{hardwarePositions.map(p=><small key={p.id} style={{display:'block',marginTop:4}}>{p.label} · Face {p.face} · {centreDimensionText(panel,p)}</small>)}</details>}
   <strong>Saved features ({panel.operations.length})</strong>
   {!panel.operations.length&&<small>No manual machining added to this panel.</small>}
   {panel.operations.map((op,i)=><div key={op.id} className="dj-dissect-feature"><small>M{i+1} · {featureDescription(op,part.thickness)}</small><small>{centreDimensionText(panel,op)}</small><div className="dj-reference-actions"><button type="button" onClick={()=>edit(op)}>Edit</button><button type="button" onClick={()=>{onChange(panel.operations.filter(o=>o.id!==op.id),panel.record?.signature??panel.signature);if(editing===op.id)reset();}}>Delete</button></div></div>)}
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
  <small>Dissect: {unit.componentName?.trim()||unit.type}. Edit each physical panel independently. Use Save in Quick Draw to save changes to your cloud project.</small>
  <HardwareDrilling unit={unit} size={size} fillers={fillers} onApply={(map,key)=>{onChange(map);setSelection(key);}}/>
  <label>Individual panel<select value={selected.key} onChange={e=>setSelection(e.target.value)}>{panels.map(p=><option key={p.key} value={p.key}>{p.label} · {round(p.part.length)} × {round(p.part.width)} × {round(p.part.thickness)} mm · {p.operations.length} saved{hardware[p.key]?.length?' + '+hardware[p.key].length+' hardware positions':''}</option>)}</select></label>
  {orphaned.length>0&&<div className="dj-quick-fields"><strong>Removed panels — review before export</strong>{orphaned.map(([key,record])=><div key={key}><small>{record.label}: {record.operations.length} saved feature(s)</small><button type="button" onClick={()=>{if(!window.confirm('Delete machining saved for this removed panel?'))return;const map={...unit.panelMachining};delete map[key];onChange(map);}}>Delete removed panel records</button></div>)}</div>}
  <PanelEditor key={selected.key} panel={selected} hardwarePositions={hardware[selected.key]??[]} onChange={change}/>
  <small>Every saved machining feature, including hinge, screw and shelf-support holes, is retained in the workshop machining schedule and geometry exports. XML includes supported features only; unverified operations block that panel XML rather than being dropped. Face B uses the same labelled datum and requires a verified processor mapping. The orange outlines indicate features requiring review.</small>
 </div>;
}

'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';

import EdgeBandSizePicker from '../EdgeBandSizePicker';
import {partEdges,partEdgeLabels,type EdgeBandSize,type PartEdge} from '../../../lib/cuttingList';
import MachiningPresets from './MachiningPresets';
import HardwareDrilling from './HardwareDrilling';
import DissectPanel3D from './DissectPanel3D';
import TechnicalPanelView,{operationTag} from './TechnicalPanelView';
import {hardwareReferencePositions,type HardwarePosition} from '../../../lib/quickDrawHardwareDrilling';
import {machiningPanels,isHangingRailDrilling,validateFeature,featurePlacementIssue,panelMachiningIssues,featureDepth,featureDescription,featureLabel,featureSize,featureAreaPerimeter,centreDimensions,featureBounds,grooveEndpoints,featureRadii,type MachiningPanel,type MachiningOperation,type MachiningKind,type MachiningFace,type PanelMachiningMap} from '../../../lib/quickDrawMachining';
import {displaySize,edgeLabels,defaultLEDGroove,grooveFromEndpoints,measurePoints,mirrorFeature,toDatum,toDisplay,type Point2,type SnapMode,type MeasureMode} from '../../../lib/quickDrawPanelPrecision';
import PieceNameField from './PieceNameField';
import {drawingFinish,polyHavenMapUrl} from '../../../lib/quickDrawFinishes';
import {isFinishImage} from '../../../lib/quickDrawTexture';
import {finishTexture} from './finishTexture';
import type {ReferenceDesign,UnitDimensions} from '../../../lib/quickDrawings';
// Local line icons keep the machining workspace independent of additional packages.
const icon=(d:string)=>(props:{size?:number})=><svg width={props.size??18} height={props.size??18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const CircleDot=icon('M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM12 12h.01');
const Square=icon('M4 4h16v16H4z');
const Layers=icon('m3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4');
const RectangleHorizontal=icon('M3 8h18v8H3zM6 12h12');
const Ruler=icon('m3 16 13-13 5 5L8 21zM7 12l3 3m1-7 3 3m1-7 3 3');
const MousePointer2=icon('M5 3l14 11-7 1-3 6z');
const Move=icon('M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3');
const MapPin=icon('M12 3a6 6 0 0 1 6 6c0 4-6 12-6 12S6 13 6 9a6 6 0 0 1 6-6zM12 9h.01');
const Undo2=icon('M8 5 3 10l5 5M3 10h11a5 5 0 0 1 0 10h-3');
const Redo2=icon('m16 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3');
const Copy=icon('M8 8h12v13H8zM16 8V3H3v13h5');
const FlipHorizontal2=icon('M12 3v18M9 6 3 12l6 6zm6 0 6 6-6 6z');
const FlipVertical2=icon('M3 12h18M6 9l6-6 6 6zm0 6 6 6 6-6z');
const Grid3X3=icon('M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18');
const Magnet=icon('M5 3v11a7 7 0 0 0 14 0V3h-5v11a2 2 0 0 1-4 0V3zM5 8h5m4 0h5');
const Trash2=icon('M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7');
type Tool='select'|'bore'|'cutout'|'pocket'|'groove'|'mark'|'measure'|'pan';
type Values={kind:MachiningKind;face:MachiningFace;purpose:string;x:string;y:string;diameter:string;width:string;height:string;through:boolean;depth:string;edged:boolean;angle:string;radius:string;roundStart:boolean;roundEnd:boolean};
const fmt=(n:number)=>Number.isFinite(n)?String(Math.round(n*1e6)/1e6):'—';
const number=(s:string)=>s.trim()?Number(s):NaN;
const defaults=(face:MachiningFace='A'):Values=>({kind:'circle',face,purpose:'',x:'',y:'',diameter:'',width:'',height:'',through:false,depth:'',edged:false,angle:'0',radius:'',roundStart:false,roundEnd:false});
const asOp=(v:Values,id:string):MachiningOperation=>({id,kind:v.kind,face:v.face,purpose:v.purpose.trim().slice(0,120),x:number(v.x),y:number(v.y),diameter:Number(v.diameter),width:Number(v.width),height:Number(v.height),through:v.kind!=='mark'&&v.through,depth:v.kind==='mark'?0:Number(v.depth),edged:v.kind!=='mark'&&v.edged,angle:v.kind==='rectangle'||v.kind==='groove'?number(v.angle):undefined,radius:v.kind==='rectangle'||v.kind==='groove'?v.radius.trim()?Number(v.radius):undefined:undefined,roundStart:v.kind==='groove'&&v.roundStart,roundEnd:v.kind==='groove'&&v.roundEnd});
const fromOp=(op:MachiningOperation):Values=>({kind:op.kind,face:op.face,purpose:op.purpose,x:String(op.x),y:String(op.y),diameter:String(op.diameter),width:String(op.width),height:String(op.height),through:op.through,depth:String(op.depth),edged:Boolean(op.edged),angle:String(op.angle??0),radius:op.radius===undefined?'':String(op.radius),roundStart:Boolean(op.roundStart),roundEnd:Boolean(op.roundEnd)});
const toolFor=(op:Pick<MachiningOperation,'kind'|'through'>):Tool=>op.kind==='circle'?'bore':op.kind==='groove'?'groove':op.kind==='mark'?'mark':op.through?'cutout':'pocket';
const toolbar=[{id:'select',title:'Select',icon:MousePointer2},{id:'bore',title:'Bore',icon:CircleDot},{id:'cutout',title:'Cut-out',icon:Square},{id:'pocket',title:'Pocket',icon:Layers},{id:'groove',title:'Groove',icon:RectangleHorizontal},{id:'mark',title:'Reference',icon:MapPin},{id:'measure',title:'Measure',icon:Ruler},{id:'pan',title:'Pan',icon:Move}] as const;
function Field({label,value,onChange,placeholder,min,max}:{label:string;value:string;onChange:(s:string)=>void;placeholder?:string;min?:number;max?:number}){return <label>{label}<input type="number" step=".05" inputMode="decimal" min={min} max={max} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>;}
export type PanelAppearance={color:string;image?:string;name:string;horizontalGrain:boolean;photo:boolean};
function PanelEditor({panel,appearance,contextPreview,references,hardwareSettings,onChange,canUndo,canRedo,undo,redo}:{panel:MachiningPanel;appearance:PanelAppearance;contextPreview?:()=>string|undefined;references:HardwarePosition[];hardwareSettings:ReactNode;onChange:(ops:MachiningOperation[],signature:string)=>void;canUndo:boolean;canRedo:boolean;undo:()=>void;redo:()=>void}){
 const defaultFace=panel.part.name==='Doors'?'B':'A';
 const [contextImage,setContextImage]=useState<string|undefined>();
 const previewRef=useRef(contextPreview);previewRef.current=contextPreview;
 useEffect(()=>{setContextImage(previewRef.current?.());},[panel.key]);
 const [values,setValues]=useState<Values>(()=>defaults(defaultFace));
 const [tool,setTool]=useState<Tool>('select'),[editing,setEditing]=useState<string|null>(null),[choice,setChoice]=useState('');
 const [view,setView]=useState<'2d'|'3d'>('2d'),[snap,setSnap]=useState<SnapMode>('off'),[grid,setGrid]=useState(true),[gridSize,setGridSize]=useState(25),[showRefs,setShowRefs]=useState(true),[showDimensions,setShowDimensions]=useState(true);
 const [mode,setMode]=useState<MeasureMode>('distance'),[points,setPoints]=useState<Point2[]>([]),[endpointMode,setEndpointMode]=useState(false),[endpoints,setEndpoints]=useState(['','','','']);
 const [arrayCount,setArrayCount]=useState('1'),[pitchX,setPitchX]=useState('32'),[pitchY,setPitchY]=useState('0');
 const [edgeX,setEdgeX]=useState<'left'|'right'>('left'),[edgeY,setEdgeY]=useState<'near'|'far'>('near');
 const [error,setError]=useState(''),[measureId,setMeasureId]=useState('');
 const [dw,dh]=displaySize(panel),t=panel.part.thickness,datum=centreDimensions(panel,{x:0,y:0});
 const face=values.face,existing=editing?panel.operations.find(o=>o.id===editing):undefined,issues=panelMachiningIssues(panel);
 const isMachining=['bore','cutout','pocket','groove','mark'].includes(tool)||Boolean(existing&&tool==='select');
 const pending=asOp(values,editing??'draft');
 const [left,bottom]=toDisplay(panel,[pending.x,pending.y]);
 const centre=Number.isFinite(left)&&Number.isFinite(bottom)?[left,bottom] as Point2:undefined;
 const count=editing?1:Number(arrayCount),countValid=Number.isInteger(count)&&count>=1&&count<=50,stepX=number(pitchX),stepY=number(pitchY);
 const arrayValid=countValid&&(count===1||[stepX,stepY].every(Number.isFinite)&&(stepX!==0||stepY!==0));
 const drafts:MachiningOperation[]=isMachining&&arrayValid?Array.from({length:count},(_,i)=>{const [x,y]=toDatum(panel,[left+i*(count===1?0:stepX),bottom+i*(count===1?0:stepY)]);return {...pending,id:i?'draft-'+i:pending.id,x,y};}):[];
 let placementError=isMachining&&!arrayValid?'Array needs 1–50 copies and a non-zero pitch.':'';
 if(isMachining&&arrayValid)for(let i=0;i<drafts.length;i++){const issue=featurePlacementIssue(panel,drafts[i],[...panel.operations,...drafts.slice(0,i)]);if(issue){placementError=(count>1?'Copy '+(i+1)+': ':'')+issue;break;}}
 const endpointsValid=!endpointMode||values.kind!=='groove'||endpoints.map(number).every(Number.isFinite)&&Math.hypot(Number(endpoints[2])-Number(endpoints[0]),Number(endpoints[3])-Number(endpoints[1]))>.001;
 const valid=Boolean(isMachining&&drafts.length&&!placementError&&endpointsValid);
 const visible=panel.operations.filter(o=>o.face===face||o.through);
 const refList=references.filter(p=>p.face===face);
 const selectedMeasure=panel.operations.find(o=>o.id===measureId);
 const selectedMetrics=selectedMeasure&&!validateFeature(panel,selectedMeasure)?featureAreaPerimeter(selectedMeasure):null;
 const centreOptions=[...visible.map((o,i)=>({id:o.id,label:operationTag(o,panel.operations.indexOf(o))+' · '+featureLabel(o),p:toDisplay(panel,[o.x,o.y])})),...panel.legacyHoles.map((o,i)=>({id:'legacy-'+i,label:'Through hole '+(i+1),p:toDisplay(panel,[o.x,o.y])})),...refList.map(p=>({id:p.id,label:p.label.split(' — ')[0]+' (reference)',p:toDisplay(panel,[p.x,p.y])}))];
 const isProfile=values.kind==='rectangle'||values.kind==='groove';
 function set<K extends keyof Values>(key:K,value:Values[K]){setValues(v=>({...v,[key]:value}));setError('');}
 function place(p:Point2){const [x,y]=toDatum(panel,p);setValues(v=>({...v,x:fmt(x),y:fmt(y)}));setXDraft(null);setYDraft(null);setError('');}
 function switchTool(next:Tool){
  setTool(next);setPoints([]);setError('');setEndpointMode(false);
  if(next==='measure'||next==='pan'){setView('2d');return;}
  if(next==='select'){setEditing(null);setChoice('');return;}
  setEditing(null);setArrayCount('1');setChoice('custom:'+(next==='bore'?'circle':next==='groove'?'groove':next==='mark'?'mark':'rectangle'));
  const kind=next==='bore'?'circle':next==='groove'?'groove':next==='mark'?'mark':'rectangle';
  setValues(v=>{
   const base:Values={...defaults(v.face),kind,purpose:next==='bore'?'Bore':next==='cutout'?'Cut-out':next==='pocket'?'Pocket':next==='groove'?'LED groove':'Location mark',through:next==='cutout'};
   if(next!=='groove')return base;
   const groove=defaultLEDGroove(panel);
   return {...base,x:fmt(groove.x),y:fmt(groove.y),width:fmt(groove.width),height:fmt(groove.height),depth:fmt(groove.depth),angle:fmt(groove.angle??0)};
  });
 }
 function select(op:MachiningOperation){if(isHangingRailDrilling(op)){setValues(fromOp(op));setEditing(null);setTool('measure');setMeasureId(op.id);setChoice('');setPoints([]);setError('');return;}setValues(fromOp(op));setEditing(op.id);setTool('select');setChoice('existing');setPoints([]);setEndpointMode(false);setArrayCount('1');setError('');}
 function chooseFace(next:MachiningFace){setEditing(null);setValues(defaults(next));setTool('select');setChoice('');setPoints([]);setEndpointMode(false);setError('');}
 function updateCentre(axis:'x'|'y',s:string){
  const n=number(s),value=axis==='x'&&edgeX==='right'&&Number.isFinite(n)?fmt(dw-n):axis==='y'&&edgeY==='far'&&Number.isFinite(n)?fmt(dh-n):s;
  const [a,b]=toDatum(panel,[1,0]),key=axis==='x'?(a===1?'x':'y'):(b===1?'x':'y');set(key,value);
 }
 const [displayX,displayY]=toDisplay(panel,[number(values.x),number(values.y)]);
 const shownX=Number.isFinite(displayX)?fmt(edgeX==='right'?dw-displayX:displayX):'',shownY=Number.isFinite(displayY)?fmt(edgeY==='far'?dh-displayY:displayY):'';
 // Keep text entry in the reference datum to avoid dropping incomplete decimal input.
 const [xDraft,setXDraft]=useState<string|null>(null),[yDraft,setYDraft]=useState<string|null>(null);
 function setEnds(next:string[]){setEndpoints(next);const ns=next.map(number);if(ns.every(Number.isFinite)&&Math.hypot(ns[2]-ns[0],ns[3]-ns[1])>1e-8){const p=grooveFromEndpoints(toDatum(panel,[ns[0],ns[1]]),toDatum(panel,[ns[2],ns[3]]));setValues(v=>({...v,x:fmt(p.x),y:fmt(p.y),width:fmt(p.width),angle:fmt(p.angle)}));}}
 function useEndpoints(){setView('2d');setEndpointMode(true);setPoints([]);if(Number.isFinite(pending.x)&&Number.isFinite(pending.y)&&pending.width>0){const e=grooveEndpoints(pending);setEndpoints([...toDisplay(panel,e.start),...toDisplay(panel,e.end)].map(fmt));}else setEndpoints(['','','','']);}
 function clicked(p:Point2){
  if(tool==='measure'){setPoints(old=>mode==='ordinate'?[p]:mode==='chain'||mode==='baseline'?[...old.slice(0,49),p]:old.length>=(mode==='angle'?3:2)?[p]:[...old,p]);return;}
  if(!isMachining)return;
  if(endpointMode&&values.kind==='groove'){
   if(points.length!==1){setPoints([p]);setEndpoints([fmt(p[0]),fmt(p[1]),'','']);return;}
   if(Math.hypot(p[0]-points[0][0],p[1]-points[0][1])<.001)return;
   setEnds([...points[0],...p].map(fmt));setPoints([]);return;
  }
  place(p);
 }
 function apply(){
  if(!valid){setError(placementError||'Enter valid machining dimensions.');return;}
  // Existing generated operations retain their original provenance and stale
  // hardware signature. Copies/new operations are independent manual features.
  const next=drafts.map((o,i)=>({...(!i&&existing?existing:{}),...o,id:existing&&!i?existing.id:crypto.randomUUID()}));
  onChange(existing?panel.operations.map(o=>o.id===existing.id?next[0]:o):[...panel.operations,...next],panel.record?.signature??panel.signature);
  if(existing){setValues(fromOp(next[0]));setEditing(next[0].id);setTool('select');}
  else{setValues(v=>({...v,x:'',y:''}));setPoints([]);setEndpoints(['','','','']);}
  setError('');
 }
 function duplicate(){if(!existing)return;setEditing(null);setTool(toolFor(existing));setChoice('existing');setValues({...fromOp(existing),x:'',y:''});setArrayCount('1');setError('');}
 function mirror(axis:'horizontal'|'vertical'){if(!existing)return;setValues(fromOp(mirrorFeature(panel,existing,axis)));setError('');}
 function remove(){if(!existing)return;onChange(panel.operations.filter(o=>o.id!==existing.id),panel.record?.signature??panel.signature);switchTool('select');}
 const m=points.length>=2?measurePoints(mode==='baseline'?points[0]:points[points.length-2],points[points.length-1]):null;
 const angle=mode==='angle'&&points.length===3?measurePoints(points[0],points[1],points[2]).angle:null;
 const chain=points.slice(1).reduce((sum,p,i)=>sum+measurePoints(points[i],p).length,0);
 const grooveStyle=values.roundStart?(values.roundEnd?'both':'start'):(values.roundEnd?'end':'square');
 const clearance=selectedMeasure&&!validateFeature(panel,selectedMeasure)&&selectedMeasure.kind!=='mark'?(()=>{const [a,b,c,d]=featureBounds(selectedMeasure);return Math.min(a,b,panel.part.length-c,panel.part.width-d);})():null;
 const viewport=<TechnicalPanelView appearance={appearance} panel={panel} face={face} references={references} pending={isMachining&&endpointsValid?drafts:[]} centre={isMachining?centre:undefined} selected={editing} interaction={tool==='measure'?'measure':tool==='pan'?'pan':tool==='select'&&!existing?'select':'place'} snap={snap} grid={grid} gridSize={gridSize} showReferences={showRefs} showDimensions={showDimensions} measureMode={mode} points={tool==='measure'||endpointMode?points:[]} onPoint={clicked} onPick={select}/>;
 return <div className="dj-tech-editor">
  <div className="dj-tech-toolbar" role="toolbar" aria-label="Machining tools">
   {toolbar.map(({id,title,icon:Icon})=><button type="button" className="dj-tech-tool" key={id} aria-pressed={tool===id} title={title} onClick={()=>switchTool(id)}><Icon size={18}/><span>{title}</span></button>)}
   <span className="dj-tech-divider"/>
   <button type="button" className="dj-tech-tool" disabled={!canUndo} onClick={undo} title="Undo"><Undo2 size={17}/><span>Undo</span></button>
   <button type="button" className="dj-tech-tool" disabled={!canRedo} onClick={redo} title="Redo"><Redo2 size={17}/><span>Redo</span></button>
   <span className="dj-tech-divider"/>
   <div className="dj-tech-icon-group"><button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}>2D</button><button type="button" aria-pressed={view==='3d'} disabled={tool==='measure'||tool==='pan'} onClick={()=>setView('3d')}>3D</button></div>
  </div>
  <div className="dj-tech-layout">
   <aside className="dj-tech-tree">
    <div style={{marginBottom:10}}><strong className="dj-tech-heading">In drawing</strong>{contextImage?<img src={contextImage} alt="Selected panel outlined in gold in its actual drawing position" style={{width:'100%',display:'block',borderRadius:4}}/>:<small>Drawing preview requires an open 3D workspace.</small>}<button type="button" onClick={()=>setContextImage(contextPreview?.())}>Refresh position</button><small>{appearance.name} · gold outline identifies this panel</small></div><strong className="dj-tech-heading">Operations <span>{panel.operations.length}</span></strong>{panel.operations.some(isHangingRailDrilling)&&<small>Hanging rail pilot holes are automatic. Select a hole to inspect it; change the diameter, depth or position in the Hanging Rail tool.</small>}
    <div className="dj-tech-tree-items">
     {panel.operations.map((op,i)=><button type="button" key={op.id} aria-pressed={editing===op.id} onClick={()=>{if(tool==='measure'){setMeasureId(op.id);setValues(v=>({...v,face:op.face}));}else select(op);}} title={featureDescription(op,t)}><span className="dj-tech-operation-id">{operationTag(op,i)}</span><span>{featureLabel(op)}<small>Face {op.face} · {op.kind==='mark'?'Reference':op.through?'Through':fmt(op.depth)+' mm'}</small></span></button>)}
     {references.map((p,i)=><button type="button" key={p.id} onClick={()=>{if(tool==='measure'){setValues(v=>({...v,face:p.face}));setPoints([toDisplay(panel,[p.x,p.y])]);}else if(isMachining&&!existing){setValues(v=>({...v,face:p.face,x:fmt(p.x),y:fmt(p.y)}));}else{switchTool('mark');setValues(v=>({...v,face:p.face,x:fmt(p.x),y:fmt(p.y),purpose:p.label.split(' — ')[0]}));}}}><span className="dj-tech-operation-id is-reference">R{String(i+1).padStart(3,'0')}</span><span>{p.label.split(' — ')[0]}<small>Unconfirmed · Face {p.face}</small></span></button>)}
     {!panel.operations.length&&!references.length&&<small className="dj-tech-empty">No operations. Choose a tool.</small>}
    </div>
    <details className="dj-dissect-details"><summary>Layers</summary><div className="dj-quick-fields"><label className="dj-reference-check"><input type="checkbox" checked={showRefs} onChange={e=>setShowRefs(e.target.checked)}/> Hardware references</label><label className="dj-reference-check"><input type="checkbox" checked={showDimensions} onChange={e=>setShowDimensions(e.target.checked)}/> Dimensions / IDs</label></div></details>
   </aside>
   <section className="dj-tech-stage">
    <div className="dj-tech-stage-head"><div><strong>{panel.label}</strong><small>{fmt(dw)} × {fmt(dh)} × {fmt(t)} mm</small></div><select aria-label="Machining face" value={face} onChange={e=>chooseFace(e.target.value as MachiningFace)}><option value="A">A — {panel.faceA}</option><option value="B">B — {panel.faceB}</option></select></div>
    <div className="dj-tech-stage-body">{view==='2d'?viewport:<DissectPanel3D appearance={appearance} panel={panel} hardwarePositions={showRefs?references:[]} face={face} placing={isMachining} pending={valid&&drafts.length===1?drafts[0]:undefined} onPosition={(x,y)=>clicked(toDisplay(panel,[Math.round(x*20)/20,Math.round(y*20)/20]))} onPick={select} fallback={viewport}/>}</div>
    <div className="dj-tech-precision-bar"><button type="button" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}><Grid3X3 size={15}/> Grid</button><select aria-label="Grid spacing" value={gridSize} onChange={e=>setGridSize(Number(e.target.value))}>{[5,10,25,50,100].map(n=><option key={n} value={n}>{n} mm</option>)}</select><Magnet size={15}/><select aria-label="Snap mode" value={snap} onChange={e=>setSnap(e.target.value as SnapMode)}><option value="smart">Smart snap</option><option value="centre">Centres</option><option value="edge">Edges</option><option value="grid">Grid</option><option value="off">Free point</option></select><small>mm · {face==='B'?'Reference face datum; 3D mirrored':'Reference datum'}</small></div>
   </section>
   <aside className="dj-tech-properties">
    {tool==='measure'?<>
     <strong className="dj-tech-heading">Measure</strong>
     <label>Mode<select value={mode} onChange={e=>{setMode(e.target.value as MeasureMode);setPoints([]);}}><option value="distance">Aligned distance</option><option value="horizontal">Horizontal distance</option><option value="vertical">Vertical distance</option><option value="ordinate">Ordinate / edge offsets</option><option value="angle">Angle (3 points)</option><option value="chain">Chain dimension</option><option value="baseline">Baseline dimension</option></select></label>
     <small>{mode==='ordinate'?'Select any point for its edge offsets.':mode==='angle'?'Select first point, vertex, then third point.':mode==='chain'||mode==='baseline'?'Keep selecting points.':'Select two points, centres or edges.'}</small>
     {points.length>0&&<div className="dj-tech-readouts">{points.slice(-3).map((p,i)=><div key={i}><span>Point {Math.max(1,points.length-2)+i}</span><b>{fmt(p[0])}, {fmt(p[1])}</b></div>)}
      {mode==='ordinate'&&<><div><span>Left / right</span><b>{fmt(points[0][0])} / {fmt(dw-points[0][0])}</b></div><div><span>{datum.nearLabel} / {datum.farLabel}</span><b>{fmt(points[0][1])} / {fmt(dh-points[0][1])}</b></div></>}
      {m&&<><div><span>Aligned</span><b>{fmt(m.length)} mm</b></div><div><span>Horizontal</span><b>{fmt(m.dx)} mm</b></div><div><span>Vertical</span><b>{fmt(m.dy)} mm</b></div>{mode==='chain'&&<div><span>Total chain</span><b>{fmt(chain)} mm</b></div>}{angle!==null&&<div><span>Angle</span><b>{fmt(angle)}°</b></div>}</>}
     </div>}
     <button type="button" onClick={()=>setPoints([])}>Clear measurement</button>
     <label>Feature inspection<select value={measureId} onChange={e=>setMeasureId(e.target.value)}><option value="">Select an operation</option>{panel.operations.map((o,i)=><option key={o.id} value={o.id}>{operationTag(o,i)} · {featureLabel(o)}</option>)}</select></label>
     {selectedMeasure&&selectedMetrics&&<div className="dj-tech-readouts"><div><span>Dimensions</span><b>{featureSize(selectedMeasure)}</b></div><div><span>Depth</span><b>{fmt(featureDepth(selectedMeasure,t))} mm</b></div><div><span>Remaining</span><b>{fmt(t-featureDepth(selectedMeasure,t))} mm</b></div><div><span>Area</span><b>{fmt(selectedMetrics.area)} mm²</b></div><div><span>Perimeter</span><b>{fmt(selectedMetrics.perimeter)} mm</b></div><div><span>Volume</span><b>{fmt(selectedMetrics.area*featureDepth(selectedMeasure,t))} mm³</b></div>{clearance!==null&&<div><span>Blank edge clearance</span><b>{fmt(clearance)} mm</b></div>}</div>}
    </>:isMachining?<>
     <strong className="dj-tech-heading">{existing?'Edit '+operationTag(existing,panel.operations.indexOf(existing)):tool==='bore'?'Bore':tool==='cutout'?'Cut-out':tool==='pocket'?'Pocket':tool==='groove'?'Groove / channel':'Reference'}</strong>
     <small>Click the visible panel face to place or reposition the centre, then enter dimensions and confirm. Free point gives 0.05 mm precision.</small><label>Location<select value="" onChange={e=>{const p=centreOptions.find(o=>o.id===e.target.value);if(p)place(p.p);}}><option value="">Click panel or select centre</option>{centreOptions.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
     {values.kind==='groove'&&<div className="dj-tech-icon-group"><button type="button" aria-pressed={!endpointMode} onClick={()=>{setEndpointMode(false);setPoints([]);}}>Centre / length</button><button type="button" aria-pressed={endpointMode} onClick={useEndpoints}>Start / end</button></div>}
     {endpointMode&&values.kind==='groove'?<><small>Click two extremities of the overall groove length or enter coordinates (reference view).</small><div className="dj-tech-fields">{['Start across','Start height','End across','End height'].map((name,i)=><Field key={name} label={name+' (mm)'} value={endpoints[i]} onChange={v=>setEnds(endpoints.map((s,j)=>i===j?v:s))}/>)}</div></>:<div className="dj-tech-fields">
      <label><select aria-label="Horizontal reference edge" value={edgeX} onChange={e=>{setEdgeX(e.target.value as 'left'|'right');setXDraft(null);}}><option value="left">From {edgeLabels(panel).left.toLowerCase()} (mm)</option><option value="right">From {edgeLabels(panel).right.toLowerCase()} (mm)</option></select><input aria-label="Horizontal centre" type="number" step=".05" inputMode="decimal" value={xDraft??shownX} onFocus={()=>setXDraft(shownX)} onBlur={()=>setXDraft(null)} onChange={e=>{setXDraft(e.target.value);updateCentre('x',e.target.value);}}/></label>
      <label><select aria-label="Vertical reference edge" value={edgeY} onChange={e=>{setEdgeY(e.target.value as 'near'|'far');setYDraft(null);}}><option value="near">From {datum.nearLabel.toLowerCase()} (mm)</option><option value="far">From {datum.farLabel.toLowerCase()} (mm)</option></select><input aria-label="Vertical centre" type="number" step=".05" inputMode="decimal" value={yDraft??shownY} onFocus={()=>setYDraft(shownY)} onBlur={()=>setYDraft(null)} onChange={e=>{setYDraft(e.target.value);updateCentre('y',e.target.value);}}/></label>
     </div>}
     {centre&&<div className="dj-tech-centres">{[[edgeLabels(panel).left,left],[edgeLabels(panel).right,dw-left],[datum.nearLabel,bottom],[datum.farLabel,dh-bottom]].map(([label,n])=><span key={String(label)}>{label} <b>{fmt(Number(n))}</b></span>)}</div>}
     {values.kind==='circle'&&<Field label="Diameter (mm)" value={values.diameter} onChange={s=>set('diameter',s)} min={.05}/>}
     {isProfile&&<><div className="dj-tech-fields">
      {!(endpointMode&&values.kind==='groove')&&<Field label={values.kind==='groove'?'Overall length (mm)':'X size (mm)'} value={values.width} onChange={s=>set('width',s)} min={.05}/>}
      <Field label={values.kind==='groove'?'Channel width (mm)':'Y size (mm)'} value={values.height} onChange={s=>set('height',s)} min={.05}/>
      {!(endpointMode&&values.kind==='groove')&&<><Field label="Rotation from datum X (°)" value={values.angle} onChange={s=>set('angle',s)}/>{values.kind==='groove'&&<div className="dj-tech-icon-group"><button type="button" onClick={()=>set('angle',String(grooveFromEndpoints(toDatum(panel,[0,0]),toDatum(panel,[1,0])).angle))}>Across</button><button type="button" onClick={()=>set('angle',String(grooveFromEndpoints(toDatum(panel,[0,0]),toDatum(panel,[0,1])).angle))}>Up / down</button></div>}</>}
      {values.kind==='rectangle'&&<Field label="Corner radius (mm)" value={values.radius} placeholder="0 = square" onChange={s=>set('radius',s)} min={0}/>}
     </div>
     {values.kind==='groove'&&<><label>End profile<select value={grooveStyle} onChange={e=>{const s=e.target.value;setValues(v=>({...v,roundStart:s==='start'||s==='both',roundEnd:s==='end'||s==='both',radius:''}));}}><option value="square">Square both ends</option><option value="both">Rounded both ends</option><option value="start">Rounded start only</option><option value="end">Rounded end only</option></select></label>{(values.roundStart||values.roundEnd)&&<Field label="End corner radius (mm)" placeholder="Auto = half width" value={values.radius} onChange={s=>set('radius',s)} min={.05}/>}</>}
     </>}
     {values.kind!=='mark'&&<><div className="dj-tech-icon-group"><button type="button" aria-pressed={!values.through} onClick={()=>set('through',false)}>Blind</button><button type="button" aria-pressed={values.through} onClick={()=>set('through',true)}>Through</button></div>{values.through?<div className="dj-tech-readouts"><div><span>Depth</span><b>{fmt(t)} mm</b></div></div>:<Field label="Depth (mm)" value={values.depth} onChange={s=>set('depth',s)} min={.05} max={t}/>}</>}
     {values.kind!=='mark'&&Number(values.depth)>0&&!values.through&&<small>Material remaining: {fmt(t-Number(values.depth))} mm</small>}
     {!existing&&values.kind!=='mark'&&<details className="dj-dissect-details"><summary>Array / repeat</summary><div className="dj-quick-fields"><div className="dj-tech-fields"><Field label="Quantity" value={arrayCount} onChange={setArrayCount} min={1} max={50}/><Field label="Across pitch (mm)" value={pitchX} onChange={setPitchX}/><Field label="Vertical pitch (mm)" value={pitchY} onChange={setPitchY}/></div></div></details>}
     <button type="button" className="dj-tech-primary" disabled={!valid} onClick={apply}>{existing?'Update operation':count>1?'Add '+count+' operations':values.kind==='mark'?'Place reference':'Add operation'}</button>
     {existing&&<div className="dj-tech-edit-actions"><button type="button" title="Duplicate" onClick={duplicate}><Copy size={15}/> Copy</button><button type="button" title="Mirror across panel width" onClick={()=>mirror('horizontal')}><FlipHorizontal2 size={15}/> Mirror X</button><button type="button" title="Mirror across panel height" onClick={()=>mirror('vertical')}><FlipVertical2 size={15}/> Mirror Y</button><button type="button" onClick={remove}><Trash2 size={15}/> Delete</button></div>}
     {(error||placementError&&centre)&&<small role="status" className="dj-tech-warning">{error||placementError}</small>}{!endpointsValid&&<small className="dj-tech-warning">Set two distinct groove endpoints.</small>}
     <details className="dj-dissect-details"><summary>Operation details</summary><div className="dj-quick-fields"><label>Label<input value={values.purpose} onChange={e=>set('purpose',e.target.value)} maxLength={120}/></label>{values.kind!=='mark'&&<label className="dj-reference-check"><input type="checkbox" checked={values.edged} onChange={e=>set('edged',e.target.checked)}/> Finish internal edges</label>}{existing?.hardwareSource&&<small>Generated hardware hole; saving the hardware pattern again may replace it.</small>}</div></details>
    </>:<>
     <strong className="dj-tech-heading">Properties</strong><small>{tool==='pan'?'Drag the viewport to pan.':'Select an operation or choose a machining tool.'}</small>
     <div className="dj-tech-readouts"><div><span>Across</span><b>{fmt(dw)} mm</b></div><div><span>Height / depth</span><b>{fmt(dh)} mm</b></div><div><span>Thickness</span><b>{fmt(t)} mm</b></div><div><span>Operations</span><b>{panel.operations.length}</b></div></div>
    </>}
    <details className="dj-dissect-details"><summary>Named fittings &amp; templates</summary><div className="dj-quick-fields"><MachiningPresets values={values} choice={choice} onApply={(shape,id)=>{setChoice(id);setEditing(null);setTool(toolFor(shape));setPoints([]);setEndpointMode(false);setValues(v=>({...v,...shape,angle:shape.angle??'0',radius:shape.radius??'',roundStart:Boolean(shape.roundStart),roundEnd:Boolean(shape.roundEnd)}));setError('');}}/><small>Catalogue names are not manufacturer drilling templates. Confirm dimensions.</small></div></details>
    {hardwareSettings}
    {issues.length>0&&<details className="dj-dissect-details" open><summary>Review required ({issues.length})</summary><div className="dj-quick-fields">{issues.map((s,i)=><small key={i} className="dj-tech-warning">{s}</small>)}<button type="button" disabled={panel.operations.some(op=>Boolean(validateFeature(panel,op)))} onClick={()=>onChange(panel.operations,panel.signature)}>Confirm reviewed dimensions</button></div></details>}
    <details className="dj-dissect-details"><summary>Datum &amp; export</summary><div className="dj-quick-fields"><small>{panel.datum}</small><small>Coordinates are in the shared reference face datum. Advanced contours are retained in geometry and workshop exports; machine XML requires a verified postprocessor mapping. Save the drawing to retain changes.</small></div></details>
   </aside>
  </div>
 </div>;
}
export default function DissectUnit({unit,size,fillers,onChange,onEdgingChange,onRename,initialPanel,contextPreview}:{contextPreview?:(panelKey:string)=>string|undefined;initialPanel?:string;unit:ReferenceDesign;size:UnitDimensions;fillers:{height:number;width:number;thickness:number}[];onChange:(map:PanelMachiningMap)=>void;onEdgingChange:(key:string,edge:PartEdge,size?:EdgeBandSize)=>void;onRename:(key:string,name:string)=>void}){
 const panels=machiningPanels(unit,size,fillers),hardware=hardwareReferencePositions(unit,size,panels);
 const [selection,setSelection]=useState(panels.find(p=>p.key===initialPanel)?.key??panels.find(p=>p.part.name==='Doors'&&(p.operations.length||hardware[p.key]?.length))?.key??panels.find(p=>p.operations.length||hardware[p.key]?.length)?.key??panels[0]?.key??'');
 const selected=panels.find(p=>p.key===selection)??panels[0];
 const front=selected&&(['Doors','Drawer front','Plinth','Cornice','Corner filler'].includes(selected.part.name)||selected.part.name.startsWith('Door frame '));
 const finishId=front?unit.finishes?.front??unit.finishes?.body:unit.finishes?.body;
 const custom=front?unit.finishImages?.front??(unit.finishes?.front?undefined:unit.finishImages?.body):unit.finishImages?.body;
 const finish=drawingFinish(finishId),[generated,setGenerated]=useState<string|undefined>();
 useEffect(()=>{setGenerated(undefined);if(!finish?.pattern||finish.polyHavenAsset||isFinishImage(custom))return;const map=finishTexture(finish.pattern);if(map){setGenerated((map.image as HTMLCanvasElement).toDataURL('image/png'));map.dispose();}},[finish?.pattern,finish?.polyHavenAsset,custom?.data]);
 const appearance:PanelAppearance={color:finish?.color??'#ffffff',name:isFinishImage(custom)?custom.name:finish?.name??'White',image:isFinishImage(custom)?custom.data:finish?.polyHavenAsset?polyHavenMapUrl(finish.polyHavenAsset,'diff',true,'1k'):generated,horizontalGrain:isFinishImage(custom)?custom.turned!==Boolean(selected&&['Top panel','Bottom panel','Fixed shelves'].includes(selected.part.name)):Boolean(selected&&['Top panel','Bottom panel','Fixed shelves'].includes(selected.part.name)),photo:Boolean(isFinishImage(custom)||finish?.polyHavenAsset)};
 const orphaned=Object.entries(unit.panelMachining??{}).filter(([key,r])=>r.operations.length&&!panels.some(p=>p.key===key));
 const history=useRef<{past:PanelMachiningMap[];future:PanelMachiningMap[]}>({past:[],future:[]});
 const [revision,setRevision]=useState(0);
 function commit(map:PanelMachiningMap){history.current.past=[...history.current.past.slice(-49),unit.panelMachining??{}];history.current.future=[];onChange(map);}
 function undo(){const map=history.current.past.pop();if(!map)return;history.current.future.push(unit.panelMachining??{});onChange(map);setRevision(n=>n+1);}
 function redo(){const map=history.current.future.pop();if(!map)return;history.current.past.push(unit.panelMachining??{});onChange(map);setRevision(n=>n+1);}
 if(!selected)return <p>No physical panels are available.</p>;
 const change=(operations:MachiningOperation[],signature:string)=>{operations=operations.filter(op=>!isHangingRailDrilling(op));const map={...unit.panelMachining};if(operations.length)map[selected.key]={operations,signature,label:selected.label};else delete map[selected.key];commit(map);};
 return <div className="dj-quick-fields dj-dissect dj-tech-workspace">
  <div className="dj-tech-topline"><label>Panel<select value={selected.key} onChange={e=>setSelection(e.target.value)}>{panels.map(p=><option key={p.key} value={p.key}>{p.label} · {fmt(p.part.length)} × {fmt(p.part.width)} × {fmt(p.part.thickness)} mm</option>)}</select></label><small>TECHNICAL MACHINING · mm</small></div>
  <PieceNameField key={selected.key+':'+selected.label} name={selected.label} onRename={name=>onRename(selected.key,name)}/>
  <details className="dj-dissect-details"><summary>Edging · {partEdges.filter(edge=>selected.part.edgingSizes?.[edge]).length}/4 sides</summary><small>Cut orientation: top and bottom run along the displayed cutting length; left and right run along the cutting width. Each change applies only to this physical panel.</small><div className="dj-reference-dimensions" style={{marginTop:8}}>{partEdges.map(edge=><EdgeBandSizePicker key={selected.key+edge} label={partEdgeLabels[edge]+(edge==='top'||edge==='bottom'?' (length)':' (width)')} emptyLabel="No edging" size={selected.part.edgingSizes?.[edge]} onChange={value=>onEdgingChange(selected.key,edge,value)}/>)}</div></details>
  {orphaned.length>0&&<details className="dj-dissect-details"><summary>Removed panels ({orphaned.length}) — review before export</summary><div className="dj-quick-fields">{orphaned.map(([key,r])=><div key={key}><small>{r.label}: {r.operations.length} saved operations</small><button type="button" onClick={()=>{if(!window.confirm('Delete machining saved for this removed panel?'))return;const map={...unit.panelMachining};delete map[key];commit(map);}}>Delete records</button></div>)}</div></details>}
  <PanelEditor appearance={appearance} contextPreview={()=>contextPreview?.(selected.key)} key={selected.key+':'+revision} panel={selected} references={hardware[selected.key]??[]} hardwareSettings={<HardwareDrilling unit={unit} size={size} fillers={fillers} onApply={(map,key)=>{commit(map);setSelection(key);}}/>} onChange={change} canUndo={history.current.past.length>0} canRedo={history.current.future.length>0} undo={undo} redo={redo}/>
 </div>;
}


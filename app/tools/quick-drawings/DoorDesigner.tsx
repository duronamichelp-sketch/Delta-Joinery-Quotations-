'use client';
import {useState} from 'react';
import {doorFronts,doorFrameParts,defaultDoorFrame,shelfMm,unitDimensions,type DoorFrame,type PlanUnit,type ReferenceDesign} from '../../../lib/quickDrawings';
import {hingeTypes,doorMotion,doorSwingPose,doorSwingFootprint,doorSwingInterference,movingParts,type HingeType} from '../../../lib/quickDrawMotion';
import {machiningPanels} from '../../../lib/quickDrawMachining';
import {initialDoorDesign,applyDoorDesign,type DoorDesign,type DoorLeafDesign} from '../../../lib/quickDrawDoorDesign';

type Props={item:PlanUnit;fillers:{height:number;width:number;thickness:number}[];onInstall:(unit:ReferenceDesign,holes:number)=>void;onCancel:()=>void};
const mm=(v:number)=>Number.isFinite(v)?shelfMm(v)+' mm':'—';
export default function DoorDesigner({item,fillers,onInstall,onCancel}:Props){
 const makeFrame=():DoorFrame=>({...defaultDoorFrame,jambWidth:Math.min(defaultDoorFrame.jambWidth,item.size.width/5),headWidth:Math.min(defaultDoorFrame.headWidth,item.size.height/5),bottomWidth:Math.min(defaultDoorFrame.bottomWidth,item.size.height/5),depth:Math.max(defaultDoorFrame.depth,item.size.thickness)});
 const [draft,setDraft]=useState<DoorDesign>(()=>{const d=initialDoorDesign(item.unit,item.size);return item.unit.doorLayout?d:{...d,layout:{...d.layout,frame:makeFrame()}};});
 const [selected,setSelected]=useState(0);
 const [face,setFace]=useState<'A'|'B'|'swing'>('A');
 const [angles,setAngles]=useState<number[]>([0,0]);
 const result=applyDoorDesign(item.unit,draft,fillers);
 const previewUnit=result.unit??{...item.unit,doors:String(draft.count),doorLayout:draft.layout,doorHandles:draft.leaves.map(l=>l.handleSide) as ReferenceDesign['doorHandles']};
 const size=unitDimensions(previewUnit),fronts=size?doorFronts(size):[],parts=size?movingParts(previewUnit,size).filter(p=>p.kind==='door'):[];
 const mach=result.unit&&size?machiningPanels(result.unit,size,fillers):[];
 const leaf=draft.leaves[selected],front=fronts[selected],frame=draft.layout.frame;
 const cutFrame=size?doorFrameParts(size):[];
 const currentAngles=parts.map((p,i)=>Math.min(angles[i]??0,doorMotion(previewUnit,p).maxAngle));
 const footprint=size?parts.map((p,i)=>doorSwingFootprint(size,p,currentAngles[i])):[];
 const interference=Boolean(size&&doorSwingInterference(size,parts,currentAngles));
 const swingMinZ=Math.min(-10,...footprint.flatMap(p=>p.map(v=>v[1])),...cutFrame.map(f=>f.z),-item.size.width*.25);
 const swingScale=Math.min(300/item.size.width,235/Math.max(1,-swingMinZ+40));
 const swingX=(x:number)=>190+(x-item.size.width/2)*swingScale;
 const swingZ=(z:number)=>35+(40-z)*swingScale;
 const points=(p:[number,number][])=>p.map(([x,z])=>swingX(x)+','+swingZ(z)).join(' ');
 const setAngle=(index:number,value:number)=>setAngles(a=>a.map((n,i)=>i===index?value:n));
 const allAngles=(value:number)=>setAngles([value,value]);
 const patch=(p:Partial<DoorDesign>)=>setDraft(d=>({...d,...p}));
 const layout=(p:Partial<DoorDesign['layout']>)=>setDraft(d=>({...d,layout:{...d.layout,...p}}));
 const changeLeaf=(p:Partial<DoorLeafDesign>)=>setDraft(d=>({...d,leaves:d.leaves.map((l,i)=>i===selected?{...l,...p}:l)}));
 const framePatch=(p:Partial<DoorFrame>)=>layout({frame:{...(frame??makeFrame()),...p}});
 const handle=(p:Partial<DoorLeafDesign['handle']>)=>changeLeaf({handle:{...leaf.handle,...p}});
 const hinge=(p:Partial<DoorLeafDesign['hinge']>)=>changeLeaf({hinge:{...leaf.hinge,...p}});
 const scale=Math.min(300/item.size.width,285/item.size.height),left=190-item.size.width*scale/2,top=20+(285-item.size.height*scale)/2;
 const input=(label:string,value:number,set:(n:number)=>void,min=0)=> <label>{label}<input type="number" step=".05" min={min} value={Number.isFinite(value)?value:''} onChange={e=>set(e.target.value===''?NaN:Number(e.target.value))}/></label>;
 return <div className="dj-drawer-designer dj-door-designer">
  <section className="dj-drawer-preview">
   <div className="dj-drawer-preview-title"><strong>Unit {item.index+1} · {draft.layout.mode==='internal'?'Inset doors':'External doors'}</strong><span>{draft.count} {draft.count===1?'door':'doors'}</span></div>
   <div className="dj-reference-actions"><button type="button" aria-pressed={face==='A'} onClick={()=>setFace('A')}>Front / handles</button><button type="button" aria-pressed={face==='B'} onClick={()=>setFace('B')}>Back / hinges</button><button type="button" aria-pressed={face==='swing'} onClick={()=>setFace('swing')}>Swing test</button></div>
   <div className="dj-drawer-visual">
    {face==='swing'?<div className="dj-door-swing-test">
     <svg viewBox="0 0 380 308" role="img" aria-label="Top view of door frame, hinge pivots and swinging door leaves">
      {size&&<>
       <rect x={swingX(0)} y={swingZ(36)} width={size.width*swingScale} height={36*swingScale} fill="#303c49" stroke="#90a3b8"/>
       {cutFrame.filter(f=>f.id.endsWith('jamb')).map(f=><rect key={f.id} x={swingX(f.x)} y={swingZ(f.z+f.depth)} width={f.width*swingScale} height={f.depth*swingScale} fill="#9aa7ad" stroke="#e1e6e9"/>)}
       {parts.map((p,i)=>{
        const pose=doorSwingPose(size,p,currentAngles[i]);
        return <g key={p.id}><polygon points={points(doorSwingFootprint(size,p,0))} fill="none" stroke="#a8b8c2" strokeDasharray="4 3"/><polygon points={points(footprint[i])} fill={selected===i?'#dddcd5':'#abb9be'} stroke={interference?'#ef7777':selected===i?'#f4af55':'#8497a4'} strokeWidth="1.5" onClick={()=>setSelected(i)} style={{cursor:'pointer'}}/><circle cx={swingX(pose.x)} cy={swingZ(pose.z)} r="3.5" fill="#f4af55" stroke="#20252d"/><title>{p.label}: {Math.round(currentAngles[i])} degrees</title></g>;
       })}
       <text x="190" y="21" fontSize="11" fill="#a8b8c2" textAnchor="middle">Carcass / frame opening</text>
       <text x="190" y="298" fontSize="11" fill="#a8b8c2" textAnchor="middle">Top view — outward swing</text>
      </>}
     </svg>
     <div className="dj-reference-actions"><button type="button" disabled={!size||!parts.length} onClick={()=>allAngles(0)}>Close all</button><button type="button" disabled={!size||!parts.length} onClick={()=>allAngles(90)}>Open all</button></div>
     {parts.map((p,i)=><label className="dj-door-swing-angle" key={p.id}>{p.label} · {Math.round(currentAngles[i])}°<input aria-label={p.label+' test angle'} type="range" min="0" max={doorMotion(previewUnit,p).maxAngle} value={currentAngles[i]} onChange={e=>setAngle(i,Number(e.target.value))}/></label>)}
     {interference?<p className="dj-drawer-error" role="alert">Door leaf interference in this position. Review the clearances.</p>:size&&parts.length>0&&<small>Leaf clearance in this position: clear of the other leaves and frame jambs.</small>}
     <small>Geometry preview only; hinge manufacturer's actual travel and surrounding furniture clearances must be checked.</small>
    </div>:<svg viewBox="0 0 380 354" role="img" aria-label="Cabinet elevation with doors and machining positions; dimensions use front-view datum">
     <rect x={left} y={top} width={item.size.width*scale} height={item.size.height*scale} fill="#303c49" stroke="#90a3b8"/>
     <rect x={left+item.size.thickness*scale} y={top+item.size.thickness*scale} width={(item.size.width-2*item.size.thickness)*scale} height={(item.size.height-2*item.size.thickness)*scale} fill="#19212b" stroke="#657583"/>
     {cutFrame.map(f=><rect key={f.id} x={left+f.x*scale} y={top+(item.size.height-f.y-f.height)*scale} width={f.width*scale} height={f.height*scale} fill="#b8c2c7" stroke="#485963"><title>{f.name} · {mm(f.width)} × {mm(f.height)} × {mm(f.depth)}</title></rect>)}
     {fronts.map((f,i)=>{
      const x=left+f.left*scale,y=top+(item.size.height-f.bottom-f.height)*scale;
      const panel=mach.find(p=>p.key==='doors:'+(i+1)),part=parts[i],motion=part?doorMotion(previewUnit,part):null;
      const select=()=>setSelected(i);
      return <g key={i}>
       <rect x={x} y={y} width={f.width*scale} height={f.height*scale} fill={selected===i?'#dddcd5':'#b8bab6'} stroke={selected===i?'#f4af55':'#5c6872'} strokeWidth={selected===i?2:1} onClick={select} style={{cursor:'pointer'}}/>
       {face==='B'&&motion&&part&&!draft.leaves[i].hinge.enabled&&motion.positions.map((cy,j)=><circle key={j} cx={x+(part.hingeSide==='right'?f.width-draft.leaves[i].hinge.cupOffset:draft.leaves[i].hinge.cupOffset)*scale} cy={y+(f.height-cy)*scale} r={Math.max(3,17.5*scale)} fill="none" stroke="#9d6835" strokeDasharray="3 2"/>)}
       {panel?.operations.filter(o=>o.kind==='circle'&&(o.face===face||o.through)).map(o=><circle key={o.id} cx={x+o.x*scale} cy={y+(f.height-o.y)*scale} r={Math.max(2,o.diameter*scale/2)} fill={o.through?'#222b37':'#a66a35'} stroke="#222b37" strokeWidth=".5"><title>{o.purpose} — X {mm(o.x)}, Y {mm(o.y)}, Ø {mm(o.diameter)}</title></circle>)}
       {f.width*scale>45&&<text x={x+f.width*scale/2} y={y+f.height*scale/2} textAnchor="middle" fill="#36424c" fontSize="10" pointerEvents="none">Door {i+1}</text>}
      </g>;
     })}
     {front&&<><path d={'M '+(left+front.left*scale)+' '+(top+item.size.height*scale+10)+' h '+front.width*scale} fill="none" stroke="#e96767" strokeWidth="1.5"/><text x={left+(front.left+front.width/2)*scale} y={top+item.size.height*scale+25} textAnchor="middle" fontSize="11" fill="#e96767">{mm(front.width)}</text></>}
    </svg>}
   </div>
   {front&&<div className="dj-drawer-summary"><div><small>Leaf width</small><strong>{mm(front.width)}</strong></div><div><small>Leaf height</small><strong>{mm(front.height)}</strong></div><div><small>Thickness</small><strong>{mm(item.size.thickness)}</strong></div></div>}
   {frame&&size&&<small>Frame opening: {mm(size.width-2*frame.jambWidth)} × {mm(size.height-frame.headWidth-frame.bottomWidth)} · {cutFrame.length} separate frame pieces.</small>}
   {draft.layout.mode==='internal'&&size&&draft.count>0&&<small>Fixed shelf front recess: {mm(size.depth-size.backThickness-size.shelfDepth)}.</small>}
   <small>Drilling coordinates: X from the left, Y from the bottom, viewed from the front on both faces. Dashed circles are hinge reference positions only.</small>
  </section>
  <section className="dj-drawer-controls">
   <label>Door type<select value={draft.layout.mode} onChange={e=>layout({mode:e.target.value as DoorDesign['layout']['mode']})}><option value="external">External — overlay carcass</option><option value="internal">Internal — inset between panels</option></select></label>
   <label>Number of doors<select value={draft.count} onChange={e=>{const count=Number(e.target.value) as DoorDesign['count'];patch({count});setSelected(0);}}><option value="0">No doors</option><option value="1">Single door</option><option value="2">Double doors</option></select></label>
   {draft.count>0&&<>
    <div className="dj-drawer-fields-pair">{input('Width clearance (mm)',draft.layout.widthClearance,n=>layout({widthClearance:n}),.05)}{input('Height clearance (mm)',draft.layout.heightClearance,n=>layout({heightClearance:n}),.05)}</div>
    {draft.layout.mode==='internal'&&input('Front setback (mm)',draft.layout.setback,n=>layout({setback:n}))}
    <strong>Door frame</strong>
    <label className="dj-reference-check"><input type="checkbox" checked={Boolean(frame)} onChange={e=>layout({frame:e.target.checked?makeFrame():undefined})}/> Build surrounding frame</label>
    {frame&&<>
     <div className="dj-drawer-fields-pair">{input('Jamb width (mm)',frame.jambWidth,n=>framePatch({jambWidth:n}),.05)}{input('Frame depth (mm)',frame.depth,n=>framePatch({depth:n}),.05)}</div>
     <div className="dj-drawer-fields-pair">{input('Head width (mm)',frame.headWidth,n=>framePatch({headWidth:n}),.05)}{input('Bottom rail width (0 = none)',frame.bottomWidth,n=>framePatch({bottomWidth:n}))}</div>
     <small>Full-height jambs, with head and bottom rail between. Frame fits the selected unit and is included in the cutting list and Dissect.</small>
    </>}
    <button type="button" onClick={()=>setFace('swing')}>Test opening and closing</button>
    <div className="dj-reference-actions">{Array.from({length:draft.count},(_,i)=><button type="button" key={i} aria-pressed={i===selected} onClick={()=>setSelected(i)}>Door {i+1}</button>)}</div>
    <label>Hinges on<select value={leaf.handleSide==='left'?'right':'left'} onChange={e=>changeLeaf({handleSide:e.target.value==='left'?'right':'left'})}><option value="left">Left edge</option><option value="right">Right edge</option></select></label>
    <strong>Handle drilling</strong>
    <label>Handle / fixing holes<select value={leaf.handle.count} onChange={e=>handle({count:Number(e.target.value) as 0|1|2})}><option value="0">None — handleless</option><option value="1">One hole — knob</option><option value="2">Two holes — pull handle</option></select></label>
    {leaf.handle.count>0&&<><div className="dj-drawer-fields-pair">{input('From handle edge to centre (mm)',leaf.handle.edgeOffset,n=>handle({edgeOffset:n}))}{input('Centre from bottom (mm)',leaf.handle.centreY,n=>handle({centreY:n}))}</div>
     {leaf.handle.count===2&&<div className="dj-drawer-fields-pair">{input('Hole centre spacing (mm)',leaf.handle.pitch,n=>handle({pitch:n}),.05)}<label>Direction<select value={leaf.handle.orientation} onChange={e=>handle({orientation:e.target.value as 'vertical'|'horizontal'})}><option value="vertical">Vertical</option><option value="horizontal">Horizontal</option></select></label></div>}
     {input('Through-hole diameter (mm)',leaf.handle.diameter,n=>handle({diameter:n}),.05)}</>}
    <strong>Hinges</strong>
    <label>Visual hinge hardware<select value={leaf.hingeType} onChange={e=>changeLeaf({hingeType:e.target.value as HingeType})}>{hingeTypes.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
    {leaf.hingeType!=='none'&&<>
     <div className="dj-drawer-fields-pair"><label>Hinge count<select value={leaf.hingeCount} onChange={e=>changeLeaf({hingeCount:Number(e.target.value)})}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>{input('Top / bottom hinge centres (mm)',leaf.hingeInset,n=>changeLeaf({hingeInset:n}))}</div>
     {input('Cup centre from hinged edge (mm)',leaf.hinge.cupOffset,n=>hinge({cupOffset:n}),.05)}
     <label className="dj-reference-check"><input type="checkbox" checked={leaf.hinge.enabled} onChange={e=>{hinge({enabled:e.target.checked});if(e.target.checked)setFace('B');}}/> Drill measured hinge pattern on back face</label>
     {leaf.hinge.enabled&&<>
      <label>Hinge manufacturer / part number<input value={leaf.hinge.partNumber} onChange={e=>hinge({partNumber:e.target.value})} placeholder="Enter exact part number"/></label>
      <div className="dj-drawer-fields-pair">{input('Cup diameter (mm)',leaf.hinge.cupDiameter,n=>hinge({cupDiameter:n}),.05)}{input('Blind cup depth (mm)',leaf.hinge.cupDepth,n=>hinge({cupDepth:n}),.05)}</div>
      <label>Additional pilot holes (optional)<textarea rows={3} value={leaf.hinge.pilotRows} onChange={e=>hinge({pilotRows:e.target.value})} placeholder="X from hinged edge, Y from cup centre, diameter, depth"/></label>
      <small>One row per additional hole, in mm. Positive Y is above the cup. Confirm actual hardware dimensions; these are not certified manufacturer presets. Frame or gable mounting plate drilling must be specified separately.</small>
     </>}
    </>}
    {draft.count===2&&<button type="button" onClick={()=>setDraft(d=>({...d,leaves:d.leaves.map((l,i)=>i===selected?l:{...leaf,handleSide:d.leaves[i].handleSide,handle:{...leaf.handle},hinge:{...leaf.hinge}})}))}>Copy hardware settings to other door</button>}
   </>}
   {result.error&&<p role="alert" className="dj-drawer-error">{result.error}</p>}
   {result.unit&&<small>{result.count??0} new drilling operations will appear in Dissect and CNC export records. Geometry changes may require reviewing existing machining; reverse-face operations may require operator review.</small>}
   <div className="dj-drawer-actions"><button type="button" disabled={!result.unit} onClick={()=>{if(result.unit)onInstall(result.unit,result.count??0);}}>{draft.count?'Apply doors to unit':'Remove doors'}</button><button type="button" onClick={onCancel}>Cancel</button></div>
  </section>
 </div>;
}

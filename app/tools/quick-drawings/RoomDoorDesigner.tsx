'use client';
import {useState} from 'react';
import type {RoomLayout,RoomObject} from '../../../lib/quickDrawings';
import {defaultRoomDoor,roomDoorGeometry,roomDoorIssue,roomDoorObject,roomDoorPlan,roomDoorSize,updateRoomDoor,type RoomDoorSpec} from '../../../lib/quickDrawRoomDoor';
import {roomObjectPose,roomOpening} from '../../../lib/quickDrawRoom';
const mm=(n:number)=>String(Math.round(n*20)/20);
type Props={room:RoomLayout;selection:string|null;onSelect:(id:string|null)=>void;onChange:(update:(r:RoomLayout)=>RoomLayout)=>void;onView:(view:'front'|'top'|'isometric')=>void;startX:number};
export default function RoomDoorDesigner({room,selection,onSelect,onChange,onView,startX}:Props){
 const doors=(room.objects??[]).filter(o=>o.kind==='door'&&o.roomDoor);
 const selected=doors.find(o=>o.id===selection);
 function add(use:RoomDoorSpec['use']){
  const spec=defaultRoomDoor(use),size=roomDoorSize(spec),id=crypto.randomUUID();
  const x=Math.max(startX,...doors.map(o=>roomObjectPose(room,o).x+o.width/2+200))+size.width/2;
  const object=roomDoorObject(id,spec,{x,z:room.floor?.z??0,elevation:room.floor?.elevation??0,angle:0});
  onChange(r=>({...r,visible:true,objects:[...(r.objects??[]),object]}));onSelect(id);onView('isometric');
 }
 return <div className="dj-quick-fields">
  <small>Full-size architectural doors, independent of cabinets. Add a door and frame anywhere, or attach it to a room wall.</small>
  <div className="dj-reference-actions"><button type="button" onClick={()=>add('internal')}>Add internal door</button><button type="button" onClick={()=>add('external')}>Add entrance door</button></div>
  {doors.map((o,i)=><button type="button" key={o.id} aria-pressed={o.id===selection} onClick={()=>onSelect(o.id)}>{i+1}. {o.label} · {mm(o.roomDoor!.leafWidth)} × {mm(o.roomDoor!.leafHeight)} mm</button>)}
  {selected&&<Editor key={selected.id} object={selected} room={room} onChange={onChange} onView={onView} onDelete={()=>{onChange(r=>({...r,objects:r.objects?.filter(o=>o.id!==selected.id)}));onSelect(null);}}/>}
 </div>;
}
function Editor({object,room,onChange,onView,onDelete}:{object:RoomObject;room:RoomLayout;onChange:Props['onChange'];onView:Props['onView'];onDelete:()=>void}){
 const s=object.roomDoor!,g=roomDoorGeometry(s),size=roomDoorSize(s),[error,setError]=useState(''),[preview,setPreview]=useState<'front'|'swing'>('front');
 const commit=(patch:Partial<RoomDoorSpec>)=>{
  const result=updateRoomDoor(room,object.id,{...s,...patch});if(!result.room){setError(result.error??'Invalid door dimensions.');return;}
  setError('');onChange(r=>updateRoomDoor(r,object.id,{...r.objects?.find(o=>o.id===object.id)?.roomDoor??s,...patch}).room??r);
 };
 const field=(label:string,key:keyof RoomDoorSpec,min=0)=> <label key={key}>{label}<input type="number" step=".05" min={min} key={String(s[key])} defaultValue={String(s[key])} onBlur={e=>{const value=Number(e.currentTarget.value);if(!e.currentTarget.value.trim()||!Number.isFinite(value)||value<min){e.currentTarget.value=String(s[key]);return;}commit({[key]:Math.round(value*20)/20});e.currentTarget.value=String(s[key]);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/></label>;
 const pose=roomObjectPose(room,object),wall=room.walls.find(w=>w.id===object.wallId);
 const setPose=(patch:Partial<RoomObject>)=>{
  const next={...object,...patch};
  const attached=room.walls.find(w=>w.id===next.wallId);
  if(attached&&!roomOpening(attached,next)){setError('The complete frame must fit within the wall.');return;}
  setError('');onChange(r=>({...r,objects:r.objects?.map(o=>o.id===object.id?{...o,...patch}:o)}));
 };
 const poseField=(label:string,key:'x'|'z'|'elevation'|'angle'|'offset',value:number)=> <label key={key}>{label}<input type="number" step=".05" key={value} defaultValue={mm(value)} onBlur={e=>{const n=Number(e.currentTarget.value);if(e.currentTarget.value.trim()&&Number.isFinite(n))setPose({[key]:Math.round(n*20)/20});e.currentTarget.value=mm(value);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>;
 const scale=Math.min(210/(size.width+2*s.architrave),265/(size.height+s.architrave)),left=130-size.width*scale/2,top=18+s.architrave*scale;
 const ps=Math.min(220/(size.width+2*s.architrave),95/s.leafWidth),tx=130,tz=100;
 const poly=roomDoorPlan(s).map(([x,z])=>[tx+x*ps,tz+z*ps].join(',')).join(' ');
 return <div className="dj-quick-fields">
  <strong>{object.label}</strong>
  <div className="dj-reference-actions"><button type="button" aria-pressed={preview==='front'} onClick={()=>{setPreview('front');onView('front');}}>Elevation</button><button type="button" aria-pressed={preview==='swing'} onClick={()=>{setPreview('swing');onView('isometric');}}>Swing test</button><button type="button" onClick={()=>onView('isometric')}>3D view</button></div>
  <svg viewBox={preview==='front'?'0 0 260 310':'0 0 260 205'} role="img" aria-label={preview==='front'?'Door and frame elevation with handle drilling and hinges':'Door and frame top view at selected swing angle'} style={{display:'block',width:'100%',maxHeight:280,background:'#18222d',borderRadius:8}}>
   {preview==='front'?<>
    <rect x={left-s.architrave*scale} y={top-s.architrave*scale} width={(size.width+2*s.architrave)*scale} height={(size.height+s.architrave)*scale} fill={s.frameFinish} stroke="#68727c"/>
    <rect x={left} y={top} width={size.width*scale} height={size.height*scale} fill={s.frameFinish} stroke="#8394a3"/>
    <rect x={left+s.jamb*scale} y={top+s.jamb*scale} width={(size.width-2*s.jamb)*scale} height={(size.height-s.jamb-s.threshold)*scale} fill="#1e2935"/>
    <rect x={130-s.leafWidth*scale/2} y={top+(s.jamb+s.headGap)*scale} width={s.leafWidth*scale} height={s.leafHeight*scale} fill={s.finish} stroke="#64717d"/>
    {g.hingeCentres.map((h,i)=><rect key={i} x={130+g.pivotX*scale-2} y={top+(size.height-g.bottom-h-s.hingeHeight/2)*scale} width={4} height={s.hingeHeight*scale} fill="#a5a9aa" stroke="#525c68"/>)}
    {g.holes.map(h=><circle key={h.name} cx={130+h.x*scale} cy={top+(size.height-g.bottom-h.y)*scale} r={Math.max(1.5,h.diameter*scale/2)} fill="#151d26"/>)}
    {s.handleVisible&&<path d={`M ${130+g.handleX*scale} ${top+(size.height-g.bottom-s.handleHeight)*scale} h ${-g.side*90*scale}`} stroke="#9ca6af" strokeWidth="3" strokeLinecap="round"/>}
    <text x="130" y="302" textAnchor="middle" fill="#dbe4ed" fontSize="11">{mm(s.leafWidth)} × {mm(s.leafHeight)} leaf</text>
   </>:<>
    {g.frame.filter(f=>f.name.includes('jamb')).map(f=><rect key={f.name} x={tx+(f.x-f.width/2)*ps} y={tz+(f.z-f.depth/2)*ps} width={f.width*ps} height={f.depth*ps} fill={s.frameFinish} stroke="#7b8998"/>)}
    <line x1={tx-s.leafWidth*ps/2} y1={tz+g.leafZ*ps} x2={tx+s.leafWidth*ps/2} y2={tz+g.leafZ*ps} stroke="#8c9aaa" strokeDasharray="4 3"/>
    <polygon points={poly} fill={s.finish} stroke="#e0c3a0" strokeWidth="1.5"/><circle cx={tx+g.pivotX*ps} cy={tz+g.pivotZ*ps} r="3" fill="#e1e4e6"/>
    <text x="130" y="197" textAnchor="middle" fill="#dbe4ed" fontSize="11">{s.angle}° · {s.swing==='in'?'inward':'outward'}</text>
   </>}
  </svg>
  <div className="dj-reference-actions"><button type="button" onClick={()=>{commit({angle:0});setPreview('swing');onView('isometric');}}>Close door</button><button type="button" onClick={()=>{commit({angle:90});setPreview('swing');onView('isometric');}}>Open door</button></div>
  <label>Open angle: {s.angle}°<input type="range" min="0" max="90" value={s.angle} onChange={e=>{commit({angle:Number(e.target.value)});setPreview('swing');}}/></label>
  {error&&<p role="alert" className="dj-reference-error">{error}</p>}
  <details open><summary>Door dimensions (mm)</summary><div className="dj-reference-dimensions">{field('Leaf width', 'leafWidth',300)}{field('Leaf height','leafHeight',800)}{field('Leaf thickness','thickness',20)}{field('Side gap per edge','sideGap',.5)}{field('Head gap','headGap',.5)}{field('Bottom gap','bottomGap')}</div><small>Frame outside: {mm(size.width)} × {mm(size.height)} × {mm(size.depth)} mm</small></details>
  <details open><summary>Frame and lining</summary><div className="dj-reference-dimensions">{field('Jamb / head thickness','jamb',10)}{field('Lining depth','liningDepth')}{field('Threshold (0 = none)','threshold')}{field('Door stop width','stopWidth')}{field('Door stop depth','stopDepth')}{field('Architrave width','architrave')}{field('Architrave thickness','architraveDepth')}</div></details>
  <details open><summary>Hinges and handing</summary><div className="dj-reference-dimensions"><label>Hinged side<select value={s.hinges} onChange={e=>commit({hinges:e.target.value as RoomDoorSpec['hinges']})}><option value="left">Left</option><option value="right">Right</option></select></label><label>Opens<select value={s.swing} onChange={e=>commit({swing:e.target.value as RoomDoorSpec['swing']})}><option value="in">Inward</option><option value="out">Outward</option></select></label><label>Butt hinges<select value={s.hingeCount} onChange={e=>commit({hingeCount:Number(e.target.value)})}>{[2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>{field('Top/bottom hinge centre','hingeOffset')}{field('Hinge length','hingeHeight')}{field('Hinge leaf width','hingeWidth')}{field('Hinge leaf thickness','hingeThickness')}</div><small>Hinge centres from bottom of leaf: {g.hingeCentres.map(mm).join(', ')} mm.</small></details>
  <details open><summary>Handle and lock holes</summary><div className="dj-reference-dimensions">{field('Handle centre above leaf bottom','handleHeight')}{field('Backset from latch edge','backset')}{field('Spindle hole diameter','spindleDiameter')}{field('Lock hole diameter (0 = none)','lockDiameter')}{field('Lock below spindle','lockDrop')}<label className="dj-reference-check"><input type="checkbox" checked={s.handleVisible} onChange={e=>commit({handleVisible:e.target.checked})}/> Show handle</label></div>
  <small>Through-hole centres from leaf left / bottom: {g.holes.map(h=>h.name+' X '+mm(h.x+s.leafWidth/2)+', Y '+mm(h.y)+', Ø '+mm(h.diameter)).join(' · ')} mm.</small></details>
  <details><summary>Finishes and positioning</summary><div className="dj-reference-dimensions"><label>Leaf colour<input type="color" value={s.finish} onChange={e=>commit({finish:e.target.value})}/></label><label>Frame colour<input type="color" value={s.frameFinish} onChange={e=>commit({frameFinish:e.target.value})}/></label><label>Attach to wall<select value={wall?.id??''} onChange={e=>{const w=room.walls.find(x=>x.id===e.target.value);setPose(w?{wallId:w.id,offset:w.length/2,elevation:w.elevation??0}:{wallId:undefined,offset:undefined,...pose});}}><option value="">Free-standing</option>{room.walls.map((w,i)=><option key={w.id} value={w.id}>Wall {i+1}</option>)}</select></label>{wall?poseField('Centre from wall start','offset',object.offset??0):<>{poseField('X','x',pose.x)}{poseField('Z','z',pose.z)}{poseField('Rotation °','angle',pose.angle)}</>}{poseField('Height from floor','elevation',pose.elevation)}</div></details>
  <small>Geometry and measured through-holes are for design review. Hinge mortises, fixings, lock-body pockets, door certification and surrounding-object clearance are not automatically machined or verified. These doors are separate from cabinet CNC exports.</small>
  <button type="button" onClick={onDelete}>Remove room door</button>
 </div>;
}

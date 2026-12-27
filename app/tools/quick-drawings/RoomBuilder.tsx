'use client';
import {useStaffTranslation} from '../../staffLanguage';
import {useEffect,useState} from 'react';
import ArchitectTools from './ArchitectTools';
import {activeWalls,activeObjects,replaceActiveRoom,openingValid,switchFloor} from '../../../lib/roomArchitect';
import {interiorModels,interiorModelSize,type InteriorModel} from '../../../lib/quickDrawInteriorModels';
import type {RoomLayout,RoomWall,RoomFloor,RoomObjectKind} from '../../../lib/quickDrawings';
import {floorThickness,nextRoomWall,rectangularRoom,roundRoomMm,roomHasGeometry,scaledRoomPlan,wallEnd,roomOpening,roomObjectPose,wallCurveValid,wallRadius,wallUsesInternalFace,updateJoinedWall,floorFromWalls,type RectangleRoom} from '../../../lib/quickDrawRoom';

function NumberField({label,value,min,onCommit}:{label:string;value:number;min?:number;onCommit:(n:number)=>void}){
 return <label>{label}<input type="number" inputMode="decimal" step=".05" min={min} key={value} defaultValue={roundRoomMm(value)}
  onFocus={e=>e.currentTarget.select()} onBlur={e=>{const v=Number(e.currentTarget.value);if(!e.currentTarget.value.trim()||!Number.isFinite(v)||(min!==undefined&&v<min)){e.currentTarget.value=String(roundRoomMm(value));return;}const n=roundRoomMm(v);if(n!==value)onCommit(n);e.currentTarget.value=String(n);}}
  onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/></label>;
}
export default function RoomBuilder({room,selection,onSelect,onChange,onView,onEditRoomDoor}:{room:RoomLayout;selection:string|null;onSelect:(id:string|null)=>void;onChange:(update:(room:RoomLayout)=>RoomLayout)=>void;onView:(view:'top'|'isometric')=>void;onEditRoomDoor?:()=>void}){
 const tr=useStaffTranslation();

 const [rectangle,setRectangle]=useState<RectangleRoom>({width:room.floor?.width??4000,depth:room.floor?.depth??3000,height:room.walls[0]?.height??2400,thickness:room.walls[0]?.thickness??100,x:room.floor?.x??0,z:room.floor?.z??0,elevation:room.floor?.elevation??0});
 const [message,setMessage]=useState('');
 const levelWalls=activeWalls(room),levelObjects=activeObjects(room);
 useEffect(()=>{setRectangle({width:room.floor?.width??4000,depth:room.floor?.depth??3000,height:levelWalls[0]?.height??2400,thickness:levelWalls[0]?.thickness??100,x:room.floor?.x??0,z:room.floor?.z??0,elevation:room.floor?.elevation??0});},[room.floor?.id,room.floor?.elevation]);
 const selectedWall=room.walls.find(w=>w.id===selection);
 const selectedObject=room.objects?.find(o=>o.id===selection);
 const objectDefaults:Record<Exclude<RoomObjectKind,'polyhaven'>,[number,number,number,number]>={door:[826,2040,44,0],window:[1200,1000,80,900],light:[150,60,150,2300],lampshade:[350,300,350,1950],beam:[2000,200,150,2100],stud:[45,2400,95,0],pillar:[300,2400,300,0],person:[480,1750,280,0],chair:[480,850,520,0],table:[1200,750,750,0],sofa:[1900,850,850,0],plant:[400,1100,400,0],tv:[1100,650,80,1000],rug:[1600,12,2300,0]};
 const [modelGroup,setModelGroup]=useState('Furniture');
 const [modelSearch,setModelSearch]=useState('');
 const [modelLimit,setModelLimit]=useState(24);
 const modelGroups=Array.from(new Set(interiorModels.map(m=>m.group)));
 const models=interiorModels.filter(m=>(modelSearch||m.group===modelGroup)&&m.name.toLowerCase().includes(modelSearch.toLowerCase()));
 function addModel(model:InteriorModel){
  const [width,height,depth]=interiorModelSize(model),id=crypto.randomUUID();
  onChange(r=>({...r,visible:true,objects:[...(r.objects??[]),{id,kind:'polyhaven',asset:model.asset,label:model.name,width,height,depth,elevation:r.floor?.elevation??0,x:(r.floor?.x??0)+width/2+300,z:(r.floor?.z??0)+depth/2+300,angle:0}]}));onSelect(id);onView('isometric');
 }
 const addObject=(kind:Exclude<RoomObjectKind,'polyhaven'>)=>{
  const [width,height,depth,elevation]=objectDefaults[kind],id=crypto.randomUUID();
  onChange(r=>{
   const opening=kind==='door'||kind==='window';
   const wall=opening?(activeWalls(r).find(w=>!w.curveSweep&&w.id===selection&&w.length>=width&&w.height>=height+elevation)??activeWalls(r).find(w=>!w.curveSweep&&w.length>=width&&w.height>=height+elevation)):undefined;
   return {...r,visible:true,objects:[...(r.objects??[]),{id,kind,width,height,depth,elevation:(wall?.elevation??r.floor?.elevation??0)+elevation,x:(r.floor?.x??0)+(opening?0:width/2+300),z:(r.floor?.z??0)+(opening?0:depth/2+300),angle:wall?.angle??0,wallId:wall?.id,offset:wall?roundRoomMm(wall.length/2):undefined}]};
  });onSelect(id);
 };
 const changeObject=(key:'width'|'height'|'depth'|'x'|'z'|'elevation'|'angle'|'offset',n:number)=>onChange(r=>({...r,objects:r.objects?.map(o=>o.id===selection?{...o,[key]:n}:o)}));
 const floorSelected=selection==='floor'&&room.floor;
 const extents=scaledRoomPlan({...room,visible:true});
 const changeWall=(key:Exclude<keyof RoomWall,'id'>,n:number)=>{
  if(!selectedWall)return;
  const next={...selectedWall,[key]:n};
  if(!wallCurveValid(next)){setMessage('Invalid curve: use a sweep between −270° and 270° with enough radius for the wall thickness.');return;}
  if(next.curveSweep&&room.objects?.some(o=>o.wallId===next.id)){setMessage('Detach the doors and windows before bending this wall. Flat frames require a straight wall segment.');return;}
  setMessage('');onChange(r=>updateJoinedWall(r,selectedWall.id,{[key]:n}));
 };
 const changeFloor=(key:'width'|'depth'|'x'|'z'|'elevation'|'thickness',n:number)=>{if(!room.floor)return;const next={...room.floor,[key]:n};if((next.holes??[]).some(h=>!openingValid(next,h))){setMessage('Resize the stairwell openings before changing floor dimensions.');return;}onChange(r=>{if(!r.floor)return r;if(key==='elevation'){const delta=n-(r.floor.elevation??0),ids=new Set(activeWalls(r).map(w=>w.id)),objects=new Set(activeObjects(r).map(o=>o.id));if(r.otherFloors?.some(f=>Math.abs((f.elevation??0)-n)<.1))return r;return {...r,floor:next,walls:r.walls.map(w=>ids.has(w.id)?{...w,elevation:(w.elevation??0)+delta}:w),objects:r.objects?.map(o=>objects.has(o.id)?{...o,elevation:o.elevation+delta}:o)};}return {...r,floor:next};});};
 const addWall=(curved=false)=>{
  const id=crypto.randomUUID();onChange(r=>{const w=nextRoomWall(r,id,selection??undefined);return {...r,visible:true,walls:[...r.walls,{...w,length:curved?Math.max(w.length,w.thickness*2):w.length,curveSweep:curved?90:undefined}]};});onSelect(id);
 };
 return <div className="dj-quick-fields">
  <small>All dimensions are in millimetres. Top plan and 3D share the cabinet coordinate system (X across, Z depth, Y up).</small>
  <div className="dj-reference-actions"><button type="button" onClick={()=>onView('top')}>{tr("Top plan")}</button><button type="button" onClick={()=>onView('isometric')}>{tr("3D view")}</button></div>
  <ArchitectTools room={room} onChange={onChange} onSelect={onSelect} onView={onView}/>
  <details open={!roomHasGeometry(room)}><summary>Build a rectangular room on active floor</summary>
   <div className="dj-reference-dimensions">
    {([['width','Internal width (mm)',1],['depth','Internal depth (mm)',1],['height','Wall height (mm)',1],['thickness','Wall thickness (mm)',1],['x','Floor start X (mm)',undefined],['z','Floor start Z (mm)',undefined],['elevation','Floor level (mm)',0]] as const).map(([key,label,min])=><NumberField key={key} label={label} min={min} value={rectangle[key]} onCommit={n=>setRectangle(r=>({...r,[key]:n}))}/>)}
   </div>
   <button type="button" onClick={()=>{
    if((room.floor||levelWalls.length)&&!window.confirm('Replace geometry on the active floor? Other floors and designed cabinets stay.'))return;
    onChange(r=>replaceActiveRoom(r,rectangularRoom(rectangle,()=>crypto.randomUUID())));onSelect('floor');onView('top');setMessage('Room created using the exact internal dimensions.');
   }}>Create room to size</button>
   <small>Wall thickness is added outside the internal floor dimensions.</small>
  </details>
  <div className="dj-reference-actions">
   <button type="button" onClick={()=>addWall()}>{tr("Add wall")}</button>
   <button type="button" onClick={()=>addWall(true)}>{tr("Add curved wall")}</button>
   <button type="button" onClick={()=>{const floor=floorFromWalls(room);if(!floor){setMessage("Join walls end-to-end to make a closed, non-crossing floor outline.");return;}onChange(r=>({...r,floor:{...floor,id:r.floor?.id,name:r.floor?.name},visible:true}));onSelect("floor");onView("top");setMessage("Custom floor follows the internal wall boundary.");}}>{tr("Floor from closed walls")}</button>
   {!room.floor&&<button type="button" onClick={()=>{onChange(r=>({...r,visible:true,floor:{width:4000,depth:3000,x:0,z:0,elevation:0,thickness:20}}));onSelect('floor');}}>{tr("Add floor")}</button>}
  </div>
  <label className="dj-reference-check"><input type="checkbox" checked={room.visible} onChange={e=>{const visible=e.target.checked;onChange(r=>({...r,visible}));}}/> {tr("Show room")}</label>
  <label className="dj-reference-check"><input type="checkbox" checked={Boolean(room.transparentWalls)} onChange={e=>{const transparentWalls=e.target.checked;onChange(r=>({...r,transparentWalls}));}}/> Transparent room walls in 3D</label>
  <label className="dj-reference-check"><input type="checkbox" checked={Boolean(room.autoFillers)} onChange={e=>{const autoFillers=e.target.checked;onChange(r=>({...r,autoFillers}));}}/> {tr("Automatic gap fillers")}</label>
  {room.autoFillers&&<><NumberField label={tr("Maximum filler width (mm)")} value={room.maxFillerGap??300} min={.05} onCommit={n=>onChange(r=>({...r,maxFillerGap:Math.min(300,n)}))}/><small>{tr("Fills aligned cabinet gaps and full-height side walls without moving units. Review dimensions before sending to CNC.")}</small></>}
  {roomHasGeometry(room)&&<small>Overall room footprint: {roundRoomMm(extents.width)} × {roundRoomMm(extents.depth)} mm</small>}
  <div className="dj-quick-fields" role="group" aria-label="Room components">
   {room.floor&&<button type="button" aria-pressed={selection==='floor'} onClick={()=>onSelect('floor')}>Floor · {room.floor.width} × {room.floor.depth} mm</button>}
   {levelWalls.map((w,i)=><button type="button" key={w.id} aria-pressed={selection===w.id} onClick={()=>onSelect(w.id)}>Wall {i+1} · {roundRoomMm(w.length)} mm{w.curveSweep?" · curved":""}</button>)}
  </div>
  <details><summary>{tr("Room objects")}</summary>
   <div className="dj-reference-actions">{(Object.keys(objectDefaults) as Exclude<RoomObjectKind,'polyhaven'>[]).filter(kind=>!['person','chair','table','sofa','plant','tv','rug'].includes(kind)).map(kind=><button key={kind} type="button" onClick={()=>kind==='door'&&onEditRoomDoor?onEditRoomDoor():addObject(kind)}>{kind==='door'&&onEditRoomDoor?'Design room door':tr("Add "+kind)}</button>)}</div>
   <details><summary>Cosmetics & scale references</summary>
    <div className="dj-reference-actions">{(['person','chair','table','sofa','plant','tv','rug'] as const).map(kind=><button key={kind} type="button" onClick={()=>{addObject(kind);onView('isometric');}}>{kind==='person'?'Person (1750 mm)':tr("Add "+kind)}</button>)}</div>
    <small>Built-in approximate models, editable in millimetres. Visual only.</small>
    <h3>Poly Haven furniture & décor</h3>
    <small>Models supplied by <a href="https://polyhaven.com/models" target="_blank" rel="noreferrer">Poly Haven (CC0)</a>. Downloaded on selection.</small>
    {modelGroups.length>0?<><label>Category<select value={modelGroup} onChange={e=>{setModelGroup(e.target.value);setModelSearch('');setModelLimit(24);}}>{modelGroups.map(g=><option key={g}>{g}</option>)}</select></label><label>Search models<input type="search" value={modelSearch} onChange={e=>{setModelSearch(e.target.value);setModelLimit(24);}}/></label><div className="dj-finish-grid">{models.slice(0,modelLimit).map(m=><button type="button" key={m.asset} onClick={()=>addModel(m)}><span className="dj-finish-chip" style={{backgroundImage:'url("https://cdn.polyhaven.com/asset_img/thumbs/'+m.asset+'.png?width=128&height=128")',backgroundSize:'cover',backgroundPosition:'center'}}/><span>{m.name}<small>{m.group}</small></span></button>)}</div>{models.length>modelLimit&&<button type="button" onClick={()=>setModelLimit(n=>n+24)}>Show more</button>}{!models.length&&<small>No matching models.</small>}</>:<small>Online model catalogue unavailable. Built-in references remain available.</small>}
   </details>
   {levelObjects.map(o=><button key={o.id} type="button" aria-pressed={selection===o.id} onClick={()=>onSelect(o.id)}>{o.label??tr(o.kind)} · {o.width} × {o.height} mm</button>)}
   {selectedObject?.roomDoor?<button type="button" onClick={onEditRoomDoor}>Edit full-size room door</button>:selectedObject&&<div className="dj-reference-dimensions" key={selectedObject.id}>
    {(selectedObject.kind==='door'||selectedObject.kind==='window')&&<>
     <label>{tr("Attach to wall")}<select value={room.walls.some(w=>w.id===selectedObject.wallId)?selectedObject.wallId:''} onChange={e=>{
      const wall=levelWalls.find(w=>!w.curveSweep&&w.id===e.target.value);
      onChange(r=>({...r,objects:r.objects?.map(o=>{if(o.id!==selection)return o;const pose=roomObjectPose(r,o);return {...o,...pose,wallId:wall?.id,offset:wall?roundRoomMm(wall.length/2):undefined,elevation:wall?(wall.elevation??0)+(o.kind==='window'?900:0):pose.elevation};})}));
     }}><option value="">{tr("Free-standing")}</option>{levelWalls.map((w,i)=><option disabled={Boolean(w.curveSweep)} key={w.id} value={w.id}>Wall {i+1}{w.curveSweep?" (curved)":""}</option>)}</select></label>
     {selectedObject.wallId&&<NumberField label={tr("Opening centre from wall start (mm)")} value={selectedObject.offset??0} min={0} onCommit={n=>changeObject('offset',n)}/>}
     {!room.walls.some(w=>roomOpening(w,selectedObject))&&<small role="status">{tr("Attach to a wall and keep the opening inside its full width and height to cut the wall.")}</small>}
    </>}
   {([['width','Width (mm)',1],['height','Height (mm)',1],['depth','Depth (mm)',1],['x','X (mm)',undefined],['z','Z (mm)',undefined],['elevation','Height from floor (mm)',0],['angle','Rotation (°)',undefined]] as const).filter(([key])=>(!selectedObject.freeBuild||!['width','height','depth'].includes(key))&&(!selectedObject.wallId||!room.walls.some(w=>w.id===selectedObject.wallId)||!['x','z','angle'].includes(key))).map(([key,label,min])=><NumberField key={key} label={tr(label)} min={min} value={selectedObject[key]} onCommit={n=>changeObject(key,n)}/>)}
   <button type="button" onClick={()=>{onChange(r=>({...r,objects:r.objects?.filter(o=>o.id!==selection)}));onSelect(null);}}>{tr("Remove object")}</button></div>}
   <small>{tr("Room objects are visual references. Doors and windows cut openings when attached to a valid wall.")}</small>
  </details>
  {floorSelected&&room.floor&&<div className="dj-quick-fields" key="floor">
   <strong>Floor dimensions</strong>
   <div className="dj-reference-dimensions">
    {([['width','Width (mm)',1],['depth','Depth (mm)',1],['x','Start X (mm)',undefined],['z','Start Z (mm)',undefined],['elevation','Top level (mm)',0],['thickness','Floor thickness (mm)',.05]] as const).map(([key,label,min])=><NumberField key={key} label={label} min={min} value={key==='thickness'?floorThickness(room.floor!):room.floor![key]??0} onCommit={n=>changeFloor(key,n)}/>)}
   </div>
   <button type="button" onClick={()=>{onChange(r=>{const f=r.otherFloors?.[0];return f?{...r,floor:f,otherFloors:r.otherFloors?.slice(1)}:{...r,floor:undefined};});onSelect(null);}}>{tr("Remove floor")}</button>
  </div>}
  {selectedWall&&<div className="dj-quick-fields" key={selectedWall.id}>
   <strong>Wall {room.walls.indexOf(selectedWall)+1}</strong>
   <NumberField label={tr("Wall curve sweep (°; 0 = straight)")} value={selectedWall.curveSweep??0} onCommit={n=>changeWall("curveSweep",n)}/>
   {Boolean(selectedWall.curveSweep)&&<><NumberField label={tr(wallUsesInternalFace(selectedWall,room)?"Internal radius (mm)":"Centreline radius (mm)")} value={wallRadius(selectedWall)} min={selectedWall.thickness*(wallUsesInternalFace(selectedWall,room)?1:.5)+.05} onCommit={n=>changeWall("curveSweep",Math.sign(selectedWall.curveSweep!)*selectedWall.length/n*180/Math.PI)}/><small>Length is measured along the arc. Attach flat door/window frames to straight wall sections.</small></>}
   <div className="dj-reference-dimensions">
    {([['length','Length (mm)',1],['height','Height (mm)',1],['thickness','Thickness (mm)',.05],['x','Start X (mm)',undefined],['z','Start Z (mm)',undefined],['angle','Rotation (°)',undefined],['elevation','Base height (mm)',0]] as const).map(([key,label,min])=><NumberField key={key} label={tr(key==='length'&&wallUsesInternalFace(selectedWall,room)?'Internal length (mm)':label)} min={min} value={selectedWall[key]??0} onCommit={n=>changeWall(key,n)}/>)}
   </div>
   <small>End X {roundRoomMm(wallEnd(selectedWall).x)} · Z {roundRoomMm(wallEnd(selectedWall).z)} mm</small>
   <div className="dj-reference-actions">
    <button type="button" onClick={()=>changeWall('angle',((selectedWall.angle+90)%360+360)%360)}>{tr("Rotate 90°")}</button>
    <button type="button" onClick={()=>{const i=levelWalls.indexOf(selectedWall);if(i<1){setMessage('This is the first wall. Set its start coordinates directly.');return;}const end=wallEnd(levelWalls[i-1]);onChange(r=>({...r,walls:r.walls.map(w=>w.id===selectedWall.id?{...w,measurement:'inside',x:roundRoomMm(end.x),z:roundRoomMm(end.z)}:w)}));setMessage('Wall joined at the internal corner.');}}>Join previous wall</button>
    <button type="button" onClick={()=>{onChange(r=>({...r,walls:r.walls.filter(w=>w.id!==selectedWall.id)}));onSelect(null);}}>{tr("Remove wall")}</button>
   </div>
  </div>}
  {message&&<small role="status">{message}</small>}
  <small>In Top plan, drag a wall or floor to move it. New walls join at the internal corner; thickness extends outside the entered length. Room surfaces are references and do not enter the cabinet cutting list.</small>
 </div>;
}


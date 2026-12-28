'use client';
import {useEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {activeWalls,activeObjects,allFloors,powerPreview} from '../../../lib/roomArchitect';
import {floorCorners,roomObjectPose,openingInsideSign,windowBoardOffset,roomOpening,wallCorners,wallEnd,wallPoint,wallCentreOffset,wallUsesInternalFace,roundRoomMm,scaledRoomPlan,moveRoomPart,repairOverlappingWallJoins,updateJoinedWall} from '../../../lib/quickDrawRoom';
import type {RoomLayout,RoomObject,RoomWall,DrawingPoint} from '../../../lib/quickDrawings';
import {floorPlan} from '../../../lib/quickDrawings';
import {addPlanRectangle,appendPlanWall,createPlanWall,planFurniture,planFurnitureSizes,framedPlanOpening,editPlanOpening,snapPlanPoint,type PlanPoint} from '../../../lib/architectPlanTools';

import {defaultRoomDoor,roomDoorSize} from '../../../lib/quickDrawRoomDoor';
import {printArchitecturalPlan} from '../../../lib/cabtrixPlanPrint';

type Tool='select'|'pan'|'room'|'wall'|'curve'|'door'|'window'|'furniture';
type Props={reviewHighlight?:boolean;room:RoomLayout;layout:NonNullable<ReturnType<typeof floorPlan>>;selection:string|null;activeUnit:number;editable:boolean;onChange:(fn:(r:RoomLayout)=>RoomLayout)=>void;onSelect:(id:string|null)=>void;onSelectUnit:(index:number)=>void;onMoveRoom:(id:string,delta:DrawingPoint)=>void;onMoveUnit:(index:number,delta:DrawingPoint)=>void;onProperties:(id?:string)=>void;onInsert:()=>void;on3D:()=>void;onRender?:()=>void;getFitSpans?:(wall:RoomWall)=>{start:number;end:number}[];onFitUnit?:(wall:RoomWall,start:number,end:number)=>string|void;projectName?:string;onFloor?:(id:string)=>void};
type Camera={x:number;z:number;w:number;h:number};
const uid=()=>crypto.randomUUID();
const points=(p:[number,number][])=>p.map(a=>a.join(',')).join(' ');
const path=(p:[number,number][])=>'M'+p.map(a=>a.join(',')).join('L')+'Z';
const distance=(a:PlanPoint,b:PlanPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const mm=(v:number)=>String(roundRoomMm(v));
const line=(a:PlanPoint,b:PlanPoint)=>({x1:a.x,y1:a.z,x2:b.x,y2:b.z});
const defaults={door:{width:826,height:2040,sill:0},window:{width:1200,height:1000,sill:900}};
const furnitureKinds=Object.keys(planFurnitureSizes) as (keyof typeof planFurnitureSizes)[];
function wallSegments(w:RoomWall,objects:RoomObject[]){
 const holes=objects.map(o=>roomOpening(w,o)).filter((h):h is NonNullable<typeof h>=>!!h).sort((a,b)=>a.x0-b.x0);
 let start=0;const segments:[number,number][]=[];for(const h of holes){if(h.x0>start)segments.push([start,h.x0]);start=Math.max(start,h.x1);}if(start<w.length)segments.push([start,w.length]);return segments;
}
function FurnitureSymbol({object:o,room,selected=false}:{object:RoomObject;room:RoomLayout;selected?:boolean}){
 const pose=roomObjectPose(room,o),w=o.width,d=o.depth,c=selected?'#7bd1ff':'#e0e5e9',sw={stroke:c,strokeWidth:1.15,vectorEffect:'non-scaling-stroke' as const,fill:'none'};
 return <g transform={`translate(${pose.x} ${pose.z}) rotate(${pose.angle})`} strokeLinejoin="round">
  {o.kind==='sofa'?<><rect x={-w/2} y={-d/2} width={w} height={d} rx={d*.12} {...sw} fill="#242a30"/><rect x={-w*.41} y={-d*.22} width={w*.82} height={d*.61} rx={d*.05} {...sw}/><path d={`M${-w*.41} ${-d*.22}H${w*.41}M${-w*.14} ${-d*.22}V${d*.39}M${w*.14} ${-d*.22}V${d*.39}`} {...sw}/></>
  :o.kind==='chair'?<><rect x={-w/2} y={-d/2} width={w} height={d} rx={w*.12} {...sw}/><rect x={-w*.4} y={-d*.4} width={w*.8} height={d*.6} rx={w*.15} {...sw}/></>
  :o.kind==='table'?<><rect x={-w/2} y={-d/2} width={w} height={d} rx={Math.min(w,d)*.15} {...sw} fill="#23282e"/><rect x={-w/2+w*.04} y={-d/2+d*.07} width={w*.92} height={d*.86} rx={d*.12} {...sw}/></>
  :o.kind==='plant'?<><circle r={Math.min(w,d)/2} {...sw}/>{[0,60,120,180,240,300].map(a=><ellipse key={a} cx={0} cy={-d*.22} rx={w*.11} ry={d*.22} transform={`rotate(${a})`} {...sw}/>)}</>
  :o.kind==='rug'?<><rect x={-w/2} y={-d/2} width={w} height={d} {...sw} strokeDasharray="4 3"/><rect x={-w*.45} y={-d*.45} width={w*.9} height={d*.9} {...sw}/></>
  :<rect x={-w/2} y={-d/2} width={w} height={d} rx={Math.min(15,d/10)} {...sw}/>}
  <rect x={-w/2} y={-d/2} width={w} height={d} fill="transparent" stroke="none"/>
 </g>;
}
function OpeningSymbol({room,object:o,selected=false}:{room:RoomLayout;object:RoomObject;selected?:boolean}){
 const w=room.walls.find(w=>w.id===o.wallId),pose=roomObjectPose(room,o),t=w?.thickness??100,half=o.width/2,c=selected?'#ffbf76':'#ef873e',side=o.roomDoor?.hinges==='right'?-1:1,dir=openingInsideSign(room,o)*(o.roomDoor?.swing==='out'?-1:1),hinge=-half*side,leaf=o.roomDoor?.leafWidth??o.width;
 return <g transform={`translate(${pose.x} ${pose.z}) rotate(${pose.angle})`}>
  <rect x={-half} y={-t/2} width={o.width} height={t} fill="#101214" stroke="none"/>
  <g stroke={c} strokeWidth="1.25" fill="none" vectorEffect="non-scaling-stroke">
   <path d={`M${-half} ${-t/2}V${t/2}M${half} ${-t/2}V${t/2}`} vectorEffect="non-scaling-stroke"/>
   {o.kind==='window'?<>{o.windowSill&&<rect x={-half-o.windowSill.overhang} y={windowBoardOffset(room,o)-o.windowSill.depth/2} width={o.width+2*o.windowSill.overhang} height={o.windowSill.depth} fillOpacity={.13} fill={c} vectorEffect="non-scaling-stroke"/>}<path d={`M${-half} ${-t*.25}H${half}M${-half} 0H${half}M${-half} ${t*.25}H${half}`} vectorEffect="non-scaling-stroke"/></>:<><path d={`M${hinge} 0V${dir*leaf}M${hinge} ${dir*leaf}A${leaf} ${leaf} 0 0 ${side*dir>0?0:1} ${hinge+side*leaf} 0`} vectorEffect="non-scaling-stroke"/><path d={`M${-half} 0H${half}`} strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/></>}
  </g><rect x={-half} y={-Math.max(t/2,80)} width={o.width} height={o.kind==='door'?o.width+Math.max(t/2,80):Math.max(t,160)} fill="transparent"/>
 </g>;
}
export default function ArchitecturalPlan(p:Props){
 const {room:storedRoom,layout,selection,activeUnit,editable}=p;
 const room=useMemo(()=>repairOverlappingWallJoins(storedRoom),[storedRoom]);
 useEffect(()=>{if(editable&&room!==storedRoom)p.onChange(current=>repairOverlappingWallJoins(current));},[storedRoom,editable]);
 const level=room.floor?.elevation??0,upper=allFloors(room).map(f=>f.elevation??0).filter(y=>y>level+.1).sort((a,b)=>a-b)[0]??Infinity;
 const walls=activeWalls(room),objects=activeObjects(room),units=layout.items.filter(i=>i.size.elevation>=level-.1&&i.size.elevation<upper);
 const fillers=layout.fillers.filter(i=>i.elevation>=level-.1&&i.elevation<upper);
 const [tool,setTool]=useState<Tool>(()=>room.floor||room.walls.length?'select':'room');
 const [height,setHeight]=useState(2400),[thickness,setThickness]=useState(100),[sweep,setSweep]=useState(90);
 const [grid,setGrid]=useState(50),[ortho,setOrtho]=useState(true),[numericWidth,setNumericWidth]=useState(''),[numericDepth,setNumericDepth]=useState('');
 const [frame,setFrame]=useState(32),[openingDepth,setOpeningDepth]=useState(115),[hinges,setHinges]=useState<'left'|'right'>('left'),[swing,setSwing]=useState<'in'|'out'>('in'),[sillDepth,setSillDepth]=useState(200);
 const [fitStart,setFitStart]=useState('0'),[fitEnd,setFitEnd]=useState(''),[fitOpen,setFitOpen]=useState(false),[printOpen,setPrintOpen]=useState(false),[notes,setNotes]=useState('');
 const [opening,setOpening]=useState(defaults.door),[furniture,setFurniture]=useState<keyof typeof planFurnitureSizes>('sofa'),[furnitureAngle,setFurnitureAngle]=useState(0);
 const [anchor,setAnchor]=useState<PlanPoint|null>(null),[hover,setHover]=useState<PlanPoint|null>(null),[message,setMessage]=useState('');
 const [moving,setMoving]=useState<{target:string;dx:number;dz:number}|null>(null);
 const [dragging,setDragging]=useState(false);
 const svg=useRef<SVGSVGElement>(null),pointsRef=useRef(new Map<number,{x:number;y:number}>()),nav=useRef(false),space=useRef(false);
 const gesture=useRef<{id:number;start:PlanPoint;clientX:number;clientY:number;target?:string}|null>(null);
 const calculateFit=():Camera=>{
  const bounds=scaledRoomPlan({...room,visible:true},units,fillers);
  if(!room.floor&&!walls.length&&!units.length&&!objects.length)return {x:-1000,z:-1000,w:8000,h:6000};
  const margin=Math.max(350,Math.max(bounds.width,bounds.depth)*.15);
  return {x:bounds.minX-margin,z:bounds.minZ-margin,w:Math.max(800,bounds.width+2*margin),h:Math.max(800,bounds.depth+2*margin)};
 };
 const [camera,setCameraState]=useState(calculateFit),cameraRef=useRef(camera);
 function setCamera(v:Camera){cameraRef.current=v;svg.current?.setAttribute('viewBox',`${v.x} ${v.z} ${v.w} ${v.h}`);setCameraState(v);}
 function fit(){setCamera(calculateFit());}
 const floorKey=room.floor?.id??String(level);
 useEffect(()=>{fit();setAnchor(null);setHover(null);},[floorKey,level]);
 function getPoint(x:number,y:number):PlanPoint|null{const m=svg.current?.getScreenCTM();if(!m)return null;const p=new DOMPoint(x,y).matrixTransform(m.inverse());return {x:p.x,z:p.y};}
 function tolerance(){const m=svg.current?.getScreenCTM();return m?13/Math.max(.0001,Math.hypot(m.a,m.b)):100;}
 function zoom(factor:number,at?:PlanPoint,after?:PlanPoint){
  const c=cameraRef.current,a=at??{x:c.x+c.w/2,z:c.z+c.h/2},b=after??a,newW=Math.max(150,Math.min(120000,c.w/factor)),r=newW/c.w;
  setCamera({x:a.x-(b.x-c.x)*r,z:a.z-(b.z-c.z)*r,w:newW,h:c.h*r});
 }
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();e.stopPropagation();const a=getPoint(e.clientX,e.clientY);if(a)zoom(Math.exp(-Math.max(-180,Math.min(180,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1)))*.0025),a);};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[]);
 function choose(t:Tool){setTool(t);setAnchor(null);setHover(null);setMessage('');setNumericWidth('');setNumericDepth('');if(t==='door'||t==='window'){setOpening(defaults[t]);setOpeningDepth(t==='door'?115:80);}setFitOpen(false);if(t!=='select')p.onSelect(null);}
 function snap(raw:PlanPoint,from?:PlanPoint){
  let q=snapPlanPoint(room,raw,tolerance(),grid);
  if(from&&(tool==='wall'||tool==='curve')){
   let dx=q.x-from.x,dz=q.z-from.z;
   if(ortho&&tool==='wall'){
    if(Math.abs(dx)>=Math.abs(dz))dz=0;else dx=0;
   }
   const n=Number(numericWidth);
   if(numericWidth.trim()&&n>=10&&Math.hypot(dx,dz)>0){const f=n/Math.hypot(dx,dz);dx*=f;dz*=f;}
   q={x:from.x+dx,z:from.z+dz};
  }
  if(from&&tool==='room'){
   if(Number(numericWidth)>=100&&numericWidth.trim())q.x=from.x+Math.sign(q.x-from.x||1)*Number(numericWidth);
   if(Number(numericDepth)>=100&&numericDepth.trim())q.z=from.z+Math.sign(q.z-from.z||1)*Number(numericDepth);
  }
  return q;
 }
 function commitGeometry(a:PlanPoint,b:PlanPoint){
  const style={height,thickness,...(tool==='curve'?{curveSweep:sweep}:{})};
  if(tool==='room'){
   const next=addPlanRectangle(room,a,b,style,uid);
   if(!next){setMessage('Draw the first footprint on an empty floor. Additional rectangles must fit inside the footprint; use Wall for partitions.');return false;}
   if(next===room){setMessage('These walls already exist.');return false;}
   p.onChange(()=>next);setAnchor(null);setHover(null);setMessage('Room created. Draw partitions or place openings.');return true;
  }
  const w=createPlanWall(a,b,style,level,uid());if(!w){setMessage('Enter a valid length, wall height, thickness and curve sweep.');return false;}
  const next=appendPlanWall(room,w,uid);if(next===room){setMessage('This wall already exists.');return false;}
  p.onChange(()=>next);setAnchor(!room.floor&&next.floor?null:wallEnd(w));setHover(null);setMessage(!room.floor&&next.floor?'Closed boundary: floor created.':'Click the next point to continue, or Esc to finish.');return true;
 }
 function place(raw:PlanPoint){
  const point=snap(raw);
  if(tool==='door'||tool==='window'){
   const o=framedPlanOpening(room,raw,tool,opening,tolerance(),uid(),frame,openingDepth,hinges,swing,sillDepth);if(!o){setMessage('Select a straight wall with enough space for this opening.');return;}
   p.onChange(r=>({...r,visible:true,objects:[...(r.objects??[]),o]}));setTool('select');p.onSelect(o.id);setMessage('Opening placed. Enter exact spacing or change its dimensions.');return;
  }
  if(tool==='furniture'){
   const o=planFurniture(room,point,furniture,uid(),furnitureAngle);p.onChange(r=>({...r,visible:true,objects:[...(r.objects??[]),o]}));setMessage('Furniture placed. Click to place another.');return;
  }
 }
 function down(e:ReactPointerEvent<SVGSVGElement>){
  if(e.button!==0&&e.button!==1&&e.button!==2)return;const raw=getPoint(e.clientX,e.clientY);if(!raw)return;
  const pts=pointsRef.current;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  e.preventDefault();e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);
  if(pts.size>1||e.button!==0||space.current||tool==='pan'){nav.current=true;gesture.current=null;setMoving(null);setDragging(true);return;}
  if(!editable&&tool!=='select')return;
  const target=(e.target as Element).closest('[data-plan-target]')?.getAttribute('data-plan-target')??undefined;
  if(tool==='select'&&!target){nav.current=true;setDragging(true);p.onSelect(null);return;}
  if(tool==='select'&&target){if(target.startsWith('unit:'))p.onSelectUnit(Number(target.slice(5)));else p.onSelect(target);if(target==='floor'){nav.current=true;setDragging(true);return;}}
  const start=tool==='select'?raw:snap(raw,anchor??undefined);
  gesture.current={id:e.pointerId,start,clientX:e.clientX,clientY:e.clientY,target};
  if(tool==='room'||tool==='wall'||tool==='curve'){setHover(start);}
 }
 function move(e:ReactPointerEvent<SVGSVGElement>){
  const raw=getPoint(e.clientX,e.clientY);if(!raw)return;const pts=pointsRef.current,old=pts.get(e.pointerId);
  if(old&&nav.current){const other=Array.from(pts.entries()).find(([id])=>id!==e.pointerId)?.[1];
   if(other){const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y),before=getPoint((old.x+other.x)/2,(old.y+other.y)/2),after=getPoint((e.clientX+other.x)/2,(e.clientY+other.y)/2);if(before&&after&&a>3&&b>3)zoom(b/a,before,after);}
   else{const before=getPoint(old.x,old.y),c=cameraRef.current;if(before)setCamera({...c,x:c.x+before.x-raw.x,z:c.z+before.z-raw.z});}
  }else if(tool==='select'&&gesture.current?.target&&editable&&old){const g=gesture.current;setMoving({target:g.target!,dx:raw.x-g.start.x,dz:raw.z-g.start.z});}
  else if(tool!=='select'&&tool!=='pan')setHover(snap(raw,anchor??(gesture.current?.start)));
  if(old)pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 }
 function end(e:ReactPointerEvent<SVGSVGElement>){
  const pts=pointsRef.current;if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);
  if(nav.current){if(!pts.size){nav.current=false;setDragging(false);}return;}
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;gesture.current=null;
  const raw=getPoint(e.clientX,e.clientY),drag=Math.hypot(e.clientX-g.clientX,e.clientY-g.clientY)>=4;
  if(e.type!=='pointerup'||!raw){setMoving(null);return;}
  if(tool==='select'){
   setMoving(null);if(!drag||!g.target||!editable)return;
   const delta={x:roundRoomMm(raw.x-g.start.x),y:roundRoomMm(raw.z-g.start.z)};
   if(g.target.startsWith('unit:'))p.onMoveUnit(Number(g.target.slice(5)),delta);else if(g.target!=='floor')p.onMoveRoom(g.target,delta);
   return;
  }
  if(!editable)return;
  if(tool==='door'||tool==='window'||tool==='furniture'){place(raw);return;}
  if(tool==='room'||tool==='wall'||tool==='curve'){
   const a=anchor??g.start,b=snap(raw,a);
   if(anchor||drag){if(distance(a,b)>=10)commitGeometry(a,b);}else{setAnchor(a);setHover(a);}
  }
 }
 const draftStart=anchor??(gesture.current?.start),draftEnd=hover;
 const draftWall=draftStart&&draftEnd&&(tool==='wall'||tool==='curve')?createPlanWall(draftStart,draftEnd,{height,thickness,curveSweep:tool==='curve'?sweep:0},level,'draft'):undefined;
 const movedWall=moving&&walls.find(w=>w.id===moving.target);
 const movedRoom=movedWall&&moving?moveRoomPart(room,movedWall.id,moving.dx,moving.dz):room;
 const shownRoom=draftWall?{...movedRoom,walls:[...movedRoom.walls,draftWall]}:movedRoom;
 const shownWalls=activeWalls(shownRoom).filter(w=>w.id!=='draft');
 const previewOpening=hover&&(tool==='door'||tool==='window')?framedPlanOpening(room,hover,tool,opening,tolerance(),'preview',frame,openingDepth,hinges,swing,sillDepth):undefined;
 const selectedWall=walls.find(w=>w.id===selection),selectedObject=objects.find(o=>o.id===selection);
 const selectedOpening=selectedObject&&(selectedObject.kind==='door'||selectedObject.kind==='window')?selectedObject:undefined;
 function changeOpening(patch:Partial<RoomObject>){if(!selectedOpening)return;const next=editPlanOpening(room,selectedOpening.id,patch);if(next.room){p.onChange(()=>next.room!);setMessage('Opening updated.');}else setMessage(next.error??'Unable to edit opening.');}
 function changeDoor(patch:Partial<NonNullable<RoomObject['roomDoor']>>){if(!selectedOpening)return;const old=selectedOpening.roomDoor??{...defaultRoomDoor(),leafWidth:Math.max(300,selectedOpening.width-70),leafHeight:Math.max(800,selectedOpening.height-43),liningDepth:Math.max(65,selectedOpening.depth)};const next={...old,...patch};const size=roomDoorSize(next);changeOpening({roomDoor:next,offset:selectedOpening.offset===undefined?undefined:selectedOpening.offset+(size.width-selectedOpening.width)/2});}
 const numberField=(label:string,value:number,onCommit:(n:number)=>void,min=0)=><label key={label+':'+value}>{label}<input type="number" defaultValue={Number(value.toFixed(2))} min={min} step=".05" onBlur={e=>{const n=Number(e.currentTarget.value);if(e.currentTarget.value.trim()&&Number.isFinite(n)&&n>=min&&n!==value)onCommit(n);else e.currentTarget.value=String(Number(value.toFixed(2)));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>;
 const fontSize=Math.max(35,Math.min(130,camera.w*.014));
 const transform=(target:string)=>moving?.target===target?`translate(${moving.dx} ${moving.dz})`:undefined;
 const isDraw=tool==='room'||tool==='wall'||tool==='curve';
 const detail=tool==='room'?'Click opposite internal corners or drag.':tool==='wall'?'Sketch wall by wall. Select any wall afterwards to enter its measured length.':tool==='curve'?'Click both endpoints to set the curve.':tool==='door'||tool==='window'?'Click a wall to place the opening.':tool==='furniture'?'Click the plan to place furniture.':tool==='pan'?'Drag anywhere to pan.':'Click to select. Drag objects to reposition.';
 const button=(t:Tool,label:string,icon:string)=><button type="button" aria-pressed={tool===t} disabled={!editable&&t!=='select'&&t!=='pan'} onClick={()=>choose(t)}><span aria-hidden="true">{icon}</span>{label}</button>;
 return <div className="cbx-architect-plan">
  <style>{`
.cbx-architect-plan{position:absolute;inset:0;display:flex;flex-direction:column;background:#101214;color:#edf2f5;overflow:hidden;font-family:inherit}
body main.dj-reference.dj-quick-workspace .dj-quick-shell:not([data-cad-layout]) .dj-quick-body>.dj-quick-drawing:has(>.cbx-architect-plan){top:var(--quick-panel-top);bottom:6px;left:var(--quick-overlay-left,0px);right:var(--quick-right,0px)}
@media(min-width:1050px){body main.dj-reference .dj-quick-shell:has(#quick-draw-build:not([hidden])) .cbx-architect-plan{right:350px}body main.dj-reference .dj-quick-shell[data-cad-layout]:has(#quick-draw-build:not([hidden])) .cbx-architect-plan{right:calc(clamp(290px,22vw,370px) + 32px)}}
.cbx-plan-toolbar{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:5;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px;padding:5px;border:1px solid #525b64;background:#1a1e23f5;max-width:calc(100% - 20px);width:max-content;border-radius:10px;box-shadow:0 6px 24px #0007}
body main.dj-reference .cbx-plan-toolbar button,body main.dj-reference .cbx-plan-settings button{display:inline-flex!important;align-items:center;gap:5px;min-height:34px!important;padding:5px 9px!important;border-radius:5px!important;border:1px solid #424b55!important;background:#262c33!important;color:#eaf0f6!important;white-space:nowrap;font-size:12px!important;font-weight:600}
body main.dj-reference .cbx-plan-toolbar button[aria-pressed=true]{border-color:#80c8ff!important;color:#e4f4ff!important;background:#235b83!important}
.cbx-plan-toolbar button span{font-size:17px;font-weight:400;line-height:1}.cbx-plan-divider{align-self:stretch;width:1px;background:#4f5760;margin:3px}
.cbx-plan-settings{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:4;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;background:#1a1e23f5;padding:7px 8px;border:1px solid #3e474f;border-radius:8px;max-width:calc(100% - 20px);width:max-content}
body main.dj-reference .cbx-plan-settings label{display:flex!important;align-items:center;gap:4px;font-size:11px!important;color:#d9e3ea!important;white-space:nowrap;margin:0!important}
body main.dj-reference .cbx-plan-settings :is(input[type=number],select){width:76px!important;min-width:0!important;min-height:28px!important;padding:3px 4px!important;color:#ecf5fb!important;background:#101419!important;border:1px solid #58616a!important;border-radius:4px!important;font-size:12px!important}
body main.dj-reference .cbx-plan-settings select{width:auto!important;max-width:115px}.cbx-plan-status{position:absolute;bottom:60px;left:50%;transform:translateX(-50%);font-size:12px;color:#c7d4df;background:#15191de8;padding:5px 9px;border-radius:5px;max-width:calc(100% - 20px);text-align:center;pointer-events:none}
.cbx-plan-svg{width:100%;height:100%;display:block;touch-action:none;user-select:none;outline:none;background:#101214}
@media(max-width:820px){.cbx-plan-toolbar{bottom:6px;gap:3px}.cbx-plan-status{display:none}.cbx-plan-settings{top:3px;gap:4px;padding:4px}.cbx-plan-settings label{font-size:10px!important}.cbx-plan-toolbar button{min-height:36px!important}.cbx-plan-divider{display:none}}
`}</style>
  <div className="cbx-plan-settings" aria-label="Plan tool settings">
   {isDraw&&<><label>Height <input type="number" min="100" step="50" value={height} onChange={e=>setHeight(Number(e.target.value))}/></label><label>Thickness <input type="number" min="10" step="5" value={thickness} onChange={e=>setThickness(Number(e.target.value))}/></label><label>{tool==='room'?'Internal width':tool==='curve'?'Internal chord':'Internal length'} <input type="number" placeholder="Auto" min="0" value={numericWidth} onChange={e=>setNumericWidth(e.target.value)}/></label>{tool==='room'&&<label>Internal depth <input type="number" placeholder="Auto" min="0" value={numericDepth} onChange={e=>setNumericDepth(e.target.value)}/></label>}{tool==='curve'&&<label>Sweep ° <input type="number" min="-270" max="270" step="15" value={sweep} onChange={e=>setSweep(Number(e.target.value))}/></label>}{tool==='wall'&&<label><input type="checkbox" checked={ortho} onChange={e=>setOrtho(e.target.checked)}/>90°</label>}</>}
   {(tool==='door'||tool==='window')&&<><label>{tool==='door'?'Leaf width':'Window width'} <input type="number" min="1" value={opening.width} onChange={e=>setOpening(v=>({...v,width:Number(e.target.value)}))}/></label><label>Height <input type="number" min="1" value={opening.height} onChange={e=>setOpening(v=>({...v,height:Number(e.target.value)}))}/></label>{tool==='window'?<><label>Sill height <input type="number" min="0" value={opening.sill} onChange={e=>setOpening(v=>({...v,sill:Number(e.target.value)}))}/></label><label>Board depth <input type="number" min="0" value={sillDepth} onChange={e=>setSillDepth(Number(e.target.value))}/></label></>:<><label>Jamb <input type="number" min="10" value={frame} onChange={e=>setFrame(Number(e.target.value))}/></label><label>Hinges<select value={hinges} onChange={e=>setHinges(e.target.value as typeof hinges)}><option value="left">Left</option><option value="right">Right</option></select></label><button type="button" onClick={()=>setSwing(s=>s==='in'?'out':'in')}>Swing: {swing}</button></>}<label>Frame depth <input type="number" min="1" value={openingDepth} onChange={e=>setOpeningDepth(Number(e.target.value))}/></label></>}
   {tool==='furniture'&&<><label>Object <select value={furniture} onChange={e=>setFurniture(e.target.value as typeof furniture)}>{furnitureKinds.map(k=><option key={k} value={k}>{k}</option>)}</select></label><label>Rotate ° <input type="number" step="90" value={furnitureAngle} onChange={e=>setFurnitureAngle(Number(e.target.value))}/></label></>}
   {tool==='select'&&selectedWall&&<>{numberField('Measured length',selectedWall.length,n=>{const next=updateJoinedWall(room,selectedWall.id,{length:n});if(next===room){setMessage('The measured length cannot be changed with this layout.');return;}p.onChange(()=>next);setMessage('Wall length updated. Connected rectangular corners follow.');},10)}{numberField('Thickness',selectedWall.thickness,n=>p.onChange(r=>updateJoinedWall(r,selectedWall.id,{thickness:n})),10)}{p.onFitUnit&&units.length>0&&<button type="button" onClick={()=>{setFitOpen(v=>!v);const s=p.getFitSpans?.(selectedWall)?.[0];setFitStart(String(s?.start??0));setFitEnd(String(s?.end??selectedWall.length));if(!s&&p.getFitSpans)setMessage('No unobstructed span found.');}}>Auto-fit selected unit</button>}{fitOpen&&<>{(p.getFitSpans?.(selectedWall)??[]).slice(0,5).map(s=><button type="button" key={s.start} onClick={()=>{setFitStart(String(s.start));setFitEnd(String(s.end));}}>{Math.round(s.end-s.start)} mm clear</button>)}<label>From <input type="number" min="0" value={fitStart} onChange={e=>setFitStart(e.target.value)}/></label><label>To <input type="number" min="0" value={fitEnd} onChange={e=>setFitEnd(e.target.value)}/></label><button type="button" onClick={()=>{const result=p.onFitUnit?.(selectedWall,Number(fitStart),Number(fitEnd));setMessage(result||'Unit fitted to selected span.');if(!result)setFitOpen(false);}}>Fit</button></>}</>}
   {tool==='select'&&selectedOpening&&<>{selectedOpening.offset!==undefined&&numberField('From wall start',selectedOpening.offset-selectedOpening.width/2,n=>changeOpening({offset:n+selectedOpening.width/2}))}{selectedOpening.kind==='door'?<>{numberField('Leaf width',selectedOpening.roomDoor?.leafWidth??Math.max(300,selectedOpening.width-70),n=>changeDoor({leafWidth:n}),300)}{numberField('Jamb',selectedOpening.roomDoor?.jamb??32,n=>changeDoor({jamb:n}),10)}{numberField('Frame depth',selectedOpening.roomDoor?.liningDepth??Math.max(65,selectedOpening.depth),n=>changeDoor({liningDepth:n}),65)}<button type="button" onClick={()=>changeDoor({hinges:selectedOpening.roomDoor?.hinges==='right'?'left':'right'})}>Flip hinge</button><button type="button" onClick={()=>changeDoor({swing:selectedOpening.roomDoor?.swing==='out'?'in':'out'})}>Flip swing</button></>:<>{numberField('Width',selectedOpening.width,n=>changeOpening({width:n,offset:selectedOpening.offset===undefined?undefined:selectedOpening.offset+(n-selectedOpening.width)/2}),1)}{numberField('Depth',selectedOpening.depth,n=>changeOpening({depth:n}),1)}{numberField('Board depth',selectedOpening.windowSill?.depth??0,n=>changeOpening({windowSill:{depth:n,thickness:selectedOpening.windowSill?.thickness??22,overhang:selectedOpening.windowSill?.overhang??25}}))}{numberField('Board thickness',selectedOpening.windowSill?.thickness??22,n=>changeOpening({windowSill:{depth:selectedOpening.windowSill?.depth??200,thickness:n,overhang:selectedOpening.windowSill?.overhang??25}}),1)}<>{numberField('Board overhang',selectedOpening.windowSill?.overhang??25,n=>changeOpening({windowSill:{depth:selectedOpening.windowSill?.depth??200,thickness:selectedOpening.windowSill?.thickness??22,overhang:n}}))}</></>}</>}
   {printOpen&&<><label>Print notes <input style={{width:200}} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Client / survey notes"/></label><button type="button" onClick={()=>{printArchitecturalPlan(room,layout,p.projectName??'Floor plan',notes);setPrintOpen(false);}}>Print / PDF</button></>}
   {tool==='select'&&(selectedWall||selectedObject||selection==='floor')&&<><span style={{fontSize:12}}>{selectedWall?`${wallUsesInternalFace(selectedWall,room)?'Internal wall':'Wall'} · ${mm(selectedWall.length)} mm`:selectedObject?`${selectedObject.label??selectedObject.kind} · ${mm(selectedObject.width)} mm`:'Floor'}</span><button type="button" onClick={()=>p.onProperties(selection??undefined)}>Properties</button></>}
   {allFloors(room).length>1&&p.onFloor&&<label>Level <select value={room.floor?.id??'ground'} onChange={e=>p.onFloor?.(e.target.value)}>{allFloors(room).map((f,i)=><option key={f.id??i} value={f.id??'ground'}>{f.name??'Ground floor'} · {f.elevation??0}</option>)}</select></label>}
   <label>Snap <select value={grid} onChange={e=>setGrid(Number(e.target.value))}>{[0,10,25,50,100].map(n=><option key={n} value={n}>{n?n+' mm':'Off'}</option>)}</select></label>
   {anchor&&<button type="button" onClick={()=>{setAnchor(null);setHover(null);setMessage('Finished drawing.');}}>Finish</button>}
  </div>
  <svg ref={svg} className="cbx-plan-svg" role="group" aria-label="Architectural floor plan" tabIndex={0} style={{cursor:dragging?'grabbing':tool==='pan'?'grab':tool==='select'?'default':'crosshair'}} viewBox={`${camera.x} ${camera.z} ${camera.w} ${camera.h}`}
   onContextMenu={e=>e.preventDefault()} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
   onBlur={()=>{space.current=false;}} onKeyUp={e=>{if(e.code==='Space')space.current=false;}} onKeyDown={e=>{if(e.code==='Space'){e.preventDefault();space.current=true;}if(e.key==='Escape'){setAnchor(null);setHover(null);setMessage('');}if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.3);}if(e.key==='-'){e.preventDefault();zoom(1/1.3);}if(e.key==='Home')fit();}}>
   <defs><pattern id="cbx-arch-small" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#262b30" strokeWidth=".6" vectorEffect="non-scaling-stroke"/></pattern><pattern id="cbx-arch-grid" width="500" height="500" patternUnits="userSpaceOnUse"><rect width="500" height="500" fill="url(#cbx-arch-small)"/><path d="M500 0H0V500" fill="none" stroke="#40474d" strokeWidth=".7" vectorEffect="non-scaling-stroke"/></pattern></defs>
   <rect x={camera.x-camera.w} y={camera.z-camera.h} width={camera.w*3} height={camera.h*3} fill="url(#cbx-arch-grid)"/>
   {room.floor&&<path data-plan-target="floor" d={path(floorCorners(room.floor))+(room.floor.holes??[]).map(h=>path([[room.floor!.x+h.x,room.floor!.z+h.z],[room.floor!.x+h.x+h.width,room.floor!.z+h.z],[room.floor!.x+h.x+h.width,room.floor!.z+h.z+h.depth],[room.floor!.x+h.x,room.floor!.z+h.z+h.depth]])).join('')} fillRule="evenodd" fill="#171a1d" stroke={selection==='floor'?'#7bd1ff':'#535d65'} strokeWidth="1" vectorEffect="non-scaling-stroke"/>}
   {objects.filter(o=>o.kind!=='door'&&o.kind!=='window'&&o.kind==='rug').map(o=><g key={o.id} data-plan-target={o.id} transform={transform(o.id)}><FurnitureSymbol object={o} room={room} selected={selection===o.id}/></g>)}
   {shownWalls.map(w=><g key={w.id} data-plan-target={w.id}>{wallSegments(w,objects).map(([a,b],i)=><polygon key={i} points={points(wallCorners(w,a,b,shownRoom))} fill={selection===w.id?(p.reviewHighlight?'#facc15':'#8ed5ff'):'#f0f3f5'} stroke={selection===w.id?'#d4f1ff':'#f0f3f5'} strokeWidth=".7" vectorEffect="non-scaling-stroke"/>)}</g>)}
   {objects.filter(o=>o.kind==='door'||o.kind==='window').map(o=><g key={o.id} data-plan-target={o.id} transform={transform(o.id)} style={selection===o.id&&p.reviewHighlight?{filter:'drop-shadow(0 0 3px #facc15)'}:undefined}><OpeningSymbol room={movedRoom} object={o} selected={selection===o.id}/></g>)}
   {objects.filter(o=>o.kind!=='door'&&o.kind!=='window'&&o.kind!=='rug').map(o=><g key={o.id} data-plan-target={o.id} transform={transform(o.id)}><FurnitureSymbol object={o} room={room} selected={selection===o.id}/></g>)}
   {fillers.map((f,i)=><polygon key={i} points={points(f.corners)} fill="#363e44" stroke="#b9c5cc" strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
   {units.map(i=>{const target='unit:'+i.index,c=i.corners,front=c.length>=2?[c[0],c[1]]:[];return <g key={i.index} data-plan-target={target} transform={transform(target)}><polygon points={points(c)} fill="#22292d" stroke={activeUnit===i.index&&!selection?(p.reviewHighlight?'#facc15':'#7bd1ff'):'#e0e6ea'} strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>{front.length===2&&<polyline points={points(front)} fill="none" stroke="#afbbc3" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}<text x={c.reduce((x,v)=>x+v[0]/c.length,0)} y={c.reduce((z,v)=>z+v[1]/c.length,0)} textAnchor="middle" dominantBaseline="central" fill="#bccbd5" fontSize={Math.min(fontSize,i.size.width*.15,i.size.depth*.3)} pointerEvents="none">{i.unit.componentName||'Unit '+(i.index+1)}</text></g>;})}
   {selectedWall&&(()=>{const w=shownWalls.find(w=>w.id===selectedWall.id)??selectedWall,internal=wallUsesInternalFace(w,shownRoom),side=wallCentreOffset(w,shownRoom)>0?-1:1,base=internal?0:w.thickness/2,innerA=wallPoint(w,0,base),innerB=wallPoint(w,w.length,base),a=wallPoint(w,0,base+side*90),b=wallPoint(w,w.length,base+side*90),mid=wallPoint(w,w.length/2,base+side*180);return <g pointerEvents="none" fill="#91d7ff" stroke="#91d7ff" data-wall-measurement={internal?'inside':'centre'}><line {...line(innerA,a)} vectorEffect="non-scaling-stroke"/><line {...line(innerB,b)} vectorEffect="non-scaling-stroke"/><line {...line(a,b)} vectorEffect="non-scaling-stroke"/><circle cx={a.x} cy={a.z} r={fontSize*.12}/><circle cx={b.x} cy={b.z} r={fontSize*.12}/><text x={mid.x} y={mid.z} fontSize={fontSize} stroke="none" textAnchor="middle">{mm(w.length)} mm</text></g>;})()}
   {fitOpen&&selectedWall&&(()=>{const a=Number(fitStart),b=Number(fitEnd),item=layout.items[activeUnit];if(!item||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>selectedWall.length)return null;const side=wallCentreOffset(selectedWall,room)>0?-1:1,base=wallUsesInternalFace(selectedWall,room)?0:selectedWall.thickness/2,ok=(p.getFitSpans?.(selectedWall)??[]).some(s=>s.start<=a+.05&&s.end>=b-.05);const pp=[[a,base],[b,base],[b,base+item.size.depth],[a,base+item.size.depth]].map(([x,z])=>{const p=wallPoint(selectedWall,x,side*z);return [p.x,p.z] as [number,number]});return <polygon pointerEvents="none" points={points(pp)} fill={ok?'#42d39d':'#facc15'} fillOpacity=".23" stroke={ok?'#42d39d':'#facc15'} strokeWidth="2" vectorEffect="non-scaling-stroke"/>;})()}
   {selectedOpening&&selectedOpening.offset!==undefined&&(()=>{const w=walls.find(w=>w.id===selectedOpening.wallId);if(!w)return null;const a=selectedOpening.offset-selectedOpening.width/2,b=selectedOpening.offset+selectedOpening.width/2,side=wallCentreOffset(w,room)>0?-1:1;return <g pointerEvents="none" stroke="#ef873e" fill="#ffb16e">{[[0,a],[b,w.length]].map(([lo,hi],i)=>{const l=wallPoint(w,lo,side*150),r=wallPoint(w,hi,side*150),m=wallPoint(w,(lo+hi)/2,side*250);return <g key={i}><line {...line(l,r)} vectorEffect="non-scaling-stroke"/><text x={m.x} y={m.z} textAnchor="middle" stroke="none" fontSize={fontSize}>{mm(hi-lo)} mm</text></g>;})}</g>;})()}
   {room.power?.xray&&(()=>{const power=room.power!,sim=powerPreview(power);return <g pointerEvents="none">{power.links.map(l=>{const a=power.nodes.find(n=>n.id===l.from),b=power.nodes.find(n=>n.id===l.to);return a&&b?<polyline key={l.id} points={[a,...l.via,b].map(n=>n.x+','+n.z).join(' ')} fill="none" stroke={sim.invalid.has(l.id)?'#ff6565':sim.active.has(b.id)?'#ffca5b':'#6cb9e7'} strokeWidth="2" strokeDasharray="5 3" vectorEffect="non-scaling-stroke"/>:null;})}{power.nodes.filter(n=>n.y>=level&&n.y<upper).map(n=><g key={n.id}><circle cx={n.x} cy={n.z} r={fontSize*.32} fill={sim.active.has(n.id)?'#ffca5b':'#679cc0'}/><text x={n.x} y={n.z-fontSize*.55} fill="#e1ecf5" textAnchor="middle" fontSize={fontSize*.7}>{n.label}</text></g>)}</g>;})()}
   {draftWall&&<g pointerEvents="none"><polygon points={points(wallCorners(draftWall,0,draftWall.length,shownRoom))} fill="#62bdf6" fillOpacity=".45" stroke="#8bd7ff" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><text x={(draftStart!.x+draftEnd!.x)/2} y={(draftStart!.z+draftEnd!.z)/2-fontSize*.7} textAnchor="middle" fontSize={fontSize} fill="#bce8ff">{mm(draftWall.length)} mm</text></g>}
   {tool==='room'&&draftStart&&draftEnd&&<g pointerEvents="none" fill="#8bd7ff"><rect x={Math.min(draftStart.x,draftEnd.x)} y={Math.min(draftStart.z,draftEnd.z)} width={Math.abs(draftStart.x-draftEnd.x)} height={Math.abs(draftStart.z-draftEnd.z)} fillOpacity=".09" stroke="#8bd7ff" strokeDasharray="6 3" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><text x={(draftStart.x+draftEnd.x)/2} y={(draftStart.z+draftEnd.z)/2} textAnchor="middle" fontSize={fontSize}>{mm(Math.abs(draftStart.x-draftEnd.x))} × {mm(Math.abs(draftStart.z-draftEnd.z))} mm</text></g>}
   {previewOpening&&<g opacity=".65" pointerEvents="none"><OpeningSymbol room={room} object={previewOpening} selected/></g>}
   {tool==='furniture'&&hover&&<g opacity=".55" pointerEvents="none"><FurnitureSymbol room={room} object={planFurniture(room,hover,furniture,'preview',furnitureAngle)} selected/></g>}
   {isDraw&&hover&&<g pointerEvents="none" stroke="#8bd7ff" strokeWidth="1" fill="none"><circle cx={hover.x} cy={hover.z} r={fontSize*.23} vectorEffect="non-scaling-stroke"/><path d={`M${hover.x-fontSize*.5} ${hover.z}H${hover.x+fontSize*.5}M${hover.x} ${hover.z-fontSize*.5}V${hover.z+fontSize*.5}`} vectorEffect="non-scaling-stroke"/></g>}
  </svg>
  <div className="cbx-plan-status" role="status">{message||detail} · mm</div>
  <div className="cbx-plan-toolbar" aria-label="Architectural drawing tools">
   {button('select','Select','↖')}{button('pan','Pan','✥')}<i className="cbx-plan-divider"/>{button('room','Room','▭')}{button('wall','Wall','╱')}{button('curve','Curve','◜')}{button('door','Door','◿')}{button('window','Window','▤')}{button('furniture','Furniture','▥')}
   <button type="button" onClick={p.onInsert}>Saved drawings</button><button type="button" onClick={()=>p.onProperties(selection??undefined)}>Room settings</button><i className="cbx-plan-divider"/>
   <button type="button" aria-label="Zoom out" onClick={()=>zoom(1/1.3)}>−</button><button type="button" aria-label="Zoom in" onClick={()=>zoom(1.3)}>+</button><button type="button" onClick={fit}>Fit</button><button type="button" onClick={()=>setPrintOpen(v=>!v)}>Print plan</button><button type="button" onClick={p.on3D}>3D view</button>{p.onRender&&<button type="button" onClick={p.onRender}>Interior view</button>}
  </div>
 </div>;
}



import type {RoomLayout,RoomWall,RoomObject} from './quickDrawings';
import {activeWalls,activeObjects,replaceActiveRoom} from './roomArchitect';
import {rectangularRoom,wallPoint,wallEnd,wallCurveValid,roundRoomMm,floorFromWalls,pointInFloor,roomOpening,wallCentreOffset} from './quickDrawRoom';

import {defaultRoomDoor,roomDoorSize,roomDoorIssue} from './quickDrawRoomDoor';

export type PlanPoint={x:number;z:number};
export type WallStyle={height:number;thickness:number;curveSweep?:number};
const num=roundRoomMm;
const distance=(a:PlanPoint,b:PlanPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=(...a:number[])=>a.every(Number.isFinite);
export function createPlanWall(a:PlanPoint,b:PlanPoint,style:WallStyle,elevation:number,id:string):RoomWall|undefined{
 const chord=distance(a,b),sweep=style.curveSweep??0,rad=sweep*Math.PI/180;
 if(!finite(a.x,a.z,b.x,b.z,style.height,style.thickness,sweep,elevation)||chord<10||style.height<=0||style.thickness<=0||Math.abs(sweep)>270)return;
 const length=rad?chord*Math.abs(rad/(2*Math.sin(rad/2))):chord;
 const w:RoomWall={id,measurement:'inside',x:a.x,z:a.z,length,angle:Math.atan2(b.z-a.z,b.x-a.x)*180/Math.PI-sweep/2,height:style.height,thickness:style.thickness,elevation,...(sweep?{curveSweep:sweep}:{})};
 return wallCurveValid(w)?w:undefined;
}
/** Snap to the finished internal endpoints first, then to the wall's reference face, then the grid. */
export function snapPlanPoint(room:RoomLayout,p:PlanPoint,tolerance:number,grid:number):PlanPoint{
 const walls=activeWalls(room);let best=tolerance,match:PlanPoint|undefined;
 for(const w of walls)for(const q of [{x:w.x,z:w.z},wallEnd(w)]){const d=distance(p,q);if(d<=best){best=d;match=q;}}
 if(match)return {x:match.x,z:match.z};
 for(const w of walls){
  if(w.curveSweep)continue;const a=w.angle*Math.PI/180,dx=Math.cos(a),dz=Math.sin(a);
  const t=Math.max(0,Math.min(w.length,(p.x-w.x)*dx+(p.z-w.z)*dz)),q=wallPoint(w,t);
  const d=distance(p,q);if(d<=best){best=d;match=q;}
 }
 return match?{x:num(match.x),z:num(match.z)}:{x:num(grid>0?Math.round(p.x/grid)*grid:p.x),z:num(grid>0?Math.round(p.z/grid)*grid:p.z)};
}
/** Trim existing collinear portions so adjoining rooms share a wall instead of doubling it. */
export function appendPlanWall(room:RoomLayout,wall:RoomWall,id:()=>string):RoomLayout{
 let segments:[number,number][]=[[0,wall.length]];
 if(!wall.curveSweep){
  const a=wall.angle*Math.PI/180,ux=Math.cos(a),uz=Math.sin(a);
  for(const w of activeWalls(room)){
   if(w.curveSweep)continue;const end=wallEnd(w);
   const v=(p:PlanPoint)=>({parallel:(p.x-wall.x)*ux+(p.z-wall.z)*uz,perp:(p.z-wall.z)*ux-(p.x-wall.x)*uz});
   const p=v(w),q=v(end);if(Math.abs(p.perp)>1||Math.abs(q.perp)>1)continue;
   const lo=Math.min(p.parallel,q.parallel),hi=Math.max(p.parallel,q.parallel);
   segments=segments.flatMap(([l,h]):[number,number][]=>hi<=l+.05||lo>=h-.05?[[l,h]]:[[l,Math.min(h,lo)],[Math.max(l,hi),h]].filter(([a,b])=>b-a>=10) as [number,number][]);
  }
 }
 if(!segments.length)return room;
 const inserted=segments.map(([a,b],i)=>{const p=wallPoint(wall,a);return {...wall,id:i? id():wall.id,x:p.x,z:p.z,length:b-a};});
 const result={...room,visible:true,walls:[...room.walls,...inserted]};
 if(!room.floor){const floor=floorFromWalls(result);if(floor)return {...result,floor,transparentWalls:true};}
 return result;
}
export function addPlanRectangle(room:RoomLayout,a:PlanPoint,b:PlanPoint,style:WallStyle,id:()=>string):RoomLayout|undefined{
 const width=Math.abs(a.x-b.x),depth=Math.abs(a.z-b.z),x=Math.min(a.x,b.x),z=Math.min(a.z,b.z),elevation=room.floor?.elevation??activeWalls(room)[0]?.elevation??0;
 if(!finite(x,z,width,depth,style.height,style.thickness)||width<100||depth<100||style.height<=0||style.thickness<=0)return;
 if(!room.floor&&!activeWalls(room).length)return replaceActiveRoom(room,rectangularRoom({width,depth,x,z,height:style.height,thickness:style.thickness,elevation},id));
 if(!room.floor)return;
 // A second rectangle is an interior room, not a second storey or a replacement for the footprint.
 const t=style.thickness,corners=[{x,z},{x:x+width,z},{x:x+width,z:z+depth},{x,z:z+depth}],outer=[{x:x-t,z:z-t},{x:x+width+t,z:z-t},{x:x+width+t,z:z+depth+t},{x:x-t,z:z+depth+t}];
 const f=room.floor;
 if(outer.some(p=>p.x<f.x-1||p.x>f.x+f.width+1||p.z<f.z-1||p.z>f.z+f.depth+1))return;
 if(f.outline&&!outer.every(p=>pointInFloor(f,p.x,p.z)))return;
 let r=room;
 for(let i=0;i<4;i++){const w=createPlanWall(corners[i],corners[(i+1)%4],{height:style.height,thickness:style.thickness},elevation,id());if(w)r=appendPlanWall(r,w,id);}
 return r;
}
export type OpeningSettings={width:number;height:number;sill:number};
export function planOpening(room:RoomLayout,p:PlanPoint,kind:'door'|'window',settings:OpeningSettings,tolerance:number,id:string):RoomObject|undefined{
 let best=tolerance,answer:RoomObject|undefined;
 if(!finite(p.x,p.z,settings.width,settings.height,settings.sill)||settings.width<=0||settings.height<=0||settings.sill<0)return;
 for(const w of activeWalls(room)){
  if(w.curveSweep||w.length<settings.width||w.height<settings.height+settings.sill)continue;
  const a=w.angle*Math.PI/180,along=(p.x-w.x)*Math.cos(a)+(p.z-w.z)*Math.sin(a);
  if(along<-tolerance||along>w.length+tolerance)continue;
  const offset=num(Math.max(settings.width/2,Math.min(w.length-settings.width/2,along))),pose=wallPoint(w,offset,wallCentreOffset(w,room)),d=distance(p,pose);
  if(d>best+w.thickness/2)continue;
  const o:RoomObject={id,kind,width:settings.width,height:settings.height,depth:kind==='door'?44:80,elevation:(w.elevation??0)+settings.sill,x:pose.x,z:pose.z,angle:w.angle,wallId:w.id,offset};
  const hole=roomOpening(w,o);if(!hole)continue;
  if(activeObjects(room).some(other=>{const h=roomOpening(w,other);return h&&Math.min(h.x1,hole.x1)-Math.max(h.x0,hole.x0)>.05&&Math.min(h.y1,hole.y1)-Math.max(h.y0,hole.y0)>.05;}))continue;
  if(!answer||d<best){best=d;answer=o;}
 }
 return answer;
}
export const planFurnitureSizes:Record<'sofa'|'table'|'chair'|'plant'|'tv'|'rug',[number,number,number]>={sofa:[2100,850,900],table:[1600,750,850],chair:[480,900,500],plant:[400,1100,400],tv:[1200,700,120],rug:[2200,12,1600]};
export function planFurniture(room:RoomLayout,p:PlanPoint,kind:keyof typeof planFurnitureSizes,id:string,angle=0):RoomObject{
 const [width,height,depth]=planFurnitureSizes[kind];return {id,kind,x:p.x,z:p.z,angle,width,height,depth,elevation:room.floor?.elevation??0};
}



/** Create a framed door from the leaf size, with a lining measured independently. */
export function framedPlanOpening(room:RoomLayout,p:PlanPoint,kind:'door'|'window',settings:OpeningSettings,tolerance:number,id:string,frame:number,depth:number,hinges:'left'|'right',swing:'in'|'out',sillDepth:number){
 if(kind==='window'){
  const o=planOpening(room,p,kind,settings,tolerance,id);
  if(!o||!Number.isFinite(depth)||depth<=0||!Number.isFinite(sillDepth)||sillDepth<0)return;
  return {...o,depth,...(sillDepth>0?{windowSill:{depth:sillDepth,thickness:22,overhang:25}}:{})};
 }
 const spec={...defaultRoomDoor(),leafWidth:settings.width,leafHeight:settings.height,jamb:frame,liningDepth:depth,hinges,swing,finish:'#e48136',frameFinish:'#e48136'};
 if(roomDoorIssue(spec))return;
 const size=roomDoorSize(spec);
 const o=planOpening(room,p,kind,{width:size.width,height:size.height,sill:0},tolerance,id);
 if(!o)return;
 return {...o,...size,roomDoor:spec,label:'Room door'};
}
export function editPlanOpening(room:RoomLayout,id:string,patch:Partial<RoomObject>){
 const o=room.objects?.find(o=>o.id===id);if(!o)return {error:'Select an opening.'};
 const candidate={...o,...patch},w=room.walls.find(w=>w.id===candidate.wallId);
 if(candidate.roomDoor){const error=roomDoorIssue(candidate.roomDoor);if(error)return {error};Object.assign(candidate,roomDoorSize(candidate.roomDoor));}
 if(![candidate.width,candidate.height,candidate.depth,candidate.elevation].every(Number.isFinite)||Math.min(candidate.width,candidate.height,candidate.depth)<=0)return {error:'Enter positive opening dimensions.'};
 if(candidate.windowSill&&(!Object.values(candidate.windowSill).every(n=>Number.isFinite(n)&&n>=0)||candidate.windowSill.thickness<=0))return {error:'Check the sill board dimensions.'};
 if(w){
  const h=roomOpening(w,candidate);if(!h)return {error:'The opening is outside the wall. Check its dimensions and spacing.'};
  if((room.objects??[]).some(o=>{const b=o.id!==id&&roomOpening(w,o);return b&&Math.min(h.x1,b.x1)-Math.max(h.x0,b.x0)>.05&&Math.min(h.y1,b.y1)-Math.max(h.y0,b.y0)>.05;}))return {error:'The opening overlaps another door or window.'};
 }
 return {room:{...room,objects:room.objects?.map(o=>o.id===id?candidate:o)}};
}

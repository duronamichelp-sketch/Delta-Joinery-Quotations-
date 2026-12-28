import {activeWalls,activeObjects,allFloors} from './roomArchitect';
import type {RoomWall,RoomFloor,RoomLayout,RoomObject} from './quickDrawings';

type Point=[number,number];
type Footprint={corners:Point[]};
export type RoomPart={id:string;kind:'wall'|'floor'|'object';corners:Point[];label:string;holes?:Point[][]};
export const roundRoomMm=(n:number)=>Math.round(n*20)/20;
export const roomHasGeometry=(room?:RoomLayout)=>Boolean(room?.floor||room?.otherFloors?.length||room?.walls?.length||room?.objects?.length);
export const emptyRoom=():RoomLayout=>({walls:[],visible:true});
export const floorThickness=(floor:RoomFloor)=>Number.isFinite(floor.thickness)&&floor.thickness!>0?floor.thickness!:20;
// New walls use their finished internal face as the reference line. Legacy isolated
// centreline walls keep their original coordinates; joined manual chains upgrade
// geometrically without changing any entered lengths.
export function wallCurveValid(wall:RoomWall){
 const sweep=wall.curveSweep??0;
 return Number.isFinite(sweep)&&Math.abs(sweep)<=270&&Number.isFinite(wall.length)&&wall.length>0&&Number.isFinite(wall.thickness)&&wall.thickness>0&&(!sweep||wall.length/(Math.abs(sweep)*Math.PI/180)>wall.thickness*(wall.measurement==='inside'?1:.5)+.05);
}
export function wallRadius(wall:RoomWall){return wall.curveSweep?wall.length/(Math.abs(wall.curveSweep)*Math.PI/180):Infinity;}
export function wallPoint(wall:RoomWall,distance:number,offset=0){
 const a=wall.angle*Math.PI/180,k=wallCurveValid(wall)?(wall.curveSweep??0)*Math.PI/180/wall.length:0,t=a+k*distance;
 const x=wall.x+(Math.abs(k)<1e-10?Math.cos(a)*distance:(Math.sin(t)-Math.sin(a))/k);
 const z=wall.z+(Math.abs(k)<1e-10?Math.sin(a)*distance:(Math.cos(a)-Math.cos(t))/k);
 return {x:x-Math.sin(t)*offset,z:z+Math.cos(t)*offset,angle:t*180/Math.PI};
}
export function wallEnd(wall:RoomWall){const {x,z}=wallPoint(wall,wall.length);return {x,z};}
export function wallArcPoints(wall:RoomWall,from=0,to=wall.length,offset=0):Point[]{
 const sweep=wallCurveValid(wall)?Math.abs(wall.curveSweep??0):0;
 const fraction=Math.abs(to-from)/Math.max(wall.length,1);
 const count=sweep?Math.min(360,Math.max(1,Math.ceil(sweep*fraction/1.5),Math.ceil(Math.abs(to-from)/100))):1;
 return Array.from({length:count+1},(_,i):Point=>{const a=wallPoint(wall,from+(to-from)*i/count,offset);return [a.x,a.z];});
}
type WallEnd=0|1;
type ChainItem={wall:RoomWall;forward:boolean};
type EndLink={wall:RoomWall;end:WallEnd};
const joinTolerance=.2;
const endpoint=(w:RoomWall,end:WallEnd)=>wallPoint(w,end?w.length:0);
const nearEnd=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z)<=joinTolerance;
const sameLevel=(a:RoomWall,b:RoomWall)=>Math.abs((a.elevation??0)-(b.elevation??0))<.1;
function wallChain(room:RoomLayout|undefined,wall:RoomWall){
 const candidates=(room?.walls??[wall]).filter(w=>sameLevel(w,wall)&&w.measurement!=='centre'&&wallCurveValid(w));
 if(wall.measurement==='centre'||!candidates.some(w=>w.id===wall.id))return undefined;
 const byId=new Map(candidates.map(w=>[w.id,w]));
 const ends=candidates.flatMap(w=>([0,1] as const).map(end=>({wall:w,end,point:endpoint(w,end)})));
 const joins=new Map<string,EndLink[]>();
 for(const e of ends)joins.set(e.wall.id+':'+e.end,ends.filter(other=>other.wall.id!==e.wall.id&&nearEnd(e.point,other.point)).map(({wall,end})=>({wall,end})));
 const links=(w:RoomWall,end:WallEnd):EndLink[]=>joins.get(w.id+':'+end)??[];
 // Only an unambiguous end-to-end joint receives a mitre. Branches remain distinct.
 const link=(w:RoomWall,end:WallEnd)=>{const a=links(w,end);if(a.length!==1)return undefined;const b=links(a[0].wall,a[0].end);return b.length===1&&b[0].wall.id===w.id?a[0]:undefined;};
 const members=new Set<string>(),queue=[wall];while(queue.length){const w=queue.pop()!;if(members.has(w.id))continue;members.add(w.id);for(const e of [0,1] as const){const a=link(w,e);if(a&&!members.has(a.wall.id))queue.push(a.wall);}}
 const ordered=candidates.filter(w=>members.has(w.id));
 if(ordered.length===1&&wall.measurement!=='inside')return undefined;
 if(ordered.some(w=>w.curveSweep&&wallRadius(w)<=w.thickness+.05))return undefined;
 const loose=ordered.flatMap(w=>([0,1] as const).filter(e=>!link(w,e)).map(e=>({wall:w,end:e})));
 const start=loose[0]??{wall:ordered[0],end:0 as WallEnd};
 let current:EndLink|undefined=start;const path:ChainItem[]=[];const visited=new Set<string>();
 while(current&&!visited.has(current.wall.id)){const w=byId.get(current.wall.id)!;visited.add(w.id);path.push({wall:w,forward:current.end===0});current=link(w,current.end===0?1:0);}
 const closed=Boolean(current&&current.wall.id===start.wall.id&&current.end===start.end&&path.length===ordered.length);
 // For a closed floor loop, winding gives its interior, including concave corners.
 // For an open chain, its first bend determines the room side. A straight
 // unjoined new wall defaults to the left-hand side of its reference line.
 const oriented=path.flatMap(({wall:w,forward})=>wallArcPoints(w,forward?0:w.length,forward?w.length:0).slice(0,-1));
 const area=closed?oriented.reduce((sum,p,i)=>{const q=oriented[(i+1)%oriented.length];return sum+p[0]*q[1]-q[0]*p[1];},0):0;
 let sign=Math.sign(area);
 if(!sign){for(let i=0;i<path.length&&!sign;i++){const a=path[i],curve=(a.wall.curveSweep??0)*(a.forward?1:-1);if(Math.abs(curve)>.001){sign=Math.sign(curve);break;}const b=path[i+1];if(!b)continue;const exit=endpoint(a.wall,a.forward?1:0).angle+(a.forward?0:180),entry=endpoint(b.wall,b.forward?0:1).angle+(b.forward?0:180);const turn=Math.sin((entry-exit)*Math.PI/180);if(Math.abs(turn)>1e-6)sign=Math.sign(turn);}}
 sign=sign||1;
 const sides=new Map(path.map(p=>[p.wall.id,sign*(p.forward?1:-1)]));
 return {path,closed,link,sides};
}
export function wallUsesInternalFace(wall:RoomWall,room?:RoomLayout){return Boolean(wallChain(room,wall));}
export function wallCentreOffset(wall:RoomWall,room?:RoomLayout){const chain=wallChain(room,wall);return chain?-(chain.sides.get(wall.id)??1)*wall.thickness/2:0;}
/** Local +Z points into a counter-clockwise internal wall chain. */
export function openingInsideSign(room:RoomLayout,o:RoomObject){const w=room.walls.find(w=>w.id===o.wallId);return w&&wallCentreOffset(w,room)>0?-1:1;}
export function windowBoardOffset(room:RoomLayout,o:RoomObject){return openingInsideSign(room,o)*(o.depth+(o.windowSill?.depth??0))/2;}
export function wallCentrePoint(wall:RoomWall,room?:RoomLayout){return wallPoint(wall,0,wallCentreOffset(wall,room));}
export function wallCorners(wall:RoomWall,from=0,to=wall.length,room?:RoomLayout):Point[]{
 const chain=wallChain(room,wall);
 if(!chain)return [...wallArcPoints(wall,from,to,wall.thickness/2),...wallArcPoints(wall,to,from,-wall.thickness/2)];
 const inner=wallArcPoints(wall,from,to),outer=wallArcPoints(wall,from,to,-(chain.sides.get(wall.id)??1)*wall.thickness);
 function mitre(end:WallEnd):Point|undefined{
  const match=chain!.link(wall,end);if(!match)return;
  const a=endpoint(wall,end),b=endpoint(match.wall,match.end);
  const x=wallPoint(wall,end?wall.length:0,-(chain!.sides.get(wall.id)??1)*wall.thickness),y=wallPoint(match.wall,match.end?match.wall.length:0,-(chain!.sides.get(match.wall.id)??1)*match.wall.thickness);
  const u=[Math.cos(a.angle*Math.PI/180),Math.sin(a.angle*Math.PI/180)],v=[Math.cos(b.angle*Math.PI/180),Math.sin(b.angle*Math.PI/180)],cross=u[0]*v[1]-u[1]*v[0];
  if(Math.abs(cross)<1e-8)return;
  const t=((y.x-x.x)*v[1]-(y.z-x.z)*v[0])/cross,point:Point=[x.x+t*u[0],x.z+t*u[1]];
  // A nearly parallel or very short wall must not produce an unbounded mitre.
  const limit=Math.min(Math.max(wall.thickness,match.wall.thickness)*8,wall.length*.95,match.wall.length*.95);
  if(Math.hypot(point[0]-x.x,point[1]-x.z)>limit||Math.hypot(point[0]-y.x,point[1]-y.z)>limit)return;
  return point;
 }
 if(Math.abs(from)<1e-6){const p=mitre(0);if(p)outer[0]=p;}
 if(Math.abs(to-wall.length)<1e-6){const p=mitre(1);if(p)outer[outer.length-1]=p;}
 return [...inner,...outer.reverse()];
}
export function floorCorners(f:RoomFloor):Point[]{
 if(f.outline?.length&&f.outline.length>=3)return f.outline.map(([x,z])=>[f.x+x*f.width,f.z+z*f.depth]);
 return [[f.x,f.z],[f.x+f.width,f.z],[f.x+f.width,f.z+f.depth],[f.x,f.z+f.depth]];
}
export function pointInFloor(f:RoomFloor,x:number,z:number){
 const pts=floorCorners(f);let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;}
 return inside&&!(f.holes??[]).some(h=>x>f.x+h.x&&x<f.x+h.x+h.width&&z>f.z+h.z&&z<f.z+h.z+h.depth);
}
// A custom slab follows a single closed, ordered internal wall reference. Rectangular
// rooms retain their exact internal-size floor. Reject open/self-crossing loops.
export function floorFromWalls(room:RoomLayout):RoomFloor|undefined{
 const walls=activeWalls(room);
 if(walls.length<2||walls.some(w=>!wallCurveValid(w)))return;
 const chain=wallChain(room,walls[0]);
 let pts:Point[];
 if(chain?.closed&&chain.path.length===walls.length)pts=chain.path.flatMap(({wall,forward})=>wallArcPoints(wall,forward?0:wall.length,forward?wall.length:0).slice(0,-1));
 else{for(let i=0;i<walls.length;i++){const end=wallEnd(walls[i]),next=walls[(i+1)%walls.length];if(Math.hypot(end.x-next.x,end.z-next.z)>5)return;}pts=walls.flatMap(w=>wallArcPoints(w).slice(0,-1));}
 if(pts.length<3||pts.length>2000)return;
 const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<pts.length;i++)for(let j=i+2;j<pts.length;j++){if(i===0&&j===pts.length-1)continue;const a=pts[i],b=pts[(i+1)%pts.length],c=pts[j],d=pts[(j+1)%pts.length];if(cross(a,b,c)*cross(a,b,d)<-1e-6&&cross(c,d,a)*cross(c,d,b)<-1e-6)return;}
 const x=Math.min(...pts.map(v=>v[0])),z=Math.min(...pts.map(v=>v[1])),width=Math.max(...pts.map(v=>v[0]))-x,depth=Math.max(...pts.map(v=>v[1]))-z;
 if(width<1||depth<1)return;
 return {x,z,width,depth,outline:pts.map(([a,b])=>[(a-x)/width,(b-z)/depth]),elevation:room.floor?.elevation??walls[0].elevation??0,thickness:floorThickness(room.floor??{x,z,width,depth})};
}
// Wall-attached openings are positioned by their centre along the wall and their absolute base elevation.
export function roomObjectPose(room:RoomLayout,o:RoomObject){
 const wall=room.walls.find(w=>w.id===o.wallId);
 if(!wall||!Number.isFinite(o.offset))return {x:o.x,z:o.z,angle:o.angle,elevation:o.elevation};
 const pose=wallPoint(wall,o.offset!,wallCentreOffset(wall,room));
 return {...pose,elevation:o.elevation};
}
export function roomOpening(wall:RoomWall,o:RoomObject){
 if(wall.curveSweep||o.wallId!==wall.id||(o.kind!=='door'&&o.kind!=='window')||!Number.isFinite(o.offset))return undefined;
 const x0=o.offset!-o.width/2,x1=o.offset!+o.width/2,y0=o.elevation-(wall.elevation??0),y1=y0+o.height;
 if(![x0,x1,y0,y1].every(Number.isFinite)||x0<0||x1>wall.length||y0<0||y1>wall.height||x1<=x0||y1<=y0)return undefined;
 return {x0,x1,y0,y1};
}
// Divide a wall around valid openings. This produces real voids, not overlaid rectangles.
export function roomWallBlocks(room:RoomLayout,wall:RoomWall){
 const holes=(room.objects??[]).map(o=>roomOpening(wall,o)).filter((o):o is NonNullable<typeof o>=>Boolean(o));
 const xs=[0,wall.length,...holes.flatMap(o=>[o.x0,o.x1])].sort((a,b)=>a-b);
 const ys=[0,wall.height,...holes.flatMap(o=>[o.y0,o.y1])].sort((a,b)=>a-b);
 const blocks:{x:number;y:number;width:number;height:number}[]=[];
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const width=xs[i]-xs[i-1],height=ys[j]-ys[j-1];if(width<=0||height<=0)continue;
  const x=(xs[i]+xs[i-1])/2,y=(ys[j]+ys[j-1])/2;
  if(!holes.some(h=>x>h.x0&&x<h.x1&&y>h.y0&&y<h.y1))blocks.push({x,y,width,height});
 }
 return blocks;
}
export function roomObjectCorners(room:RoomLayout,o:RoomObject):Point[]{
 const pose=roomObjectPose(room,o),a=pose.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return ([[-o.width/2,-o.depth/2],[o.width/2,-o.depth/2],[o.width/2,o.depth/2],[-o.width/2,o.depth/2]] as Point[]).map(([x,z])=>[pose.x+x*c-z*s,pose.z+x*s+z*c]);
}

export function roomParts(room?:RoomLayout):RoomPart[]{
 if(!room?.visible)return [];
 const parts:RoomPart[]=[];
 if(room.floor){const f=room.floor;parts.push({id:'floor',kind:'floor',corners:floorCorners(f),holes:(f.holes??[]).map(h=>[[f.x+h.x,f.z+h.z],[f.x+h.x+h.width,f.z+h.z],[f.x+h.x+h.width,f.z+h.z+h.depth],[f.x+h.x,f.z+h.z+h.depth]] as Point[]),label:(f.name??'Floor')+' '+roundRoomMm(f.width)+' × '+roundRoomMm(f.depth)+' mm'});}
 activeWalls(room).forEach((w,i)=>parts.push({id:w.id,kind:'wall',corners:wallCorners(w,0,w.length,room),label:'W'+(i+1)+' · '+roundRoomMm(w.length)+' mm'}));
 activeObjects(room).forEach(o=>parts.push({id:o.id,kind:'object',corners:roomObjectCorners(room,o),label:(o.label??o.kind)+' '+roundRoomMm(o.width)+' mm'}));
 return parts;
}
export function scaledRoomPlan(room:RoomLayout|undefined,items:Footprint[]=[],fillers:Footprint[]=[]){
 const parts=roomParts(room),points=[...parts,...items,...fillers].flatMap(p=>p.corners);
 if(!points.length)return {parts,minX:0,minZ:0,maxX:1000,maxZ:1000,width:1000,depth:1000};
 const minX=Math.min(...points.map(p=>p[0])),minZ=Math.min(...points.map(p=>p[1]));
 const maxX=Math.max(...points.map(p=>p[0])),maxZ=Math.max(...points.map(p=>p[1]));
 return {parts,minX,minZ,maxX,maxZ,width:Math.max(1,maxX-minX),depth:Math.max(1,maxZ-minZ)};
}
export type RectangleRoom={width:number;depth:number;height:number;thickness:number;x:number;z:number;elevation:number};
export function rectangularRoom(spec:RectangleRoom,id:()=>string):RoomLayout{
 const {width:w,depth:d,height:h,thickness:t,x,z,elevation}=spec;
 // The four reference lines meet at the internal floor corners. Outside
 // mitres are calculated from both adjoining wall thicknesses.
 const walls:RoomWall[]=[
  {id:id(),measurement:'inside',x,z,length:w,height:h,thickness:t,angle:0,elevation},
  {id:id(),measurement:'inside',x:x+w,z,length:d,height:h,thickness:t,angle:90,elevation},
  {id:id(),measurement:'inside',x:x+w,z:z+d,length:w,height:h,thickness:t,angle:180,elevation},
  {id:id(),measurement:'inside',x,z:z+d,length:d,height:h,thickness:t,angle:270,elevation},
 ];
 return {visible:true,walls,floor:{width:w,depth:d,x,z,elevation,thickness:20},transparentWalls:true};
}
export function nextRoomWall(room:RoomLayout,id:string,after?:string):RoomWall{
 const walls=activeWalls(room),previous=walls.find(w=>w.id===after)??walls[walls.length-1];
 if(previous){
  const end=wallEnd(previous);
  return {...previous,id,measurement:'inside',x:roundRoomMm(end.x),z:roundRoomMm(end.z),curveSweep:undefined,angle:((previous.angle+(previous.curveSweep??0)+90)%360+360)%360};
 }
 return {id,measurement:'inside',x:room.floor?.x??0,z:room.floor?.z??0,length:room.floor?.width??3000,height:2400,thickness:100,angle:0,elevation:room.floor?.elevation??0};
}
export function updateJoinedWall(room:RoomLayout,id:string,patch:Partial<RoomWall>):RoomLayout{
 const old=room.walls.find(w=>w.id===id);if(!old)return room;
 const next={...old,...patch};const chain=wallChain(room,old);
 const a=wallEnd(old),b=wallEnd(next),dx=b.x-a.x,dz=b.z-a.z;
 const moved=new Set<string>([id]);
 // Resizing one side of a closed rectangle also resizes its opposite
 // side and translates the adjoining return; all four inner corners stay joined.
 if(chain?.closed&&chain.path.length===4&&patch.length!==undefined&&Object.keys(patch).length===1&&chain.path.every(p=>!p.wall.curveSweep)){
  const ordered=chain.path,rectangular=ordered.every((p,i)=>{const a=p.wall.angle*Math.PI/180,b=ordered[(i+1)%4].wall.angle*Math.PI/180;return Math.abs(Math.cos(a-b))<1e-6&&Math.abs(p.wall.length-ordered[(i+2)%4].wall.length)<joinTolerance;});
  const endLink=chain.link(old,1),oppLink=endLink?chain.link(endLink.wall,endLink.end===0?1:0):undefined;
  if(rectangular&&endLink&&oppLink&&oppLink.wall.id!==id){
   const opposite=oppLink.wall,shift={...endLink.wall,x:roundRoomMm(endLink.wall.x+dx),z:roundRoomMm(endLink.wall.z+dz)};
   const otherStart=endpoint(opposite,0),otherEnd=endpoint(opposite,1);
   const start={x:otherStart.x+(oppLink.end===0?dx:0),z:otherStart.z+(oppLink.end===0?dz:0)},end={x:otherEnd.x+(oppLink.end===1?dx:0),z:otherEnd.z+(oppLink.end===1?dz:0)};
   const newOpp={...opposite,x:roundRoomMm(start.x),z:roundRoomMm(start.z),length:roundRoomMm(Math.hypot(end.x-start.x,end.z-start.z))};
   const result={...room,walls:room.walls.map(w=>w.id===id?next:w.id===shift.id?shift:w.id===newOpp.id?newOpp:w)};
   const currentFloor=floorFromWalls(room),newFloor=floorFromWalls(result),f=room.floor;
   if(f&&currentFloor&&newFloor&&['x','z','width','depth'].every(k=>Math.abs(f[k as 'x'|'z'|'width'|'depth']-currentFloor[k as 'x'|'z'|'width'|'depth'])<joinTolerance)){
    const candidate={...f,...newFloor,id:f.id,name:f.name,holes:f.holes,thickness:f.thickness};
    if((candidate.holes??[]).some(h=>h.x+h.width>=candidate.width||h.z+h.depth>=candidate.depth))return room;
    result.floor=candidate;
   }
   return result;
  }
 }
 // For a closed orthogonal outline, translate the immediately connected
 // return and adjust its next parallel wall. The other vertices stay in place.
 // This preserves closure and right angles while the measured side stays exact.
 // A diagonal/curved loop needs a deliberate geometry edit instead.
 if(chain?.closed&&patch.length!==undefined&&Object.keys(patch).length===1){
  const n=chain.link(old,1),m=n?chain.link(n.wall,n.end===0?1:0):undefined;
  if(!n||!m||old.curveSweep||n.wall.curveSweep||m.wall.curveSweep||m.wall.id===id)return room;
  const ang=old.angle*Math.PI/180,na=n.wall.angle*Math.PI/180,ma=m.wall.angle*Math.PI/180;
  if(Math.abs(Math.cos(na-ang))>1e-6||Math.abs(Math.sin(ma-ang))>1e-6)return room;
  const a=endpoint(m.wall,0),b=endpoint(m.wall,1),start={x:a.x+(m.end===0?dx:0),z:a.z+(m.end===0?dz:0)},end={x:b.x+(m.end===1?dx:0),z:b.z+(m.end===1?dz:0)};
  const length=(end.x-start.x)*Math.cos(ma)+(end.z-start.z)*Math.sin(ma);
  if(length<10)return room;
  const result={...room,walls:room.walls.map(w=>w.id===id?next:w.id===n.wall.id?{...w,x:roundRoomMm(w.x+dx),z:roundRoomMm(w.z+dz)}:w.id===m.wall.id?{...w,x:roundRoomMm(start.x),z:roundRoomMm(start.z),length:roundRoomMm(length)}:w)};
  const floor=floorFromWalls(result),oldFloor=floorFromWalls(room),f=room.floor;
  if(f&&floor&&oldFloor&&['x','z','width','depth'].every(k=>Math.abs(f[k as 'x'|'z'|'width'|'depth']-oldFloor[k as 'x'|'z'|'width'|'depth'])<joinTolerance)){
   const candidate={...f,...floor,id:f.id,name:f.name,holes:f.holes,thickness:f.thickness};
   if((candidate.holes??[]).some(h=>h.x+h.width>=candidate.width||h.z+h.depth>=candidate.depth))return room;
   result.floor=candidate;
  }
  return result;
 }
 // A non-rectangular closed loop cannot change one side while retaining
 // all other dimensions. Open chains move their downstream references together.
 if(!chain?.closed&&(patch.length!==undefined||patch.angle!==undefined||patch.curveSweep!==undefined)){
  let current=old,end:WallEnd=1;
  while(true){const candidates=room.walls.flatMap(w=>w.id===current.id||!sameLevel(w,current)?[]:([0,1] as const).filter(e=>nearEnd(endpoint(current,end),endpoint(w,e))).map(e=>({wall:w,end:e})));if(candidates.length!==1||moved.has(candidates[0].wall.id))break;const c=candidates[0];moved.add(c.wall.id);current=c.wall;end=c.end===0?1:0;}
 }
 return {...room,walls:room.walls.map(w=>w.id===id?next:moved.has(w.id)?{...w,x:roundRoomMm(w.x+dx),z:roundRoomMm(w.z+dz)}:w)};
}
// Repair saved hand-drawn corners whose end positions are slightly apart
// but whose physical walls overlap. Only unambiguous end-to-end right-angle
// joints are moved; mid-wall partitions and already-correct butt joints stay put.
export function repairOverlappingWallJoins(room:RoomLayout):RoomLayout{
 let result=room;
 for(let pass=0;pass<room.walls.length;pass++){
  const walls=result.walls.filter(w=>!w.curveSweep&&w.measurement!=='centre'&&wallCurveValid(w)),candidates:{a:RoomWall;b:RoomWall;ae:WallEnd;be:WallEnd;dx:number;dz:number;distance:number}[]=[];
  const polys=new Map(walls.map(w=>[w.id,wallCorners(w,0,w.length,result)]));
  const open=(w:RoomWall,end:WallEnd)=>!walls.some(other=>other.id!==w.id&&sameLevel(w,other)&&([0,1] as const).some(e=>nearEnd(endpoint(w,end),endpoint(other,e))));
  const occupiedOverlap=(a:RoomWall,b:RoomWall)=>{const u=a.angle*Math.PI/180;return [u,u+Math.PI/2].every(angle=>{const values=(w:RoomWall)=>polys.get(w.id)!.map(([x,z])=>x*Math.cos(angle)+z*Math.sin(angle));const v=values(a),q=values(b);return Math.min(Math.max(...v),Math.max(...q))-Math.max(Math.min(...v),Math.min(...q))>.05;});};
  for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){
   const a=walls[i],b=walls[j];if(!sameLevel(a,b)||Math.abs(Math.cos((a.angle-b.angle)*Math.PI/180))>1e-6||!occupiedOverlap(a,b))continue;
   const limit=Math.max(50,Math.min(300,Math.max(a.thickness,b.thickness)*1.25));
   for(const ae of [0,1] as const)for(const be of [0,1] as const){
    const from=endpoint(b,be),to=endpoint(a,ae),dx=to.x-from.x,dz=to.z-from.z,distance=Math.hypot(dx,dz);
    if(distance>joinTolerance&&distance<=limit&&open(a,ae)&&open(b,be))candidates.push({a,b,ae,be,dx,dz,distance});
   }
  }
  const candidate=candidates.sort((a,b)=>a.distance-b.distance).find(c=>candidates.filter(o=>(o.a.id===c.a.id&&o.ae===c.ae)||(o.b.id===c.a.id&&o.be===c.ae)||(o.a.id===c.b.id&&o.ae===c.be)||(o.b.id===c.b.id&&o.be===c.be)).length===1);
  if(!candidate)break;
  const {a,b,dx,dz}=candidate,chain=wallChain(result,b);
  if(chain?.closed||chain?.path.some(p=>p.wall.id===a.id))break;
  const moving=new Set(chain?.path.map(p=>p.wall.id)??[b.id]);
  result={...result,walls:result.walls.map(w=>moving.has(w.id)?{...w,measurement:'inside',x:w.x+dx,z:w.z+dz}:w)};
 }
 return result;
}
// Translate an entire wall so the internal reference endpoint meets another
// wall's endpoint. Never trim its length to hide an overlap.
export function snapWallTranslation(room:RoomLayout,wall:RoomWall,dx:number,dz:number){
 const moved={...wall,x:wall.x+dx,z:wall.z+dz};
 let best=Infinity,correction:{x:number;z:number}|undefined;
 for(const other of room.walls){
  if(other.id===wall.id||!sameLevel(other,wall)||!wallCurveValid(other))continue;
  const tolerance=Math.max(50,Math.min(300,Math.max(wall.thickness,other.thickness)*1.25));
  for(const a of [0,1] as const)for(const b of [0,1] as const){
   const from=endpoint(moved,a),to=endpoint(other,b),x=to.x-from.x,z=to.z-from.z,d=Math.hypot(x,z);
   // A parallel wall can join end-to-end, but must not be snapped over
   // another wall facing into the same occupied segment.
   const ta=(from.angle+(a===0?0:180))*Math.PI/180,tb=(to.angle+(b===0?0:180))*Math.PI/180;
   if(Math.cos(ta-tb)>.999999)continue;
   if(d<=tolerance&&d<best){best=d;correction={x,z};}
  }
 }
 return correction?{x:moved.x+correction.x,z:moved.z+correction.z,snapped:true}:{x:roundRoomMm(moved.x),z:roundRoomMm(moved.z),snapped:false};
}
export function moveRoomPart(room:RoomLayout,id:string,dx:number,dz:number):RoomLayout{
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return room;
 if(id==='floor'&&room.floor)return {...room,floor:{...room.floor,x:roundRoomMm(room.floor.x+dx),z:roundRoomMm(room.floor.z+dz)}};
 const object=room.objects?.find(o=>o.id===id);
 if(object){
  const wall=room.walls.find(w=>w.id===object.wallId);
  const a=(wall?.angle??0)*Math.PI/180;
  const offset=wall&&Number.isFinite(object.offset)?roundRoomMm(Math.max(object.width/2,Math.min(wall.length-object.width/2,object.offset!+dx*Math.cos(a)+dz*Math.sin(a)))):object.offset;
  return {...room,objects:room.objects?.map(o=>o.id===id?{...o,x:roundRoomMm(o.x+dx),z:roundRoomMm(o.z+dz),offset}:o)};
 }
 return {...room,walls:room.walls.map(w=>{if(w.id!==id)return w;const pose=snapWallTranslation(room,w,dx,dz);return {...w,x:pose.x,z:pose.z,...(pose.snapped?{measurement:'inside' as const}:{})};})};
}



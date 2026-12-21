import {activeWalls,activeObjects,allFloors} from './roomArchitect';
import type {RoomWall,RoomFloor,RoomLayout,RoomObject} from './quickDrawings';

type Point=[number,number];
type Footprint={corners:Point[]};
export type RoomPart={id:string;kind:'wall'|'floor'|'object';corners:Point[];label:string;holes?:Point[][]};
export const roundRoomMm=(n:number)=>Math.round(n*20)/20;
export const roomHasGeometry=(room?:RoomLayout)=>Boolean(room?.floor||room?.otherFloors?.length||room?.walls?.length||room?.objects?.length);
export const emptyRoom=():RoomLayout=>({walls:[],visible:true});
export const floorThickness=(floor:RoomFloor)=>Number.isFinite(floor.thickness)&&floor.thickness!>0?floor.thickness!:20;
// A wall is defined by centreline length, start tangent, thickness and signed sweep.
export function wallCurveValid(wall:RoomWall){
 const sweep=wall.curveSweep??0;
 return Number.isFinite(sweep)&&Math.abs(sweep)<=270&&Number.isFinite(wall.length)&&wall.length>0&&Number.isFinite(wall.thickness)&&wall.thickness>0&&(!sweep||wall.length/(Math.abs(sweep)*Math.PI/180)>wall.thickness/2+.05);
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
export function wallCorners(wall:RoomWall,from=0,to=wall.length):Point[]{
 return [...wallArcPoints(wall,from,to,wall.thickness/2),...wallArcPoints(wall,to,from,-wall.thickness/2)];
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
// A custom slab follows a single closed, ordered wall centreline. Rectangular
// rooms retain their exact internal-size floor. Reject open/self-crossing loops.
export function floorFromWalls(room:RoomLayout):RoomFloor|undefined{
 const walls=activeWalls(room);
 if(walls.length<2||walls.some(w=>!wallCurveValid(w)))return;
 for(let i=0;i<walls.length;i++){const end=wallEnd(walls[i]),next=walls[(i+1)%walls.length];if(Math.hypot(end.x-next.x,end.z-next.z)>5)return;}
 const pts=walls.flatMap(w=>wallArcPoints(w).slice(0,-1));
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
 const pose=wallPoint(wall,o.offset!);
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
 activeWalls(room).forEach((w,i)=>parts.push({id:w.id,kind:'wall',corners:wallCorners(w),label:'W'+(i+1)+' · '+roundRoomMm(w.length)+' mm'}));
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
 // Internal dimensions are exactly w × d. Two end walls include the returns;
 // the other two butt against them, with no overlapping corner volumes.
 const walls:RoomWall[]=[
  {id:id(),x:x-t,z:z-t/2,length:w+2*t,height:h,thickness:t,angle:0,elevation},
  {id:id(),x:x+w+t/2,z,length:d,height:h,thickness:t,angle:90,elevation},
  {id:id(),x:x+w+t,z:z+d+t/2,length:w+2*t,height:h,thickness:t,angle:180,elevation},
  {id:id(),x:x-t/2,z:z+d,length:d,height:h,thickness:t,angle:270,elevation},
 ];
 return {visible:true,walls,floor:{width:w,depth:d,x,z,elevation,thickness:20},transparentWalls:true};
}
export function nextRoomWall(room:RoomLayout,id:string,after?:string):RoomWall{
 const walls=activeWalls(room),previous=walls.find(w=>w.id===after)??walls[walls.length-1];
 if(previous){
  const end=wallEnd(previous);
  return {...previous,id,x:roundRoomMm(end.x),z:roundRoomMm(end.z),curveSweep:undefined,angle:((previous.angle+(previous.curveSweep??0)+90)%360+360)%360};
 }
 return {id,x:room.floor?.x??0,z:room.floor?.z??0,length:room.floor?.width??3000,height:2400,thickness:100,angle:0,elevation:room.floor?.elevation??0};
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
 return {...room,walls:room.walls.map(w=>w.id===id?{...w,x:roundRoomMm(w.x+dx),z:roundRoomMm(w.z+dz)}:w)};
}

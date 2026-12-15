import type {RoomWall,RoomFloor,RoomLayout,RoomObject} from './quickDrawings';

type Point=[number,number];
type Footprint={corners:Point[]};
export type RoomPart={id:string;kind:'wall'|'floor'|'object';corners:Point[];label:string};
export const roundRoomMm=(n:number)=>Math.round(n*20)/20;
export const roomHasGeometry=(room?:RoomLayout)=>Boolean(room?.floor||room?.walls?.length||room?.objects?.length);
export const emptyRoom=():RoomLayout=>({walls:[],visible:true});
export const floorThickness=(floor:RoomFloor)=>Number.isFinite(floor.thickness)&&floor.thickness!>0?floor.thickness!:20;
export function wallEnd(wall:RoomWall){
 const a=wall.angle*Math.PI/180;
 return {x:wall.x+Math.cos(a)*wall.length,z:wall.z+Math.sin(a)*wall.length};
}
export function wallCorners(wall:RoomWall):Point[]{
 const a=wall.angle*Math.PI/180,dx=-Math.sin(a)*wall.thickness/2,dz=Math.cos(a)*wall.thickness/2;
 const e=wallEnd(wall);
 return [[wall.x+dx,wall.z+dz],[e.x+dx,e.z+dz],[e.x-dx,e.z-dz],[wall.x-dx,wall.z-dz]];
}
export function floorCorners(f:RoomFloor):Point[]{
 return [[f.x,f.z],[f.x+f.width,f.z],[f.x+f.width,f.z+f.depth],[f.x,f.z+f.depth]];
}

// Wall-attached openings are positioned by their centre along the wall and their absolute base elevation.
export function roomObjectPose(room:RoomLayout,o:RoomObject){
 const wall=room.walls.find(w=>w.id===o.wallId);
 if(!wall||!Number.isFinite(o.offset))return {x:o.x,z:o.z,angle:o.angle,elevation:o.elevation};
 const a=wall.angle*Math.PI/180;
 return {x:wall.x+Math.cos(a)*o.offset!,z:wall.z+Math.sin(a)*o.offset!,angle:wall.angle,elevation:o.elevation};
}
export function roomOpening(wall:RoomWall,o:RoomObject){
 if(o.wallId!==wall.id||(o.kind!=='door'&&o.kind!=='window')||!Number.isFinite(o.offset))return undefined;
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
 if(room.floor)parts.push({id:'floor',kind:'floor',corners:floorCorners(room.floor),label:'Floor '+roundRoomMm(room.floor.width)+' × '+roundRoomMm(room.floor.depth)+' mm'});
 room.walls.forEach((w,i)=>parts.push({id:w.id,kind:'wall',corners:wallCorners(w),label:'W'+(i+1)+' · '+roundRoomMm(w.length)+' mm'}));
 (room.objects??[]).forEach(o=>parts.push({id:o.id,kind:'object',corners:roomObjectCorners(room,o),label:o.kind+' '+roundRoomMm(o.width)+' mm'}));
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
 const previous=room.walls.find(w=>w.id===after)??room.walls[room.walls.length-1];
 if(previous){
  const end=wallEnd(previous);
  return {...previous,id,x:roundRoomMm(end.x),z:roundRoomMm(end.z),angle:(previous.angle+90)%360};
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

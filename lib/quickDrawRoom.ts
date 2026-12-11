import type {RoomWall,RoomFloor,RoomLayout} from './quickDrawings';

type Point=[number,number];
type Footprint={corners:Point[]};
export type RoomPart={id:string;kind:'wall'|'floor';corners:Point[];label:string};
export const roundRoomMm=(n:number)=>Math.round(n*20)/20;
export const roomHasGeometry=(room?:RoomLayout)=>Boolean(room?.floor||room?.walls?.length);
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
export function roomParts(room?:RoomLayout):RoomPart[]{
 if(!room?.visible)return [];
 const parts:RoomPart[]=[];
 if(room.floor)parts.push({id:'floor',kind:'floor',corners:floorCorners(room.floor),label:'Floor '+roundRoomMm(room.floor.width)+' × '+roundRoomMm(room.floor.depth)+' mm'});
 for(const [i,w] of room.walls.entries())parts.push({id:w.id,kind:'wall',corners:wallCorners(w),label:'W'+(i+1)+' · '+roundRoomMm(w.length)+' mm'});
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
 return {...room,walls:room.walls.map(w=>w.id===id?{...w,x:roundRoomMm(w.x+dx),z:roundRoomMm(w.z+dz)}:w)};
}

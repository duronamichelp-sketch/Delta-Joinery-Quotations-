import type {RoomLayout,RoomFloor,RoomWall} from './quickDrawings';
import {floorCorners,floorFromWalls,roundRoomMm,wallCurveValid,rectangularRoom} from './quickDrawRoom';
export type FloorOpening={id:string;x:number;z:number;width:number;depth:number};
export type PowerNode={id:string;kind:'board'|'switch'|'lamp';label:string;x:number;y:number;z:number;on:boolean};
export type PowerWaypoint={x:number;y:number;z:number};
export type PowerLink={id:string;from:string;to:string;via:PowerWaypoint[]};
export type PowerPlan={xray:boolean;nodes:PowerNode[];links:PowerLink[]};
export const defaultPowerPlan:PowerPlan={xray:false,nodes:[],links:[]};
export const allFloors=(r:RoomLayout)=>[...(r.floor?[r.floor]:[]),...(r.otherFloors??[])];
const elev=(f:RoomFloor)=>f.elevation??0;
export const activeWalls=(r:RoomLayout)=>r.floor?r.walls.filter(w=>Math.abs((w.elevation??0)-elev(r.floor!))<.1):r.walls;
export const activeObjects=(r:RoomLayout)=>{const level=r.floor?.elevation??0,next=allFloors(r).map(elev).filter(y=>y>level+.1).sort((a,b)=>a-b)[0]??Infinity;return (r.objects??[]).filter(o=>o.wallId?activeWalls(r).some(w=>w.id===o.wallId):o.elevation>=level-.1&&o.elevation<next);};
export function switchFloor(r:RoomLayout,id:string):RoomLayout{
 const f=(r.otherFloors??[]).find(x=>x.id===id);if(!f)return r;
 const current=r.floor?{...r.floor,id:r.floor.id??'ground',name:r.floor.name??'Ground floor'}:undefined;
 return {...r,floor:f,otherFloors:[...(r.otherFloors??[]).filter(x=>x.id!==id),...(current?[current]:[])]};
}
export function addFloorLevel(r:RoomLayout,delta:number,id:string):RoomLayout{
 const f=r.floor;if(!f||!Number.isFinite(delta)||Math.abs(delta)<100)throw Error('Create a floor and enter a level difference.');
 const y=elev(f)+delta;if(y<0||y>30000||allFloors(r).some(p=>Math.abs(elev(p)-y)<.1))throw Error('Choose a distinct non-negative floor elevation.');
 return {...r,visible:true,floor:{...f,id,name:'Level '+roundRoomMm(y)+' mm',elevation:y,holes:[]},otherFloors:[...(r.otherFloors??[]),{...f,id:f.id??'ground',name:f.name??'Ground floor'}],isolateLevel:true};
}
export function replaceActiveRoom(r:RoomLayout,newRoom:RoomLayout):RoomLayout{
 const active=activeWalls(r),ids=new Set(active.map(w=>w.id)),objects=new Set(activeObjects(r).map(o=>o.id));
 if(!r.floor)return {...r,...newRoom,otherFloors:r.otherFloors,power:r.power};
 return {...r,visible:true,transparentWalls:newRoom.transparentWalls??r.transparentWalls,walls:[...r.walls.filter(w=>!ids.has(w.id)),...newRoom.walls],objects:[...(r.objects??[]).filter(o=>!objects.has(o.id)),...(newRoom.objects??[])],floor:newRoom.floor?{...newRoom.floor,id:r.floor.id??'ground',name:r.floor.name??'Ground floor'}:r.floor};
}
export function openingValid(f:RoomFloor,h:FloorOpening,others:FloorOpening[]=f.holes??[]){
 if(![h.x,h.z,h.width,h.depth].every(Number.isFinite)||h.width<=0||h.depth<=0||h.x<=0||h.z<=0||h.x+h.width>=f.width||h.z+h.depth>=f.depth)return false;
 const pts=floorCorners(f);
 const inside=(x:number,z:number)=>{let b=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,c]=pts[i],[d,e]=pts[j];if((c>z)!==(e>z)&&x<(d-a)*(z-c)/(e-c)+a)b=!b;}return b;};
 const corners=[[h.x,h.z],[h.x+h.width,h.z],[h.x+h.width,h.z+h.depth],[h.x,h.z+h.depth]].map(([x,z])=>[x+f.x,z+f.z]);
 if(!corners.every(([x,z])=>inside(x,z)))return false;
 // Reject a boundary crossing, including a concave outline passing between hole corners.
 const cross=(a:number[],b:number[],c:number[])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<4;i++)for(let j=0;j<pts.length;j++){const a=corners[i],b=corners[(i+1)%4],c=pts[j],d=pts[(j+1)%pts.length];if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0&&Math.max(a[0],b[0])>=Math.min(c[0],d[0])&&Math.max(c[0],d[0])>=Math.min(a[0],b[0])&&Math.max(a[1],b[1])>=Math.min(c[1],d[1])&&Math.max(c[1],d[1])>=Math.min(a[1],b[1]))return false;}
 return !others.some(o=>o.id!==h.id&&Math.min(o.x+o.width,h.x+h.width)>Math.max(o.x,h.x)&&Math.min(o.z+o.depth,h.z+h.depth)>Math.max(o.z,h.z));
}
export function calibratedTrace(points:[number,number][],known:number,height:number,thickness:number,elevation:number,id:()=>string):RoomLayout{
 if(points.length<3||points.length>80||![known,height,thickness,elevation].every(Number.isFinite)||known<=0||height<=0||thickness<=0||elevation<0)throw Error('Mark at least three wall corners and enter the measured first-edge length.');
 const [a,b]=points,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<2)throw Error('First two corners must be distinct.');
 const scale=known/len,c=dx/len,s=dz/len;
 const p=points.map(([x,z]):[number,number]=>[roundRoomMm(((x-a[0])*c+(z-a[1])*s)*scale),roundRoomMm((-(x-a[0])*s+(z-a[1])*c)*scale)]);
 const walls:RoomWall[]=p.map(([x,z],i)=>{const [xx,zz]=p[(i+1)%p.length];return {id:id(),measurement:'inside',x,z,length:Math.hypot(xx-x,zz-z),angle:Math.atan2(zz-z,xx-x)*180/Math.PI,height,thickness,elevation};});
 if(walls.some(w=>!wallCurveValid(w)||w.length<20||w.length>30000))throw Error('Check the traced corners and scale.');
 const room:RoomLayout={walls,visible:true,transparentWalls:true};const floor=floorFromWalls(room);if(!floor)throw Error('The trace must be a closed, non-crossing boundary.');
 return {...room,floor:{...floor,elevation,thickness:20}};
}
/** Abstract design-control graph only. No conductor, circuit protection, load, or compliance analysis. */
export function powerPreview(p:PowerPlan){
 const nodes=new Map(p.nodes.map(n=>[n.id,n]));
 const invalid=new Set<string>(),valid=new Set<string>(),invalidTargets=new Set<string>();
 const incoming=new Map<string,PowerLink[]>();
 const seen=new Set<string>();
 for(const l of p.links){
  const a=nodes.get(l.from),b=nodes.get(l.to),key=l.from+':'+l.to;
  if(!a||!b||a.id===b.id||seen.has(key)||!((a.kind==='board'&&b.kind==='switch')||(a.kind==='switch'&&b.kind==='lamp'))||l.via.some(v=>![v.x,v.y,v.z].every(Number.isFinite))){invalid.add(l.id);invalidTargets.add(l.to);continue;}
  seen.add(key);valid.add(l.id);incoming.set(l.to,[...(incoming.get(l.to)??[]),l]);
 }
 for(const list of Array.from(incoming.values()))if(list.length>1)for(const l of list){valid.delete(l.id);invalid.add(l.id);invalidTargets.add(l.to);}
 const linked=(n:PowerNode)=>{if(invalidTargets.has(n.id))return undefined;const l=incoming.get(n.id)?.find(l=>valid.has(l.id));return l?nodes.get(l.from):undefined;};
 const active=new Set<string>();
 for(const n of p.nodes)if(n.kind==='board'&&n.on)active.add(n.id);
 for(const n of p.nodes)if(n.kind==='switch'&&n.on&&active.has(linked(n)?.id??''))active.add(n.id);
 for(const n of p.nodes)if(n.kind==='lamp'&&active.has(linked(n)?.id??''))active.add(n.id);
 return {active,invalid,valid,unassigned:p.nodes.filter(n=>n.kind!=='board'&&!linked(n)).map(n=>n.id)};
}


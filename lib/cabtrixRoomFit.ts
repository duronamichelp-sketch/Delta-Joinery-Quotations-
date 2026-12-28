import {floorPlan,type ReferenceDesign,type RoomLayout,type RoomObject,type RoomWall,type PlanUnit} from './quickDrawings';
import {wallPoint,wallCentreOffset,wallUsesInternalFace,wallCorners,roomObjectCorners,roomObjectPose,openingInsideSign,roomOpening,roundRoomMm,roomWallBlocks,pointInFloor} from './quickDrawRoom';
import {roomDoorGeometry} from './quickDrawRoomDoor';
type P=[number,number];
const eps=.05;
const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1];
export function polygonsOverlap(a:P[],b:P[]){
 if(a.length<3||b.length<3)return false;
 return [a,b].every(p=>p.every((v,i)=>{const n=p[(i+1)%p.length],d:P=[n[1]-v[1],v[0]-n[0]],l=Math.hypot(...d);if(l<1e-8)return true;const x=a.map(k=>dot(k,d)/l),y=b.map(k=>dot(k,d)/l);return Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))>eps;}));
}
export function localPolygon(item:PlanUnit,x:number,z:number,w:number,d:number):P[]{return [[x,z],[x+w,z],[x+w,z+d],[x,z+d]].map(([a,b])=>[item.origin[0]+a*item.u[0]+b*item.v[0],item.origin[1]+a*item.u[1]+b*item.v[1]]);}
export function verticalOverlap(a:number,b:number,c:number,d:number){return Math.min(b,d)-Math.max(a,c)>eps;}
export function doorSweep(room:RoomLayout,o:RoomObject):P[]{
 const p=roomObjectPose(room,o),a=p.angle*Math.PI/180,side=o.roomDoor?.hinges==='right'?-1:1,sign=openingInsideSign(room,o)*(o.roomDoor?.swing==='out'?-1:1);
 const spec=o.roomDoor?roomDoorGeometry(o.roomDoor):null,hinge=spec?.pivotX??-side*o.width/2,z=spec?Math.abs(spec.pivotZ)*sign:0,r=spec?.leafWidth??o.width;
 const points:P[]=[[hinge,z],...Array.from({length:19},(_,i):P=>[hinge+side*r*Math.cos(i*Math.PI/36),z+sign*r*Math.sin(i*Math.PI/36)])];
 return points.map(([x,z])=>[p.x+x*Math.cos(a)-z*Math.sin(a),p.z+x*Math.sin(a)+z*Math.cos(a)]);
}
function related(a:ReferenceDesign,b:ReferenceDesign){return !!a.assemblyGroup&&a.assemblyGroup.id===b.assemblyGroup?.id||a.constructionSpec?.kind==='under-stairs'&&!!a.constructionSpec.values.sourceStairId&&a.constructionSpec.values.sourceStairId===b.assemblyGroup?.id||b.constructionSpec?.kind==='under-stairs'&&!!b.constructionSpec.values.sourceStairId&&b.constructionSpec.values.sourceStairId===a.assemblyGroup?.id;}
export function wallFitSpans(d:ReferenceDesign,index:number,wall:RoomWall){
 if(!d.room||d.workspaceEmpty||wall.curveSweep)return [];
 const room=d.room,plan=floorPlan(d),item=plan?.items[index];if(!item)return [];
 const unit=item.unit,source=item.unit.assemblyGroup?plan!.items.filter(i=>i.unit.assemblyGroup?.id===item.unit.assemblyGroup?.id):[item],spec=source.find(i=>i.unit.constructionSpec)?.unit.constructionSpec;
 const depth=spec?.kind==='under-stairs'?spec.values.depth:item.size.depth,base=wall.elevation??0,top=base+(spec?.kind==='under-stairs'?spec.values.high:item.size.totalHeight-item.size.elevation),a=wall.angle*Math.PI/180,side=wallCentreOffset(wall,room)>0?-1:1,inside=wallUsesInternalFace(wall,room)?0:wall.thickness/2,t:P=[Math.cos(a),Math.sin(a)],n:P=[-t[1]*side,t[0]*side];
 const intervals:[number,number][]=[];
 function block(points:P[],bottom:number,height:number){if(!verticalOverlap(base,top,bottom,bottom+height))return;const p=points.map(([x,z]):P=>[x-wall.x,z-wall.z]),along=p.map(k=>dot(k,t)),across=p.map(k=>dot(k,n));if(Math.min(...across)>=inside+depth+.05||Math.max(...across)<=inside+.05)return;const lo=Math.max(0,Math.min(...along)),hi=Math.min(wall.length,Math.max(...along));if(hi-lo>eps)intervals.push([lo,hi]);}
 for(const o of room.objects??[]){if(o.wallId===wall.id){const h=roomOpening(wall,o);if(h&&verticalOverlap(base,top,o.elevation,o.elevation+o.height))intervals.push([h.x0,h.x1]);}else if(o.kind!=='door'&&o.kind!=='window'&&o.kind!=='rug'&&o.kind!=='light')block(roomObjectCorners(room,o),o.elevation,o.height);if(o.kind==='door')block(doorSweep(room,o),o.elevation,o.height);}
 for(const w of room.walls)if(w.id!==wall.id)block(wallCorners(w,0,w.length,room),w.elevation??0,w.height);
 for(const other of plan!.items)if(other.index!==index&&!source.includes(other)&&!source.some(i=>related(i.unit,other.unit)))block(other.corners,other.size.elevation,other.size.totalHeight-other.size.elevation);
 let from=0;const free:{start:number;end:number}[]=[];
 for(const [a,b] of intervals.sort((x,y)=>x[0]-y[0])){if(a-from>=150)free.push({start:roundRoomMm(from),end:roundRoomMm(a)});from=Math.max(from,b);}
 if(wall.length-from>=150)free.push({start:roundRoomMm(from),end:wall.length});return free.sort((a,b)=>(b.end-b.start)-(a.end-a.start));
}
export function unitRoomConflicts(room:RoomLayout,item:PlanUnit){
 const conflicts:{id:string;title:string;description:string}[]=[];
 for(const w of room.walls){for(const b of roomWallBlocks(room,w)){const y=(w.elevation??0)+b.y-b.height/2;if(!verticalOverlap(item.size.elevation,item.size.totalHeight,y,y+b.height))continue;const corners=wallCorners(w,b.x-b.width/2,b.x+b.width/2,room);if(polygonsOverlap(item.corners,corners)){conflicts.push({id:'wall:'+w.id,title:'Cabinet overlaps wall',description:'The cabinet occupies part of the finished wall. Move it inside the measured wall face.'});break;}}}
 for(const o of room.objects??[]){if(!verticalOverlap(item.size.elevation,item.size.totalHeight,o.elevation,o.elevation+o.height))continue;
  if(o.kind==='door'&&polygonsOverlap(item.corners,doorSweep(room,o)))conflicts.push({id:'door:'+o.id,title:'Door swing is obstructed',description:'The room door cannot open through its full swing without contacting this unit. Move the unit, or change the swing.'});
  else if(!['door','window','rug','light','lampshade'].includes(o.kind)&&polygonsOverlap(item.corners,roomObjectCorners(room,o)))conflicts.push({id:'object:'+o.id,title:'Room object overlaps cabinet',description:'Move the cabinet or the overlapping room object.'});
 }
 return conflicts;
}

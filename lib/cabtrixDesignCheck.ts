import {wallFitSpans,unitRoomConflicts,localPolygon,polygonsOverlap,verticalOverlap} from './cabtrixRoomFit';
export {wallFitSpans} from './cabtrixRoomFit';
import {floorPlan,unitDimensions,drawerFronts,type ReferenceDesign,type RoomWall,type RoomLayout} from './quickDrawings';
import {roomOpening,wallPoint,wallCentreOffset,wallUsesInternalFace,roundRoomMm,repairOverlappingWallJoins} from './quickDrawRoom';
import {drawerBoxGeometry,movingParts} from './quickDrawMotion';
import {constructionComponents,straightStringerFit} from './cabtrixStairs';
import {editPlanOpening} from './architectPlanTools';
export type DesignIssue={id:string;title:string;description:string;unit?:number;roomId?:string;fixLabel?:string;fix?:(d:ReferenceDesign)=>ReferenceDesign};
export function checkDesign(d:ReferenceDesign):DesignIssue[]{
 const issues:DesignIssue[]=[],units=d.workspaceEmpty?[]:[d,...(d.adjacentUnits??[])],plan=floorPlan(d);
 units.forEach((u,i)=>{
  const size=unitDimensions(u);if(!size){issues.push({id:'dimensions:'+i,title:'Invalid cabinet or panel dimensions',description:'Check thickness, overall dimensions, shelves and cutouts. The current dimensions cannot produce valid geometry.',unit:i});return;}
  if(u.furnitureDoorPreview)issues.push({id:'special-door:'+i,title:'Custom door clearances require review',description:'The style and movement are geometric previews. Check mounting, door tracks, pocket space and full motion against the actual hardware before manufacture.',unit:i});
  if(Number(u.drawers)>0){
   const fronts=drawerFronts(u,size),parts=movingParts(u,size).filter(p=>p.kind==='drawer');
   if(fronts.length!==Number(u.drawers))issues.push({id:'drawer:'+i,title:'Drawer fronts do not fit',description:'The drawer stack does not fit its opening. Review the gap, height, shelves and cabinet doors in Drawers.',unit:i});
   else if(parts.some(p=>{const b=drawerBoxGeometry(u,size,p);return b.boxD<60||b.boxW<=0||b.boxH<=0;}))issues.push({id:'drawer-box:'+i,title:'Drawer box clearance',description:'One or more boxes have insufficient space for their geometry. Review cabinet depth and runner clearance.',unit:i});
  }
 });
 if(!d.workspaceEmpty)for(const [i,c] of Array.from((plan?.collisions??[]).entries())){const m=c.match(/Units (\d+)/);issues.push({id:'collision:'+i,title:c,description:'The unit footprints and vertical ranges overlap. Check placement and intended joints.',unit:m?Number(m[1])-1:undefined});}
 const room=d.room;if(!room)return issues;
 for(const item of d.workspaceEmpty?[]:plan?.items??[]){
  for(const conflict of unitRoomConflicts(room,item))issues.push({...conflict,id:'unit:'+item.index+':'+conflict.id,unit:item.index});
  for(const part of movingParts(item.unit,item.size)){
   if(part.kind==='door'&&item.unit.furnitureDoorPreview)continue;
   const sweep=part.kind==='drawer'?localPolygon(item,part.x,part.frontZ-(part.boxDepth??item.size.depth),part.width,part.boxDepth??item.size.depth):localPolygon(item,part.x,part.frontZ-part.width,part.width,part.width);
   const y=item.size.elevation+item.size.legHeight+part.y;
   for(const other of plan!.items){if(other.index===item.index||item.unit.assemblyGroup?.id&&item.unit.assemblyGroup.id===other.unit.assemblyGroup?.id)continue;if(verticalOverlap(y,y+part.height,other.size.elevation,other.size.totalHeight)&&polygonsOverlap(sweep,other.corners)){issues.push({id:'motion:'+item.index+':'+part.id+':'+other.index,title:part.kind==='drawer'?'Drawer opening clearance':'Cabinet door opening clearance',description:'The opening clearance envelope intersects unit '+(other.index+1)+'. Check the actual motion before manufacture.',unit:item.index});break;}}
  }
 }
 if(repairOverlappingWallJoins(room)!==room)issues.push({id:'wall-joins',title:'Offset wall corners',description:'Repair unambiguous end-to-end wall joins without shortening the internal lengths.',fixLabel:'Repair joins',fix:current=>current.room?{...current,room:repairOverlappingWallJoins(current.room)}:current});
 for(const o of room.objects??[]){
  if(o.kind!=='door'&&o.kind!=='window')continue;
  const w=room.walls.find(w=>w.id===o.wallId);
  if(!w){issues.push({id:'opening:'+o.id,title:'Detached '+o.kind,description:'This opening is not attached to a wall; it will not cut a wall void.',roomId:o.id});continue;}
  if(!roomOpening(w,o)){
   const canMove=!w.curveSweep&&o.width<=w.length&&o.height<=w.height;
   issues.push({id:'opening:'+o.id,title:'Opening outside wall',description:'The frame extends past the wall or its height. Reposition the opening or change its dimensions.',roomId:o.id,...(canMove?{fixLabel:'Move opening into wall',fix:(current:ReferenceDesign)=>{if(!current.room)return current;const result=editPlanOpening(current.room,o.id,{offset:Math.max(o.width/2,Math.min(w.length-o.width/2,o.offset??w.length/2)),elevation:Math.max(w.elevation??0,Math.min((w.elevation??0)+w.height-o.height,o.elevation))});return result.room?{...current,room:result.room}:current;}}:{})});
  }else if(o.roomDoor&&o.roomDoor.liningDepth<w.thickness)issues.push({id:'lining:'+o.id,title:'Door lining is shallower than wall',description:'The frame depth is '+o.roomDoor.liningDepth+' mm; wall thickness is '+w.thickness+' mm. Increase the lining if it is intended to span the full wall.',roomId:o.id,fixLabel:'Match lining to wall',fix:current=>{if(!current.room)return current;const result=editPlanOpening(current.room,o.id,{roomDoor:{...o.roomDoor!,liningDepth:w.thickness}});return result.room?{...current,room:result.room}:current;}});
 }
 return issues;
}
/** Fit the selected cabinet along an internal straight wall. No structural geometry is scaled. */
export function autoFitWallSpan(d:ReferenceDesign,index:number,wall:RoomWall,start:number,end:number,id:()=>string):{design?:ReferenceDesign;error?:string}{
 if(d.workspaceEmpty)return {error:'Place a cabinet or an under-stairs assembly first.'};
 const plan=floorPlan(d),item=plan?.items[index];if(!item)return {error:'Select a cabinet or under-stairs assembly first.'};
 const unit=item.unit,span=roundRoomMm(end-start),angle=wall.angle/90;
 if(wall.curveSweep)return {error:'A straight cabinet needs a straight wall span. Use a custom curved panel for this wall.'};
 if(![start,end].every(Number.isFinite)||start<0||end>wall.length+.01||span<150||span>10000)return {error:'Enter a valid span within this wall (at least 150 mm).'};
 if(d.room&&!wallFitSpans(d,index,wall).some(s=>s.start<=start+.05&&s.end>=end-.05))return {error:'That span intersects an opening, wall return or existing object. Choose a clear span.'};
 if(unit.locked)return {error:'Unlock the selected unit before fitting.'};
 const room=d.room,side=room&&wallCentreOffset(wall,room)>0?-1:1,inside=room&&wallUsesInternalFace(wall,room)?0:wall.thickness/2;
 const along=(side===1?end:start),angleIndex=((angle+(side===1?2:0))%4+4)%4,rotation=angleIndex*Math.PI/2,c=Math.cos(rotation),s=Math.sin(rotation);
 const at=(depth:number)=>wallPoint(wall,along,side*(inside+depth));
 const units=plan!.items.map(i=>({...i.unit,placement:{x:i.origin[0],y:i.origin[1],angle:i.angle}}));
 let next:ReferenceDesign[];
 if(unit.assemblyGroup&&unit.constructionKind==='under-stairs'){
  const group=unit.assemblyGroup.id,source=units.filter(u=>u.assemblyGroup?.id===group),spec=source.find(u=>u.constructionSpec)?.constructionSpec;
  if(!spec||spec.kind!=='under-stairs')return {error:'The original under-stairs parameters are missing.'};

  if(source.some(u=>u.locked||Number(u.drawers)>0||u.panelHoles?.length||Object.keys(u.panelMachining??{}).length))return {error:'This assembly contains locked parts, drawers or machining. Edit its original parameters to avoid discarding custom work.'};
  try{
   let values={...spec.values,width:span};
   if(values.sourceStairId){const stair=plan!.items.find(i=>i.unit.assemblyGroup?.id===values.sourceStairId&&straightStringerFit(i.unit)),match=stair?straightStringerFit(stair.unit):null;if(!stair||!match)return {error:'The linked stair stringer is missing.'};
    const origin=at(values.depth),sx=stair.origin[0]+match.offsetX*stair.u[0]+values.thickness*stair.v[0],sz=stair.origin[1]+match.offsetX*stair.u[1]+values.thickness*stair.v[1];
    if(Math.abs(span-match.width)>.1||Math.hypot(sx-origin.x,sz-origin.z)>1||Math.abs(Math.sin((stair.angle-angleIndex)*Math.PI/2))>.001)return {error:'This wall span does not match the linked staircase. Choose the span under the actual stringer, or adjust the staircase first.'};
    values={...values,high:match.high,low:match.low,highSide:match.highSide,width:match.width};
   }
   const result=constructionComponents({kind:'under-stairs',values},id);
   const p=at(values.depth),newParts=result.units.map(u=>{const q=u.placement!;return {...u,assemblyGroup:unit.assemblyGroup,elevation:String(Number(u.elevation??0)+(wall.elevation??0)),placement:{x:roundRoomMm(p.x+q.x*c-q.y*s),y:roundRoomMm(p.z+q.x*s+q.y*c),angle:(q.angle+angleIndex)%4}};});
   next=[...units.filter(u=>u.assemblyGroup?.id!==group),...newParts];
  }catch(e){return {error:e instanceof Error?e.message:'Unable to regenerate under-stairs cabinets.'};}
 }else{
  if(unit.constructionKind||unit.assemblyGroup||unit.custom||unit.panelShape||unit.profileOutline||unit.floorOutline||Object.keys(unit.panelMachining??{}).length||unit.panelHoles?.length)return {error:'Fit a standard cabinet or unmodified under-stairs assembly. Custom shapes and machining need measured editing.'};
  const p=at(item.size.depth),fitted={...unit,width:String(span),elevation:String(wall.elevation??0),fillerWidth:'0',fillerReturn:'0',placement:{x:roundRoomMm(p.x),y:roundRoomMm(p.z),angle:angleIndex}};
  if(!unitDimensions(fitted))return {error:'The cabinet cannot use this width. Review the board and shelf dimensions.'};
  next=units.map((u,i)=>i===index?fitted:u);
 }
 const clean=({adjacentUnits,room,measurements,cuttingSetup,workspaceCategory,workspaceEmpty,...u}:ReferenceDesign)=>u;
 const changed:ReferenceDesign={...clean(next[0]),id:d.id,name:d.name,notes:d.notes,room:d.room,workspaceCategory:d.workspaceCategory,workspaceEmpty:false,cuttingSetup:d.cuttingSetup,measurements:unit.constructionKind?(d.measurements??[]).flatMap(m=>{const a=next.indexOf(units[m.from.unit]),b=next.indexOf(units[m.to.unit]);return a<0||b<0?[]:[{...m,from:{...m.from,unit:a},to:{...m.to,unit:b}}];}):d.measurements,adjacentUnits:next.slice(1).map(clean)};
 const fittedPlan=floorPlan(changed);if(!fittedPlan)return {error:'The fitted layout is invalid. No changes were made.'};
 return {design:changed};
}


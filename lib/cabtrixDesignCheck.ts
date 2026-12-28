import {floorPlan,unitDimensions,drawerFronts,type ReferenceDesign,type RoomWall,type RoomLayout} from './quickDrawings';
import {roomOpening,wallPoint,wallCentreOffset,wallUsesInternalFace,roundRoomMm,repairOverlappingWallJoins} from './quickDrawRoom';
import {drawerBoxGeometry,movingParts} from './quickDrawMotion';
import {constructionComponents} from './cabtrixStairs';
import {editPlanOpening} from './architectPlanTools';
export type DesignIssue={id:string;title:string;description:string;unit?:number;roomId?:string;fixLabel?:string;fix?:(d:ReferenceDesign)=>ReferenceDesign};
export function checkDesign(d:ReferenceDesign):DesignIssue[]{
 const issues:DesignIssue[]=[],units=d.workspaceEmpty?[]:[d,...(d.adjacentUnits??[])],plan=floorPlan(d);
 units.forEach((u,i)=>{
  const size=unitDimensions(u);if(!size){issues.push({id:'dimensions:'+i,title:'Invalid cabinet or panel dimensions',description:'Check thickness, overall dimensions, shelves and cutouts. The current dimensions cannot produce valid geometry.',unit:i});return;}
  if(Number(u.drawers)>0){
   const fronts=drawerFronts(u,size),parts=movingParts(u,size).filter(p=>p.kind==='drawer');
   if(fronts.length!==Number(u.drawers))issues.push({id:'drawer:'+i,title:'Drawer fronts do not fit',description:'The drawer stack does not fit its opening. Review the gap, height, shelves and cabinet doors in Drawers.',unit:i});
   else if(parts.some(p=>{const b=drawerBoxGeometry(u,size,p);return b.boxD<60||b.boxW<=0||b.boxH<=0;}))issues.push({id:'drawer-box:'+i,title:'Drawer box clearance',description:'One or more boxes have insufficient space for their geometry. Review cabinet depth and runner clearance.',unit:i});
  }
 });
 if(!d.workspaceEmpty)for(const [i,c] of Array.from((plan?.collisions??[]).entries())){const m=c.match(/Units (\d+)/);issues.push({id:'collision:'+i,title:c,description:'The unit footprints and vertical ranges overlap. Check placement and intended joints.',unit:m?Number(m[1])-1:undefined});}
 const room=d.room;if(!room)return issues;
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
 const unit=item.unit,span=roundRoomMm(end-start),angle=Math.round(wall.angle/90);
 if(wall.curveSweep||Math.abs(wall.angle-angle*90)>.01)return {error:'Auto-fit currently supports straight, orthogonal walls.'};
 if(![start,end].every(Number.isFinite)||start<0||end>wall.length+.01||span<150||span>10000)return {error:'Enter a valid span within this wall (at least 150 mm).'};
 if(unit.locked)return {error:'Unlock the selected unit before fitting.'};
 const room=d.room,side=room&&wallCentreOffset(wall,room)>0?-1:1,inside=room&&wallUsesInternalFace(wall,room)?0:wall.thickness/2;
 const along=(side===1?end:start),angleIndex=((angle+(side===1?2:0))%4+4)%4,rotation=angleIndex*Math.PI/2,c=Math.cos(rotation),s=Math.sin(rotation);
 const at=(depth:number)=>wallPoint(wall,along,side*(inside+depth));
 const units=plan!.items.map(i=>({...i.unit,placement:{x:i.origin[0],y:i.origin[1],angle:i.angle}}));
 let next:ReferenceDesign[];
 if(unit.assemblyGroup&&unit.constructionKind==='under-stairs'){
  const group=unit.assemblyGroup.id,source=units.filter(u=>u.assemblyGroup?.id===group),spec=source.find(u=>u.constructionSpec)?.constructionSpec;
  if(!spec||spec.kind!=='under-stairs')return {error:'The original under-stairs parameters are missing.'};
  if(spec.values.sourceStairId)return {error:'This assembly is linked to a staircase. Fit the staircase first to preserve the measured slope.'};
  if(source.some(u=>u.locked||Number(u.drawers)>0||u.panelHoles?.length||Object.keys(u.panelMachining??{}).length))return {error:'This assembly contains locked parts, drawers or machining. Edit its original parameters to avoid discarding custom work.'};
  try{
   const result=constructionComponents({kind:'under-stairs',values:{...spec.values,width:span}},id);
   const p=at(spec.values.depth),newParts=result.units.map(u=>{const q=u.placement!;return {...u,assemblyGroup:unit.assemblyGroup,elevation:String(Number(u.elevation??0)+(wall.elevation??0)),placement:{x:roundRoomMm(p.x+q.x*c-q.y*s),y:roundRoomMm(p.z+q.x*s+q.y*c),angle:(q.angle+angleIndex)%4}};});
   next=[...units.filter(u=>u.assemblyGroup?.id!==group),...newParts];
  }catch(e){return {error:e instanceof Error?e.message:'Unable to regenerate under-stairs cabinets.'};}
 }else{
  if(unit.constructionKind||unit.assemblyGroup||unit.custom||unit.panelShape||unit.profileOutline||unit.floorOutline||Object.keys(unit.panelMachining??{}).length||unit.panelHoles?.length)return {error:'Fit a standard cabinet or unmodified under-stairs assembly. Custom shapes and machining need measured editing.'};
  const p=at(item.size.depth),fitted={...unit,width:String(span),placement:{x:roundRoomMm(p.x),y:roundRoomMm(p.z),angle:angleIndex}};
  if(!unitDimensions(fitted))return {error:'The cabinet cannot use this width. Review the board and shelf dimensions.'};
  next=units.map((u,i)=>i===index?fitted:u);
 }
 const clean=({adjacentUnits,room,measurements,cuttingSetup,workspaceCategory,workspaceEmpty,...u}:ReferenceDesign)=>u;
 const changed:ReferenceDesign={...clean(next[0]),id:d.id,name:d.name,notes:d.notes,room:d.room,workspaceCategory:d.workspaceCategory,workspaceEmpty:false,cuttingSetup:d.cuttingSetup,measurements:unit.constructionKind?[]:d.measurements,adjacentUnits:next.slice(1).map(clean)};
 if(!floorPlan(changed))return {error:'The fitted layout is invalid. No changes were made.'};
 return {design:changed};
}

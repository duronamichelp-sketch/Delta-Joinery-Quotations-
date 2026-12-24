import {floorPlan,type ReferenceDesign,type PlanUnit,type CornerAnchor} from './quickDrawings';
import {roomHasGeometry} from './quickDrawRoom';

type ImportResult={design:ReferenceDesign;warnings:string[];importedUnits:number}|{error:string};
/** Copy an entire room and optionally its placed assemblies without moving the
 * destination furniture, changing the saved source, or flattening any levels. */
export function importSavedRoom(target:ReferenceDesign,source:ReferenceDesign,includeUnits:boolean,id:()=>string):ImportResult{
 if(!source.room||!roomHasGeometry(source.room))return {error:'Choose a saved drawing containing a floor plan.'};
 const room={...structuredClone(source.room),visible:true};
 if(!includeUnits||source.workspaceEmpty)return {design:{...target,room},warnings:[],importedUnits:0};
 const sourcePlan=floorPlan(source),targetPlan=target.workspaceEmpty?null:floorPlan(target);
 if(!sourcePlan||(!target.workspaceEmpty&&!targetPlan))return {error:'Check the dimensions of the saved floor plan or current furniture.'};
 const existing=targetPlan?.items??[],offset=existing.length;
 const groups=new Map<string,string>();
 const placed=(item:PlanUnit)=>({...item.unit,placement:{x:item.origin[0],y:item.origin[1],angle:item.angle}});
 const imported=sourcePlan.items.map(item=>{
  const {room,adjacentUnits,measurements,cuttingSetup,workspaceCategory,workspaceEmpty,...unit}=structuredClone(placed(item));
  const group=unit.assemblyGroup;
  if(group&&!groups.has(group.id))groups.set(group.id,id());
  return {...unit,id:id(),...(group?{assemblyGroup:{...group,id:groups.get(group.id)!}}:{})};
 });
 const reindex=(a:CornerAnchor)=>({...a,unit:a.unit+offset});
 const measures=(source.measurements??[]).filter(m=>[m.from.unit,m.to.unit].every(i=>i>=0&&i<sourcePlan.items.length)).map(m=>({...structuredClone(m),id:id(),from:reindex(m.from),to:reindex(m.to)}));
 const all=[...existing.map(placed),...imported];
 const design:ReferenceDesign={...all[0],id:target.id,name:target.name,notes:target.notes,room,workspaceCategory:target.workspaceCategory,workspaceEmpty:false,cuttingSetup:target.cuttingSetup,measurements:[...(target.workspaceEmpty?[]:target.measurements??[]),...measures],adjacentUnits:all.slice(1)};
 const layout=floorPlan(design);
 if(!layout)return {error:'Could not combine the saved plan with the current furniture.'};
 const warnings=layout.collisions.length?['Overlapping units detected. Reposition them before manufacturing.']:[];
 return {design,warnings,importedUnits:imported.length};
}

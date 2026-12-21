import {floorPlan,type ReferenceDesign,type CabtrixCategory,type CornerAnchor} from './quickDrawings';
import {pointInFloor,roundRoomMm,roomHasGeometry} from './quickDrawRoom';
import type {BuildTool} from './quickDrawTools';
const base:BuildTool[]=['objects','group','position','view','details'];
const parts:BuildTool[]=['panel','worktop','finishes','edging','holes','fixings','production'];
const furniture:BuildTool[]=['dimensions','doors','drawers','shelves','hanging-rail','legs','trim','handles','room','insert',...parts,...base];
const groups:Record<CabtrixCategory,BuildTool[]>={
 cabinets:furniture,furniture,
 stairs:['stairs-builder','under-stairs','room','insert','panel','worktop','finishes','position','objects','group','view','details'],
 'under-stairs':['under-stairs','stairs-builder','room','insert','shelves','finishes','position','objects','group','view','details'],
 doors:['room-door','room','objects','view','details'],
 'floor-plan':['room','room-door','insert',...base],
};
export const toolAllowed=(category:CabtrixCategory|undefined,tool:BuildTool)=>!category||groups[category].includes(tool);
export const productionAllowed=(category:CabtrixCategory|undefined)=>category!=='floor-plan'&&category!=='doors'&&category!=='stairs'&&category!=='under-stairs';
const universal=['lock','duplicate','delete','move','rotate-left','rotate-right','measure','fit','axis'];
const cabinetNative=['part-motion','part-edit','dimensions','legs','resize','round','bend','lay-flat','place-top','upside-down','flip-shape','flip-handles','dissect'];
const stairNative=['part-motion'];
export function contextAllowed(category:CabtrixCategory|undefined,id:string){
 if(!category)return true;
 if(id.startsWith('build:'))return toolAllowed(category,id.slice(6) as BuildTool);
 if(id.startsWith('project:'))return !['pdf','dxf','xml','bpp','cutting','stickers'].includes(id.slice(8))||productionAllowed(category)||id==='project:pdf'&&category==='doors';
 return universal.includes(id)||((category==='stairs'||category==='under-stairs')?stairNative.includes(id):category==='cabinets'||category==='furniture'?cabinetNative.includes(id):false);
}
export function furnitureEligible(source:ReferenceDesign,roomOnly=false){
 return !source.freeBuildAsset&&!roomOnly&&!source.workspaceEmpty&&source.workspaceCategory!=='doors'&&source.workspaceCategory!=='floor-plan'&&Boolean(floorPlan(source)?.items.length);
}
/** Clone a saved furniture assembly into a room. Both the original and the
 * room retain their own storage identities; source-local part geometry stays editable. */
export function insertFurniture(target:ReferenceDesign,source:ReferenceDesign,empty:boolean,id:()=>string,x?:number,z?:number){
 if(!target.room||!roomHasGeometry(target.room)||!furnitureEligible(source))return {error:'Create a room and choose a saved furniture project first.'};
 const sourcePlan=floorPlan(source),targetPlan=empty?null:floorPlan(target);
 if(!sourcePlan||!sourcePlan.items.length||!empty&&!targetPlan)return {error:'The saved furniture or room has invalid dimensions.'};
 if((x!==undefined&&!Number.isFinite(x))||(z!==undefined&&!Number.isFinite(z)))return {error:'Enter valid X and Z placement coordinates.'};
 const f=target.room.floor;
 const dx=(x??(f?f.x+(f.width-sourcePlan.width)/2:0))-sourcePlan.minX;
 const dz=(z??(f?f.z+(f.depth-sourcePlan.depth)/2:0))-sourcePlan.minZ;
 const group={id:id(),name:source.name.trim()||'Imported furniture'};
 const minimumElevation=Math.min(...sourcePlan.items.map(i=>i.size.elevation));
 const dy=(f?.elevation??0)-minimumElevation;
 const existing=targetPlan?.items.map(i=>({...i.unit,placement:{x:i.origin[0],y:i.origin[1],angle:i.angle}}))??[];
 const offset=existing.length;
 const imported=sourcePlan.items.map(i=>{
  const {room,adjacentUnits,measurements,cuttingSetup,workspaceCategory,workspaceEmpty,...unit}=i.unit;
  return {...unit,id:id(),locked:false,componentName:unit.componentName||unit.name||group.name,assemblyGroup:group,elevation:String(roundRoomMm(i.size.elevation+dy)),placement:{x:roundRoomMm(i.origin[0]+dx),y:roundRoomMm(i.origin[1]+dz),angle:i.angle}};
 });
 const reindex=(a:CornerAnchor)=>({...a,unit:a.unit+offset});
 const sourceMeasures=(source.measurements??[]).filter(m=>[m.from.unit,m.to.unit].every(i=>i>=0&&i<sourcePlan.items.length)).map(m=>({...m,id:id(),from:reindex(m.from),to:reindex(m.to)}));
 const all=[...existing,...imported];
 const design:ReferenceDesign={...all[0],id:target.id,name:target.name,notes:target.notes,room:target.room,workspaceCategory:target.workspaceCategory,workspaceEmpty:false,cuttingSetup:target.cuttingSetup,measurements:[...(target.measurements??[]),...sourceMeasures],adjacentUnits:all.slice(1)};
 const layout=floorPlan(design);
 if(!layout)return {error:'Furniture could not be placed. Check the source dimensions.'};
 const warnings:string[]=[];
 if(f&&layout.items.slice(offset).some(i=>i.corners.some(([a,b])=>!pointInFloor(f,a,b))))warnings.push('Some furniture extends beyond the floor boundary.');
 if(layout.collisions.length)warnings.push('Overlapping units detected. Reposition the furniture before manufacturing.');
 return {design,index:offset,warnings};
}

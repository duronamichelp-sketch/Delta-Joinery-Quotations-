import {floorPlan,type ReferenceDesign} from './quickDrawings';

export type ReportPlan=NonNullable<ReturnType<typeof floorPlan>>;
export type ReportImage={data:string;width:number;height:number;caption:string;key?:string;missingDimensions?:string[]};
export type ReportScope={design:ReferenceDesign;plan:ReportPlan};
export const ALL_SECTIONS='__all__';
export const UNASSIGNED_SECTION='__unassigned__';
export function sectionName(unit:ReferenceDesign){return unit.sectionName?.trim()||'';}
export function sectionOptions(units:ReferenceDesign[]){
 const names=Array.from(new Set(units.map(sectionName).filter(Boolean)));
 const groups=Array.from(new Map(units.flatMap(u=>u.assemblyGroup?[[u.assemblyGroup.id,u.assemblyGroup.name] as const]:[])).entries());
 return [{value:ALL_SECTIONS,label:'Full project'},...names.map(name=>({value:'section:'+name,label:name})),...groups.map(([id,name])=>({value:'group:'+id,label:name+' (assembly)'})),...(units.some(u=>!sectionName(u))?[{value:UNASSIGNED_SECTION,label:'Unassigned components'}]:[])];
}
export function sectionIndices(units:ReferenceDesign[],scope:string){
 return units.flatMap((unit,i)=>scope===ALL_SECTIONS||scope===UNASSIGNED_SECTION&&!sectionName(unit)||scope==='section:'+sectionName(unit)||Boolean(unit.assemblyGroup&&scope==='group:'+unit.assemblyGroup.id)?[i]:[]);
}
export function assignSection(design:ReferenceDesign,indices:number[],name:string):ReferenceDesign {
 const selected=new Set(indices);
 const apply=(unit:ReferenceDesign,index:number)=>selected.has(index)?{...unit,sectionName:name.trim()||undefined}:unit;
 return {...apply(design,0),adjacentUnits:design.adjacentUnits?.map((unit,i)=>apply(unit,i+1))};
}
/** Preserve original positions and actual generated fillers; never regenerate
 * a corner between two cabinets merely because other components were hidden. */
export function scopeReport(design:ReferenceDesign,plan:ReportPlan,indices:number[]):ReportScope {
 const selected=new Set(indices);
 const items=plan.items.filter(item=>selected.has(item.index));
 if(!items.length)throw new Error('Choose a section containing at least one placed component.');
 const mapping=new Map(items.map((item,i)=>[item.index,i]));
 const units=items.map(({unit,origin,angle})=>({...unit,adjacentUnits:undefined,room:undefined,measurements:undefined,turn:undefined,cornerClearance:undefined,placement:{x:origin[0],y:origin[1],angle}}));
 const scoped={...units[0],name:design.name,notes:design.notes,adjacentUnits:units.slice(1)};
 const fillers=plan.fillers.filter(f=>selected.has(f.owner)).map(f=>({...f,owner:mapping.get(f.owner)!}));
 const corners=[...items.flatMap(item=>item.corners),...fillers.flatMap(f=>f.corners)];
 const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 return {design:scoped,plan:{...plan,items:items.map((item,index)=>({...item,index,unit:units[index]})),fillers,minX,maxX,minZ,maxZ,width:maxX-minX,depth:maxZ-minZ,collisions:[],runs:[],hasManualPositions:true}};
}

import {doorFronts,doorHandleSide,drawerFronts,pieceFits,type ReferenceDesign,type UnitDimensions} from './quickDrawings';

export const hingeTypes = [
 {id:'none',label:'No hinge hardware',angle:110},
 {id:'standard',label:'Standard concealed (110°)',angle:110},
 {id:'soft-close',label:'Soft-close concealed (110°)',angle:110},
 {id:'wide-155',label:'Wide-angle (155°)',angle:155},
 {id:'wide-170',label:'Wide-angle (170°)',angle:170},
 {id:'narrow-95',label:'Restricted angle (95°)',angle:95},
] as const;
export type HingeType=(typeof hingeTypes)[number]['id'];
export const runnerTypes=[
 {id:'none',label:'No runner hardware',fraction:1},
 {id:'standard',label:'Standard partial extension',fraction:.75},
 {id:'full',label:'Full extension',fraction:1},
 {id:'soft-close',label:'Soft-close full extension',fraction:1},
] as const;
export type RunnerType=(typeof runnerTypes)[number]['id'];
export type MotionSettings={doors?:Record<string,{angle?:number;hinge?:HingeType;count?:number;inset?:number}>;drawers?:Record<string,{extension?:number;runner?:RunnerType}>};
export type MovingPart={id:string;kind:'door'|'drawer';label:string;x:number;y:number;width:number;height:number;frontZ:number;hingeSide?:'left'|'right';handleX?:number;boxDepth?:number};
const finite=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export function movingParts(unit:ReferenceDesign,size:UnitDimensions):MovingPart[]{
 if(size.solid)return [];
 const parts:MovingPart[]=[];
 const {height:h,width:w,depth:d,thickness:t,backThickness:bt}=size;
 const drawerZ=unit.drawerMode==='internal'?Math.min(50,Math.max(0,d-bt-t-5)):-t;
 const depth=(z:number)=>Math.max(0,d-bt-z-t-5);
 doorFronts(size).forEach((door,i)=>parts.push({id:'door-'+i,kind:'door',label:size.doors===1?'Door':'Door '+(i+1),x:door.left,y:2.5,width:door.width,height:door.height,frontZ:-t,hingeSide:doorHandleSide(unit,i)==='left'?'right':'left',handleX:(door.handleLeft+door.handleRight)/2-door.left}));
 drawerFronts(unit,size).forEach((p,i)=>parts.push({id:p.id,kind:'drawer',label:'Drawer '+(i+1),x:p.x,y:h-p.y-p.height,width:p.width,height:p.height,frontZ:drawerZ,boxDepth:depth(drawerZ)}));
 if(unit.custom)for(const p of unit.pieces??[]){
  if(!pieceFits(p,size)||(p.type!=='door'&&p.type!=='drawer'))continue;
  const frontZ=p.type==='drawer'?drawerZ:-t;
  parts.push({id:p.id,kind:p.type,label:(p.type==='door'?'Door ':'Drawer ')+(parts.filter(part=>part.kind===p.type).length+1),x:p.x,y:h-p.y-p.height,width:p.width,height:p.height,frontZ,hingeSide:p.type==='door'?'left':undefined,handleX:p.type==='door'?p.width*.87:undefined,boxDepth:p.type==='drawer'?depth(frontZ):undefined});
 }
 return parts;
}
export function doorMotion(unit:ReferenceDesign,part:MovingPart){
 const settings=unit.motion?.doors?.[part.id],hinge=hingeTypes.find(item=>item.id===settings?.hinge)??hingeTypes[1];
 const count=hinge.id==='none'?0:clamp(Math.round(finite(settings?.count,Math.max(2,Math.ceil(part.height/600)))),1,8);
 const inset=clamp(finite(settings?.inset,100),0,part.height/2);
 const positions=count===0?[]:count===1?[part.height/2]:Array.from({length:count},(_,i)=>inset+(part.height-2*inset)*i/(count-1));
 return {hinge:hinge.id,maxAngle:hinge.angle,angle:clamp(finite(settings?.angle,0),0,hinge.angle),count,inset,positions};
}
export function drawerMotion(unit:ReferenceDesign,part:MovingPart){
 const settings=unit.motion?.drawers?.[part.id],runner=runnerTypes.find(item=>item.id===settings?.runner)??runnerTypes[2];
 const maxTravel=Math.max(0,(part.boxDepth??0)*runner.fraction);
 const extension=clamp(finite(settings?.extension,0),0,100);
 return {runner:runner.id,maxTravel,extension,travel:maxTravel*extension/100};
}
export function updateMotion(unit:ReferenceDesign,parts:MovingPart[],part:MovingPart,value:number):ReferenceDesign{
 if(!Number.isFinite(value))return unit;
 const doors={...unit.motion?.doors},drawers={...unit.motion?.drawers};
 if(part.kind==='door'){
  const angle=clamp(value,0,doorMotion(unit,part).maxAngle);
  doors[part.id]={...doors[part.id],angle};
  // Retract internal drawers before moving a door across their travel path.
  if(angle<90&&unit.drawerMode==='internal')for(const drawer of parts.filter(p=>p.kind==='drawer'))drawers[drawer.id]={...drawers[drawer.id],extension:0};
 }else{
  const extension=clamp(value,0,100);
  drawers[part.id]={...drawers[part.id],extension};
  // Reveal the internal drawers before extending them.
  if(extension>0&&unit.drawerMode==='internal')for(const door of parts.filter(p=>p.kind==='door'))doors[door.id]={...doors[door.id],angle:Math.max(doorMotion(unit,door).angle,Math.min(90,doorMotion(unit,door).maxAngle))};
 }
 return {...unit,motion:{doors,drawers}};
}
export function closeAllMotion(unit:ReferenceDesign,parts:MovingPart[]):ReferenceDesign{
 const doors={...unit.motion?.doors},drawers={...unit.motion?.drawers};
 parts.forEach(part=>{if(part.kind==='door')doors[part.id]={...doors[part.id],angle:0};else drawers[part.id]={...drawers[part.id],extension:0};});
 return {...unit,motion:{doors,drawers}};
}
export function movingHardwareSchedule(unit:ReferenceDesign,size:UnitDimensions){
 const result: {label:string;quantity:number;component:string}[]=[];
 for(const p of movingParts(unit,size)){
  if(p.kind==='door'){
   const motion=doorMotion(unit,p);const label=hingeTypes.find(x=>x.id===motion.hinge)?.label;
   if(label&&motion.count)result.push({label,quantity:motion.count,component:p.label});
  }else{
   const motion=drawerMotion(unit,p);const label=runnerTypes.find(x=>x.id===motion.runner)?.label;
   if(label&&motion.runner!=='none')result.push({label:label+' runner (pair)',quantity:1,component:p.label});
  }
 }
 return result;
}

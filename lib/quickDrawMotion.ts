import {doorFronts,doorFrameParts,doorHandleSide,drawerFronts,drawerFrontZ,drawerGroupForPart,internalDrawerBank,pieceFits,type ReferenceDesign,type UnitDimensions} from './quickDrawings';
import {blumHingeCad,blumDrawerLock,blumRunnerPair,runnerCadFits} from './blumHardware';
import {pulloutKind,pulloutBase,pulloutNames} from './quickDrawPullouts';

export const hingeTypes = [
 {id:'none',label:'No hinge hardware',angle:110},
 {id:'standard',label:'Standard concealed (110°)',angle:110},
 {id:'soft-close',label:'Soft-close concealed (110°)',angle:110},
 {id:'wide-155',label:'Wide-angle (155°)',angle:155},
 {id:'wide-170',label:'Wide-angle (170°)',angle:170},
 {id:'narrow-95',label:'Restricted angle (95°)',angle:95},
 {id:'blum-clip-top-110',label:'Blum CLIP top BLUMOTION (110°)',angle:110},
 {id:'blum-clip-top-155',label:'Blum CLIP top BLUMOTION (155°)',angle:155},
 {id:'hettich-sensys-110',label:'Hettich Sensys (110°)',angle:110},
 {id:'hettich-sensys-165',label:'Hettich Sensys (165°)',angle:165},
 {id:'grass-tiomos-110',label:'GRASS Tiomos (110°)',angle:110},
 {id:'salice-silentia-110',label:'Salice Silentia+ (110°)',angle:110},
] as const;
export type HingeType=(typeof hingeTypes)[number]['id'];
export const isBlumHingeType=(hinge?:HingeType)=>hinge==='blum-clip-top-110'||hinge==='blum-clip-top-155';
// One supplied Blum reference CAD is available; it is not a verified exact model for each selected hinge family.
export function doorHingeModel(unit:ReferenceDesign,id:string){
 const hinge=unit.motion?.doors?.[id]?.hinge;
 if(hinge==='none'||unit.doorLayout?.frame)return '';
 return unit.hardwareModels?.doors?.[id]??(isBlumHingeType(hinge)?blumHingeCad.id:'');
}
export const runnerTypes=[
 {id:'none',label:'No runner hardware',fraction:1},
 {id:'standard',label:'Standard partial extension',fraction:.75},
 {id:'full',label:'Full extension',fraction:1},
 {id:'soft-close',label:'Soft-close full extension',fraction:1},
 {id:'blum-movento',label:'Blum MOVENTO',fraction:1},
 {id:'blum-tandem-full',label:'Blum TANDEM (full extension)',fraction:1},
 {id:'hettich-actro-5d',label:'Hettich Actro 5D',fraction:1},
 {id:'hettich-quadro-you',label:'Hettich Quadro YOU',fraction:1},
 {id:'grass-dynapro',label:'GRASS Dynapro',fraction:1},
 {id:'salice-progressa',label:'Salice Progressa',fraction:1},
] as const;
export type RunnerType=(typeof runnerTypes)[number]['id'];
export const drawerSystems=[
 {id:'blum-legrabox',label:'Blum LEGRABOX'},
 {id:'blum-merivobox',label:'Blum MERIVOBOX'},
 {id:'blum-tandembox',label:'Blum TANDEMBOX'},
 {id:'hettich-avantech-you',label:'Hettich AvanTech YOU'},
 {id:'hettich-arcitech',label:'Hettich ArciTech'},
 {id:'grass-vionaro',label:'GRASS Vionaro'},
 {id:'grass-nova-pro-scala',label:'GRASS Nova Pro Scala'},
 {id:'salice-lineabox-easy',label:'Salice Lineabox Easy'},
] as const;
export type DrawerSystem=(typeof drawerSystems)[number]['id'];
export const hardwareDocuments:Record<string,{name:string;url:string}>={
 blum:{name:'Blum Product Configurator',url:'https://www.blum.com/ie/en/services/planning-construction-product-selection/product-configurator/'},
 hettich:{name:'Hettich product information',url:'https://www.hettich.com/en-ie/products/drawer-systems'},
 grass:{name:'GRASS product catalogue',url:'https://www.grass.eu/en/products/'},
 salice:{name:'Salice product catalogue',url:'https://www.salice.com/ww/en'},
};
export const hardwareDocumentation=(id:string)=>hardwareDocuments[id.split('-')[0]];

export type MotionSettings={doors?:Record<string,{angle?:number;hinge?:HingeType;count?:number;inset?:number}>;drawers?:Record<string,{extension?:number;runner?:RunnerType;system?:DrawerSystem}>};
export type MovingPart={id:string;kind:'door'|'drawer';label:string;x:number;y:number;width:number;height:number;rakeHeights?:[number,number];frontZ:number;hingeSide?:'left'|'right';handleX?:number;handleY?:number;handlePitch?:number;handleOrientation?:'vertical'|'horizontal';handleCount?:number;cupOffset?:number;cupDiameter?:number;boxDepth?:number};
const finite=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export function drawerHardwareModels(unit:ReferenceDesign,part:MovingPart){
 const group=drawerGroupForPart(unit,part.id),bank=group.drawerMode==='internal'&&!unit.custom&&!!group.internalDrawers;
 const settings=unit.motion?.drawers?.[part.id],system=settings?.system,choice=settings?.runner;
 const enabled=Boolean(system)||choice!=='none';
 // Keep the existing imported Blum pair and clips when a Blum system is
 // selected, including saved internal banks and named Blum choices.
 // A different manufacturer's named system does not inherit the Blum CAD.
 const selectedBlum=Boolean(system?.startsWith('blum-')||(!system&&choice?.startsWith('blum-')));
 const defaultBlum=selectedBlum||(!pulloutKind(unit,part.id)&&bank&&!system&&(!choice||['standard','full','soft-close'].includes(choice)));
 const runner=enabled?(unit.hardwareModels?.drawers?.[part.id]??(defaultBlum?blumRunnerPair.id:'')):'';
 const lock=enabled?(unit.hardwareModels?.locks?.[part.id]??(defaultBlum?blumDrawerLock.id:'')):'';
 const underslung=runner===blumRunnerPair.id||lock===blumDrawerLock.id||Boolean(choice?.startsWith('blum-')||system?.startsWith('blum-'));
 return {runner,lock,bank,enabled,underslung};
}
// An original-scale visual envelope, not manufacturer-certified machining data.
export function drawerBoxGeometry(unit:ReferenceDesign,size:UnitDimensions,part:MovingPart){
 const models=drawerHardwareModels(unit,part),bank=internalDrawerBank(drawerGroupForPart(unit,part.id),size);
 const boxW=Math.max(0,Math.min(part.width-(bank?24:0),size.width-2*size.thickness-24));
 const boxD=part.boxDepth??0;
 const pair=models.runner===blumRunnerPair.id;
 const lock=models.lock===blumDrawerLock.id;
 const desiredBase=models.underslung?Math.max(34,pair?blumRunnerPair.height+2:0,lock?blumDrawerLock.height+2:0):4;
 // A short front retains a box; oversized supplied CAD falls back to a visible schematic.
 const base=Math.min(pulloutBase(pulloutKind(unit,part.id),part.height,desiredBase),Math.max(4,part.height-18));
 const boxH=Math.max(0,Math.min(part.height-base-4,part.height*.8));
 const sideT=Math.min(12,boxW/4,boxH/2,boxD/4);
 const left=(part.width-boxW)/2;
 const realRunner=pair&&runnerCadFits(boxW,base,boxD+0.5)&&boxH>0;
 const realLock=lock&&boxW>=blumDrawerLock.width*2&&boxD>=blumDrawerLock.depth&&base>=blumDrawerLock.height&&boxH>0;
 return {boxW,boxD,boxH,base,sideT,left,realRunner,realLock,...models};
}
/**
 * Functional three-member telescopic preview, in cabinet-local millimetres.
 * Keep the original-scale imported Blum CAD mounted to the cabinet.
 * Its merged closed-pose geometry does not identify individual metal
 * slider components; supplemental telescopic profiles provide movement.
 * The native mounting envelope is never rescaled to a different depth.
 * Each adjoining member retains at least half its length in engagement
 * through the entire full-extension stroke.
 */
export function drawerRunnerMechanism(unit:ReferenceDesign,size:UnitDimensions,part:MovingPart){
 const box=drawerBoxGeometry(unit,size,part),motion=drawerMotion(unit,part);
 const length=box.boxD,travel=Math.max(0,Math.min(length,motion.travel));
 if(part.kind!=='drawer'||!box.enabled||length<=0||box.boxW<=0||box.boxH<=0)return null;
 const bank=internalDrawerBank(drawerGroupForPart(unit,part.id),size),t=size.thickness;
 const front=part.frontZ+t,drawerFront=front-travel,centreFront=front-travel/2;
 const outerLeft=part.x+box.left,outerRight=outerLeft+box.boxW;
 const under=box.underslung;
 const available=under?box.base:Math.max(5,Math.min(box.boxH,30));
 const railHeight=Math.min(32,available),railWidth=Math.min(28,box.boxW/5);
 const baseY=part.y+box.base,topY=under?baseY:baseY+Math.min(box.boxH,railHeight);
 const railBottom=topY-railHeight;
 const trackInset=under?Math.min(40,box.boxW*.2):0;
 const stage=(z:number,y:number,height:number,width:number)=>({z,end:z+length,y,height,width,length});
 const sides=([1,-1] as const).map(hand=>{
  const left=hand===1,edge=left?outerLeft:outerRight;
  const wall=left?t+(bank?.left??0):size.width-t-(bank?.right??0);
  // A custom drawer may mount to a divider, not a remote outside gable.
  const face=unit.custom?edge-hand*12:wall;
  // The supplied positive/negative CAD has its longitudinal track near
  // 60 mm inward from the mounting face. Register the moving profiles
  // to that track when the native hardware fits, not to an arbitrary box edge.
  const native=box.realRunner?{x:face,y:baseY,z:front,length:blumRunnerPair.depth,continuation:Math.max(0,length-blumRunnerPair.depth)}:null;
  const track=native?face+hand*60:under?edge+hand*trackInset:(edge+face)/2;
  const width=under?railWidth:Math.min(railWidth,Math.max(2,Math.abs(edge-face)*.9));
  const fixed=stage(front,railBottom,railHeight*.4,width);
  const carriage=stage(centreFront,railBottom+railHeight*.36,railHeight*.36,width*.76);
  const moving=stage(drawerFront,railBottom+railHeight*.68,railHeight*.32,width*.55);
  const clipWidth=Math.min(blumDrawerLock.width,box.boxW/2),clipDepth=Math.min(blumDrawerLock.depth,length),clipHeight=Math.min(blumDrawerLock.height,box.base);
  const clip={x:edge,y:baseY,z:drawerFront,width:clipWidth,depth:clipDepth,height:clipHeight};
  return {hand,face,edge,track,baseY,under,fixed,carriage,moving,clip,native,
   // Rail stops and overlap are physical invariants, not visual offsets.
   overlap:Math.max(0,length-travel/2)};
 });
 return {box,motion,length,travel,front,drawerFront,centreFront,sides,underslung:under};
}
export function movingParts(unit:ReferenceDesign,size:UnitDimensions):MovingPart[]{
 if(size.solid)return [];
 const parts:MovingPart[]=[];
 const {height:h,width:w,depth:d,thickness:t,backThickness:bt}=size;
 const bank=internalDrawerBank(unit,size);
 const drawerZ=drawerFrontZ(unit,size);
 const depth=(z:number)=>{const available=Math.max(0,d-bt-z-t-5);return Math.min(available,Math.max(0,unit.drawerBoxDepth??available));};
 doorFronts(size).forEach((door,i)=>{
  const id='door-'+i,side=doorHandleSide(unit,i),hardware=unit.doorHardware?.[id],handle=hardware?.handle;
  parts.push({id,kind:'door',label:size.doors===1?'Door':'Door '+(i+1),x:door.left,y:door.bottom,width:door.width,height:door.height,rakeHeights:door.rakeHeights,frontZ:door.frontZ,hingeSide:side==='left'?'right':'left',handleX:handle&&handle.count?(side==='left'?handle.edgeOffset:door.width-handle.edgeOffset):(door.handleLeft+door.handleRight)/2-door.left,handleY:door.rakeHeights?Math.min(...door.rakeHeights)/2:handle?.centreY,handlePitch:handle?.pitch,handleOrientation:handle?.orientation,handleCount:handle?.count,cupOffset:hardware?.hinge.cupOffset,cupDiameter:hardware?.hinge.enabled?hardware.hinge.cupDiameter:undefined});
 });
 drawerFronts(unit,size).forEach((p,i)=>{const group=drawerGroupForPart(unit,p.id),z=drawerFrontZ(unit,size,p.id),available=Math.max(0,d-bt-z-t-5);parts.push({id:p.id,kind:'drawer',label:'Drawer '+(i+1),x:p.x,y:h-p.y-p.height,width:p.width,height:p.height,frontZ:z,boxDepth:Math.min(available,Math.max(0,group.drawerBoxDepth??available))});});
 if(unit.custom)for(const p of unit.pieces??[]){
  if(!pieceFits(p,size)||(p.type!=='door'&&p.type!=='drawer'))continue;
  const frontZ=p.type==='drawer'?drawerZ:-t;
  parts.push({id:p.id,kind:p.type,label:(p.type==='door'?'Door ':'Drawer ')+(parts.filter(part=>part.kind===p.type).length+1),x:p.x,y:h-p.y-p.height,width:p.width,height:p.height,frontZ,hingeSide:p.type==='door'?'left':undefined,handleX:p.type==='door'?p.width*.87:undefined,boxDepth:p.type==='drawer'?depth(frontZ):undefined});
 }
 return parts;
}
export function doorMotion(unit:ReferenceDesign,part:MovingPart){
 const settings=unit.motion?.doors?.[part.id],hinge=hingeTypes.find(item=>item.id===settings?.hinge)??hingeTypes[1];
 const height=part.rakeHeights?Math.max(0,part.rakeHeights[part.hingeSide==='right'?1:0]-Math.abs(part.rakeHeights[1]-part.rakeHeights[0])*hingeCupOffset(part)/part.width):part.height;
 const count=hinge.id==='none'?0:clamp(Math.round(finite(settings?.count,Math.max(2,Math.ceil(height/600)))),1,8);
 const inset=clamp(finite(settings?.inset,100),0,height/2);
 const positions=count===0?[]:count===1?[height/2]:Array.from({length:count},(_,i)=>inset+(height-2*inset)*i/(count-1));
 const maxAngle=Math.min(90,hinge.angle);
 return {hinge:hinge.id,maxAngle,angle:clamp(finite(settings?.angle,0),0,maxAngle),count,inset,positions};
}
// The front overlay moves inward as the leaf swings, so the outside face
// meets the gable at 90 degrees without moving the closed front.
export function doorPivotOffset(pivotX:number,cabinetWidth:number,thickness:number,right:boolean,angle:number){
 const gap=right?cabinetWidth-pivotX:pivotX;
 return gap>=0&&gap<=thickness?(right?-1:1)*(thickness-gap)*Math.sin(clamp(angle,0,90)*Math.PI/180):0;
}
/** Shared door movement for the 3D workspace and top-down swing test.
 * Framed leaves pivot about their front hinged corner so inset doors sweep
 * out of the opening without pushing their thickness through the jamb.
 * This is a geometric test, not a manufacturer-certified hinge linkage.
 */
export function doorSwingPose(size:UnitDimensions,part:MovingPart,opening:number){
 const angle=clamp(opening,0,90),right=part.hingeSide==='right',edge=right?part.x+part.width:part.x;
 const framed=Boolean(size.doorLayout?.frame);
 return {x:edge+(framed?0:doorPivotOffset(edge,size.width,size.thickness,right,angle)),z:part.frontZ+(framed?0:size.thickness),localX:part.x-edge,localZ:framed?0:-size.thickness,rotation:(right?-1:1)*angle*Math.PI/180};
}
export function doorSwingFootprint(size:UnitDimensions,part:MovingPart,opening:number):[number,number][]{
 const p=doorSwingPose(size,part,opening),c=Math.cos(p.rotation),s=Math.sin(p.rotation);
 return [[p.localX,p.localZ],[p.localX+part.width,p.localZ],[p.localX+part.width,p.localZ+size.thickness],[p.localX,p.localZ+size.thickness]].map(([x,z])=>[p.x+x*c+z*s,p.z-x*s+z*c]);
}
/** Current leaf-to-jamb / leaf-to-leaf intersection check in the horizontal plane. */
export function doorSwingInterference(size:UnitDimensions,parts:MovingPart[],angles:number[]){
 const frame=doorFrameParts(size).filter(p=>p.id.endsWith('jamb')).map(p=>[[p.x,p.z],[p.x+p.width,p.z],[p.x+p.width,p.z+p.depth],[p.x,p.z+p.depth]] as [number,number][]);
 const leaves=parts.map((p,i)=>doorSwingFootprint(size,p,angles[i]??0));
 const intersects=(a:[number,number][],b:[number,number][])=>{
  for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
   const u=polygon[i],v=polygon[(i+1)%polygon.length],dx=v[0]-u[0],dz=v[1]-u[1],length=Math.hypot(dx,dz);if(length<1e-8)continue;
   const projected=(ps:[number,number][])=>ps.map(p=>(p[0]*-dz+p[1]*dx)/length);
   const p=projected(a),q=projected(b);if(Math.min(Math.max(...p),Math.max(...q))-Math.max(Math.min(...p),Math.min(...q))<.01)return false;
  }
  return true;
 };
 return leaves.some((leaf,i)=>frame.some(jamb=>intersects(leaf,jamb))||leaves.slice(i+1).some(other=>intersects(leaf,other)));
}
export function hingeCupOffset(part:MovingPart){return part.cupOffset??Math.min(22,part.width*.2);}
export function drawerMotion(unit:ReferenceDesign,part:MovingPart){
 const settings=unit.motion?.drawers?.[part.id],runner=runnerTypes.find(item=>item.id===settings?.runner)??runnerTypes[2];
 const system=drawerSystems.find(item=>item.id===settings?.system);
 const maxTravel=Math.max(0,(part.boxDepth??0)*(system?1:runner.fraction));
 const extension=clamp(finite(settings?.extension,0),0,100);
 return {runner:runner.id,system:system?.id,maxTravel,extension,travel:maxTravel*extension/100};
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
   const motion=drawerMotion(unit,p);
   const system=drawerSystems.find(item=>item.id===motion.system),models=drawerHardwareModels(unit,p);
   const accessory=pulloutKind(unit,p.id);
   if(accessory)result.push({label:pulloutNames[accessory]+' assembly (bought-in; verify size)',quantity:1,component:p.label});
   if(models.runner===blumRunnerPair.id)result.push({label:blumRunnerPair.label+' (pair)',quantity:1,component:p.label});
   else if(system)result.push({label:system.label+' drawer system',quantity:1,component:p.label});
   else{
    const label=runnerTypes.find(x=>x.id===motion.runner)?.label;
    if(label&&motion.runner!=='none')result.push({label:label+' runner (pair)',quantity:1,component:p.label});
   }
   if(models.lock===blumDrawerLock.id)result.push({label:'Blum locking devices — left / right (CAD 43107713 reference)',quantity:2,component:p.label});
  }
 }
 return result;
}



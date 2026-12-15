import {floorPlan,placeUnit,unitDimensions,pieceFits,drawerFronts,type ReferenceDesign,type UnitDimensions,type PlanUnit,type CornerAnchor} from './quickDrawings';
export type DrivingAxis='width'|'height'|'depth';
type Vec=[number,number,number];
export type MeasuredSpan={id:string;from:CornerAnchor;to:CornerAnchor;delta:Vec;distance:number;rectangular:boolean};
type Result={ok:true;axis:DrivingAxis;index:number;outer:number;span:number;unit:ReferenceDesign}|{ok:false;message:string};
const fail=(message:string):Result=>({ok:false,message});
const axes:DrivingAxis[]=['width','height','depth'];
const near=(a:number,b:number,tolerance=.025)=>Math.abs(a-b)<=tolerance;

// Scale clear space only. The union of fixed-thickness dividers (or shelf
// strips in the vertical direction) is retained, preserving shared edges.
function interiorTransform(oldSize:number,newSize:number,t:number,strips:[number,number][]){
 const start=t,end=oldSize-t;
 const sorted=strips.map(([a,b])=>[Math.max(start,a),Math.min(end,b)] as [number,number]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
 const merged:[number,number][]=[];
 for(const [a,b] of sorted){const last=merged[merged.length-1];if(last&&a<=last[1])last[1]=Math.max(last[1],b);else merged.push([a,b]);}
 const fixed=merged.reduce((n,[a,b])=>n+b-a,0),free=end-start-fixed,newFree=newSize-2*t-fixed;
 if(free<=1e-8||newFree<=1e-8)return null;
 const ratio=newFree/free;
 return (x:number)=>{const solid=merged.reduce((n,[a,b])=>n+Math.max(0,Math.min(x,b)-a),0);return start+solid+(x-start-solid)*ratio;};
}
export function resizeParametricUnit(unit:ReferenceDesign,axis:DrivingAxis,value:number):ReferenceDesign|null{
 const size=unitDimensions(unit);
 if(!size||unit.locked||!Number.isFinite(value)||value<1||value>10000)return null;
 if((unit.type==='panel'&&axis==='depth')||(unit.type==='worktop'&&axis==='height'))return null; // these are the actual board thicknesses
 if(unit.panelShape||unit.panelHoles?.length||Object.values(unit.panelMachining??{}).some(r=>r.operations.length))return null;
 const next={...unit,[axis]:String(value)};
 if(!size.solid&&axis==='height'){
  const t=size.thickness,n=size.shelves,free=size.height-(n+2)*t,newFree=value-(n+2)*t;
  if(free<=0||newFree<=0)return null;
  if(!unit.custom&&unit.shelfHeights)next.shelfHeights=unit.shelfHeights.map((s,j)=>{
   if(!s.trim())return s;
   const minimum=t*(n-1-j+2);
   return String(minimum+(Number(s)-minimum)*newFree/free);
  });
  if(unit.sideHeights)next.sideHeights={left:unit.sideHeights.left?String(Number(unit.sideHeights.left)+value-size.height):'',right:unit.sideHeights.right?String(Number(unit.sideHeights.right)+value-size.height):''};
 }
 if(unit.custom&&unit.pieces?.length&&(axis==='width'||axis==='height')){
  const horizontal=axis==='width',t=size.thickness,oldSize=size[axis];
  if(unit.pieces.some(p=>!pieceFits(p,size)))return null;
  const fixed=unit.pieces.filter(p=>p.type===(horizontal?'divider':'shelf')).map(p=>horizontal?[p.x,p.x+p.width] as [number,number]:[p.y,p.y+p.height] as [number,number]);
  const map=interiorTransform(oldSize,value,t,fixed);if(!map)return null;
  next.pieces=unit.pieces.map(p=>horizontal?{...p,x:map(p.x),width:p.type==='divider'?p.width:map(p.x+p.width)-map(p.x)}:{...p,y:map(p.y),height:p.type==='shelf'?p.height:map(p.y+p.height)-map(p.y)});
 }
 const resized=unitDimensions(next);
 if(!resized||next.custom&&next.pieces?.some(p=>!pieceFits(p,resized)))return null;
 if(!resized.solid&&!next.custom&&Number(next.drawers)>0&&drawerFronts(next,resized).length!==drawerFronts(unit,size).length)return null;
 return next;
}
// Model the same local box coordinates as Workspace3D.cabinet. We never
// interpret a door in motion, corner filler, handle or curved board as a
// driving dimension, nor silently turn a thickness measurement into a resize.
function rectangularAnchor(unit:ReferenceDesign,s:UnitDimensions,anchor:CornerAnchor):Vec|undefined{
 if((anchor.mesh??0)!==0)return;
 const q=anchor.local?anchor.local:anchor.vertex>=0&&anchor.vertex<=7?[(anchor.vertex&4)?.5:-.5,(anchor.vertex&2)?.5:-.5,(anchor.vertex&1)?.5:-.5]:undefined;
 if(!q||q.length!==3||!q.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5001))return;
 const {width:w,height:h,depth:d,thickness:t,backThickness:bt,shelfDepth:sd}=s;
 let start:Vec,length:Vec;
 if(s.solid&&anchor.part==='solid'){start=[0,0,0];length=[w,h,d];}
 else if(s.solid)return;
 else if(anchor.part==='left'){start=[0,0,0];length=[t,s.leftHeight,d];}
 else if(anchor.part==='right'){start=[w-t,0,0];length=[t,s.rightHeight,d];}
 else if(anchor.part==='base'){start=[t,0,0];length=[w-2*t,t,d];}
 else if(anchor.part==='top'){start=[t,h-t,0];length=[w-2*t,t,d];}
 else if(anchor.part==='back'){start=[t,t,d-bt];length=[w-2*t,h-2*t,bt];}
 else if(/^shelf-\d+$/.test(anchor.part)&&!unit.custom){
  const level=s.shelfLevels[Number(anchor.part.slice(6))];if(level===undefined)return;
  start=[t,h-level-t,5];length=[w-2*t,t,sd];
 }else{
  const p=unit.custom?unit.pieces?.find(p=>p.id===anchor.part&&(p.type==='shelf'||p.type==='divider')):undefined;
  if(!p)return;
  start=[p.x,h-p.y-p.height,p.type==='shelf'?5:0];length=[p.width,p.height,p.type==='shelf'?sd:d-bt];
 }
 return start.map((v,i)=>v+(q[i]+.5)*length[i]) as Vec;
}
function relativeDelta(unit:ReferenceDesign,a:CornerAnchor,b:CornerAnchor):Vec|undefined{
 const size=unitDimensions(unit);if(!size)return;
 const p=rectangularAnchor(unit,size,a),q=rectangularAnchor(unit,size,b);
 return p&&q?q.map((v,i)=>v-p[i]) as Vec:undefined;
}
export function drivingMeasurement(plan:NonNullable<ReturnType<typeof floorPlan>>,span:MeasuredSpan,target:number):Result{
 const item:PlanUnit|undefined=plan.items[span.from.unit];
 if(span.from.unit!==span.to.unit||!item||span.from.unit<0)return fail('This measurement spans separate objects. Edit their dimensions or positions individually.');
 if(item.unit.locked)return fail('Unlock the selected piece before resizing it.');
 if(!span.rectangular||item.unit.panelShape||item.unit.panelHoles?.length||Object.values(item.unit.panelMachining??{}).some(r=>r.operations.length))return fail('This shaped or machined piece needs its dimensions reviewed separately; machining locations are never scaled.');
 if(!Number.isFinite(target)||target<1||target>10000)return fail('Enter a dimension from 1 to 10000 mm.');
 const delta=relativeDelta(item.unit,span.from,span.to);
 if(!delta)return fail('This is a reference measurement. Select a straight carcass, shelf or panel dimension to resize.');
 const observed:Vec=[span.delta[0]*item.u[0]+span.delta[2]*item.u[1],span.delta[1],span.delta[0]*item.v[0]+span.delta[2]*item.v[1]];
 if(!delta.every((v,i)=>near(v,observed[i]))||!near(Math.hypot(...delta),span.distance))return fail('The measured geometry changed. Select the dimension again.');
 const k=delta.findIndex((v,i)=>Math.abs(v)>.025&&delta.every((q,j)=>j===i||Math.abs(q)<=.025));
 if(k<0)return fail('Choose a straight width, height or depth dimension, not a diagonal.');
 const axis=axes[k],current=item.size[axis],old=Math.abs(delta[k]);
 const sampleValue=current<9900?Math.min(10000,current+100):current-100;
 const sample=resizeParametricUnit(item.unit,axis,sampleValue),sampleDelta=sample&&relativeDelta(sample,span.from,span.to);
 if(!sampleDelta||!sampleDelta.every((v,i)=>i===k||Math.abs(v)<=.025))return fail('This span does not control a single editable overall dimension.');
 const slope=(Math.abs(sampleDelta[k])-old)/(sampleValue-current);
 if(!Number.isFinite(slope)||slope<=1e-8)return fail('This is a fixed thickness or clearance. Board thickness stays unchanged.');
 const outer=Math.round((current+(target-old)/slope)*100)/100;
 const unit=resizeParametricUnit(item.unit,axis,outer);
 const result=unit&&relativeDelta(unit,span.from,span.to);
 if(!unit||!result||!near(Math.abs(result[k]),target)||!result.every((v,i)=>i===k||Math.abs(v)<=.025))return fail('That size cannot preserve the existing material thicknesses, shelves and clearances.');
 return {ok:true,axis,index:item.index,outer,span:Math.abs(result[k]),unit};
}
export function applyDrivingMeasurement(design:ReferenceDesign,span:MeasuredSpan,target:number):{ok:true;design:ReferenceDesign}|{ok:false;message:string}{
 const plan=floorPlan(design);
 if(!plan)return {ok:false,message:'Check the current drawing dimensions first.'};
 const saved=design.measurements?.find(m=>m.id===span.id);
 const same=(a:CornerAnchor,b:CornerAnchor)=>a.unit===b.unit&&a.part===b.part&&a.vertex===b.vertex&&(a.mesh??0)===(b.mesh??0)&&JSON.stringify(a.local)===JSON.stringify(b.local);
 if(!saved||!same(saved.from,span.from)||!same(saved.to,span.to))return {ok:false,message:'Select the current dimension again.'};
 const resolved=drivingMeasurement(plan,span,target);
 if(!resolved.ok)return resolved;
 const fixed=placeUnit(design,plan,-1,{x:0,y:0},undefined,false);
 // Preserve the unit's origin, project state and all unrelated objects.
 const selected=resolved.index===0?fixed:fixed.adjacentUnits[resolved.index-1];
 const unit={...resolved.unit,placement:selected.placement,turn:selected.turn,cornerClearance:selected.cornerClearance};
 const next=resolved.index===0?{...fixed,...unit,adjacentUnits:fixed.adjacentUnits,measurements:fixed.measurements,room:fixed.room}:{...fixed,adjacentUnits:fixed.adjacentUnits.map((u,i)=>i===resolved.index-1?unit:u)};
 const layout=floorPlan(next);
 if(!layout)return {ok:false,message:'This size does not fit the current layout.'};
 if(layout.collisions.some(c=>!plan.collisions.includes(c)))return {ok:false,message:'The resized piece would collide with another unit. Move it first.'};
 return {ok:true,design:next};
}

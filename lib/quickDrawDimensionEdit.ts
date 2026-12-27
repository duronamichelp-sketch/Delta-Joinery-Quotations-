import {floorPlan,placeUnit,unitDimensions,pieceFits,doorFrameParts,drawerFronts,drawerUsesOpening,type ReferenceDesign,type UnitDimensions,type PlanUnit,type CornerAnchor} from './quickDrawings';
export type DrivingAxis='width'|'height'|'depth';
type Vec=[number,number,number];
export type MeasuredSpan={id:string;from:CornerAnchor;to:CornerAnchor;delta:Vec;distance:number;rectangular:boolean};
type Result={ok:true;axis:DrivingAxis;index:number;outer:number;span:number;unit:ReferenceDesign;assembly?:{indices:number[];units:{index:number;unit:ReferenceDesign}[]}}|{ok:false;message:string};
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
 if(!size||!Number.isFinite(value)||value<1||value>10000)return null;
 if((unit.type==='panel'&&axis==='depth')||(unit.type==='worktop'&&axis==='height'))return null; // these are the actual board thicknesses
 // Explicit dimension edits preserve saved lock state and CNC feature records.
 // Changed machining signatures deliberately remain stale until Dissect review.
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
// Older straight machined solids stored free-picked points in absolute local
// millimetres. Normalize those anchors before resizing so measurements follow
// the new board dimensions rather than sticking at the old coordinate.
function normalizedSolidAnchor(unit:ReferenceDesign,s:UnitDimensions,anchor:CornerAnchor):CornerAnchor{
 if(!s.solid||unit.panelShape||anchor.part!=='solid'||!anchor.local||anchor.boxLocal)return anchor;
 if(!unit.panelHoles?.length&&!unit.panelMachining?.['solid:1']?.operations.length)return anchor;
 const dims=[s.width,s.height,s.depth];
 const q=anchor.local.map((v,i)=>v/dims[i]-.5) as Vec;
 return {...anchor,local:q,boxLocal:true};
}
function normalizedMeasurements(design:ReferenceDesign,plan:Layout){
 return design.measurements?.map(m=>{
  const normalize=(anchor:CornerAnchor)=>{
   const item=plan.items[anchor.unit];return item?normalizedSolidAnchor(item.unit,item.size,anchor):anchor;
  };
  return {...m,from:normalize(m.from),to:normalize(m.to)};
 });
}
function rectangularAnchor(unit:ReferenceDesign,s:UnitDimensions,anchor:CornerAnchor):Vec|undefined{
 if((anchor.mesh??0)!==0)return;
 const normalized=normalizedSolidAnchor(unit,s,anchor);
 const q=normalized.local?normalized.local:anchor.vertex>=0&&anchor.vertex<=7?[(anchor.vertex&4)?.5:-.5,(anchor.vertex&2)?.5:-.5,(anchor.vertex&1)?.5:-.5]:undefined;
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
 else if(anchor.part.startsWith('door-frame-')){const f=doorFrameParts(s).find(p=>p.id===anchor.part);if(!f)return;start=[f.x,f.y,f.z];length=[f.width,f.height,f.depth];}
 else if(/^shelf-\d+$/.test(anchor.part)&&!unit.custom){
  const level=s.shelfLevels[Number(anchor.part.slice(6))];if(level===undefined)return;
  start=[t,h-level-t,d-bt-sd];length=[w-2*t,t,sd];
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

// Driving dimensions between separately drawn boards. Work in the model's
// millimetre coordinates, never scale the Three.js meshes. A piecewise affine
// transform preserves every interval representing fixed board thickness.
type Layout=NonNullable<ReturnType<typeof floorPlan>>;
type Box={low:Vec;high:Vec};
function worldPoint(item:PlanUnit,anchor:CornerAnchor):Vec|undefined{
 const p=rectangularAnchor(item.unit,item.size,anchor);if(!p)return;
 return [item.origin[0]+item.u[0]*p[0]+item.v[0]*p[2],item.size.elevation+item.size.legHeight+p[1],item.origin[1]+item.u[1]*p[0]+item.v[1]*p[2]];
}
function bounds(item:PlanUnit):Box{
 const s=item.size;
 return {low:[Math.min(...item.corners.map(p=>p[0])),s.elevation,Math.min(...item.corners.map(p=>p[1]))],high:[Math.max(...item.corners.map(p=>p[0])),s.totalHeight,Math.max(...item.corners.map(p=>p[1]))]};
}
function direction(item:PlanUnit,k:number):{axis:DrivingAxis;sign:number;origin:number}{
 if(k===1)return {axis:'height',sign:1,origin:item.size.elevation+item.size.legHeight};
 const h=k===0?0:1,alongWidth=item.u[h]!==0;
 return {axis:alongWidth?'width':'depth',sign:alongWidth?item.u[h]:item.v[h],origin:item.origin[h]};
}
function connectedAssembly(plan:Layout,a:Vec,b:Vec,from:number,to:number){
 const boxes=plan.items.map(bounds),ids=new Set<number>([from,to]),tol=5;
 // Include intervening pieces along the actual measured line, then all
 // physically attached components, including stacked shelves and gables.
 for(const item of plan.items){const box=boxes[item.index];if(box.low.every((v,i)=>Math.min(a[i],b[i])<=box.high[i]+tol&&Math.max(a[i],b[i])>=v-tol))ids.add(item.index);}
 for(let changed=true;changed;){changed=false;for(const item of plan.items){
  if(ids.has(item.index))continue;
  const box=boxes[item.index];
  if(Array.from(ids).some(id=>box.low.every((v,i)=>v<=boxes[id].high[i]+tol&&box.high[i]>=boxes[id].low[i]-tol))){ids.add(item.index);changed=true;}
 }}
 return plan.items.filter(item=>ids.has(item.index));
}
function fixedStrips(item:PlanUnit,k:number):[number,number][]{
 const {axis,sign,origin}=direction(item,k),s=item.size,u=item.unit,t=s.thickness,intervals:[number,number][]=[];
 const add=(a:number,b:number)=>{const p=origin+sign*a,q=origin+sign*b;if(Math.abs(p-q)>1e-8)intervals.push([Math.min(p,q),Math.max(p,q)]);};
 if(s.solid){
  if(u.type==='panel'&&axis==='depth'||u.type==='worktop'&&axis==='height')add(0,s[axis]);
 }else if(axis==='width'){
  add(0,t);add(s.width-t,s.width);
  for(const p of u.custom?u.pieces??[]:[])if(p.type==='divider')add(p.x,p.x+p.width);
 }else if(axis==='height'){
  add(-s.legHeight,0);add(0,t);add(s.height-t,s.height);
  for(const level of s.shelfLevels)add(s.height-level-t,s.height-level);
  for(const p of u.custom?u.pieces??[]:[])if(p.type==='shelf')add(s.height-p.y-p.height,s.height-p.y);
 }else{
  add(0,5);add(s.depth-s.backThickness,s.depth);
 }
 return intervals;
}
function makeTransform(items:PlanUnit[],k:number,anchor:number,ratio:number,end:number){
 const strips=items.flatMap(item=>fixedStrips(item,k)).sort((a,b)=>a[0]-b[0]),merged:[number,number][]=[];
 for(const [a,b] of strips){const last=merged[merged.length-1];if(last&&a<=last[1]+1e-8)last[1]=Math.max(last[1],b);else merged.push([a,b]);}
 return (x:number)=>{
  // Deform the measured span only. Translate connected boards beyond
  // the far endpoint, without changing their unmeasured lengths.
  const lo=anchor,hi=Math.min(end,Math.max(anchor,x)),fixed=merged.reduce((n,[a,b])=>n+Math.max(0,Math.min(hi,b)-Math.max(lo,a)),0);
  return x+(ratio-1)*Math.max(0,hi-lo-fixed);
 };
}
function deformItem(item:PlanUnit,k:number,transform:(v:number)=>number):ReferenceDesign|null{
 const {axis,sign,origin}=direction(item,k),s=item.size,u=item.unit;
 const clean=(n:number)=>Math.round(n*1e8)/1e8;
 const mappedOrigin=clean(transform(origin)),local=(x:number)=>clean(sign*(transform(origin+sign*x)-mappedOrigin));
 const value=local(s[axis]);
 if(!Number.isFinite(value)||value<1-1e-7||value>10000+1e-7)return null;
 const changed=Math.abs(value-s[axis])>1e-6;
 // Lock position protects drag/rotate. Applying an explicit dimension is
 // intentional parametric editing, not a drag. Retain the lock flag.
 const thicknessAxis=s.solid&&(u.type==='panel'?axis==='depth':axis==='height');
 if(thicknessAxis&&changed)return null;
 // Keep original radii and CNC operations. The model validates shape/legacy
 // holes; signature checks prevent unreviewed machining from being exported.
 if(changed&&u.panelShape?.type==='bend'&&axis==='width')return null;
 const placement={x:item.origin[0],y:item.origin[1],angle:item.angle};
 const next:ReferenceDesign={...u,placement};
 if(k===1)next.elevation=String(clean(Math.max(0,transform(s.elevation))));
 else if(k===0)placement.x=mappedOrigin;
 else placement.y=mappedOrigin;
 if(k===1&&transform(s.elevation)<-1e-7)return null;
 if(!changed)return next;
 next[axis]=String(value);
 if(!s.solid&&axis==='height'){
  if(u.sideHeights)next.sideHeights={left:u.sideHeights.left?String(local(s.leftHeight)):'',right:u.sideHeights.right?String(local(s.rightHeight)):''};
  if(!u.custom&&s.shelves)next.shelfHeights=s.shelfLevels.map(level=>String(local(s.height-level)));
  if(Number(u.drawers)>0&&(u.drawerZone||u.drawerOffset)){
   const inset=drawerUsesOpening(u)?s.thickness:0,available=s.height-2*inset;
   const zone=Math.min(available,Math.max(1,Number(u.drawerZone)||(u.drawerMode==='internal'?Math.min(600,available):available)));
   const offset=Math.min(available-zone,Math.max(0,Number(u.drawerOffset)||0));
   next.drawerZone=String(local(inset+offset+zone)-local(inset+offset));
   next.drawerOffset=String(local(inset+offset)-inset);
  }
 }
 if(u.custom&&u.pieces&&(axis==='width'||axis==='height')){
  next.pieces=u.pieces.map(p=>{
   if(axis==='width')return {...p,x:local(p.x),width:p.type==='divider'?p.width:local(p.x+p.width)-local(p.x)};
   const top=local(s.height-p.y),bottom=local(s.height-p.y-p.height);
   return {...p,y:value-top,height:p.type==='shelf'?p.height:top-bottom};
  });
 }
 const size=unitDimensions(next);
 if(!size||size.thickness!==s.thickness||size.backThickness!==s.backThickness||size.legHeight!==s.legHeight)return null;
 if(next.custom&&next.pieces?.some(p=>!pieceFits(p,size)))return null;
 if(!size.solid&&!next.custom&&Number(next.drawers)>0&&drawerFronts(next,size).length!==drawerFronts(u,s).length)return null;
 return next;
}
function assemblyDriving(plan:Layout,span:MeasuredSpan,target:number):Result|undefined{
 const first=plan.items[span.from.unit],last=plan.items[span.to.unit];
 if(!first||!last||span.from.unit<0||span.to.unit<0)return fail('Select a measurement on furniture, rather than a room reference.');
 if(!span.rectangular)return first===last?undefined:fail('This curved or moving surface is a reference measurement.');
 const a=worldPoint(first,span.from),b=worldPoint(last,span.to);
 if(!a||!b)return first===last?undefined:fail('Select straight board edges to resize the assembly.');
 const delta=b.map((v,i)=>v-a[i]) as Vec;
 if(!delta.every((v,i)=>near(v,span.delta[i]))||!near(Math.hypot(...delta),span.distance))return fail('The measured geometry changed. Select the dimension again.');
 const k=delta.findIndex((v,i)=>Math.abs(v)>.025&&delta.every((q,j)=>i===j||Math.abs(q)<=.025));
 if(k<0)return first===last?undefined:fail('Choose a straight width, height or depth dimension, not a diagonal.');
 const items=connectedAssembly(plan,a,b,first.index,last.index);
 if(items.length===1)return undefined;
 const anchor=Math.min(a[k],b[k]),old=Math.abs(delta[k]),axis=axes[k];
 // Reconstruct from candidate parametric units, including their physical
 // origins. This also handles measurements picked in the middle of a board.
 const evaluate=(ratio:number,align=true)=>{
  if(!Number.isFinite(ratio)||ratio<=0)return null;
  let transform=makeTransform(items,k,anchor,ratio,anchor+old);
  let entries=items.map(item=>({index:item.index,unit:deformItem(item,k,transform)}));
  if(entries.some(row=>!row.unit))return null;
  const endpoint=(ref:CornerAnchor)=>{
   const item=plan.items[ref.unit],unit=entries.find(row=>row.index===ref.unit)?.unit;
   const size=unit&&unitDimensions(unit);if(!unit||!size||!unit.placement)return;
   return worldPoint({...item,unit,size,origin:[unit.placement.x,unit.placement.y]},ref);
  };
  let p=endpoint(span.from),q=endpoint(span.to);
  if(!p||!q)return null;
  // Keep the low endpoint stationary, including mid-edge pick coordinates.
  const shift=anchor-Math.min(p[k],q[k]);
  if(align&&Math.abs(shift)>1e-7){
   const initial=transform;transform=x=>initial(x)+shift;
   entries=items.map(item=>({index:item.index,unit:deformItem(item,k,transform)}));
   if(entries.some(row=>!row.unit))return null;
   p=endpoint(span.from);q=endpoint(span.to);if(!p||!q)return null;
  }
  const d=q.map((v,i)=>v-p![i]);
  if(!d.every((v,i)=>i===k||Math.abs(v)<=.025))return null;
  return {length:Math.abs(d[k]),entries:entries.map(row=>({index:row.index,unit:row.unit!}))};
 };
 // All the mapped coordinates are affine in the free-space ratio. Evaluate
 // a small perturbation and verify the actual anchors before committing.
 const baseline=evaluate(1);
 if(!baseline)return fail('The existing panel geometry could not be resolved. Check the measured edges.');
 let step=1.001,sample=evaluate(step);
 if(!sample){step=.999;sample=evaluate(step);}
 if(!sample)return fail('The panel radius, existing legacy hole clearance or minimum dimensions do not allow this span to change.');
 const slope=(sample.length-baseline.length)/(step-1);
 if(!Number.isFinite(slope)||slope<=1e-7)return fail('This measurement is fixed board thickness. The thickness will not be changed.');
 const ratio=1+(target-old)/slope;
 const result=evaluate(ratio);
 if(!result||!near(result.length,target))return fail('That size would violate a board thickness, minimum clear opening, curved profile or existing through-hole clearance. Enter a size that fits.');
 const main=result.entries.find(row=>row.index===first.index)!.unit;
 return {ok:true,axis,index:first.index,outer:result.length,span:result.length,unit:main,assembly:{indices:items.map(item=>item.index),units:result.entries}};
}

export function drivingMeasurement(plan:NonNullable<ReturnType<typeof floorPlan>>,span:MeasuredSpan,target:number):Result{
 if(!Number.isFinite(target)||target<1||target>10000)return fail('Enter a dimension from 1 to 10000 mm.');
 // Normalize old absolute-coordinate picks against the original geometry
 // once, before evaluating any proposed new size.
 const normalize=(anchor:CornerAnchor)=>{
  const item=plan.items[anchor.unit];return item?normalizedSolidAnchor(item.unit,item.size,anchor):anchor;
 };
 span={...span,from:normalize(span.from),to:normalize(span.to)};
 const group=assemblyDriving(plan,span,target);if(group)return group;
 const item:PlanUnit|undefined=plan.items[span.from.unit];
 if(span.from.unit!==span.to.unit||!item||span.from.unit<0)return fail('Select a straight furniture measurement.');
 if(!span.rectangular||item.unit.panelShape)return fail('Select a straight board edge to drive a size. Curved surface measurements are reference-only.');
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
 const same=(a:CornerAnchor,b:CornerAnchor)=>a.unit===b.unit&&a.part===b.part&&a.vertex===b.vertex&&(a.mesh??0)===(b.mesh??0)&&Boolean(a.boxLocal)===Boolean(b.boxLocal)&&JSON.stringify(a.local)===JSON.stringify(b.local);
 if(!saved||!same(saved.from,span.from)||!same(saved.to,span.to))return {ok:false,message:'Select the current dimension again.'};
 const resolved=drivingMeasurement(plan,span,target);
 if(!resolved.ok)return resolved;
 const fixed={...placeUnit(design,plan,-1,{x:0,y:0},undefined,false),measurements:normalizedMeasurements(design,plan)};
 if(resolved.assembly){
  const changed=new Map(resolved.assembly.units.map(row=>[row.index,row.unit]));
  const root=changed.get(0)??fixed;
  const next={...fixed,...root,room:fixed.room,measurements:fixed.measurements,adjacentUnits:fixed.adjacentUnits.map((u,i)=>changed.get(i+1)??u)};
  const layout=floorPlan(next);
  if(!layout)return {ok:false,message:'This size does not fit the drawing.'};
  if(layout.collisions.some(c=>!plan.collisions.includes(c)))return {ok:false,message:'This size would overlap another piece. Choose a size that fits the assembly.'};
  return {ok:true,design:next};
 }
 // Preserve the unit's origin, project state and all unrelated objects.
 const selected=resolved.index===0?fixed:fixed.adjacentUnits[resolved.index-1];
 const unit={...resolved.unit,placement:selected.placement,turn:selected.turn,cornerClearance:selected.cornerClearance};
 const next=resolved.index===0?{...fixed,...unit,adjacentUnits:fixed.adjacentUnits,measurements:fixed.measurements,room:fixed.room}:{...fixed,adjacentUnits:fixed.adjacentUnits.map((u,i)=>i===resolved.index-1?unit:u)};
 const layout=floorPlan(next);
 if(!layout)return {ok:false,message:'This size does not fit the current layout.'};
 if(layout.collisions.some(c=>!plan.collisions.includes(c)))return {ok:false,message:'The resized piece would collide with another unit. Move it first.'};
 return {ok:true,design:next};
}


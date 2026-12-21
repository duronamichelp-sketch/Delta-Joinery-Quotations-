import {plinthGeometry,type ReferenceDesign,type UnitDimensions,type PlanUnit} from './quickDrawings';

export type FixingZone='carcass'|'back'|'legs'|'shelves';
export type FixingKind='screw'|'cam'|'rafix'|'lamello'|'biscuit'|'dowel'|'pin'|'bracket'|'bolt';
export type FixingSpec={id:string;label:string;family:string;kind:FixingKind;diameter:number;length:number;depth?:number;zones:FixingZone[]};
export const fixingCountFields=[
 {id:'topCount',label:'Top · per side',zone:'carcass'},
 {id:'bottomCount',label:'Bottom · per side',zone:'carcass'},
 {id:'backUprightCount',label:'Back · per upright',zone:'back'},
 {id:'backHorizontalCount',label:'Back · per top/bottom edge',zone:'back'},
 {id:'shelfLeftCount',label:'Each shelf · left side',zone:'shelves'},
 {id:'shelfRightCount',label:'Each shelf · right side',zone:'shelves'},
] as const;
type FixingCountField=typeof fixingCountFields[number]['id'];
export const panelFixingEdges=['left','right','bottom','top','front','back'] as const;
export type PanelFixingEdge=typeof panelFixingEdges[number];
export type PanelFixingSetting={id:string;count:number};
export type PanelFaceRow=PanelFixingSetting&{key:string;at:number;start?:number;end?:number};
export type PanelFace='front'|'back';
export function panelFixingChoices(edge:PanelFixingEdge){return fixingCatalog.filter(f=>edge==='front'||edge==='back'?['screw','bolt','dowel','pin'].includes(f.kind):true);}
export type FixingSettings=Partial<Record<FixingZone,string>> & Partial<Record<FixingCountField,number>> & {
 panelEdges?:Partial<Record<PanelFixingEdge,PanelFixingSetting>>;
 panelFaceRows?:Partial<Record<PanelFace,PanelFaceRow[]>>;
 edgeCount?:number;
 legCount?:number;
 shelfCounts?:Record<string,{left?:number;right?:number}>;
};
export const SCREW_HEAD_RECESS_MM=2;
export const CABINET_CORNER_SCREW_INSET_MM=60;
export type FixingPoint={zone:FixingZone;spec:FixingSpec;position:[number,number,number];direction:[number,number,number];thickness:number;edgeOffset?:number;panelEdge?:PanelFixingEdge;outerThickness?:number;requiredScrewLength?:number;opposingClash?:boolean;panelKeys?:string[]};
type JointPoint=FixingPoint&{nearestOuter?:number;nominalSpec?:FixingSpec};
const joints:FixingZone[]=['carcass','shelves'];
const all:FixingZone[]=['carcass','back','legs','shelves'];
const screwLengths=[16,20,25,30,35,40,45,50,60,70,80,100];
const screws:FixingSpec[]=screwLengths.map(length=>({id:'screw-'+length,label:(length<=25?'4':'4.5')+' x '+length+' mm wood screw',family:'Wood screws',kind:'screw',diameter:length<=25?4:4.5,length,zones:all}));
for(const diameter of [3.5,4,5,6])for(const length of screwLengths){
 if(length<=25&&diameter===4||diameter===3.5&&length>50||diameter===6&&length<30||diameter===5&&length<20)continue;
 screws.push({id:'screw-'+diameter+'x'+length,label:diameter+' x '+length+' mm wood screw',family:'Wood screws',kind:'screw',diameter,length,zones:all});
}
const connector=(id:string,label:string,family:string,kind:FixingKind,diameter:number,length:number,depth?:number,zones:FixingZone[]=joints):FixingSpec=>({id,label,family,kind,diameter,length,depth,zones});
export const fixingCatalog:FixingSpec[]=[
 ...screws,
 ...[40,50,60,70].map(length=>connector('confirmat-'+length,'7 x '+length+' mm Confirmat','Confirmat screws','screw',7,length,undefined,['carcass','back','shelves'])),
 connector('minifix-10','Minifix 10 (Ø10)','Minifix','cam',10,24,8),
 connector('minifix-12','Minifix 12 (small, Ø12)','Minifix','cam',12,24,9.5),
 connector('minifix-15','Minifix 15 (large, Ø15)','Minifix','cam',15,34,12.5),
 connector('rafix-16','Rafix 20 — small, 16 mm board','Rafix','rafix',20,9.5,12.7),
 connector('rafix-19','Rafix 20 — large, 19 mm board','Rafix','rafix',20,9.5,14.2),
 connector('tab-18','TAB 18 shelf connector','Rafix / shelf connectors','rafix',18,9,10,['shelves']),
 connector('clamex-p10','Lamello Clamex P-10','Lamello','lamello',52,20,7),
 connector('clamex-p14','Lamello Clamex P-14','Lamello','lamello',66,28,7),
 connector('clamex-medius','Lamello Clamex P-14/10 Medius','Lamello','lamello',66,24,7),
 connector('clamex-flexus','Lamello Clamex P-14/10 Flexus','Lamello','lamello',66,24,7),
 connector('tenso-p10','Lamello Tenso P-10','Lamello','lamello',52,20,7),
 connector('tenso-p14','Lamello Tenso P-14','Lamello','lamello',66,28,7),
 connector('divario-p18','Lamello Divario P-18','Lamello','lamello',55,36,8, ['shelves']),
 connector('cabineo-8','Lamello Cabineo 8','Lamello','bolt',20,8,10),
 connector('cabineo-12','Lamello Cabineo 12','Lamello','bolt',20,12,10),
 ...[[6,30],[8,30],[8,40],[10,40],[10,50]].map(([diameter,length])=>connector('dowel-'+diameter+'-'+length,diameter+' x '+length+' mm timber dowel','Dowels','dowel',diameter,length)),
 ...[[0,47,15],[10,53,19],[20,56,23]].map(([size,width,length])=>connector('biscuit-'+size,'Lamello biscuit No. '+size+' (glued)','Biscuits','biscuit',width,length,4)),
 ...[5,6].map(d=>connector('shelf-pin-'+d,'Ø'+d+' mm shelf support pin','Shelf supports','pin',d,16,undefined,['shelves'])),
 connector('shelf-bracket','Shelf support angle bracket','Brackets','bracket',20,20,2,['shelves']),
 connector('angle-bracket','Cabinet angle bracket','Brackets','bracket',25,25,2,['carcass','shelves']),
 ...[30,40,50].map(length=>connector('connector-m6-'+length,'M6 x '+length+' mm furniture bolt','Furniture bolts','bolt',6,length,undefined,['carcass','shelves'])),
];
export const fixingZones: {id:FixingZone;label:string}[]=[{id:'carcass',label:'Carcass — top and bottom'},{id:'back',label:'Inset back'},{id:'legs',label:'Leg mounting'},{id:'shelves',label:'Shelves'}];
export const defaultFixings:Record<FixingZone,string>={carcass:'screw-60',back:'screw-60',legs:'screw-20',shelves:'minifix-15'};
export function fixingId(unit:ReferenceDesign,zone:FixingZone){return unit.fixings?.[zone]??defaultFixings[zone];}
export function fixingSpec(unit:ReferenceDesign,zone:FixingZone){return fixingCatalog.find(f=>f.id===fixingId(unit,zone)&&f.zones.includes(zone));}
const edgeCount=(value:number|undefined,fallback:number)=>value===undefined||!Number.isFinite(value)?fallback:Math.max(0,Math.min(16,Math.round(value)));
export function fixingCount(unit:ReferenceDesign,field:FixingCountField){
 const legacy=Math.max(1,Math.min(8,Math.round(Number(unit.fixings?.edgeCount)||2)));
 return edgeCount(unit.fixings?.[field],legacy);
}
export function shelfFixingCounts(unit:ReferenceDesign,key:string){
 const override=unit.fixings?.shelfCounts?.[key];
 return {left:edgeCount(override?.left,fixingCount(unit,'shelfLeftCount')),right:edgeCount(override?.right,fixingCount(unit,'shelfRightCount'))};
}
function evenly(length:number,count:number,margin:number){const inset=Math.min(margin,length/3);return count===1?[length/2]:Array.from({length:count},(_,i)=>inset+(length-2*inset)*i/(count-1));}
/** Measure the 60 mm corner inset from the finished OUTSIDE edge of the
 * cabinet, not from the inner edge of its inset back. A centre-only row
 * stays centred. Very short edges retain a non-duplicated inset pattern.
 */
function cabinetCornerScrewRow(outside:number,count:number,diameter:number,member=0){
 const clear=Math.max(0,outside-2*member);
 if(count===1)return [outside/2];
 if(count<1)return [];
 const inset=CABINET_CORNER_SCREW_INSET_MM;
 if(member<=inset&&outside-2*inset>=(count-1)*diameter*2){
  return Array.from({length:count},(_,i)=>inset+(outside-2*inset)*i/(count-1));
 }
 return evenly(clear,count,Math.max(0,inset-member)).map(v=>member+v);
}
export function legCentres(unit:ReferenceDesign,size:UnitDimensions):[number,number][]{
 if(!size.legHeight||size.solid)return [];
 const {width:w,depth:d,thickness:t}=size;
 const inset=Math.min(65,w/4,d/4);
 const plinth=plinthGeometry(unit,size);
 const front=plinth?Math.max(inset,plinth.setback+plinth.thickness+30):inset;
 const rows=Array.from(new Set([front,Math.max(front,d-inset)]));
 return [inset,w-inset].flatMap(x=>rows.map((z):[number,number]=>[x,z]));
}
// Screw sizes are selected for the normal 18.5 mm outer board. Keep the
// intended penetration when a thicker outer panel is used, rounding UP to a
// stocked length of the same screw family and diameter.
function screwForThickness(spec:FixingSpec,outerThickness:number){
 if(spec.kind!=='screw')return {spec,requiredScrewLength:undefined};
 const requiredScrewLength=spec.length+Math.max(0,outerThickness-18.5);
 const sizes=fixingCatalog.filter(f=>f.kind==='screw'&&f.family===spec.family&&f.diameter===spec.diameter).sort((a,b)=>a.length-b.length);
 return {spec:sizes.find(f=>f.length+1e-6>=requiredScrewLength)??sizes[sizes.length-1]??spec,requiredScrewLength};
}
function actualPanelDirection(unit:ReferenceDesign,size:UnitDimensions,p:FixingPoint):FixingPoint['direction']{
 const frame=panelFixingFrame(unit,size,p),[x,y,z]=p.direction,c=Math.cos(frame.rotation),s=Math.sin(frame.rotation);
 return frame.upright?[x*c-y*s,z,-x*s-y*c]:p.direction;
}
/** Follow the screw backwards from the receiving seam across the actual
 * perpendicular boards. A laminated/double gable is one contiguous joint.
 * Use its far surface, not the inner seam or a nominal board thickness.
 */
function touchingOuterThickness(item:PlanUnit,p:FixingPoint,items:readonly PlanUnit[]){
 const {unit,size}=item,frame=panelFixingFrame(unit,size,p),d=actualPanelDirection(unit,size,p),q=frame.position;
 const wx=item.origin[0]+q[0]*item.u[0]+q[2]*item.v[0],wz=item.origin[1]+q[0]*item.u[1]+q[2]*item.v[1],wy=size.elevation+q[1];
 const dx=d[0]*item.u[0]+d[2]*item.v[0],dz=d[0]*item.u[1]+d[2]*item.v[1],dy=d[1];
 const tol=.5,segments:{near:number;far:number}[]=[];
 for(const other of items){
  if(other.index===item.index||!other.size.solid||other.unit.panelShape?.type==='bend')continue;
  const {size:o,unit:u}=other,rx=wx-other.origin[0],rz=wz-other.origin[1];
  const local=[rx*other.u[0]+rz*other.u[1],wy-o.elevation,rx*other.v[0]+rz*other.v[1]];
  const inward=[dx*other.u[0]+dz*other.u[1],dy,dx*other.v[0]+dz*other.v[1]];
  const axis=u.type==='worktop'?1:2,t=o.thickness,extents=[o.width,o.height,o.depth];
  if(Math.abs(inward[axis])<.999)continue;
  if(local.some((n,i)=>i!==axis&&(n<-tol||n>extents[i]+tol)))continue;
  const a=local[0],b=local[u.type==='worktop'?2:1],h=u.type==='worktop'?o.depth:o.height;
  if(u.panelShape?.type==='round'){
   const r=u.panelShape.radius,selected=u.panelShape.corners?.length?u.panelShape.corners:[u.panelShape.corner];
   const cut=selected.some(c=>{const x=c.endsWith('left')?r:o.width-r,y=c.startsWith('bottom')?r:h-r;
    return (c.endsWith('left')?a<x:a>x)&&(c.startsWith('bottom')?b<y:b>y)&&Math.hypot(a-x,b-y)>r;});
   if(cut)continue;
  }
  if((u.panelHoles??[]).some(hole=>Math.hypot(a-hole.x,b-hole.y)<hole.diameter/2))continue;
  // Distance along the outward ray to each of the board's actual faces.
  const a0=local[axis]/inward[axis],a1=(local[axis]-t)/inward[axis];
  const near=Math.min(a0,a1),far=Math.max(a0,a1);
  // Exclude boards on the receiving side or materially overlapping it.
  if(near>=-tol&&far>tol)segments.push({near,far});
 }
 let outer=0,nearest=0;
 for(const {near,far} of segments.sort((a,b)=>a.near-b.near||a.far-b.far)){
  if(near>outer+tol)break; // never cross a real unsupported gap
  if(!nearest)nearest=far;
  outer=Math.max(outer,far);
 }
 return {outer,nearest};
}
export type PanelRowPreset='lower'|'middle'|'upper';
/** Presets target the actual centre of an adjoining shelf/board where possible.
 * Otherwise use the centre of a normal board at the ends, or the panel centre.
 * The generated row is fully editable and uses the existing face-row format.
 */
export function panelFaceRowPreset(unit:ReferenceDesign,size:UnitDimensions,face:PanelFace,preset:PanelRowPreset,item?:PlanUnit,items:readonly PlanUnit[]=[]):Pick<PanelFaceRow,'at'|'start'|'end'>{
 const floor=unit.type==='worktop',span=floor?size.depth:size.height,t=size.thickness,w=size.width;
 const inset=Math.min(t/2,span/3),target=preset==='lower'?inset:preset==='upper'?span-inset:span/2;
 const margin=Math.min(37,w/3);
 const fallback={at:target,start:margin,end:w-margin};
 if(!item||unit.panelShape)return fallback;
 const candidates:{at:number;start:number;end:number}[]=[];
 for(const other of items){
  if(other.index===item.index||!other.size.solid||other.unit.panelShape||(other.unit.type==='worktop')===floor)continue;
  const {size:o}=other;
  const points=other.corners.map(([x,z])=>{const rx=x-item.origin[0],rz=z-item.origin[1];return [rx*item.u[0]+rz*item.u[1],rx*item.v[0]+rz*item.v[1]];});
  const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0]));
  const minZ=Math.min(...points.map(p=>p[1])),maxZ=Math.max(...points.map(p=>p[1]));
  const minY=o.elevation-size.elevation,maxY=minY+o.height;
  const a=Math.max(0,minX),b=Math.min(w,maxX);
  if(b-a<1)continue;
  // The head is on the selected face; the joint must be on the opposite face.
  const contact=floor?(face==='front'?Math.abs(maxY)<=.5:Math.abs(minY-t)<=.5):(face==='front'?Math.abs(minZ-t)<=.5:Math.abs(maxZ)<=.5);
  if(!contact)continue;
  const rowMin=floor?minZ:minY,rowMax=floor?maxZ:maxY;
  if(Math.abs(rowMax-rowMin-o.thickness)>.5)continue;
  const at=(rowMin+rowMax)/2;
  if(at<0||at>span)continue;
  const m=Math.min(37,(b-a)/3);
  candidates.push({at,start:a+m,end:b-m});
 }
 if(!candidates.length)return fallback;
 const lo=span/3,hi=2*span/3;
 const region=candidates.filter(r=>preset==='lower'?r.at<=lo:preset==='upper'?r.at>=hi:r.at>lo&&r.at<hi);
 return region.sort((a,b)=>Math.abs(a.at-target)-Math.abs(b.at-target))[0]??fallback;
}
/** Developed panel coordinates: X width, Y through thickness, Z face height/depth. */
function rawPanelFixingPoints(unit:ReferenceDesign,size:UnitDimensions,item?:PlanUnit,items:readonly PlanUnit[]=[]):JointPoint[]{
 if(!size.solid)return [];
 const w=size.width,t=size.thickness,b=unit.type==='worktop'?size.depth:size.height;
 const points:JointPoint[]=[];
 const shape=unit.panelShape?.type==='round'?unit.panelShape:undefined;
 const rounded=shape?(shape.corners?.length?shape.corners:[shape.corner]):[];
 for(const edge of panelFixingEdges){
  const setting=unit.fixings?.panelEdges?.[edge];
  if(edge==='front'||edge==='back'){
   const rows=unit.fixings?.panelFaceRows?.[edge]??(setting?[{...setting,key:'legacy',at:b/2}]:[]);
   for(const row of rows){
    const spec=panelFixingChoices(edge).find(f=>f.id===row.id);
    if(!spec||!Number.isFinite(row.at)||row.at<0||row.at>b)continue;
    const count=edgeCount(row.count,0),margin=Math.min(37,w/3);
    const start=Math.max(0,Math.min(w,row.start??margin)),end=Math.max(0,Math.min(w,row.end??w-margin));
    if(end<start||!Number.isFinite(start)||!Number.isFinite(end))continue;
    for(let i=0;i<count;i++){
     const x=count===1?(start+end)/2:start+(end-start)*i/(count-1);
     const point:JointPoint={zone:'carcass',spec,position:[x,edge==='front'?t:0,row.at],direction:edge==='front'?[0,-1,0]:[0,1,0],thickness:t,panelEdge:edge,outerThickness:0};
     if(spec.kind==='screw'){
      const {outer}=item?touchingOuterThickness(item,point,items):{outer:0};
      Object.assign(point,screwForThickness(spec,t+outer),{outerThickness:outer,nearestOuter:0,nominalSpec:spec});
     }
     points.push(point);
    }
   }
   continue;
  }
  if(!setting)continue;
  const spec=panelFixingChoices(edge).find(f=>f.id===setting.id);
  if(!spec)continue;
  const count=edgeCount(setting.count,0);
  const side=edge==='left'||edge==='right';
  const span=side?b:w;
  const first=side?edge==='left'?'bottom-left':'bottom-right':edge==='top'?'top-left':'bottom-left';
  const last=side?edge==='left'?'top-left':'top-right':edge==='top'?'top-right':'bottom-right';
  const margin=Math.max(37,spec.kind==='lamello'?spec.diameter/2+5:0);
  const start=Math.max(Math.min(margin,span/3),rounded.includes(first)?shape!.radius:0);
  const end=span-Math.max(Math.min(margin,span/3),rounded.includes(last)?shape!.radius:0);
  if(end<start)continue;
  for(let i=0;i<count;i++){
   const k=count===1?(start+end)/2:start+(end-start)*i/(count-1);
   const position:FixingPoint['position']=edge==='left'?[0,t/2,k]:edge==='right'?[w,t/2,k]:edge==='bottom'?[k,t/2,0]:[k,t/2,b];
   const direction:FixingPoint['direction']=edge==='left'?[1,0,0]:edge==='right'?[-1,0,0]:edge==='bottom'?[0,0,1]:[0,0,-1];
   const p:JointPoint={zone:'carcass',spec,position,direction,thickness:t,panelEdge:edge};
   if(spec.kind==='screw'){
    const {outer,nearest}=item?touchingOuterThickness(item,p,items):{outer:0,nearest:0};
    Object.assign(p,screwForThickness(spec,outer),{outerThickness:outer,nearestOuter:nearest,nominalSpec:spec});
   }
   points.push(p);
  }
 }
 return points;
}
/** Coordinates and directions in the actual 3D panel's local frame. */
export function panelFixingFrame(unit:ReferenceDesign,size:UnitDimensions,p:FixingPoint){
 const [x,y,z]=p.position,t=size.thickness;
 if(unit.type==='worktop')return {position:p.position,rotation:0,upright:false};
 const shape=unit.panelShape;
 if(shape?.type==='bend'){
  const dir=shape.reverse?-1:1,a=x/shape.radius,o=t/2-y;
  return {position:[(shape.radius-dir*o)*Math.sin(a),z,t/2+dir*shape.radius*(1-Math.cos(a))+o*Math.cos(a)] as FixingPoint['position'],rotation:-dir*a,upright:true};
 }
 return {position:[x,z,t-y] as FixingPoint['position'],rotation:0,upright:true};
}
/** The datum remains the actual material face; the head is recessed into it.
 * The same 2 mm rule drives cabinet, panel and worktop visual geometry. */
export function screwHeadPosition(p:FixingPoint,outer=0):FixingPoint['position']{
 return p.position.map((v,i)=>v+(p.spec.kind==='screw'?SCREW_HEAD_RECESS_MM-outer:0)*p.direction[i]) as FixingPoint['position'];
}
type ScrewLine={head:number[];axis:number[];length:number;diameter:number};
function screwLine(item:PlanUnit,p:FixingPoint,outer=p.outerThickness??0):ScrewLine{
 const frame=panelFixingFrame(item.unit,item.size,p),d=actualPanelDirection(item.unit,item.size,p);
 const q=frame.position.map((v,i)=>v+(SCREW_HEAD_RECESS_MM-outer)*d[i]);
 return {head:[item.origin[0]+q[0]*item.u[0]+q[2]*item.v[0],item.size.elevation+q[1],item.origin[1]+q[0]*item.u[1]+q[2]*item.v[1]],axis:[d[0]*item.u[0]+d[2]*item.v[0],d[1],d[0]*item.u[1]+d[2]*item.v[1]],length:p.spec.length,diameter:p.spec.diameter};
}
function opposingClash(a:ScrewLine,b:ScrewLine){
 const alignment=a.axis.reduce((sum,n,i)=>sum+n*b.axis[i],0);
 if(alignment>-.999)return false;
 const delta=b.head.map((n,i)=>n-a.head[i]),along=delta.reduce((sum,n,i)=>sum+n*a.axis[i],0);
 const transverse=Math.hypot(...delta.map((n,i)=>n-along*a.axis[i]));
 if(transverse>=(a.diameter+b.diameter)/2-.001)return false;
 return Math.min(a.length,along)-Math.max(0,along-b.length)>.001;
}
const panelJointCache=new WeakMap<readonly PlanUnit[],Map<number,JointPoint[]>>();
function resolvedPanelJoints(items:readonly PlanUnit[]){
 const cached=panelJointCache.get(items);if(cached)return cached;
 const map=new Map<number,JointPoint[]>(),screws:{item:PlanUnit;point:JointPoint;line:ScrewLine}[]=[];
 for(const item of items){
  if(!item.size.solid)continue;
  const points=rawPanelFixingPoints(item.unit,item.size,item,items);map.set(item.index,points);
  for(const point of points)if(point.spec.kind==='screw')screws.push({item,point,line:screwLine(item,point)});
 }
 // Two independently assembled gables may be screwed from their touching
 // faces. Only shorten a through-stack run where an actually opposing screw
 // exists AND both nearest-board placements have non-overlapping screws.
 // Keep the original axis, height, count and exact 2 mm recess.
 const nearest=(entry:typeof screws[number])=>{
  const {point:p}=entry,outer=p.nearestOuter??p.outerThickness??0;
  const ownFace=p.panelEdge==='front'||p.panelEdge==='back';
  return {...p,...screwForThickness(p.nominalSpec??p.spec,outer+(ownFace?p.thickness:0)),outerThickness:outer};
 };
 for(let i=0;i<screws.length;i++)for(let j=i+1;j<screws.length;j++){
  const a=screws[i],b=screws[j];
  if(a.item.index===b.item.index)continue;
  if(!opposingClash(a.line,b.line))continue;
  const pa=nearest(a),pb=nearest(b);
  if(pa.outerThickness===a.point.outerThickness&&pb.outerThickness===b.point.outerThickness)continue;
  const la=screwLine(a.item,pa),lb=screwLine(b.item,pb);
  if(opposingClash(la,lb))continue;
  Object.assign(a.point,pa);Object.assign(b.point,pb);a.line=la;b.line=lb;
 }
 // A shared board cannot be made collision-free by a 2 mm recess alone.
 // Never stagger or hide the collision. Keep the two screws and flag it.
 for(let i=0;i<screws.length;i++)for(let j=i+1;j<screws.length;j++){
  const a=screws[i],b=screws[j];
  if(opposingClash(a.line,b.line)){a.point.opposingClash=true;b.point.opposingClash=true;}
 }
 panelJointCache.set(items,map);return map;
}
export function panelFixingPoints(unit:ReferenceDesign,size:UnitDimensions,item?:PlanUnit,items:readonly PlanUnit[]=[]):FixingPoint[]{
 if(item&&items.length&&item.unit===unit)return resolvedPanelJoints(items).get(item.index)??[];
 return rawPanelFixingPoints(unit,size,item,items);
}
export function fixingPoints(unit:ReferenceDesign,size:UnitDimensions,item?:PlanUnit,items:readonly PlanUnit[]=[]):FixingPoint[]{
 if(size.solid)return panelFixingPoints(unit,size,item,items).map(p=>{
  const frame=panelFixingFrame(unit,size,p),direction=actualPanelDirection(unit,size,p),outer=p.outerThickness??0;
  return {...p,position:frame.position.map((v,i)=>v-outer*direction[i]) as FixingPoint['position'],direction};
 });
 const {width:w,height:h,depth:d,thickness:t,backThickness:bt,shelfDepth:sd,legHeight:l}=size;
 const points:FixingPoint[]=[];
 const legs=Math.max(1,Math.min(4,Math.round(Number(unit.fixings?.legCount)||4)));
 function add(zone:FixingZone,x:number,y:number,z:number,dir:FixingPoint['direction'],edgeOffset?:number,panelKeys?:string[]){
  const spec=fixingSpec(unit,zone);if(!spec)return;
  points.push({zone,...(zone==='legs'?{spec}:screwForThickness(spec,t)),position:[x,y+l,z],direction:dir,thickness:t,edgeOffset,panelKeys});
 }
 // Positions use cabinet-local millimetres. Each end is a single fixing assembly.
 const horizontal=(zone:FixingZone,y:number,z:number,left=true,right=true,key='')=>{
  if(left)add(zone,0,y,z,[1,0,0],t,[key,'gable:1']);
  if(right)add(zone,w,y,z,[-1,0,0],t,[key,'gable:2']);
 };
 const insetFor=(zone:FixingZone)=>Math.max(37,(fixingSpec(unit,zone)?.kind==='lamello'?(fixingSpec(unit,zone)?.diameter??0)/2+5:0));
 const carcassSpec=fixingSpec(unit,'carcass'),backSpec=fixingSpec(unit,'back');
 const carcassRow=(count:number)=>carcassSpec?.kind==='screw'?cabinetCornerScrewRow(d,count,carcassSpec.diameter):evenly(d,count,insetFor('carcass'));
 for(const z of carcassRow(fixingCount(unit,'bottomCount')))horizontal('carcass',t/2,z,true,true,'bottom-panel:1');
 const slope=(size.rightHeight-size.leftHeight)/w,at=(x:number)=>size.leftHeight+slope*x,vertical=t*Math.hypot(1,slope);
 for(const z of carcassRow(fixingCount(unit,'topCount'))){
  if(size.raked){horizontal('carcass',at(t)-vertical/2,z,true,false,'top-panel:1');horizontal('carcass',at(w-t)-vertical/2,z,false,true,'top-panel:1');}
  else horizontal('carcass',h-t/2,z,size.leftHeight>=h-t/2,size.rightHeight>=h-t/2,'top-panel:1');
 }
 // Back screws run from both the top and the bottom corners. The reference
 // is the finished cabinet outline, including the surrounding board.
 const backRow=(outside:number,count:number)=>backSpec?.kind==='screw'
  ?cabinetCornerScrewRow(outside,count,backSpec.diameter,t)
  :evenly(Math.max(0,outside-2*t),count,37).map(v=>t+v);
 if(size.raked){for(const y of backRow(Math.min(size.leftHeight,at(t)),fixingCount(unit,'backUprightCount')))horizontal('back',y,d-bt/2,true,false,'inset-back:1');for(const y of backRow(Math.min(size.rightHeight,at(w-t)),fixingCount(unit,'backUprightCount')))horizontal('back',y,d-bt/2,false,true,'inset-back:1');}
 else for(const y of backRow(h,fixingCount(unit,'backUprightCount')))horizontal('back',y,d-bt/2,true,true,'inset-back:1');
 for(const x of backRow(w,fixingCount(unit,'backHorizontalCount'))){add('back',x,0,d-bt/2,[0,1,0],undefined,['inset-back:1','bottom-panel:1']);add('back',x,size.raked?at(x):h,d-bt/2,[0,-1,0],undefined,['inset-back:1','top-panel:1']);}
 if(l>0){
  const delta=Math.min(10,w/16,d/16);
  const corners=([[-1,-1],[1,1],[-1,1],[1,-1]] as const).slice(0,legs);
  for(const [x,z] of legCentres(unit,size))for(const [dx,dz] of corners)add('legs',x+dx*delta,0,z+dz*delta,[0,1,0],undefined,['bottom-panel:1']);
 }
 function addShelf(key:string,y:number,panelKey:string,left=true,right=true){
  const counts=shelfFixingCounts(unit,key);
  if(left)for(const z of evenly(sd,counts.left,insetFor('shelves')))horizontal('shelves',y,d-bt-sd+z,true,false,panelKey);
  if(right)for(const z of evenly(sd,counts.right,insetFor('shelves')))horizontal('shelves',y,d-bt-sd+z,false,true,panelKey);
 }
 size.shelfLevels.forEach((s,index)=>addShelf('shelf-'+index,h-s-t/2,'fixed-shelves:'+(size.shelves-index)));
 if(unit.custom)for(const p of unit.pieces??[])if(p.type==='shelf'&&p.x>=t-.01&&p.x+p.width<=w-t+.01){
  addShelf(p.id,h-p.y-p.height/2,'fixed-shelves:'+(size.shelves+(unit.pieces??[]).filter(q=>q.type==='shelf').findIndex(q=>q.id===p.id)+1),p.x<=t+.01,p.x+p.width>=w-t-.01);
 }
 return points;
}
export function fixingSchedule(unit:ReferenceDesign,size:UnitDimensions,item?:PlanUnit,items:readonly PlanUnit[]=[]){
 const rows=new Map<string,{zone:FixingZone;label:string;id:string;quantity:number;panelEdge?:PanelFixingEdge}>();
 for(const point of fixingPoints(unit,size,item,items)){
  const key=(point.panelEdge??point.zone)+':'+point.spec.id,prev=rows.get(key);
  if(prev)prev.quantity++;
  else rows.set(key,{zone:point.zone,label:point.spec.label,id:point.spec.id,quantity:1,panelEdge:point.panelEdge});
 }
 return Array.from(rows.values());
}
export function fixingWarnings(unit:ReferenceDesign,size:UnitDimensions,item?:PlanUnit,items:readonly PlanUnit[]=[]){
 const warnings:string[]=[];
 for(const p of fixingPoints(unit,size,item,items))if(p.requiredScrewLength&&p.spec.length+.01<p.requiredScrewLength){const message='No matching stocked '+p.spec.diameter+' mm screw is long enough for this joint (needs at least '+p.requiredScrewLength+' mm); verify before manufacture.';if(!warnings.includes(message))warnings.push(message);}
 if(size.solid){
  if(panelFixingPoints(unit,size,item,items).some(p=>p.opposingClash))warnings.push('Opposing screws still intersect in a shared panel after the 2 mm recess. Review the joint before manufacture; screw positions have not been staggered.');
  for(const p of panelFixingPoints(unit,size,item,items))if(p.spec.depth&&p.spec.depth>size.thickness){const message=p.spec.label+' exceeds the panel thickness; verify the fixing before manufacture.';if(!warnings.includes(message))warnings.push(message);}
  return warnings;
 }
 const leg=fixingSpec(unit,'legs');
 if(size.legHeight&&leg&&leg.length>size.thickness)warnings.push('Check leg plate thickness and screw penetration: '+leg.length+' mm screw, '+size.thickness+' mm bottom panel.');
 const shelf=fixingSpec(unit,'shelves');
 if(shelf?.kind==='rafix'&&shelf.id==='rafix-19'&&size.thickness<19)warnings.push('Large Rafix is the nominal 19 mm board variant; verify the exact housing against your board.');
 if(shelf?.kind==='rafix'&&shelf.id==='rafix-16'&&size.thickness<16)warnings.push('Small Rafix is intended for nominal 16 mm board.');
 return warnings;
}

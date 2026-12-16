import type {ReferenceDesign,UnitDimensions} from './quickDrawings';

export type FixingZone='carcass'|'back'|'legs'|'shelves'|'panel';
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
export const panelFixingEdges=['left','right','bottom','top'] as const;
export type PanelFixingEdge=typeof panelFixingEdges[number];
export type PanelFixingRow={id:string;count:number;mode?:'edge'|'face-a'|'face-b';inset?:number;offset?:number};
export type FixingSettings=Partial<Record<FixingZone,string>> & Partial<Record<FixingCountField,number>> & {
 panelRows?:Partial<Record<PanelFixingEdge,PanelFixingRow>>;
 edgeCount?:number;
 legCount?:number;
 shelfCounts?:Record<string,{left?:number;right?:number}>;
};
export type FixingPoint={zone:FixingZone;spec:FixingSpec;position:[number,number,number];direction:[number,number,number];thickness:number;edgeOffset?:number;normal?:[number,number,number]};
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
export const panelFixingCatalog=fixingCatalog.filter(f=>f.zones.includes('carcass')||f.zones.includes('shelves'));
export function panelFixingRow(unit:ReferenceDesign,edge:PanelFixingEdge):PanelFixingRow{
 return {id:'none',count:2,mode:'edge',inset:37,offset:20,...unit.fixings?.panelRows?.[edge]};
}
export const fixingZones: {id:FixingZone;label:string}[]=[{id:'carcass',label:'Carcass — top and bottom'},{id:'back',label:'Inset back'},{id:'legs',label:'Leg mounting'},{id:'shelves',label:'Shelves'}];
export const defaultFixings:Record<FixingZone,string>={carcass:'screw-60',back:'screw-60',legs:'screw-20',shelves:'minifix-15',panel:'none'};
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
export function legCentres(unit:ReferenceDesign,size:UnitDimensions):[number,number][]{
 if(!size.legHeight||size.solid)return [];
 const {width:w,depth:d,thickness:t}=size;
 const inset=Math.min(65,w/4,d/4);
 const plinthThickness=Math.max(1,Math.min(d,Number(unit.trim?.plinthThickness??t)));
 const plinthZ=Math.max(0,Math.min(d-plinthThickness-60,Number(unit.trim?.setback??50)));
 const front=unit.trim?.plinth?Math.max(inset,plinthZ+plinthThickness+30):inset;
 const rows=Array.from(new Set([front,Math.max(front,d-inset)]));
 return [inset,w-inset].flatMap(x=>rows.map((z):[number,number]=>[x,z]));
}
// Standalone panel coordinates are based on the drawing's visible face, not a CNC datum.
export function panelFixingPoints(unit:ReferenceDesign,size:UnitDimensions):FixingPoint[]{
 if(!size.solid||unit.panelShape?.type==='bend')return [];
 const floor=unit.type==='worktop',w=size.width,h=floor?size.depth:size.height,t=size.thickness;
 const normal:FixingPoint['direction']=floor?[0,1,0]:[0,0,-1];
 const point=(x:number,y:number,z:number):FixingPoint['position']=>floor?[x,t-z,y]:[x,y,z];
 const vector=(x:number,y:number,z:number):FixingPoint['direction']=>floor?[x,-z,y]:[x,y,z];
 const points:FixingPoint[]=[];
 for(const edge of panelFixingEdges){
  const row=panelFixingRow(unit,edge),spec=panelFixingCatalog.find(f=>f.id===row.id);
  if(!spec)continue;
  const count=edgeCount(row.count,2);if(!count)continue;
  const vertical=edge==='left'||edge==='right',length=vertical?h:w,across=vertical?w:h;
  const corners=unit.panelShape?.type==='round'?(unit.panelShape.corners?.length?unit.panelShape.corners:[unit.panelShape.corner]):[];
  const round=unit.panelShape?.type==='round'?unit.panelShape.radius:0;
  const a=edge==='left'||edge==='bottom'?'bottom-left':edge==='right'?'bottom-right':'top-left';
  const b=edge==='left'?'top-left':edge==='bottom'?'bottom-right':'top-right';
  const margin=Number.isFinite(row.inset)?Math.max(0,row.inset!):37;
  const half=Math.max(2,spec.diameter/2);
  const start=Math.max(margin,half,(corners.includes(a)?round:0)+half);
  const end=length-Math.max(margin,half,(corners.includes(b)?round:0)+half);
  if(start>end||(count>1&&(end-start)/(count-1)<spec.diameter))continue;
  const faceMode=(row.mode==='face-a'||row.mode==='face-b')&&['screw','dowel','bolt'].includes(spec.kind)?row.mode:'edge';
  const offset=Number.isFinite(row.offset)?Math.max(half,row.offset!):Math.max(half,20);
  if(faceMode!=='edge'&&offset>across-half)continue;
  for(let i=0;i<count;i++){
   const along=count===1?(start+end)/2:start+(end-start)*i/(count-1);
   const from=edge==='left'||edge==='bottom'?0:across;
   const inward=edge==='left'||edge==='bottom'?1:-1;
   let x=vertical?from:along,y=vertical?along:from,z=t/2;
   let direction=vertical?vector(inward,0,0):vector(0,inward,0);
   if(faceMode!=='edge'){
    if(vertical)x+=inward*offset;else y+=inward*offset;
    z=faceMode==='face-a'?0:t;
    direction=vector(0,0,faceMode==='face-a'?1:-1);
   }
   points.push({zone:'panel',spec,position:point(x,y,z),direction,thickness:t,normal,edgeOffset:0});
  }
 }
 return points;
}
export function fixingPoints(unit:ReferenceDesign,size:UnitDimensions):FixingPoint[]{
 if(size.solid)return panelFixingPoints(unit,size);
 const {width:w,height:h,depth:d,thickness:t,backThickness:bt,shelfDepth:sd,legHeight:l}=size;
 const points:FixingPoint[]=[];
 const legs=Math.max(1,Math.min(4,Math.round(Number(unit.fixings?.legCount)||4)));
 function add(zone:FixingZone,x:number,y:number,z:number,dir:FixingPoint['direction'],edgeOffset?:number){
  const spec=fixingSpec(unit,zone);if(!spec)return;
  points.push({zone,spec,position:[x,y+l,z],direction:dir,thickness:t,edgeOffset});
 }
 // Positions use cabinet-local millimetres. Each end is a single fixing assembly.
 const horizontal=(zone:FixingZone,y:number,z:number,left=true,right=true)=>{
  if(left)add(zone,0,y,z,[1,0,0],t);
  if(right)add(zone,w,y,z,[-1,0,0],t);
 };
 const insetFor=(zone:FixingZone)=>Math.max(37,(fixingSpec(unit,zone)?.kind==='lamello'?(fixingSpec(unit,zone)?.diameter??0)/2+5:0));
 for(const z of evenly(d,fixingCount(unit,'bottomCount'),insetFor('carcass')))horizontal('carcass',t/2,z);
 for(const z of evenly(d,fixingCount(unit,'topCount'),insetFor('carcass')))horizontal('carcass',h-t/2,z,size.leftHeight>=h-t/2,size.rightHeight>=h-t/2);
 // Four perimeter seams secure the inset back. Never assume a hanging system.
 for(const y of evenly(Math.max(0,h-2*t),fixingCount(unit,'backUprightCount'),37))horizontal('back',t+y,d-bt/2);
 for(const x of evenly(Math.max(0,w-2*t),fixingCount(unit,'backHorizontalCount'),37)){add('back',t+x,0,d-bt/2,[0,1,0]);add('back',t+x,h,d-bt/2,[0,-1,0]);}
 if(l>0){
  const delta=Math.min(10,w/16,d/16);
  const corners=([[-1,-1],[1,1],[-1,1],[1,-1]] as const).slice(0,legs);
  for(const [x,z] of legCentres(unit,size))for(const [dx,dz] of corners)add('legs',x+dx*delta,0,z+dz*delta,[0,1,0]);
 }
 function addShelf(key:string,y:number,left=true,right=true){
  const counts=shelfFixingCounts(unit,key);
  if(left)for(const z of evenly(sd,counts.left,insetFor('shelves')))horizontal('shelves',y,5+z,true,false);
  if(right)for(const z of evenly(sd,counts.right,insetFor('shelves')))horizontal('shelves',y,5+z,false,true);
 }
 size.shelfLevels.forEach((s,index)=>addShelf('shelf-'+index,h-s-t/2));
 if(unit.custom)for(const p of unit.pieces??[])if(p.type==='shelf'&&p.x>=t-.01&&p.x+p.width<=w-t+.01){
  addShelf(p.id,h-p.y-p.height/2,p.x<=t+.01,p.x+p.width>=w-t-.01);
 }
 return points;
}
export function fixingSchedule(unit:ReferenceDesign,size:UnitDimensions){
 const rows=new Map<string,{zone:FixingZone;label:string;id:string;quantity:number}>();
 for(const point of fixingPoints(unit,size)){
  const key=point.zone+':'+point.spec.id,prev=rows.get(key);
  if(prev)prev.quantity++;
  else rows.set(key,{zone:point.zone,label:point.spec.label,id:point.spec.id,quantity:1});
 }
 return Array.from(rows.values());
}
export function fixingWarnings(unit:ReferenceDesign,size:UnitDimensions){
 const warnings:string[]=[];
 if(size.solid){
  const expected=panelFixingEdges.reduce((total,edge)=>{const row=panelFixingRow(unit,edge);return total+(panelFixingCatalog.some(f=>f.id===row.id)?edgeCount(row.count,2):0);},0);
  if(unit.panelShape?.type==='bend')warnings.push('Fixing placement on bent panels is not supported yet.');
  else if(panelFixingPoints(unit,size).length!==expected)warnings.push('Some fixing rows do not fit. Reduce quantity or inset, or choose a smaller fitting.');
  return warnings;
 }
 const leg=fixingSpec(unit,'legs');
 if(size.legHeight&&leg&&leg.length>size.thickness)warnings.push('Check leg plate thickness and screw penetration: '+leg.length+' mm screw, '+size.thickness+' mm bottom panel.');
 const shelf=fixingSpec(unit,'shelves');
 if(shelf?.kind==='rafix'&&shelf.id==='rafix-19'&&size.thickness<19)warnings.push('Large Rafix is the nominal 19 mm board variant; verify the exact housing against your board.');
 if(shelf?.kind==='rafix'&&shelf.id==='rafix-16'&&size.thickness<16)warnings.push('Small Rafix is intended for nominal 16 mm board.');
 return warnings;
}

import {finishedFace,floorPlan,placeUnit,type ReferenceDesign,type DrawingPoint} from './quickDrawings';
import {machiningPanels} from './quickDrawMachining';
type Plan=NonNullable<ReturnType<typeof floorPlan>>;
export function assemblyLetter(index:number){
 let result='';for(let n=index+1;n>0;n=Math.floor((n-1)/26))result=String.fromCharCode(65+(n-1)%26)+result;return result;
}
export function assemblyMembers(units:ReferenceDesign[],index:number){
 const id=units[index]?.assemblyGroup?.id;
 return id?units.flatMap((unit,i)=>unit.assemblyGroup?.id===id?[i]:[]):units[index]?[index]:[];
}
export function assignAssembly(design:ReferenceDesign,indices:number[],group?:{id:string;name:string}){
 const selected=new Set(indices);
 const units=[design,...(design.adjacentUnits??[])].map((unit,i)=>selected.has(i)?{...unit,assemblyGroup:group}:unit);
 return {...units[0],adjacentUnits:units.slice(1)};
}
export function assemblyPieces(plan:Plan){
 const assemblies=new Map<string,Plan['items']>();
 for(const item of plan.items){const key=item.unit.assemblyGroup?.id?'group:'+item.unit.assemblyGroup.id:'unit:'+item.index;const members=assemblies.get(key)??[];members.push(item);assemblies.set(key,members);}
 return Array.from(assemblies.values()).flatMap((members,assemblyIndex)=>{
  let n=0;const letter=assemblyLetter(assemblyIndex);
  return members.flatMap(item=>machiningPanels(item.unit,item.size,plan.fillers.filter(f=>f.owner===item.index)).map(panel=>({item,panel,assemblyRef:letter+(++n),assemblyName:item.unit.assemblyGroup?.name})));
 });
}

const rotate=(x:number,y:number,turn:number):[number,number]=>turn===1?[-y,x]:turn===2?[-x,-y]:turn===3?[y,-x]:[x,y];
// Rigid movement of a named assembly, keeping the relative positions of all its boards.
export function moveAssembly(design:ReferenceDesign,plan:Plan,index:number,delta:DrawingPoint,angle?:number,snapping=true){
 const members=assemblyMembers(plan.items.map(item=>item.unit),index),item=plan.items[index];
 if(!item||members.some(i=>plan.items[i].unit.locked))return design;
 if(members.length<=1)return placeUnit(design,plan,index,delta,angle,snapping);
 const selected=new Set(members),points=members.flatMap(i=>plan.items[i].corners);
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,turn=((angle??item.angle)-item.angle+4)%4;
 let dx=delta.x,dy=delta.y;
 if(snapping&&!turn){
  const targets=plan.items.filter(o=>!selected.has(o.index)).flatMap(o=>o.corners);
  const snap=(edges:number[],values:number[])=>{let distance=75,shift=0;for(const e of edges)for(const v of values){const d=v-e;if(Math.abs(d)<distance){distance=Math.abs(d);shift=d;}}return shift;};
  dx+=snap([minX+dx,maxX+dx],targets.map(p=>p[0]));dy+=snap([minY+dy,maxY+dy],targets.map(p=>p[1]));
 }
 const units=plan.items.map(part=>{
  if(!selected.has(part.index))return {...part.unit,placement:{x:part.origin[0],y:part.origin[1],angle:part.angle}};
  const [x,y]=rotate(part.origin[0]-cx,part.origin[1]-cy,turn);
  return {...part.unit,placement:{x:cx+x+dx,y:cy+y+dy,angle:(part.angle+turn)%4}};
 });
 return {...units[0],adjacentUnits:units.slice(1)};
}
export function elevateAssembly(design:ReferenceDesign,plan:Plan,index:number,elevation:number){
 const members=assemblyMembers(plan.items.map(item=>item.unit),index),item=plan.items[index];
 if(!item||!Number.isFinite(elevation)||members.some(i=>plan.items[i].unit.locked))return design;
 const min=Math.min(...members.map(i=>plan.items[i].size.elevation));
 const delta=Math.max(-min,elevation-item.size.elevation),selected=new Set(members);
 const units=[design,...(design.adjacentUnits??[])].map((unit,i)=>selected.has(i)?{...unit,elevation:String(Math.round((plan.items[i].size.elevation+delta)*20)/20)}:unit);
 return {...units[0],adjacentUnits:units.slice(1)};
}

// Snap one real contacting face, rather than independently attracting distant X/Z edges.
export type PlacementSnapMode='edge'|'centre'|'face'|'seam'|'off';
type Axis='x'|'y'|'z';
type Translation=Record<Axis,number>;
type Bounds=Record<Axis,[number,number]>;
const axes:Axis[]=['x','y','z'];
const snapDistance=75;
function rectangularBounds(item:Plan['items'][number]):Bounds|null{
 if(item.size.raked||item.unit.panelShape||item.unit.floorOutline?.length)return null;
 const x=item.corners.map(p=>p[0]),z=item.corners.map(p=>p[1]);
 return {x:[Math.min(...x),Math.max(...x)],y:[item.size.elevation,item.size.totalHeight],z:[Math.min(...z),Math.max(...z)]};
}
const overlap=(a:[number,number],b:[number,number])=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
export function snapAssemblyTranslation(plan:Plan,index:number,delta:Translation,mode:PlacementSnapMode,vertical=false,room?:ReferenceDesign['room'],hiddenIndices:number[]=[],seamOffset=0):Translation{
 const members=assemblyMembers(plan.items.map(p=>p.unit),index), moving=new Set(members),hidden=new Set(hiddenIndices);
 if(!members.length)return delta;
 const result={...delta};
 if(vertical)result.y=Math.max(result.y,-Math.min(...members.map(i=>plan.items[i].size.elevation)));
 if(mode==='off')return result;
 let best:{score:number;correction:Translation}|undefined;
 const consider=(score:number,correction:Translation)=>{if(!best||score<best.score)best={score,correction};};
 // Cover strip: snap against a shared face of adjoining rectangular solid boards.
 if(mode==='seam'){
  if(members.length!==1||!plan.items[index].size.solid)return result;
  const source=rectangularBounds(plan.items[index]);if(!source)return result;
  const a=Object.fromEntries(axes.map(k=>[k,source[k].map(v=>v+result[k])])) as Bounds;
  const neighbours=plan.items.filter(item=>!moving.has(item.index)&&!hidden.has(item.index)&&item.size.solid).map(item=>rectangularBounds(item)).filter((b):b is Bounds=>b!==null);
  const mid=(b:[number,number])=>(b[0]+b[1])/2;
  for(let i=0;i<neighbours.length;i++)for(let j=i+1;j<neighbours.length;j++){
   const first=neighbours[i],second=neighbours[j];
   for(const across of axes)for(const normal of axes){
    if(across===normal)continue;
    const along=axes.find(k=>k!==across&&k!==normal)!;
    if(overlap(first[along],second[along])<=0||overlap(a[along],[Math.max(first[along][0],second[along][0]),Math.min(first[along][1],second[along][1])])<=0)continue;
    const [left,right]=mid(first[across])<mid(second[across])?[first,second]:[second,first];
    const gap=right[across][0]-left[across][1];
    if(Math.abs(gap)>.1)continue;
    const joint=(right[across][0]+left[across][1])/2;
    const half=(a[across][1]-a[across][0])/2;
    if(!Number.isFinite(seamOffset)||half<=Math.abs(seamOffset)+.05)continue;
    const shift=joint+seamOffset-mid(a[across]);
    if(Math.abs(shift)>((vertical?across!=='y':across==='y')?.051:snapDistance)||overlap([a[across][0]+shift,a[across][1]+shift],left[across])<=0||overlap([a[across][0]+shift,a[across][1]+shift],right[across])<=0)continue;
    for(const side of [0,1] as const){
     if(Math.abs(left[normal][side]-right[normal][side])>.1)continue;
     const face=(left[normal][side]+right[normal][side])/2;
     const contact=face-a[normal][side===0?1:0];
     if(Math.abs(contact)>((vertical?normal!=='y':normal==='y')?.051:snapDistance))continue;
     const correction:Translation={x:0,y:0,z:0};
     if(vertical?across==='y':across!=='y')correction[across]=shift;
     if(vertical?normal==='y':normal!=='y')correction[normal]=contact;
     if(result.y+correction.y<-plan.items[index].size.elevation)continue;
     consider(Math.abs(shift)+Math.abs(contact),correction);
    }
   }
  }
  if(best)for(const axis of axes)result[axis]+=best.correction[axis];
  return result;
 }
 for(const i of members){
  const source=rectangularBounds(plan.items[i]);if(!source)continue;
  const a=Object.fromEntries(axes.map(k=>[k,source[k].map(v=>v+result[k])])) as Bounds;
  for(const other of plan.items){
   if(moving.has(other.index)||hidden.has(other.index))continue;
   const b=rectangularBounds(other);if(!b)continue;
   for(const axis of axes){
    const tangent=axes.filter(k=>k!==axis);
    // Drag freely along a side face at a fixed height; Shift-drag changes height.
    const topSlide=!vertical&&axis==='y';
    for(const gap of [b[axis][0]-a[axis][1],b[axis][1]-a[axis][0]]){
     const sideSlide=vertical&&axis!=='y';
     if(Math.abs(gap)>((sideSlide||topSlide)?.051:snapDistance))continue;
     if(tangent.some(k=>overlap(a[k],b[k])<=0))continue;
     const correction:Translation={x:0,y:0,z:0};
     if(!sideSlide&&!topSlide)correction[axis]=gap;
     const aligns:Axis[]=vertical?(sideSlide?['y']:[]):tangent.filter(k=>k!=='y');
     for(const align of aligns){if(mode==='face')continue;
      const shifts=[b[align][0]-a[align][0],b[align][1]-a[align][1]];
      const item=plan.items[i];
      // On side-by-side cabinets, Edge snap must align the visible finished front,
      // not whichever carcass edge happens to be nearest (often the rear edge).
      const parallelCabinets=mode==='edge'&&!vertical&&!item.size.solid&&!other.size.solid&&item.angle===other.angle&&Number.isInteger(item.angle);
      const widthAxis:Axis=Math.abs(item.u[0])>.999?'x':'z';
      const depthAxis:Axis=widthAxis==='x'?'z':'x';
      const frontNormal=depthAxis==='x'?item.v[0]:item.v[1];
      if(parallelCabinets&&axis===widthAxis&&align===depthAxis){
       const visibleDelta=(finishedFace(other)-finishedFace(item))*frontNormal-result[align];
       if(Math.abs(visibleDelta)<=snapDistance&&overlap([a[align][0]+visibleDelta,a[align][1]+visibleDelta],b[align])>0)correction[align]=visibleDelta;
       // If the fronts are outside the snap radius, keep the intentional depth offset.
       continue;
      }
      const shift=mode==='centre'?(shifts[0]+shifts[1])/2:shifts.sort((l,r)=>Math.abs(l)-Math.abs(r))[0];
      if(mode==='centre'||Math.abs(shift)<=snapDistance)correction[align]=shift;
     }
     if(sideSlide&&(!correction.y||Math.abs(correction.y)>snapDistance))continue;
     if(topSlide&&(!correction.x&&!correction.z))continue;
     if(result.y+correction.y<-Math.min(...members.map(i=>plan.items[i].size.elevation)))continue;
     consider(Math.abs(gap)+(sideSlide?Math.abs(correction.y):topSlide?Math.hypot(correction.x,correction.z):0),correction);
    }
   }
  }
 }
 // Preserve the existing back-to-wall snap, without independent distant edge snapping.
 if(!vertical&&!best&&members.length===1){
  const item=plan.items[index];
  if(!item.size.solid){
   const [ux,uz]=item.u,[vx,vz]=item.v;
   const x=item.origin[0]+result.x,z=item.origin[1]+result.z;
   const start=x*ux+z*uz,back=x*vx+z*vz+item.size.depth;
   for(const wall of room?.walls??[]){
    if(wall.curveSweep)continue;
    const rad=wall.angle*Math.PI/180,wx=Math.cos(rad),wz=Math.sin(rad);
    if(Math.abs(wx*ux+wz*uz)<.999999)continue;
    const bottom=wall.elevation??0;
    if(item.size.elevation>=bottom+wall.height||item.size.totalHeight<=bottom)continue;
    const a=wall.x*ux+wall.z*uz,b=a+(wx*ux+wz*uz)*wall.length;
    if(Math.min(start+item.size.width,Math.max(a,b))<=Math.max(start,Math.min(a,b)))continue;
    const gap=wall.x*vx+wall.z*vz-wall.thickness/2-back;
    if(Math.abs(gap)<=snapDistance)consider(Math.abs(gap),{x:vx*gap,y:0,z:vz*gap});
   }
  }
 }
 if(best)for(const axis of axes)result[axis]+=best.correction[axis];
 return result;
}

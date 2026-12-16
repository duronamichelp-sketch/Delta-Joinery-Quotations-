import {floorPlan,placeUnit,type ReferenceDesign,type DrawingPoint} from './quickDrawings';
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

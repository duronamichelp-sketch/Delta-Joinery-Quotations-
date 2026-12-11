import {doorFronts,drawerFronts,doorHandleSide,type ReferenceDesign,type UnitDimensions} from './quickDrawings';

// Generic preview hardware, not manufacturer-specific drilling data.
export const hingeOptions=[
 {id:'concealed-110',label:'Concealed 110°',angle:110,cup:true},
 {id:'concealed-95',label:'Concealed 95°',angle:95,cup:true},
 {id:'wide-165',label:'Wide-angle 165°',angle:165,cup:true},
 {id:'butt-90',label:'Butt hinge 90°',angle:90,cup:false},
 {id:'none',label:'No hinge hardware',angle:110,cup:false},
] as const;
export type HingeKind=(typeof hingeOptions)[number]['id'];
export const runnerOptions=[
 {id:'side-full',label:'Side-mounted, full extension',fraction:1,under:false},
 {id:'under-full',label:'Undermount, full extension',fraction:1,under:true},
 {id:'side-partial',label:'Side-mounted, partial extension',fraction:.75,under:false},
 {id:'none',label:'No runner hardware',fraction:1,under:false},
] as const;
export type RunnerKind=(typeof runnerOptions)[number]['id'];
export type FrontSettings={
 hinges?:Record<string,{kind?:HingeKind;count?:number}>;
 runner?:RunnerKind;
 runnerLength?:number;
 positions?:Record<string,number>;
};
export function opening(unit:ReferenceDesign,key:string){
 const value=Number(unit.frontSettings?.positions?.[key]??0);
 return Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
}
export function hingeFor(unit:ReferenceDesign,size:UnitDimensions,index:number){
 const spec=unit.frontSettings?.hinges?.['door-'+index];
 const kind=hingeOptions.find(item=>item.id===spec?.kind)??hingeOptions[0];
 const height=doorFronts(size)[index]?.height??size.height;
 const count=kind.id==='none'?0:Math.max(1,Math.min(8,Math.round(Number(spec?.count)|| (height>1500?4:height>900?3:2))));
 return {...kind,count,side:doorHandleSide(unit,index)==='left'?'right' as const:'left' as const};
}
export function hingeLevels(height:number,count:number){
 const inset=Math.min(100,height/3);
 return count===1?[height/2]:Array.from({length:count},(_,i)=>inset+(height-2*inset)*i/(count-1));
}
export function runnerFor(unit:ReferenceDesign,size:UnitDimensions){
 const kind=runnerOptions.find(item=>item.id===unit.frontSettings?.runner)??runnerOptions[0];
 const internal=unit.drawerMode==='internal';
 const frontZ=internal?50:-size.thickness;
 const boxZ=frontZ+size.thickness;
 const available=Math.max(0,size.depth-size.backThickness-boxZ-10);
 const requested=Number(unit.frontSettings?.runnerLength);
 const length=Math.min(available,Number.isFinite(requested)&&requested>0?requested:available);
 return {...kind,frontZ,boxZ,length,travel:length*kind.fraction,available};
}
export function operableFronts(unit:ReferenceDesign,size:UnitDimensions){
 if(size.solid)return [];
 return [
  ...doorFronts(size).map((_,i)=>({key:'door-'+i,label:'Door '+(i+1),kind:'door' as const,limit:hingeFor(unit,size,i).angle})),
  ...drawerFronts(unit,size).map((p,i)=>({key:p.id,label:'Drawer '+(i+1),kind:'drawer' as const,limit:runnerFor(unit,size).travel})),
 ];
}
export function frontHardwareSchedule(unit:ReferenceDesign,size:UnitDimensions){
 if(size.solid)return [];
 const rows:{zone:string;label:string;quantity:number}[]=[];
 const hinges=new Map<string,number>();
 doorFronts(size).forEach((_,i)=>{const h=hingeFor(unit,size,i);if(h.count)hinges.set(h.label,(hinges.get(h.label)??0)+h.count);});
 hinges.forEach((quantity,label)=>rows.push({zone:'Door hinges',label,quantity}));
 const runner=runnerFor(unit,size),count=drawerFronts(unit,size).length;
 if(count&&runner.id!=='none'&&runner.length>0)rows.push({zone:'Drawer runners',label:runner.label+' ('+Math.round(runner.length)+' mm preview)',quantity:count});
 return rows;
}

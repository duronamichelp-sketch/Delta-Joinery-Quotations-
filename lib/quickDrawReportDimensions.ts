import {Vector3} from 'three';
import {shelfMm,shelfMeasurements,type DrawingMeasure,type ReferenceDesign} from './quickDrawings';
import type {ReportPlan} from './quickDrawReport';

export type ReportDimensionChoice={id:string;label:string;group:string};
export type ReportDimensionSpan={id:string;label:string;from:Vector3;to:Vector3};
export function reportObjectName(unit:ReferenceDesign,index:number){return unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(index+1));}
export function visibleReportIndices(scope:number[],hidden:number[]){const set=new Set(hidden);return scope.filter(index=>!set.has(index));}
export function reportDimensionChoices(plan:ReportPlan,indices:number[],saved:DrawingMeasure[],includeRoom=false):ReportDimensionChoice[]{
 const selected=new Set(indices);
 const rows:ReportDimensionChoice[]=['width','height','depth'].map(axis=>({id:'overall:'+axis,label:'Overall '+axis,group:'Visible assembly'}));
 for(const item of plan.items.filter(i=>selected.has(i.index))){
  const {size,index,unit}=item,group=reportObjectName(unit,index);
  const fields:[string,string,number][]=[['width','Width',size.width],['height','Height'+(size.legHeight?' incl. legs':''),size.totalHeight-size.elevation],['depth','Depth',size.depth]];
  for(const [key,label,value] of fields)rows.push({id:'unit:'+index+':'+key,group,label:label+' · '+shelfMm(value)+' mm'});
  if(!size.solid&&!unit.custom){
   const shelves=shelfMeasurements(unit);
   for(const [i,shelf] of Array.from(shelves.entries())){
    rows.push({id:'unit:'+index+':shelf:'+i+':centre',group,label:'Shelf '+(i+1)+' centre from base · '+shelfMm(shelf.centre)+' mm'});
    if(shelf.clearGap>0)rows.push({id:'unit:'+index+':shelf:'+i+':gap',group,label:'Clear gap below shelf '+(i+1)+' · '+shelfMm(shelf.clearGap)+' mm'});
   }
   const topGap=size.height-size.thickness-(shelves.length?shelves[shelves.length-1].centre+size.thickness/2:size.thickness);
   if(topGap>0)rows.push({id:'unit:'+index+':top-gap',group,label:'Top clear opening · '+shelfMm(topGap)+' mm'});
  }
 }
 const name=(unit:number,part:string)=>unit<0?'Room / '+part:plan.items[unit]?reportObjectName(plan.items[unit].unit,unit)+' / '+part:'Component '+(unit+1);
 for(const m of saved){
  const valid=(n:number)=>n<0?includeRoom:selected.has(n);
  if(valid(m.from.unit)&&valid(m.to.unit))rows.push({id:'saved:'+m.id,group:'Measurements added in Quick Drawing',label:name(m.from.unit,m.from.part)+' to '+name(m.to.unit,m.to.part)});
 }
 return rows;
}
export function automaticReportSpans(plan:ReportPlan,indices:number[],ids:string[]):ReportDimensionSpan[]{
 const selected=new Set(indices),chosen=new Set(ids),items=plan.items.filter(i=>selected.has(i.index));
 if(!items.length)return [];
 const spans:ReportDimensionSpan[]=[];
 const add=(id:string,label:string,from:Vector3,to:Vector3,value=from.distanceTo(to))=>{
  if(chosen.has(id)&&Number.isFinite(value)&&value>0)spans.push({id,label:label+' '+shelfMm(value)+' mm',from,to});
 };
 const corners=[...items.flatMap(i=>i.corners),...plan.fillers.filter(f=>selected.has(f.owner)).flatMap(f=>f.corners)];
 const x0=Math.min(...corners.map(p=>p[0])),x1=Math.max(...corners.map(p=>p[0])),z0=Math.min(...corners.map(p=>p[1])),z1=Math.max(...corners.map(p=>p[1]));
 const y0=Math.min(...items.map(i=>i.size.elevation)),y1=Math.max(...items.map(i=>i.size.totalHeight));
 add('overall:width','Overall W',new Vector3(x0,y1,z0),new Vector3(x1,y1,z0));
 add('overall:height','Overall H',new Vector3(x0,y0,z0),new Vector3(x0,y1,z0));
 add('overall:depth','Overall D',new Vector3(x1,y1,z0),new Vector3(x1,y1,z1));
 for(const item of items){
  const {size:s,index,origin,u,v}=item,point=(x:number,y:number,z:number)=>new Vector3(origin[0]+x*u[0]+z*v[0],y,origin[1]+x*u[1]+z*v[1]);
  const name=reportObjectName(item.unit,index);const prefix=name.length>24?name.slice(0,21)+'…':name;
  const top=s.totalHeight,base=s.elevation;
  add('unit:'+index+':width',prefix+' W',point(0,top,0),point(s.width,top,0),s.width);
  add('unit:'+index+':height',prefix+' H',point(0,base,0),point(0,top,0),top-base);
  add('unit:'+index+':depth',prefix+' D',point(s.width,top,0),point(s.width,top,s.depth),s.depth);
  if(!s.solid&&!item.unit.custom){
   const shelves=shelfMeasurements(item.unit),carcassBase=base+s.legHeight,x=s.width*.5;
   for(const [i,shelf] of Array.from(shelves.entries())){
    const y=carcassBase+shelf.centre,front=s.depth-s.backThickness-s.shelfDepth;
    add('unit:'+index+':shelf:'+i+':centre',prefix+' shelf '+(i+1)+' centre',point(x,carcassBase,front),point(x,y,front),shelf.centre);
    const lower=i?carcassBase+shelves[i-1].centre+s.thickness/2:carcassBase+s.thickness;
    add('unit:'+index+':shelf:'+i+':gap',prefix+' shelf '+(i+1)+' gap',point(x,lower,front),point(x,y-s.thickness/2,front),shelf.clearGap);
   }
   const lower=shelves.length?carcassBase+shelves[shelves.length-1].centre+s.thickness/2:carcassBase+s.thickness;
   add('unit:'+index+':top-gap',prefix+' top opening',point(x,lower,s.depth-s.backThickness-s.shelfDepth),point(x,carcassBase+s.height-s.thickness,s.depth-s.backThickness-s.shelfDepth),carcassBase+s.height-s.thickness-lower);
  }
 }
 return spans;
}

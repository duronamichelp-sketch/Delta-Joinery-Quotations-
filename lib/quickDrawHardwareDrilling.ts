import {movingParts,doorMotion,hingeTypes,hingeCupOffset} from './quickDrawMotion';
import {fixingPoints,fixingSpec} from './quickDrawFixings';
import {machiningPanels,validateFeature,type MachiningPanel,type MachiningOperation,type PanelMachiningMap} from './quickDrawMachining';
import type {ReferenceDesign,UnitDimensions} from './quickDrawings';

export type DrillRow={x:number;y:number;diameter:number;depth:number};
export type HardwareProfile={kind:'hinge'|'shelf';hardwareId:string;partNumber:string;rows:DrillRow[]};
type Filler={height:number;width:number;thickness:number};
export function hardwareChoices(unit:ReferenceDesign,size:UnitDimensions){
 const doors=movingParts(unit,size).filter(p=>p.kind==='door');
 const ids=Array.from(new Set(doors.map(p=>doorMotion(unit,p).hinge))).filter(id=>id!=='none');
 const hinge=ids.map(id=>({id,label:hingeTypes.find(h=>h.id===id)?.label??id,count:doors.filter(p=>doorMotion(unit,p).hinge===id).length}));
 const shelf=fixingSpec(unit,'shelves'),shelfPoints=fixingPoints(unit,size).filter(p=>p.zone==='shelves');
 return {hinges:hinge,shelf:shelf&&shelfPoints.length?{id:shelf.id,label:shelf.label,kind:shelf.kind,count:shelfPoints.length}:null};
}
export function parseDrillRows(text:string):DrillRow[]{
 const lines=text.trim().split(/\r?\n/).filter(s=>s.trim());
 if(!lines.length||lines.length>16)throw Error('Enter between one and 16 hole rows from the actual hardware template.');
 return lines.map((line,i)=>{
  const fields=line.trim().split(/[ ,;\t]+/);
  const [x,y,diameter,depth]=fields.map(Number);
  if(fields.length!==4||!fields.every(s=>s!==''&&Number.isFinite(Number(s)))||diameter<=0||depth<=0)throw Error('Row '+(i+1)+': enter four numbers — X offset, Y offset, diameter, depth.');
  return {x,y,diameter,depth};
 });
}
const precise=(n:number)=>Math.round(n*1e6)/1e6;
const equal=(a:MachiningOperation,b:MachiningOperation)=>a.kind==='circle'&&b.kind==='circle'&&a.face===b.face&&a.through===b.through&&Math.abs(a.x-b.x)<1e-5&&Math.abs(a.y-b.y)<1e-5&&Math.abs(a.diameter-b.diameter)<1e-5&&Math.abs(a.depth-b.depth)<1e-5;
function overlaps(a:MachiningOperation,b:MachiningOperation,t:number){
 if(a.kind==='mark'||b.kind==='mark')return false;
 if(a.face!==b.face&&!a.through&&!b.through&&a.depth+b.depth<t-1e-7)return false;
 const ar=a.kind==='circle'?a.diameter/2:a.width/2,at=a.kind==='circle'?a.diameter/2:a.height/2;
 const br=b.kind==='circle'?b.diameter/2:b.width/2,bt=b.kind==='circle'?b.diameter/2:b.height/2;
 if(a.kind==='circle'&&b.kind==='circle')return Math.hypot(a.x-b.x,a.y-b.y)<ar+br-1e-6;
 return Math.abs(a.x-b.x)<ar+br-1e-6&&Math.abs(a.y-b.y)<at+bt-1e-6;
}
/** Generate explicit saved circular blind holes from an operator-entered pattern.
 * No assumed cup, screw, bracket or pin dimensions. Datum stays the Dissect datum.
 * Hardware-only markers do not become machining data until the pattern is applied.
 */
export function generateHardwareDrilling(unit:ReferenceDesign,size:UnitDimensions,fillers:Filler[],profile:HardwareProfile){
 if(!profile.partNumber.trim())throw Error('Enter the actual manufacturer / part number.');
 if(!profile.rows.length||profile.rows.length>16||profile.rows.some(r=>![r.x,r.y,r.diameter,r.depth].every(Number.isFinite)||r.diameter<=0||r.depth<=0))throw Error('Invalid drilling pattern.');
 const panels=machiningPanels(unit,size,fillers),generated=new Map<string,MachiningOperation[]>();
 const source=profile.kind+':'+profile.hardwareId;
 const add=(panel:MachiningPanel,id:string,face:'A'|'B',x:number,y:number,row:DrillRow,purpose:string)=>{
  const op:MachiningOperation={id:'hardware:'+source+':'+id,kind:'circle',face,purpose,x:precise(x),y:precise(y),diameter:row.diameter,width:0,height:0,depth:row.depth,through:false,edged:false,hardwareSource:source,hardwareSignature:panel.hardwareSignature,hardwarePartNumber:profile.partNumber.trim(),hardwarePattern:profile.rows.map(r=>({...r}))};
  const issue=validateFeature(panel,op);if(issue)throw Error(panel.label+' / '+purpose+': '+issue);
  generated.set(panel.key,[...(generated.get(panel.key)??[]),op]);
 };
 if(profile.kind==='hinge'){
  const doors=movingParts(unit,size).filter(p=>p.kind==='door'),doorPanels=panels.filter(p=>p.part.name==='Doors');
  if(doors.length!==doorPanels.length)throw Error('Door geometry does not match the panel list. Review custom doors before generating.');
  doors.forEach((door,i)=>{
   const motion=doorMotion(unit,door),panel=doorPanels[i];
   if(motion.hinge!==profile.hardwareId||!motion.count)return;
   if(Math.abs(door.width-panel.part.length)>1e-5||Math.abs(door.height-panel.part.width)>1e-5)throw Error(panel.label+': door dimensions do not match.');
   if(unit.trim?.doorStyle&&unit.trim.doorStyle!=='flat')throw Error(panel.label+': verify actual rail and recess thickness manually for this profiled door.');
   if(profile.rows.some(r=>r.x<0))throw Error('Hinge X is the distance from the hinged edge into the door; it cannot be negative.');
   motion.positions.forEach((y,j)=>profile.rows.forEach((row,k)=>add(panel,door.id+':'+j+':'+k,'B',door.hingeSide==='right'?panel.part.length-row.x:row.x,y+row.y,row,k===0?'Hinge '+(j+1)+' cup':'Hinge '+(j+1)+' fixing '+k)));
  });
 }else{
  const spec=fixingSpec(unit,'shelves');
  if(!spec||spec.id!==profile.hardwareId||!['pin','bracket'].includes(spec.kind))throw Error('Select the actual shelf support pin or bracket under Fixings first.');
  const points=fixingPoints(unit,size).filter(p=>p.zone==='shelves');
  points.forEach((p,i)=>{
   const panel=panels.find(g=>g.key===(p.direction[0]>0?'gable:1':'gable:2'));
   if(!panel)throw Error('Shelf fixing has no matching gable.');
   // Model anchor is mid-thickness of the shelf, at its existing fixing location.
   const x=p.position[1]-size.legHeight,y=p.position[2];
   profile.rows.forEach((row,j)=>add(panel,'shelf:'+i+':'+j,'A',x+row.x,y+row.y,row,'Shelf '+(spec.kind==='bracket'?'bracket':'support')+' fixing'));
  });
 }
 if(!generated.size)throw Error('No matching hardware is installed in this unit.');
 const map:PanelMachiningMap={...unit.panelMachining};let count=0;
 for(const panel of panels){
  const next=generated.get(panel.key);if(!next)continue;
  const original=panel.record?.operations??[];
  // Keep manually authored holes. A replacement must never approve stale manual data.
  if(panel.record?.signature!==panel.signature&&original.some(o=>o.hardwareSource!==source))throw Error(panel.label+': review existing manual/stale operations in Dissect before regenerating.');
  const merged=original.filter(o=>o.hardwareSource!==source);
  for(const op of next){
   if(merged.some(o=>equal(o,op)))continue;
   if(merged.some(o=>overlaps(o,op,panel.part.thickness))||panel.legacyHoles.some(h=>Math.hypot(h.x-op.x,h.y-op.y)<(h.diameter+op.diameter)/2))throw Error(panel.label+': generated '+op.purpose+' overlaps an existing hole or pocket. Check the exact pattern.');
   merged.push(op);count++;
  }
  map[panel.key]={signature:panel.signature,label:panel.label,operations:merged};
 }
 return {map,count,panelKeys:Array.from(generated.keys())};
}

// These visual reference positions are NOT machining operations. In particular,
// a generic hinge model or bracket does not specify a real pilot-hole pattern.
// Keep the display data separate from panelMachining and the CNC exporters.
export type HardwarePosition={id:string;face:'A'|'B';x:number;y:number;diameter?:number;label:string};
export function hardwareReferencePositions(unit:ReferenceDesign,size:UnitDimensions,panels:MachiningPanel[]):Record<string,HardwarePosition[]>{
 const result:Record<string,HardwarePosition[]>={};
 const add=(panel:MachiningPanel|undefined,source:string,position:HardwarePosition)=>{
  if(!panel||panel.operations.some(op=>op.hardwareSource===source&&op.hardwareSignature===panel.hardwareSignature))return;
  if(![position.x,position.y].every(Number.isFinite)||position.x<0||position.x>panel.part.length||position.y<0||position.y>panel.part.width)return;
  (result[panel.key]??=[]).push(position);
 };
 const doors=movingParts(unit,size).filter(p=>p.kind==='door'),doorPanels=panels.filter(p=>p.part.name==='Doors');
 if(doors.length===doorPanels.length)doors.forEach((door,i)=>{
  const panel=doorPanels[i],motion=doorMotion(unit,door);
  if(Math.abs(door.width-panel.part.length)>1e-5||Math.abs(door.height-panel.part.width)>1e-5)return;
  const offset=hingeCupOffset(door),x=door.hingeSide==='right'?door.width-offset:offset;
  motion.positions.forEach((y,j)=>add(panel,'hinge:'+motion.hinge,{id:'ref-hinge-'+door.id+'-'+j,face:'B',x,y,diameter:2*Math.min(17.5,door.width*.18),label:'Hinge '+(j+1)+' — model position; confirm actual drill pattern'}));
 });
 fixingPoints(unit,size).filter(p=>p.zone==='shelves').forEach((p,i)=>{
  const panel=panels.find(g=>g.key===(p.direction[0]>0?'gable:1':'gable:2'));
  add(panel,'shelf:'+p.spec.id,{id:'ref-shelf-'+i,face:'A',x:p.position[1]-size.legHeight,y:p.position[2],diameter:p.spec.kind==='pin'?p.spec.diameter:undefined,label:p.spec.label+' — model position; confirm actual drill pattern'});
 });
 return result;
}

import type {jsPDF} from 'jspdf';
import {fixingPoints,fixingZones,legCentres,type FixingPoint} from './quickDrawFixings';
import {doorMotion,drawerMotion,drawerBoxGeometry,hingeCupOffset,hingeTypes,movingHardwareSchedule,movingParts} from './quickDrawMotion';
import {drawingCutParts,panelProfile,plinthGeometry,doorFrameParts,internalDrawerBank,pieceFits,shelfMm,type PlanUnit,type ReferenceDesign,type UnitDimensions} from './quickDrawings';
import {drawingFinish} from './quickDrawFinishes';
import {partEdges} from './cuttingList';
import {machiningPanels} from './quickDrawMachining';

type Heading=(title:string,subtitle:string)=>void;
type Point=[number,number];
type Vector=[number,number,number];
type Box={label:string;code:string;origin:Vector;size:Vector;offset:Vector;colour:string};
type Column={label:string;x:number;width:number};
type CutPart=ReturnType<typeof drawingCutParts>[number];
type Filler=NonNullable<Parameters<typeof drawingCutParts>[2]>[number];
const ink='#183f32',line='#476662',light='#e8f0ed';
const mm=shelfMm;

function table(doc:jsPDF,heading:Heading,title:string,subtitle:string,columns:Column[],rows:string[][],start?:number){
 const headings=(y:number)=>{
  doc.setFillColor('#dcebe3');doc.rect(14,y,269,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(ink);
  for(const column of columns)doc.text(column.label,column.x,y+5);
  return y+8;
 };
 if(start===undefined)heading(title,subtitle);
 let y=headings(start??47);
 rows.forEach((row,index)=>{
  doc.setFont('helvetica','normal');doc.setFontSize(8);
  const cells=row.map((value,i)=>doc.splitTextToSize(value,columns[i].width) as string[]);
  const height=Math.max(7,Math.max(...cells.map(cell=>cell.length))*3.5+3);
  if(y+height>192){heading(title+' (CONT.)',subtitle);y=headings(47);}
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(ink);
  if(index%2===0){doc.setFillColor('#f2f6f3');doc.rect(14,y,269,height,'F');}
  cells.forEach((cell,i)=>doc.text(cell,columns[i].x,y+4.5));
  y+=height;
 });
 return y;
}

function appendReportTable(doc:jsPDF,heading:Heading,title:string,subtitle:string,columns:Column[],rows:string[][],previousEnd:number){
 doc.setFont('helvetica','normal');doc.setFontSize(8);
 const needed=20+rows.reduce((sum,row)=>sum+Math.max(7,Math.max(...row.map((value,i)=>(doc.splitTextToSize(value,columns[i].width) as string[]).length))*3.5+3),0);
 if(previousEnd+needed<=192){
  doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(ink);doc.text(title,17,previousEnd+8);
  return table(doc,heading,title,subtitle,columns,rows,previousEnd+12);
 }
 return table(doc,heading,title,subtitle,columns,rows);
}

export function printMaterialTotals(doc:jsPDF,heading:Heading,items:PlanUnit[],fillers:Filler[][],scopeLabel?:string){
 const boards=new Map<string,{qty:number;area:number}>();
 const edging=new Map<string,number>();
 const totals=new Map<string,{quantity:number;unit:string}>();
 const count=(label:string,quantity:number,unit='pcs')=>{
  if(quantity)totals.set(label,{quantity:(totals.get(label)?.quantity??0)+quantity,unit});
 };
 for(const item of items){
  const {unit,size,index}=item;
  for(const part of drawingCutParts(unit,size,fillers[index])){
   const finish=finishName(unit,part);
   const name=[unit.material?.trim()||'Board',finish,mm(part.thickness)+' mm'].filter(Boolean).join(' / ');
   const current=boards.get(name)??{qty:0,area:0};
   boards.set(name,{qty:current.qty+part.quantity,area:current.area+part.quantity*part.length*part.width/1e6});
   for(const edge of partEdges){
    const band=part.edgingSizes?.[edge];
    if(!band)continue;
    const label=mm(band.thickness)+' x '+mm(band.width)+' mm edging';
    const length=edge==='top'||edge==='bottom'?part.length:part.width;
    edging.set(label,(edging.get(label)??0)+length*part.quantity/1000);
   }
  }
  countWorkshopHardware(item,items,count);
 }
 table(doc,heading,'MATERIAL TOTALS','Board blanks and edging for '+(scopeLabel??'the full drawing')+' | Net quantities before waste',[
  {label:'Material / finish / thickness',x:17,width:165},{label:'Quantity',x:190,width:36},{label:'Net area / length',x:235,width:47},
 ],[
  ...Array.from(boards,([name,row])=>[name,String(row.qty)+' panels',row.area.toFixed(3)+' m²']),
  ...Array.from(edging,([name,length])=>[name,'-',length.toFixed(3)+' m']),
 ]);
 table(doc,heading,'FIXINGS & HARDWARE TOTALS','One total per specification for '+(scopeLabel??'the job')+' | Connector housings with bolts count as one assembly',[
  {label:'Specification',x:17,width:197},{label:'Total',x:235,width:47},
 ],totals.size?Array.from(totals).sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([label,row])=>[
  label,(row.unit==='m'?row.quantity.toFixed(3):String(row.quantity))+' '+row.unit,
 ]):[['No hardware specified','-']]);
}


function countWorkshopHardware(item:PlanUnit,items:readonly PlanUnit[],count:(label:string,quantity:number,unit?:string)=>void){
 const {unit,size}=item;
  for(const {spec} of fixingPoints(unit,size,item,items)){
   count(spec.kind==='screw'?mm(spec.diameter)+' x '+mm(spec.length)+' mm '+(spec.family==='Confirmat screws'?'Confirmat screw':'wood screw'):spec.label,1);
  }
  for(const row of movingHardwareSchedule(unit,size)){
   count(row.label,row.quantity,row.label.endsWith('(pair)')?'pairs':row.label.endsWith('drawer system')?'sets':'pcs');
  }
  count(mm(size.legHeight)+' mm cabinet leg',legCentres(unit,size).length);
  const fronts=movingParts(unit,size);
  const handle=drawingFinish(unit.finishes?.handle)?.name;
  count(handle?'Handle / '+handle:'Handle',fronts.length);
  const groove=unit.trim;
  const gw=Number(groove?.grooveWidth??12),gd=Number(groove?.grooveDepth??6),go=Number(groove?.grooveOffset??35);
  if(!size.solid&&groove?.led&&gw>0&&gd>0&&gd<size.thickness&&go>=0&&go+gw<size.depth){
   count('LED strip / '+(groove.temperature??3000)+' K',(size.width-2*size.thickness)/1000,'m');
   count(mm(gw)+' x '+mm(gd)+' mm LED channel allowance',(size.width-2*size.thickness)/1000,'m');
  }
}

/** Compact print report: selected 3D images, grouped cutting/material schedule,
 * and hardware totals. Keep the full placement context for joint screw lengths. */
export function printWorkshopBreakdown(doc:jsPDF,heading:Heading,plan:import('./quickDrawReport').ReportPlan,indices:number[],scopeLabel:string){
 const selected=new Set(indices),items=plan.items.filter(item=>selected.has(item.index));
 const groups=new Map<string,PlanUnit[]>();
 for(const item of items){
  const key=item.unit.sectionName?.trim()?'named:'+item.unit.sectionName.trim():'unassigned';
  const group=groups.get(key)??[];group.push(item);groups.set(key,group);
 }
 const rows:string[][]=[],fixingRows:string[][]=[];
 const grand=new Map<string,{quantity:number;unit:string}>();
 const boards=new Map<string,{qty:number;area:number}>();
 const edging=new Map<string,number>();
 const qty=(n:number,u:string)=> (u==='m'?n.toFixed(3):String(n))+' '+u;
 for(const [key,group] of Array.from(groups)){
  const section=key==='unassigned'?'Ungrouped components':key.slice(6);
  const hardware=new Map<string,{quantity:number;unit:string}>();
  const components=new Map<string,{label:string;stock:string;dims:string;quantity:number;refs:Set<string>;edge:string}>();
  for(const item of group){
   const {unit,size,index}=item,ref='U'+(index+1)+(unit.componentName?.trim()?' '+unit.componentName.trim():'');
   for(const panel of machiningPanels(unit,size,plan.fillers.filter(f=>f.owner===index))){
    const part={...panel.part,quantity:1},label=unit.panelNames?.[panel.key]?.trim()?panel.label:part.name;
    const stock=[unit.material?.trim()||'Board',finishName(unit,part)].filter(Boolean).join(' / ');
    const dims=[part.length,part.width,part.thickness].map(mm).join(' x ');
    const bands=partEdges.flatMap(edge=>{const band=part.edgingSizes?.[edge];if(!band)return [];const label=mm(band.thickness)+' x '+mm(band.width)+' mm';edging.set(label,(edging.get(label)??0)+(edge==='top'||edge==='bottom'?part.length:part.width)*part.quantity/1000);return [edge.charAt(0).toUpperCase()+': '+label];});
    const edge=bands.join(', ')||'-',key=JSON.stringify([label,stock,dims,edge]);
    const entry=components.get(key)??{label,stock,dims,quantity:0,refs:new Set<string>(),edge};
    entry.quantity+=part.quantity;entry.refs.add(ref);components.set(key,entry);
    const board=stock+' / '+mm(part.thickness)+' mm',b=boards.get(board)??{qty:0,area:0};b.qty+=part.quantity;b.area+=part.length*part.width*part.quantity/1e6;boards.set(board,b);
   }
   countWorkshopHardware(item,plan.items,(label,quantity,unit='pcs')=>{
    if(!quantity)return;
    for(const map of [hardware,grand]){const k=JSON.stringify([label,unit]);map.set(k,{quantity:(map.get(k)?.quantity??0)+quantity,unit});}
   });
  }
  for(const row of Array.from(components.values()))rows.push([section,row.label,row.dims,row.stock,row.edge,String(row.quantity),row.refs.size===1?Array.from(row.refs)[0]:Array.from(row.refs).map(ref=>ref.split(' ')[0]).join(', ')]);
  for(const [key,row] of Array.from(hardware).sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})))fixingRows.push([section,JSON.parse(key)[0],qty(row.quantity,row.unit)]);
 }
 const materialEnd=table(doc,heading,'MATERIAL BREAKDOWN',scopeLabel+' | Named sections and individual cut parts | Length x width x thickness (mm)',[
  {label:'Section',x:17,width:38},{label:'Part',x:58,width:33},{label:'Dimensions (mm)',x:94,width:46},{label:'Material / finish',x:143,width:44},{label:'Edging',x:190,width:36},{label:'Qty',x:229,width:12},{label:'Components',x:244,width:37}
 ],rows.length?rows:[['-','No cut parts','-','-','-','0','-']]);
 const totalsEnd=appendReportTable(doc,heading,'MATERIAL TOTALS',scopeLabel+' | Net board and edging quantities before waste',[
  {label:'Stock / finish / thickness',x:17,width:165},{label:'Quantity',x:190,width:36},{label:'Net area / length',x:235,width:47},
 ],[...Array.from(boards,([name,row])=>[name,row.qty+' panels',row.area.toFixed(3)+' m²']),...Array.from(edging,([name,length])=>[name+' edging','-',length.toFixed(3)+' m'])],materialEnd);
 const end=appendReportTable(doc,heading,'FIXINGS & HARDWARE',scopeLabel+' | Quantities by assembly section',[
  {label:'Section',x:17,width:70},{label:'Specification',x:91,width:133},{label:'Quantity',x:235,width:47}
 ],fixingRows.length?fixingRows:[['-','No fixings specified','-']],totalsEnd);
 if(groups.size>1&&grand.size){
  const columns=[{label:'Specification',x:17,width:205},{label:'Total',x:235,width:47}];
  const totals=Array.from(grand).sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([key,row])=>[JSON.parse(key)[0],qty(row.quantity,row.unit)]);
  appendReportTable(doc,heading,'FIXINGS & HARDWARE TOTALS',scopeLabel+' | All selected sections combined',columns,totals,end);
 }
}

function finishName(unit:ReferenceDesign,part:CutPart){
 const front=['Doors','Drawer front','Plinth','Cornice'].includes(part.name)||part.name.startsWith('Door frame ');
 return drawingFinish(front?unit.finishes?.front??unit.finishes?.body:unit.finishes?.body)?.name??
  (front?unit.finishImages?.front?.name??unit.finishImages?.body?.name:unit.finishImages?.body?.name);
}

function polygon(doc:jsPDF,points:Point[],fill:string){
 if(points.length<3)return;
 doc.setFillColor(fill);doc.setDrawColor(line);doc.setLineWidth(.25);
 doc.lines(points.slice(1).map((p,i)=>[p[0]-points[i][0],p[1]-points[i][1]]),points[0][0],points[0][1],[1,1],'FD',true);
}

function assemblyBoxes(unit:ReferenceDesign,size:UnitDimensions){
 const {width:w,height:h,depth:d,thickness:t,backThickness:bt,shelfDepth:sd}=size;
 const gap=Math.min(180,Math.max(58,Math.max(w,h,d)*.13));
 const boxes:Box[]=[];
 const add=(code:string,label:string,origin:Vector,size:Vector,offset:Vector,colour=light)=>{
  if(Math.min(...size)>0)boxes.push({code,label,origin,size,offset,colour});
 };
 add('A','Left gable',[0,0,0],[t,size.leftHeight,d],[-gap,0,0]);
 add('B','Right gable',[w-t,0,0],[t,size.rightHeight,d],[gap,0,0]);
 add('C','Top panel',[t,h-t,0],[w-2*t,t,d],[0,gap*1.65,0]);
 add('D','Bottom panel',[t,0,0],[w-2*t,t,d],[0,-gap*1.65,0]);
 add('E','Inset back',[t,t,d-bt],[w-2*t,h-2*t,bt],[-w-d*.9-gap*1.35,0,gap*.6],'#d0e3e1');
 size.shelfLevels.forEach(y=>add('F','Fixed shelf',[t,h-y-t,d-bt-sd],[w-2*t,t,sd],[0,0,-gap*.55],'#f4e7c9'));
 if(unit.custom)for(const piece of unit.pieces??[]){
  if(!pieceFits(piece,size))continue;
  if(piece.type==='shelf')add('F','Fixed shelf',[piece.x,h-piece.y-piece.height,5],[piece.width,piece.height,sd],[0,0,-gap*.55],'#f4e7c9');
  if(piece.type==='divider')add('G','Divider',[piece.x,h-piece.y-piece.height,0],[piece.width,piece.height,d-bt],[0,0,-gap],'#d9e4ed');
 }
 const np=(value:number|undefined,fallback:number)=>value!==undefined&&Number.isFinite(value)?value:fallback;
 const plinth=plinthGeometry(unit,size);
 if(plinth?.draw)add('J',size.plinthRun?'Continuous plinth':'Plinth',[plinth.start,-plinth.height,plinth.setback],[plinth.length,plinth.height,plinth.thickness],[0,-gap*.75,-gap],'#e8ddd0');
 if(unit.trim?.cornice)add('K','Cornice',[0,Math.max(size.leftHeight,size.rightHeight,h),-t],[w,unit.trim.cornice,Math.max(1,np(unit.trim.corniceProjection,30))],[0,gap*1.9,-gap*.45],'#e8ddd0');
 for(const [x,z] of legCentres(unit,size))add('L','Cabinet leg',[x-18,-size.legHeight,z-18],[36,size.legHeight,36],[0,-gap*2,0],'#bcc9cf');
 const bank=internalDrawerBank(unit,size);
 if(bank?.valid)for(const f of bank.fillers)add('M',f.side==='left'?'Left drawer hinge filler':'Right drawer hinge filler',[f.x,h-f.y-f.height,f.z],[f.width,f.height,f.depth],[f.side==='left'?-gap*.4:gap*.4,0,-gap*.35],'#e8ddd0');
 for(const f of doorFrameParts(size))add('N',f.name,[f.x,f.y,f.z],[f.width,f.height,f.depth],[0,0,-gap*.9],'#dce5ef');
 const fronts=movingParts(unit,size);
 for(const part of fronts){
  const door=part.kind==='door';
  add(door?'H':'I',door?'Door':'Drawer front',[part.x,part.y,part.frontZ],[part.width,part.height,t],
   [w+d*.8+gap*1.4,0,-gap*.65],'#dce5ef');
 }
 return boxes;
}

function exploded(doc:jsPDF,heading:Heading,item:PlanUnit){
 const {unit,size,index}=item;
 const title=unit.componentName?.trim()||unit.type;
 const boxes=assemblyBoxes(unit,size);
 heading('U'+(index+1)+' | EXPLODED ASSEMBLY',title+' | Part positions shown separated for assembly');
 const iso=([x,y,z]:Vector):Point=>[(x+z*.75),-y+x*.34-z*.25];
 const vertices=(part:Box,offset:Vector):Point[]=>{
  const [x,y,z]=part.origin.map((value,i)=>value+offset[i]) as Vector;
  const [w,h,d]=part.size;
  return ([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]] as Vector[]).map(iso);
 };
 const all=boxes.flatMap(part=>vertices(part,part.offset));
 const xmin=Math.min(...all.map(p=>p[0])),xmax=Math.max(...all.map(p=>p[0]));
 const ymin=Math.min(...all.map(p=>p[1])),ymax=Math.max(...all.map(p=>p[1]));
 const scale=Math.min(182/(xmax-xmin),132/(ymax-ymin));
 const xy=([x,y]:Point):Point=>[14+(189-(xmax-xmin)*scale)/2+(x-xmin)*scale,49+(y-ymin)*scale];
 const centre=(points:Point[]):Point=>[points.reduce((s,p)=>s+p[0]/points.length,0),points.reduce((s,p)=>s+p[1]/points.length,0)];
 doc.setDrawColor('#91a6a6');doc.setLineDashPattern([1.2,1.3],0);
 for(const part of boxes){
  const a=xy(centre(vertices(part,[0,0,0]))),b=xy(centre(vertices(part,part.offset)));
  doc.line(...a,...b);
 }
 doc.setLineDashPattern([],0);
 const viewDepth=({origin:[x,y,z],offset:[dx,dy,dz]}:Box)=>.75*(x+dx)+.505*(y+dy)-(z+dz);
 for(const part of [...boxes].sort((a,b)=>viewDepth(a)-viewDepth(b))){
  const p=vertices(part,part.offset).map(xy);
  const faces=[[0,1,2,3],[3,2,6,7],[1,5,6,2]];
  for(const face of faces)polygon(doc,face.map(i=>p[i]),part.colour);
  const [x,y]=centre((part.size[1]<part.size[2]*.12?faces[1]:faces[0]).map(i=>p[i]));
  doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setFillColor('#1e4c40');
  doc.circle(x,y,2.4,'F');doc.setTextColor('#ffffff');doc.text(part.code,x,y+1,{align:'center'});
 }
 const key=new Map<string,{label:string;qty:number}>();
 for(const box of boxes){const row=key.get(box.code);key.set(box.code,{label:box.label,qty:(row?.qty??0)+1});}
 doc.setTextColor(ink);doc.setFontSize(10);doc.text('PARTS IN THIS UNIT',214,53);
 Array.from(key).sort(([a],[b])=>a.localeCompare(b)).forEach(([code,row],i)=>{
  const y=61+i*8;doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text(code+'   '+row.label,214,y);doc.text(String(row.qty),281,y,{align:'right'});
 });
 doc.setFontSize(8);doc.text('Dashed lines show assembly directions. Panel sizes are listed in the component schedule.',14,194);
 if(unit.trim?.led)doc.text('The top is drawn as one panel. See the LED groove page for routing dimensions.',14,199);
}

function dimension(doc:jsPDF,x1:number,y1:number,x2:number,y2:number,label:string,vertical=false){
 doc.setDrawColor(line);doc.setLineWidth(.18);doc.line(x1,y1,x2,y2);
 if(vertical){doc.line(x1-1.6,y1,x1+1.6,y1);doc.line(x2-1.6,y2,x2+1.6,y2);}
 else{doc.line(x1,y1-1.6,x1,y1+1.6);doc.line(x2,y2-1.6,x2,y2+1.6);}
 doc.setFontSize(8);doc.setTextColor(ink);
 doc.text(label,vertical?x1-2:(x1+x2)/2,vertical?(y1+y2)/2:y1-2,{align:vertical?'right':'center'});
}

function fixingReference(doc:jsPDF,heading:Heading,item:PlanUnit,points:FixingPoint[]){
 const {unit,size,index}=item;
 const {width:w,height:h,depth:d,thickness:t,legHeight,elevation}=size;
 const section='U'+(index+1)+' | SHELF & GABLE DIMENSIONS';
 heading(section,'Front and inside elevations | All dimensions in mm | Shelf heights from cabinet outside base');
 const scale=Math.min(63/Math.max(w,d),78/Math.max(h,size.leftHeight,size.rightHeight));
 const base=142;
 const views=[{x:32,w,h,label:'FRONT'}, {x:132,w:d,h:size.leftHeight,label:'LEFT INSIDE'}, {x:222,w:d,h:size.rightHeight,label:'RIGHT INSIDE'}];
 const shelves=[...size.shelfLevels].reverse().map(y=>({x:t,width:w-2*t,height:h-y-t,thickness:t}));
 if(unit.custom)for(const part of unit.pieces??[])if(part.type==='shelf'&&pieceFits(part,size)){
  shelves.push({x:part.x,width:part.width,height:h-part.y-part.height,thickness:part.height});
 }
 shelves.sort((a,b)=>a.height-b.height);
 for(const view of views){
  doc.setDrawColor(line);doc.setFillColor(light);doc.rect(view.x,base-view.h*scale,view.w*scale,view.h*scale,'FD');
  doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(ink);doc.text(view.label,view.x,55);
  dimension(doc,view.x,149,view.x+view.w*scale,149,mm(view.w));
  dimension(doc,view.x-4,base-view.h*scale,view.x-4,base,mm(view.h),true);
 }
 doc.setFillColor('#a9cbb8');
 for(const shelf of shelves)doc.rect(views[0].x+shelf.x*scale,base-(shelf.height+shelf.thickness)*scale,shelf.width*scale,shelf.thickness*scale,'F');
 for(const point of points){
  if(point.direction[0]===0)continue;
  const view=views[point.direction[0]>0?1:2];
  doc.setFillColor(point.zone==='shelves'?'#ad5000':'#386877');
  doc.circle(view.x+point.position[2]*scale,base-(point.position[1]-legHeight)*scale,.72,'F');
 }
 const columns=[{label:'Shelf',x:17,width:33},{label:'Top from base',x:58,width:46},{label:'Centre from base',x:111,width:50},{label:'Centre above floor',x:170,width:48},{label:'Clear gap below',x:230,width:47}];
 table(doc,heading,section,'Dimensions in mm | Shelves numbered from bottom to top',columns,shelves.length?shelves.map((s,i)=>[
  String(i+1),mm(s.height+s.thickness),mm(s.height+s.thickness/2),mm(elevation+legHeight+s.height+s.thickness/2),
  !unit.custom?mm(s.height-(shelves[i-1]?shelves[i-1].height+shelves[i-1].thickness:t)):'See elevation',
 ]):[['No shelves','','','','']],155);
}

function drillingReference(doc:jsPDF,heading:Heading,item:PlanUnit,points:FixingPoint[]){
 if(!points.length)return;
 const {index,size}=item;
 const rows=new Map<string,{label:string;side:string;coords:string[];base:string;floor:string}>();
 for(const p of points){
  const [x,y,z]=p.position;
  const axis=p.direction[0]!==0?'side':'face';
  const side=axis==='side'?(p.direction[0]>0?'Left gable':'Right gable'):(p.direction[1]>0?'Bottom face':'Top face');
  const label=(fixingZones.find(zone=>zone.id===p.zone)?.label??p.zone)+' / '+p.spec.label;
  const base=mm(y-size.legHeight),floor=mm(y+size.elevation);
  // Group a row of side holes at the same height. Face holes retain both plan coordinates.
  const key=JSON.stringify([label,side,base]);
  const row=rows.get(key)??{label,side,coords:[],base,floor};
  row.coords.push(axis==='side'?mm(z):'X '+mm(x)+' / Z '+mm(z));
  rows.set(key,row);
 }
 table(doc,heading,'U'+(index+1)+' | FIXING CENTRE LOCATIONS','Z from front, X from left. Heights in mm. Confirm drilling diameters and depths with the chosen hardware.',[
  {label:'Fixing / specification',x:17,width:76},{label:'Panel face',x:99,width:33},
  {label:'Y from base',x:136,width:27},{label:'Y above floor',x:166,width:30},{label:'Z or X / Z offsets',x:201,width:79},
 ],Array.from(rows.values()).sort((a,b)=>a.side.localeCompare(b.side)||Number(a.base)-Number(b.base)).map(row=>[
  row.label,row.side,row.base,row.floor,row.coords.join(', '),
 ]));
}

function hingeReference(doc:jsPDF,heading:Heading,item:PlanUnit){
 const {unit,size,index}=item;
 const parts=movingParts(unit,size);
 for(const part of parts.filter(p=>p.kind==='door')){
  const motion=doorMotion(unit,part);
  if(!motion.positions.length)continue;
  const title='U'+(index+1)+' | HINGES / '+part.label;
  const edge=part.hingeSide==='right'?'Right':'Left';
  const offset=hingeCupOffset(part);
  heading(title,edge+' hinge edge as viewed from the front | '+(hingeTypes.find(type=>type.id===motion.hinge)?.label??'Hinge'));
  const scale=Math.min(74/part.width,118/part.height),base=181,x=17,w=part.width*scale,h=part.height*scale;
  doc.setFillColor(light);doc.setDrawColor(line);doc.rect(x,base-h,w,h,'FD');
  const hingeX=x+(edge==='Right'?part.width-offset:offset)*scale;
  for(const y of motion.positions){doc.setFillColor('#ad5000');doc.circle(hingeX,base-y*scale,1.2,'F');}
  dimension(doc,x,188,x+w,188,mm(part.width));
  doc.setFontSize(9);doc.text('Door: '+mm(part.width)+' x '+mm(part.height)+' mm',107,51);
  doc.text('Cup centres: '+mm(offset)+' mm from the '+edge.toLowerCase()+' edge.',107,58);
  const columns=[{label:'Hinge',x:110,width:16},{label:'From door base',x:133,width:34},{label:'From door top',x:173,width:33},{label:'Cabinet height',x:212,width:31},{label:'Above floor',x:251,width:31}];
  doc.setFillColor('#dcebe3');doc.rect(107,67,176,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);
  columns.forEach(c=>doc.text(c.label,c.x,72));
  doc.setFont('helvetica','normal');
  motion.positions.forEach((y,i)=>{
   const values=[String(i+1),mm(y),mm(part.height-y),mm(part.y+y),mm(size.elevation+size.legHeight+part.y+y)];
   values.forEach((value,k)=>doc.text(value,columns[k].x,82+i*7));
  });
  doc.setFontSize(8);doc.text('Centres from the drawing. Use the manufacturer template for cup depth and screw holes.',107,151);
 }
 const drawers=parts.filter(p=>p.kind==='drawer');
 if(drawers.length){
  table(doc,heading,'U'+(index+1)+' | DRAWER REFERENCES','Drawer fronts and runner levels from the model | Confirm manufacturer drilling pattern',[
   {label:'Drawer',x:17,width:35},{label:'Front size W x H',x:59,width:53},{label:'Base above floor',x:116,width:47},
   {label:'Runner base above floor',x:167,width:52},{label:'Box depth / travel',x:225,width:56},
  ],drawers.map(part=>{
   const motion=drawerMotion(unit,part),base=size.elevation+size.legHeight+part.y;
   const box=drawerBoxGeometry(unit,size,part);
   const hasRunner=Boolean((motion.system||motion.runner!=='none')&&box.boxD&&box.boxH>0&&box.boxW>0);
   return [part.label,mm(part.width)+' x '+mm(part.height),mm(base),hasRunner?mm(base+(box.bank?Math.max(0,box.base-12):4+Math.min(20,box.boxH/2))):'-',mm(part.boxDepth??0)+' / '+mm(motion.maxTravel)];
  }));
 }
}

function solidDetails(doc:jsPDF,heading:Heading,item:PlanUnit){
 const {unit,size,index}=item;
 const w=size.width,h=unit.type==='worktop'?size.depth:size.height;
 const profile=panelProfile(unit,size);
 const developed=unit.panelShape?.type==='bend';
 heading('U'+(index+1)+' | PANEL DETAIL',(unit.componentName?.trim()||unit.type)+' | '+(developed?'Developed flat blank':'Face view')+' | All dimensions in mm');
 const scale=Math.min(215/w,110/h),x=40,y=170;
 const outline:Point[]=profile&&!developed?profile.points:[[0,0],[w,0],[w,h],[0,h]];
 polygon(doc,outline.map(([a,b])=>[x+a*scale,y+(unit.type==='worktop'?b-h:-b)*scale]),light);
 for(const hole of unit.panelHoles??[]){
  doc.setDrawColor('#ad5000');doc.circle(x+hole.x*scale,y+(unit.type==='worktop'?hole.y-h:-hole.y)*scale,hole.diameter*scale/2,'S');
 }
 dimension(doc,x,182,x+w*scale,182,mm(w));
 dimension(doc,x-5,y-h*scale,x-5,y,mm(h),true);
 doc.text('Thickness: '+mm(size.thickness)+' mm'+(developed?' | Bend radius: '+mm(unit.panelShape!.radius)+' mm':''),14,194);
}

export function printUnitDetails(doc:jsPDF,heading:Heading,items:PlanUnit[],skipFlatExploded=false){
 for(const item of items){
  if(item.size.solid){solidDetails(doc,heading,item);continue;}
  const points=fixingPoints(item.unit,item.size,item,items);
  if(!skipFlatExploded)exploded(doc,heading,item);
  fixingReference(doc,heading,item,points);
  drillingReference(doc,heading,item,points);
  hingeReference(doc,heading,item);
 }
}


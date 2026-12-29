import {assertBppValid,bppValidationReport} from './quickDrawBppValidation';
import {drawingCutParts,floorPlan,type ReferenceDesign,type PanelCorner} from './quickDrawings';
import {assertMachiningReady,machiningPanels,featureOutline,featureMark,featureLayer,featureDepth,featureLabel,featureSize,type MachiningOperation} from './quickDrawMachining';

type Point=[number,number];
type Geometry=({kind:'line';end:Point}|{kind:'arc';end:Point;centre:Point});
export type BppPart={id:string;filename:string;label:string;length:number;width:number;thickness:number;content:string;notes:string[]};
export type BppJob={parts:BppPart[];warnings:string[];manifest:string;name:string};

const safeName=(s:string)=>s.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^[.-]+|[.-]+$/g,'').slice(0,70)||'drawing';
const num=(n:number)=>{if(!Number.isFinite(n))throw new Error('Invalid BPP dimension.');return String(Math.round(n*1e6)/1e6);};
const same=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7;

// Clockwise closed outline in drawing-local millimetres. True quarter-circle
// arcs are retained instead of converting rounded corners into mesh facets.
export function bppOutline(w:number,h:number,r:number=0,corners:PanelCorner[]=[]){
 if(![w,h,r].every(Number.isFinite)||w<=0||h<=0||r<0||r>Math.min(w,h)/2)throw new Error('Invalid panel outline.');
 const rounded=(c:PanelCorner)=>r>0&&corners.includes(c);
 const bl=rounded('bottom-left'),tl=rounded('top-left'),tr=rounded('top-right'),br=rounded('bottom-right');
 const start:Point=[bl?r:0,0];
 let current=start;
 const segments:Geometry[]=[];
 function line(end:Point){if(!same(current,end)){segments.push({kind:'line',end});current=end;}}
 function arc(end:Point,centre:Point){segments.push({kind:'arc',end,centre});current=end;}
 if(bl)arc([0,r],[r,r]);
 line([0,tl?h-r:h]);
 if(tl)arc([r,h],[r,h-r]);
 line([tr?w-r:w,h]);
 if(tr)arc([w,h-r],[w-r,h-r]);
 line([w,br?r:0]);
 if(br)arc([w-r,0],[w-r,r]);
 line(start);
 return {start,segments};
}

function programForPart(length:number,width:number,thickness:number,_note:string,shape:ReturnType<typeof bppOutline>,transform:(p:Point)=>Point,holes:{x:number;y:number;diameter:number}[],groove?:{width:number;depth:number;offset:number;length:number},manual:MachiningOperation[]=[],sourceLength=length,sourceWidth=width){
 const program:string[]=[];let serial=124809135;
 const command=(name:string,args:(number|string)[]=[])=>{
  const indent=name==='GEO'?'':'  ';
  program.push(indent+'@ '+name+', "", "", '+(++serial)+', "", 0 :'+(args.length?' '+args.map(v=>typeof v==='number'?num(v):'"'+v+'"').join(', '):''));
 };
 // Match the operator-supplied BPP VER=150 rectangular geometry reference.
 // Geometry only: no machining commands, tools or feed rates.
 const geo=(id:string,layer:string)=>command('GEO',[id,0,'1',0,-1,0,0,32,32,50,0,45,1,0,0,0,1,0,0,layer,0]);
 const path=(id:string,layer:string,start:Point,segments:Geometry[],closed=false)=>{
  if(!segments.length)throw new Error('Empty BPP path.');
  if(closed&&!same(start,segments[segments.length-1].end))throw new Error('BPP contour is not closed.');
  geo(id,layer);command('START_POINT',[...transform(start),0]);
  for(const s of segments){
   if(s.kind==='line')command('LINE_EP',[...transform(s.end),0,0,0,0,0,0,0]);
   else command('ARC_EPCE',[...transform(s.end),...transform(s.centre),1,0,0,0,0,0,0]);
  }
  command('ENDPATH');
 };
 if(shape.segments.every(s=>s.kind==='line')&&shape.segments.length!==4)throw new Error('Rectangular BPP outline requires four edges.');
 path('P1001','GEO',shape.start,shape.segments,true);
 holes.forEach((hole,i)=>{
  geo('P'+(1002+i),'THROUGH_HOLE_D'+num(hole.diameter));
  command('CIRCLE_CR',[...transform([hole.x,hole.y]),hole.diameter/2,0,1,0,0,0,0,0]);
  command('ENDPATH');
 });
 if(groove){
  // The underside groove is marked in the same plan coordinates for the
  // operator to transfer to the correct machining face. Never guess a mirror.
  const a:Point=[0,groove.offset],b:Point=[groove.length,groove.offset],c:Point=[groove.length,groove.offset+groove.width],d:Point=[0,groove.offset+groove.width];
  path('P'+(1002+holes.length),'UNDERSIDE_REFERENCE_DEPTH_'+num(groove.depth),a,[b,c,d,a].map(end=>({kind:'line',end})));
 }
 let featureId=2000+holes.length;
 manual.forEach((op,i)=>{
  const layer=featureLayer(op,i,thickness),id=()=> 'P'+(++featureId);
  if(op.kind==='circle'){geo(id(),layer);command('CIRCLE_CR',[...transform([op.x,op.y]),op.diameter/2,0,1,0,0,0,0,0]);command('ENDPATH');}
  else if(op.kind==='mark'){for(const [a,b] of featureMark(op,sourceLength,sourceWidth))path(id(),layer,a,[{kind:'line',end:b}]);}
  else {const profile=featureOutline(op);path(id(),layer,profile.start,profile.segments,true);}
 });
 const variables=[
  'PAN=LPX|'+num(length)+'||4|','PAN=LPY|'+num(width)+'||4|','PAN=LPZ|'+num(thickness)+'||4|',
  'PAN=ORLST|"1"||3|','PAN=SIMMETRY|1||1|','PAN=TLCHK|0||1|','PAN=TOOLING|""||3|',
  'PAN=CUSTSTR|$B$KBsExportToNcRoverNET.XncExtraPanelData$V""||3|','PAN=FCN|1.000000||2|',
  'PAN=XCUT|0||4|','PAN=YCUT|0||4|','PAN=JIGTH|0||4|','PAN=CKOP|0||1|','PAN=UNIQUE|0||1|',
  'PAN=MATERIAL|"wood"||3|','PAN=PUTLST|""||3|','PAN=OPPWKRS|0||1|','PAN=UNICLAMP|0||1|',
  'PAN=CHKCOLL|0||1|','PAN=WTPIANI|0||1|','PAN=COLLTOOL|0||1|','PAN=CALCEDTH|0||1|',
  'PAN=ENABLELABEL|0||1|','PAN=LOCKWASTE|0||1|','PAN=LOADEDGEOPT|0||1|','PAN=ITLTYPE|0||1|','PAN=RUNPAV|0||1|',
 ];
 return ['[HEADER]','TYPE=BPP','VER=150','','[DESCRIPTION]','|','','[VARIABLES]',...variables,'','[PROGRAM]','',...program,'','[VBSCRIPT]','','[MACRODATA]','','[TDCODES]','','[PCF]','','[TOOLING]','','[SUBPROGS]','',''].join('\r\n');
}

export function quickDrawBpp(design:ReferenceDesign):BppJob{
 assertMachiningReady(design);
 const plan=floorPlan(design);
 if(!plan)throw new Error('Correct the drawing dimensions before exporting BPP.');
 const parts:BppPart[]=[],warnings:string[]=[];
 const name=safeName(design.name.trim()||'quick-drawing');
 for(const item of plan.items){
  const {unit,size,index}=item;
  const fillers=plan.fillers.filter(f=>f.owner===index),rows=drawingCutParts(unit,size,fillers),individual=machiningPanels(unit,size,fillers);
  rows.forEach((part,pi)=>{
   const {length,width,thickness,quantity}=part;
   if(![length,width,thickness].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(quantity)||quantity<1)throw new Error('Invalid panel size or quantity in unit '+(index+1)+'.');
   const rounded=size.solid&&unit.panelShape?.type==='round'?unit.panelShape:undefined;
   const outline=bppOutline(length,width,rounded?.radius??0,rounded?(rounded.corners?.length?rounded.corners:[rounded.corner]):[]);
   const turn=part.grainAxis==='width';
   const blankX=turn?width:length,blankY=turn?length:width;
   const transform=(p:Point):Point=>turn?[p[1],length-p[0]]:p;
   const holes=size.solid?(unit.panelHoles??[]):[];
   for(const h of holes){const r=h.diameter/2;if(![h.x,h.y,r].every(Number.isFinite)||r<=0||h.x-r<0||h.x+r>length||h.y-r<0||h.y+r>width)throw new Error('A hole is outside the panel blank in unit '+(index+1)+'.');}
   const notes=[part.note,turn?'Grain axis rotated to BPP X; all geometry rotated with it.':'Drawing length is BPP X; width is BPP Y.','Outline and holes are editable geometry only; no tools, depths or feeds have been assigned.'];
   if(size.solid&&unit.panelShape?.type==='bend')notes.push('Bent component: flat developed blank only; confirm forming allowance and process.');
   if(part.name==='Doors')notes.push('Hinge cups and fixing drilling are not programmed; check the selected hardware template.');
   if(!size.solid)notes.push('Cabinet fixing holes, edge drilling and joints require the operator-approved machine postprocessor.');
   if(part.name==='Cornice')notes.push('Moulding blank only; profiled cutter operation not programmed.');
   if(part.name==='Drawer front')notes.push('Drawer box hardware and runner operations are not programmed.');
   if(part.name==='Doors'&&unit.trim?.doorStyle&&unit.trim.doorStyle!=='flat')notes.push('Shaker/framed door machining is not programmed.');
   let groove:{width:number;depth:number;offset:number;length:number}|undefined;
   if(part.name==='Top panel'&&unit.trim?.led){
    const gw=Number(unit.trim.grooveWidth??12),gd=Number(unit.trim.grooveDepth??6),go=Number(unit.trim.grooveOffset??35);
    if(![gw,gd,go].every(Number.isFinite)||gw<=0||gd<=0||gd>=thickness||go<0||go+gw>=width)throw new Error('Correct the LED groove dimensions in unit '+(index+1)+'.');
    groove={width:gw,depth:gd,offset:go,length};
    notes.push('LED groove is an underside reference in plan coordinates, '+num(gw)+' mm wide × '+num(gd)+' mm deep, '+num(go)+' mm from front; operator must transfer to the correct face.');
   }
   for(let copy=0;copy<quantity;copy++){
    const id='U'+(index+1)+'-P'+(pi+1)+'-'+(copy+1);
    const label=(unit.componentName?.trim()||'Unit '+(index+1))+' / '+part.name+' '+(copy+1)+' of '+quantity;
    const panel=individual.find(p=>p.rowIndex===pi&&p.copy===copy),manual=panel?.operations??[];
    if(panel?.part.name==='Drawer front'&&panel.outline.length>4)throw new Error('Notched drawer fronts need the DXF outline and operator-approved BPP contour mapping; use DXF for this job.');
    const filename=id+'-'+safeName(panel?.label??part.name)+'-GEOMETRY-ONLY.bpp';
    const panelNotes=[...notes];
    if(panel&&manual.length){panelNotes.push('Dissect: '+panel.label+'. Face A = '+panel.faceA+'; Face B = '+panel.faceB+'. '+panel.datum+' Both faces projected to same datum; operator to orient Face B.');manual.forEach((op,i)=>{const [x,y]=transform([op.x,op.y]);const dims=featureSize(op)+' (reference dimensions before grain-axis rotation)';panelNotes.push('M'+(i+1)+' '+featureLabel(op)+' | Face '+op.face+' | BPP X '+num(x)+' Y '+num(y)+' mm | '+dims+' | '+(op.kind==='mark'?'MARK ONLY':(op.through?'THROUGH ':'BLIND ')+num(featureDepth(op,thickness))+' mm depth')+(op.kind==='mark'?'':op.edged?' | Matching internal edging (no dimensional allowance)':' | Exposed core')+' | geometry layer '+featureLayer(op,i,thickness));});}
    parts.push({id,filename,label:panel?(unit.componentName?.trim()||'Unit '+(index+1))+' / '+panel.label:label,length:blankX,width:blankY,thickness,notes:panelNotes,content:programForPart(blankX,blankY,thickness,id+' '+(panel?.label??part.name),outline,transform,holes,groove,manual,length,width)});
   }
  });
 }
 if(!parts.length)throw new Error('Place at least one valid panel or cabinet first.');
 if(plan.collisions.length)warnings.push(...plan.collisions);
 warnings.push('Open the BPP files in BiesseWorks, confirm the origin and face orientation, assign the correct tools and machining operations, then simulate and dry-run with the CNC operator. No file contains executable machining operations.');
 warnings.push('BPP VER=150 geometry compatibility is not verified on your machine. The machine model, software version, tool library and workholding configuration are required before automatic machining can be enabled.');
 const manifest=['DELTA JOINERY - BPP GEOMETRY ONLY',design.name||name,'All measurements in millimetres. One BPP file per physical part.',...warnings,'',...parts.flatMap(p=>[p.filename+' | '+p.label+' | '+num(p.length)+' x '+num(p.width)+' x '+num(p.thickness)+' mm',...p.notes.map(n=>'  - '+n),''])].join('\r\n');
 return {name,parts,warnings,manifest};
}

// Standard ZIP32 stored archive; no external service receives the drawing.
export function bppZip(files:{name:string;data:string}[]){
 if(files.length>65535)throw new Error('Too many files for a ZIP archive.');
 const encode=new TextEncoder(),locals:Uint8Array[]=[],central:Uint8Array[]=[];
 let offset=0,centralSize=0;
 const crc32=(bytes:Uint8Array)=>{let crc=0xffffffff;for(let i=0;i<bytes.length;i++){crc^=bytes[i];for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
 const block=(size:number)=>{const a=new Uint8Array(size);return {a,v:new DataView(a.buffer)};};
 for(const file of files){
  const n=encode.encode(file.name),d=encode.encode(file.data),crc=crc32(d);
  if(n.length>65535||d.length>0xffffffff||offset>0xffffffff)throw new Error('BPP archive exceeds ZIP32 limits.');
  const l=block(30+n.length);
  l.v.setUint32(0,0x04034b50,true);l.v.setUint16(4,20,true);l.v.setUint16(6,0x0800,true);l.v.setUint16(12,33,true);l.v.setUint32(14,crc,true);l.v.setUint32(18,d.length,true);l.v.setUint32(22,d.length,true);l.v.setUint16(26,n.length,true);l.a.set(n,30);
  const c=block(46+n.length);
  c.v.setUint32(0,0x02014b50,true);c.v.setUint16(4,20,true);c.v.setUint16(6,20,true);c.v.setUint16(8,0x0800,true);c.v.setUint16(14,33,true);c.v.setUint32(16,crc,true);c.v.setUint32(20,d.length,true);c.v.setUint32(24,d.length,true);c.v.setUint16(28,n.length,true);c.v.setUint32(42,offset,true);c.a.set(n,46);
  locals.push(l.a,d);central.push(c.a);offset+=l.a.length+d.length;centralSize+=c.a.length;
 }
 if(offset+centralSize>0xffffffff)throw new Error('BPP archive exceeds ZIP32 limits.');
 const e=block(22);e.v.setUint32(0,0x06054b50,true);e.v.setUint16(8,files.length,true);e.v.setUint16(10,files.length,true);e.v.setUint32(12,centralSize,true);e.v.setUint32(16,offset,true);
 const result=new Uint8Array(offset+centralSize+22);let cursor=0;
 for(const chunk of [...locals,...central,e.a]){result.set(chunk,cursor);cursor+=chunk.length;}
 return result;
}
export function downloadBppFile(part:BppPart){assertBppValid(part.content);download(new Blob([part.content],{type:'application/octet-stream'}),part.filename);}
export function downloadBppJob(job:BppJob){job.parts.forEach(p=>assertBppValid(p.content));const archive=bppZip([...job.parts.map(p=>({name:p.filename,data:p.content})),{name:'READ-ME-GEOMETRY-ONLY.txt',data:job.manifest},{name:'BPP-VALIDATION.txt',data:bppValidationReport(job.parts)}]);download(new Blob([archive],{type:'application/zip'}),job.name+'-BPP-GEOMETRY-ONLY.zip');}
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

export function downloadBppValidation(job:BppJob){download(new Blob([bppValidationReport(job.parts)],{type:'text/plain;charset=utf-8'}),job.name+'-BPP-validation.txt');}

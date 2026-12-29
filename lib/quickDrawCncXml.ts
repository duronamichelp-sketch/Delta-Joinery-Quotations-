import {floorPlan,type ReferenceDesign,type PanelCorner} from './quickDrawings';
import {machiningPanels,assertMachiningReady,validateFeature,featureDepth,featureLabel,featureHasProfile,featureOutline,featureSize,type MachiningPanel} from './quickDrawMachining';
import {drawingFinish} from './quickDrawFinishes';
import {bppOutline,bppZip} from './quickDrawBpp';

type Point=[number,number];
type Segment={kind:'line';start:Point;end:Point}|{kind:'arc';start:Point;end:Point;centre:Point};
type Hole={x:number;y:number;diameter:number;depth:number};
type Notch={x:number;y:number;width:number;height:number;circle:boolean};
export type CncXmlPart={id:string;name:string;panel:MachiningPanel;material:string;materialCode:string;materialKey:string;finishName:string;issues:string[]};
export type CncMaterialMapping={name:string;code:string};
export type CncXmlOptions={sheetLength:number;sheetWidth:number;fallbackMaterial:string;allowUnassignedMaterial?:boolean;materials?:Record<string,CncMaterialMapping>};

const n=(v:number)=>{if(!Number.isFinite(v))throw Error('Non-finite XML geometry');return String(Math.round(v*1e6)/1e6);};
const esc=(v:string|number|boolean)=>String(v).replace(/[&<>"']/g,ch=>(({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'} as Record<string,string>)[ch]??ch)).replace(/[^\x20-\x7e\t\r\n]/gu,ch=>'&#'+ch.codePointAt(0)+';');
const node=(tag:string,body:string)=>'<'+tag+'>'+body+'</'+tag+'>';
const val=(tag:string,v:string|number|boolean)=>node(tag,esc(typeof v==='number'?n(v):v));
const empty=(tag:string)=>node(tag,val('QTY',0));
const safe=(v:string)=>v.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[.-]+|[.-]+$/g,'').slice(0,70)||'panel';
const norm=(a:number)=>(a%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
const same=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
const point=(p:Point,z=0)=>val('X',p[0])+val('Y',p[1])+val('Z',z);
const vertex=(p:Point,i:number)=>node('VERTEXPLINE',val('INDEX',i)+point(p));
const dist=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const corners:[string,PanelCorner,string][]=[['CNLB','bottom-left','LEFTBOTTOM'],['CNLT','top-left','LEFTTOP'],['CNRT','top-right','RIGHTTOP'],['CNRB','bottom-right','RIGHTBOTTOM']];
function cornerData(shape?:MachiningPanel['roundShape']){
 return corners.map(([tag,corner,pos])=>node(tag,shape&&(shape.corners?.length?shape.corners:[shape.corner]).includes(corner)?node('CORNERROUND',val('POS',pos)+val('RADIUS',shape.radius)):node('CORNERSIMPLE',val('POS',pos)))).join('');
}
function edge(index:number){return val('INDEX',index)+val('GUID','{5F07E058-1810-4848-ACE4-33BE7EF0C93E}')+val('NAME','Plane edge')+empty('PARAM')+val('TEXTUREANG',0)+val('MATERIALTYPE','EDGE_MATERIAL')+val('ROTATE',false);}
const edgeSimple=node('EDGE_SIMPLE',val('MATERIAL_NAME','')+val('THICKNESS',0));

// Preserve a closed clockwise contour; split the longest straight segment
// into two collinear pieces so the requested first vertex is its midpoint.
// This is a geometry preference, not a promise about the generated ROUT path.
export function cncXmlContour(panel:MachiningPanel){
 const {length:w,width:h}=panel.part,shape=panel.roundShape;
 const outline=bppOutline(w,h,shape?.radius??0,shape?(shape.corners?.length?shape.corners:[shape.corner]):[]);
 let start=outline.start;
 const segments:Segment[]=outline.segments.map(s=>{const current=start;start=s.end;return {...s,start:current};});
 const straight=segments.map((s,i)=>({s,i})).filter(x=>x.s.kind==='line').sort((a,b)=>dist(b.s.start,b.s.end)-dist(a.s.start,a.s.end)||a.i-b.i)[0];
 if(!straight||dist(straight.s.start,straight.s.end)<=0)throw Error('No straight edge available for the requested midpoint entry.');
 const i=straight.i,s=straight.s,mid:Point=[(s.start[0]+s.end[0])/2,(s.start[1]+s.end[1])/2];
 const ordered:Segment[]=[{kind:'line',start:mid,end:s.end},...segments.slice(i+1),...segments.slice(0,i),{kind:'line',start:s.start,end:mid}];
 if(ordered.some((e,j)=>!same(e.end,ordered[(j+1)%ordered.length].start)))throw Error('XML contour is not continuous.');
 return {start:mid,segments:ordered,longestEdge:dist(s.start,s.end)};
}
function matrix(cx:number,cy:number,mirror=false,inverse=false){
 const sx=mirror?-1:1,sz=mirror?-1:1;
 const tx=inverse?cx:-sx*cx,ty=inverse?cy:-cy;
 const values=[sx,0,0,0,0,1,0,0,0,0,sz,0,tx,ty,0,1];
 return values.map((v,i)=>val('A'+Math.floor(i/4)+i%4,v)).join('');
}
function arc(index:number,c:Point,r:number,start:number,end:number,full=false,edgeInfo=false){
 const type=full?3:1;
 const x:Point=[c[0]+(full?-r:r),c[1]],y:Point=[c[0],c[1]+r];
 const perimeter=full?2*Math.PI*r:r*(end-start);
 return {perimeter,xml:node('CONTITEMARC',val('INDEX',index)+val('PERIMETER',perimeter)+(edgeInfo?edgeSimple:'')+node('C',point(c))+node('X',point(x))+node('Y',point(y))+val('RX',r)+val('RY',r)+val('TYPE',type)+val('ANGLESTART',full?0:start)+val('ANGLEEND',full?0:end)+val('ANGLESTEP',Math.PI/36)+node('TF',node('DIR',matrix(c[0],c[1],full))+node('INV',matrix(c[0],c[1],full,true))))};
}
function polyline(index:number,points:Point[],edgeInfo=false){
 const perimeter=points.slice(1).reduce((sum,p,i)=>sum+dist(points[i],p),0);
 return {perimeter,xml:node('CONTITEMPLINE',val('INDEX',index)+val('PERIMETER',perimeter)+(edgeInfo?edgeSimple:'')+node('BODY',points.map(vertex).join('')))};
}
function items(entries:{perimeter:number;xml:string}[]){return node('ITEMSEXT',val('QTY',entries.length)+val('PERIMETER',entries.reduce((s,p)=>s+p.perimeter,0))+entries.map(p=>p.xml).join(''));}
function contourXml(panel:MachiningPanel){
 return items(cncXmlContour(panel).segments.map((s,i)=>{
  if(s.kind==='line')return polyline(i,[s.start,s.end],true);
  const a=norm(Math.atan2(s.end[1]-s.centre[1],s.end[0]-s.centre[0]));
  let b=norm(Math.atan2(s.start[1]-s.centre[1],s.start[0]-s.centre[0]));
  if(b<=a)b+=2*Math.PI;
  return arc(i,s.centre,dist(s.start,s.centre),a,b,false,true);
 }));
}
function notchXml(f:Notch,i:number){
 const x=f.x-f.width/2,y=f.y-f.height/2;
 const outline=f.circle?arc(0,[f.x,f.y],f.width/2,0,0,true):polyline(0,[[x,y],[x+f.width,y],[x+f.width,y+f.height],[x,y+f.height],[x,y]]);
 return node('BOARDNOTCH',val('INDEX',i)+val('POSX',x)+val('POSY',y)+val('SIZEX',f.width)+val('SIZEY',f.height)+cornerData()+node('EDGE',edge(0))+node('CONTOUR',items([outline]))+empty('PATH')+val('NAME','Cut-out '+(i+1))+val('CONTOURMODE',true));
}
function drillingXml(holes:Hole[],t:number){
 const groups=new Map<string,Hole[]>();
 for(const h of holes){const key=n(h.diameter)+':'+n(h.depth);const group=groups.get(key)??[];group.push(h);groups.set(key,group);}
 return node('DRILLING',node('FACEDRILLING',val('QTY',holes.length)+val('QTYSERIALS',groups.size)+Array.from(groups.values()).map((group,index)=>{
  const {diameter,depth}=group[0];
  return node('DRILLINGLISTEQUALS',val('INDEX',index)+val('STARTDIAM',diameter)+val('ENDDIAM',diameter)+val('STARTDIAMPARTLEN',depth)+val('LENGTH',depth)+val('TYPE','FACETOBACKDIR')+val('QTY',group.length)+node('HOLES',group.map(h=>node('DRILLING',node('BASE',point([h.x,h.y],t))+node('DIR',point([0,0],-1)))).join('')));
 }).join('')));
}
function features(p:MachiningPanel){
 const notches:Notch[]=p.legacyHoles.map(h=>({x:h.x,y:h.y,width:h.diameter,height:h.diameter,circle:true})),holes:Hole[]=[];
 for(const op of p.operations){
  if(op.kind==='circle'&&!op.through)holes.push({x:op.x,y:op.y,diameter:op.diameter,depth:op.depth});
  else if(op.through&&(op.kind==='circle'||op.kind==='rectangle')&&!featureHasProfile(op))notches.push({x:op.x,y:op.y,width:op.kind==='circle'?op.diameter:op.width,height:op.kind==='circle'?op.diameter:op.height,circle:op.kind==='circle'});
 }
 return {notches,holes};
}
function issuesFor(unit:ReferenceDesign,p:MachiningPanel){
 const issues:string[]=[],{length,width,thickness}=p.part;
 if(![length,width,thickness].every(v=>Number.isFinite(v)&&v>0))issues.push('Invalid board dimensions.');
 if(p.part.name==='Drawer front'&&p.outline.length>4)issues.push('Notched drawer face: use exact DXF contour; XML processor mapping is not verified.');
 if(p.core==='same')issues.push('Non-wood or unidentified board core: confirm material with the CNC operator.');
 if(p.roundShape&&(p.roundShape.corners?.length?p.roundShape.corners:[p.roundShape.corner]).some(c=>c!=='bottom-right'))issues.push('Only the bottom-right radius encoding is confirmed by the supplied XML; additional corner samples are needed.');
 if(unit.panelShape?.type==='bend')issues.push('Bent/formed blanks require the processor’s bend allowance.');
 if(Object.values(p.part.edgingSizes??{}).some(e=>e&&e.thickness>0))issues.push('Edged panel: core and finished dimensions must be mapped and verified with Maxime before XML export.');
 if(p.part.name==='Cornice')issues.push('Profiled cornice machining needs a verified processor rule.');
 if(p.part.name==='Top panel'&&unit.trim?.led)issues.push('LED groove is not covered by the supplied XML example.');
 if(p.part.name==='Doors'&&unit.trim?.doorStyle&&unit.trim.doorStyle!=='flat')issues.push('Framed/shaker machining is not covered by the supplied XML example.');
 for(const op of p.operations){
  const invalid=validateFeature(p,op);if(invalid)issues.push(invalid);
  if(op.face!=='A')issues.push(featureLabel(op)+': face B ('+p.faceB+') is not mapped to the processor yet. Saved coordinates are retained in the workshop schedule.');
  if(op.kind==='mark'||op.kind==='groove'||(op.kind==='rectangle'&&!op.through))issues.push('Reference marks, grooves and blind rectangular pockets need an additional verified XML sample.');
  if(featureHasProfile(op))issues.push(featureLabel(op)+': rounded or rotated machining profile requires verified XML contour mapping. Exact geometry is retained in the workshop packet.');
  if(op.edged)issues.push('Internal edging needs a verified core allowance.');
 }
 const f=features(p),bounds=[...f.notches.map(h=>[h.x-h.width/2,h.y-h.height/2,h.x+h.width/2,h.y+h.height/2]),...f.holes.map(h=>[h.x-h.diameter/2,h.y-h.diameter/2,h.x+h.diameter/2,h.y+h.diameter/2])];
 for(let i=0;i<bounds.length;i++){
  const [x0,y0,x1,y1]=bounds[i];
  if(![x0,y0,x1,y1].every(Number.isFinite)||x0<=0||y0<=0||x1>=length||y1>=width||x1<=x0||y1<=y0)issues.push('Feature '+(i+1)+' touches or exceeds a panel edge.');
  for(let j=0;j<i;j++){const b=bounds[j];if(x0<=b[2]&&x1>=b[0]&&y0<=b[3]&&y1>=b[1])issues.push('Features '+(j+1)+' and '+(i+1)+' overlap or touch; review in Dissect.');}
 }
 try{cncXmlContour(p);}catch(e){issues.push(e instanceof Error?e.message:'Invalid panel contour.');}
 return Array.from(new Set(issues));
}
export function cncXmlParts(design:ReferenceDesign):CncXmlPart[]{
 assertMachiningReady(design);
 const plan=floorPlan(design);if(!plan)throw Error('Correct drawing dimensions before exporting.');
 const parts=plan.items.flatMap(({unit,size,index})=>machiningPanels(unit,size,plan.fillers.filter(f=>f.owner===index)).map((panel,i)=>{
  const front=['Doors','Drawer front','Plinth','Cornice','Corner filler'].includes(panel.part.name)||panel.part.name.startsWith('Door frame ');
  const finish=drawingFinish(front?unit.finishes?.front??unit.finishes?.body:unit.finishes?.body);
  const material=unit.material?.trim()||'',finishName=finish?.name??'No selected finish';
  const materialKey=JSON.stringify([material,finish?.id??'',panel.core,panel.part.thickness]);
  return {id:'U'+(index+1)+'-P'+(i+1),name:(unit.componentName?.trim()||'Unit '+(index+1))+' / '+panel.label,panel,material,materialCode:'',materialKey,finishName,issues:issuesFor(unit,panel)};
 }));
 if(!parts.length)throw Error('Place at least one valid panel first.');
 return parts.sort((a,b)=>b.panel.part.length*b.panel.part.width-a.panel.part.length*a.panel.part.width||Math.max(b.panel.part.length,b.panel.part.width)-Math.max(a.panel.part.length,a.panel.part.width)||a.id.localeCompare(b.id));
}
export function cncXmlPartIssues(part:CncXmlPart,options:CncXmlOptions){
 const issues=[...part.issues],{length,width}=part.panel.part;
 const {sheetLength:l,sheetWidth:w}=options;
 if(![l,w].every(v=>Number.isFinite(v)&&v>0))issues.push('Enter actual sheet dimensions.');
 else {
  const turn=part.panel.part.grainAxis==='width',fixed=Boolean(part.panel.part.grainAxis);
  const a=turn?width:length,b=turn?length:width;
  if((a>l||b>w)&&(fixed||b>l||a>w))issues.push('Panel does not fit the specified sheet in its permitted grain orientation.');
 }
 if(!cncResolvedMaterial(part,options).name&&!options.allowUnassignedMaterial)issues.push('Assign the actual processor core material.');
 return issues;
}
export function cncResolvedMaterial(part:CncXmlPart,o:CncXmlOptions):CncMaterialMapping{
 const mapped=o.materials?.[part.materialKey];
 if(mapped)return {name:mapped.name.trim(),code:mapped.code.trim()};
 return {name:part.material||o.fallbackMaterial.trim(),code:part.materialCode};
}
const materialMissing=(part:CncXmlPart,o:CncXmlOptions)=>!cncResolvedMaterial(part,o).name;
const unassignedSuffix=(parts:CncXmlPart[],o:CncXmlOptions)=>parts.some(p=>materialMissing(p,o))?'-UNASSIGNED-MATERIAL':'';
function coreMaterial(part:CncXmlPart,o:CncXmlOptions){
 const t=part.panel.part.thickness,grain=Boolean(part.panel.part.grainAxis),missing=materialMissing(part,o);
 // A trial may carry an explicit placeholder, never a guessed stock material.
 const resolved=cncResolvedMaterial(part,o),material=resolved.name||('UNASSIGNED CORE '+n(t)+' mm - MAP IN PROCESSOR');
 // Neutral non-machining commercial metadata; never copy a different product's supplier/price.
 return val('NAME',material)+val('CODE',missing?'':resolved.code)+node('PATH',val('QTY',1)+node('PATHITEM',val('INDEX',0)+val('VALUE',material)))+val('THICKNESS',t)+val('isotropic',!grain)+val('COMMENT',missing?'UNASSIGNED MATERIAL: review only; map actual stock in processor before generating BPP':'Delta Joinery XML compatibility trial; confirm material mapping')+val('SUPPLIER','')+node('PRICE',val('VALUE',0)+val('CURRENCY','EURO')+val('SIGN',''))+val('MESUREUNIT',2)+val('OVERRUN',1)+empty('ADDITIONINGOPERATIONS')+val('APPEARANCEEDGE','')+val('APPEARANCEFACE','')+val('APPEARANCEBACK','')+node('SHEETDATA',node('RECTANGLE',val('LENGTH',o.sheetLength)+val('WIDTH',o.sheetWidth))+val('DENSITY',0)+val('TEXTURED',grain));
}
function boardXml(part:CncXmlPart,options:CncXmlOptions){
 const issues=cncXmlPartIssues(part,options);if(issues.length)throw Error(part.name+': '+issues[0]);
 const p=part.panel,{length:x,width:y,thickness:t,grainAxis}=p.part,material=coreMaterial(part,options),contour=contourXml(p),{holes,notches}=features(p);
 return node('BOARDSMP',val('NAME',part.name)+val('CODE',part.id)+val('QTY',1)+val('LAYER','3D panels')+val('SIZEX',x)+val('SIZEY',y)+val('THICKNESS',t)+val('BLANKSIZEX',x)+val('BLANKSIZEY',y)+val('BOT_NORM',true)+node('BOARDMATERIALCORE',material)+val('TEXTUREANG',grainAxis==='width'?Math.PI/2:0)+val('COREMATERIALSQUARE',x*y/1000000)+val('LENGTHCORECUTTING',x)+val('WIDTHCORECUTTING',y)+node('NOTCH',val('QTY',notches.length)+notches.map(notchXml).join(''))+empty('MILLING')+empty('SAWCUT')+node('BOARDCONTOUR',contour)+drillingXml(holes,t)+node('BOARDCONTOURCORE',contour)+cornerData(p.roundShape)+['EDGEBOT','EDGELEFT','EDGETOP','EDGERIGHT'].map((tag,i)=>node(tag,edge(i))).join('')+(p.roundShape?node('EDGERB',edge(4)):''));
}
export function createCncProjectXml(parts:CncXmlPart[],options:CncXmlOptions,project:string){
 if(!parts.length)throw Error('No panels to export.');
 // The XML contains an ordered list of independent boards, not a nested sheet.
 const ordered=[...parts].sort((a,b)=>b.panel.part.length*b.panel.part.width-a.panel.part.length*a.panel.part.width||Math.max(b.panel.part.length,b.panel.part.width)-Math.max(a.panel.part.length,a.panel.part.width)||a.id.localeCompare(b.id));
 const boards=ordered.map(p=>boardXml(p,options));
 const projectName=project+(unassignedSuffix(ordered,options)?' - UNASSIGNED MATERIAL - REVIEW ONLY':'');
 const materials=Array.from(new Set(ordered.map(p=>coreMaterial(p,options))));
 const body=node('MATERIALROOTNODE',node('COREBOARDMAT',val('QTY',materials.length)+materials.map(m=>node('MATERIALCORE',m)).join(''))+empty('EDGEBOARDMAT')+empty('MATERIALADDITIONING')+empty('OPERATIONADDITIONING'))+node('BOARDROOTNODE',node('SMPBOARDS',val('QTY',boards.length)+boards.join(''))+empty('FIGBOARDS')+empty('BENTBOARDS'))+node('BINDINGROOTNODE',empty('AXISSYM')+empty('FASTENINGANGLES')+empty('ARBITRARYBND')+empty('COMPANENTRYBND'));
 // ASCII with character references is valid Windows-1252; no foreign machine path or DTD.
 return '<?xml version="1.0" encoding="windows-1252"?>\r\n<PROJECT version="2" subver="7" name="'+esc(projectName)+'" code="">'+body+'</PROJECT>\r\n';
}
export function createCncPanelXml(part:CncXmlPart,options:CncXmlOptions,project:string){return createCncProjectXml([part],options,project);}
const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
export function downloadCncXmlPanel(part:CncXmlPart,options:CncXmlOptions,project:string){download(new Blob([createCncPanelXml(part,options,project)],{type:'application/xml'}),safe(part.id+'-'+part.panel.label)+unassignedSuffix([part],options)+'-PROCESSOR-TRIAL.xml');}
export function downloadCncXmlProject(parts:CncXmlPart[],options:CncXmlOptions,project:string){
 download(new Blob([createCncProjectXml(parts,options,project)],{type:'application/xml'}),safe(project)+unassignedSuffix(parts,options)+'-MULTI-PANEL-PROCESSOR-TRIAL.xml');
}
export function downloadCncXmlJob(parts:CncXmlPart[],options:CncXmlOptions,project:string){
 const files=parts.map((p,i)=>({name:String(i+1).padStart(3,'0')+'-'+safe(p.id+'-'+p.panel.label)+unassignedSuffix([p],options)+'-PROCESSOR-TRIAL.xml',data:createCncPanelXml(p,options,project)}));
 const note=['DELTA JOINERY — XML POST-PROCESSOR COMPATIBILITY TRIAL','Not machine-ready. One physical panel per XML; no shared-sheet nesting or toolpath is generated.',...(unassignedSuffix(parts,options)?['UNASSIGNED MATERIAL: select and verify actual core material in the processor before creating BPP.']:[]),'Largest blank area first. Contour first vertex is the midpoint of the longest straight edge. The post-processor must be checked to ensure it preserves that start.','Face A is exported using the local datum; verify stock orientation and material. Through circles and rectangles are notches; explicit blind circles are face drilling. Automatic hardware drilling is not added.','Do not combine these panels into a shared-sheet job without operator-approved tool entry, cutter/holder clearance, workholding and simulated approach/retract paths.','Confirm XML schema and post-processor import against the operator reference; inspect generated BPP and simulate/dry-run before machining.','',...parts.map((p,i)=>{const c=cncXmlContour(p.panel);return files[i].name+' | '+p.name+' | '+p.panel.part.length+' x '+p.panel.part.width+' x '+p.panel.part.thickness+' mm | Requested contour start '+c.start.join(', ')+' | Face A: '+p.panel.faceA+' | '+p.panel.datum;})].join('\r\n');
 download(new Blob([bppZip([...files,{name:'READ-ME-PROCESSOR-TRIAL.txt',data:note}])],{type:'application/zip'}),safe(project)+unassignedSuffix(parts,options)+'-SEPARATE-PANEL-XML-TRIAL.zip');
}

/** A workshop handoff is an auditable data packet, never an executable CNC program.
 * Unsupported operations remain in the schedule and prevent that panel's XML.
 */
export function cncManufacturingPacket(parts:CncXmlPart[],options:CncXmlOptions,project:string){
 const strict:CncXmlOptions={...options,allowUnassignedMaterial:false};
 const records=parts.map((p,i)=>{
  const panel=p.panel,issues=cncXmlPartIssues(p,strict),stock=cncResolvedMaterial(p,strict);
  let contour:ReturnType<typeof cncXmlContour>|null=null;
  try{contour=cncXmlContour(panel);}catch{}
  return {sequence:i+1,id:p.id,name:p.name,material:stock,finish: p.finishName,core:panel.core,length:panel.part.length,width:panel.part.width,thickness:panel.part.thickness,grainAxis:panel.part.grainAxis??null,edging:panel.part.edgingSizes??{},faceA:panel.faceA,faceB:panel.faceB,datum:panel.datum,outline:panel.outline,roundShape:panel.roundShape??null,requestedContour:contour,legacyThroughHoles:panel.legacyHoles,operations:panel.operations,notes:panel.part.note,issues,xmlIncluded:issues.length===0};
 });
 // Spreadsheet formula prefixes are escaped because material names and labels are user-entered.
 const csvCell=(value:unknown)=>{let s=String(value??'');if(/^[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const row=(v:unknown[])=>v.map(csvCell).join(',');
 const schedule=[row(['Order','Panel ID','Panel name','Material','Material code','Finish','Length mm','Width mm','Thickness mm','Grain axis','Edge bands (mm)','Requested contour start X/Y mm','Face A','Face B','Datum','Explicit operations','XML included','Review required']),...records.map(r=>row([r.sequence,r.id,r.name,r.material.name,r.material.code,r.finish,r.length,r.width,r.thickness,r.grainAxis??'',JSON.stringify(r.edging),r.requestedContour?.start.join(' / ')??'',r.faceA,r.faceB,r.datum,r.operations.length+r.legacyThroughHoles.length,r.xmlIncluded?'YES':'NO',r.issues.join('; ')]))].join('\r\n');
 const operationRecords=parts.flatMap((p,i)=>{
  const panel=p.panel,r=records[i];
  const saved=panel.operations.map(op=>({sequence:r.sequence,panelId:r.id,panelName:r.name,operationId:op.id,purpose:featureLabel(op),kind:op.kind,face:op.face,faceDescription:op.face==='A'?panel.faceA:panel.faceB,datum:panel.datum,x:op.x,y:op.y,diameter:op.kind==='circle'?op.diameter:null,width:op.kind==='rectangle'||op.kind==='groove'?op.width:null,height:op.kind==='rectangle'||op.kind==='groove'?op.height:null,depth:featureDepth(op,panel.part.thickness),through:op.through,edged:Boolean(op.edged),profile:op.kind==='rectangle'||op.kind==='groove'?featureOutline(op):null,profileDetails:featureSize(op),angle:op.angle??0,radius:op.radius??null,roundStart:Boolean(op.roundStart),roundEnd:Boolean(op.roundEnd),xmlStatus:!r.xmlIncluded?'REVIEW REQUIRED':op.kind==='circle'&&!op.through?'FACE DRILLING':'THROUGH CUT-OUT'}));
  const legacy=panel.legacyHoles.map((h,j)=>({sequence:r.sequence,panelId:r.id,panelName:r.name,operationId:'legacy-'+(j+1),purpose:'Through hole',kind:'circle',face:'A / B',faceDescription:'Through entire board',datum:panel.datum,x:h.x,y:h.y,diameter:h.diameter,width:null,height:null,depth:panel.part.thickness,through:true,edged:false,profile:null,profileDetails:'Dia '+h.diameter+' mm',angle:0,radius:null,roundStart:false,roundEnd:false,xmlStatus:r.xmlIncluded?'THROUGH CUT-OUT':'REVIEW REQUIRED'}));
  return [...saved,...legacy];
 });
 const operationSchedule=[row(['Order','Panel ID','Panel name','Operation ID','Purpose','Type','Face','Face description','Datum','Centre X mm','Centre Y mm','Diameter mm','Width mm','Height mm','Depth mm','Through','Internal edging','Profile','Angle deg','Radius mm','Round start','Round end','XML status']),...operationRecords.map(o=>row([o.sequence,o.panelId,o.panelName,o.operationId,o.purpose,o.kind,o.face,o.faceDescription,o.datum,o.x,o.y,o.diameter,o.width,o.height,o.depth,o.through?'YES':'NO',o.edged?'YES':'NO',o.profileDetails,o.angle,o.radius,o.roundStart?'YES':'NO',o.roundEnd?'YES':'NO',o.xmlStatus]))].join('\r\n');
 const xmls=parts.flatMap((p,i)=>records[i].xmlIncluded?[{name:'XML-TRIAL/'+String(i+1).padStart(3,'0')+'-'+safe(p.id+'-'+p.panel.label)+'.xml',data:createCncPanelXml(p,strict,project)}]:[]);
 const blocked=records.filter(r=>!r.xmlIncluded);
 const report=['DELTA JOINERY — MANUFACTURING HANDOFF / PROCESSOR REVIEW ONLY','Project: '+project,'Panels: '+records.length+' | XML trial files: '+xmls.length+' | Requires review: '+blocked.length,'All dimensions in millimetres. Stock: '+options.sheetLength+' x '+options.sheetWidth+' mm. Verify actual material, thickness and stock for every part.','Panel schedule contains all physical panels, edging, drawing-local coordinates and requested start point. MACHINING-SCHEDULE.csv lists each saved hinge cup, screw hole, shelf support and other feature individually, including machining face, diameter and depth. No unsupported machining is silently omitted from the data.','MACHINING-INTENT-REVIEW.xml is a separate Delta review schema: it states the requested machining results and finished boundaries, not executable toolpaths. Do not import it as bCAD or BPP. The XML trial files represent independent physical panels, ordered by largest blank area. They do not specify a nested machining program, tool selection, feed, workholding, angled lead-in or clearance.','Import only into the validated bCAD/Biesse postprocessor. Check all BPP output, drilling, depth, compensation, clamps/vacuum and simulation before cutting.','Saved circular blind holes on Face A are included as face drilling when the panel passes all checks. Through holes use the cut-out mapping. Unsupported operations, including Face B hinge drilling, are listed in the machining schedule and block that panel XML. Hardware shown only in 3D without saved drilling dimensions is not automatically programmed.','',...blocked.flatMap(r=>[r.id+' | '+r.name,...r.issues.map(s=>' - '+s),''])].join('\r\n');
 return {records,operationRecords,files:[{name:'MACHINING-INTENT-REVIEW.xml',data:createMachiningIntentXml({records,operationRecords},project)},{name:'PANEL-SCHEDULE.csv',data:schedule},{name:'MACHINING-SCHEDULE.csv',data:operationSchedule},{name:'PANEL-GEOMETRY-REVIEW.json',data:JSON.stringify({version:1,project,units:'mm',purpose:'processor-review-not-machine-program',stock:{length:options.sheetLength,width:options.sheetWidth},panels:records,operations:operationRecords},null,2)},{name:'READ-ME-PROCESSOR-REVIEW.txt',data:report},...xmls],xmlCount:xmls.length};
}

// Machine-neutral intent, deliberately separate from the bCAD compatibility XML.
// These are requested finished geometries, NOT cutter-centre paths or executable instructions.
type IntentBoundary={start:Point;segments:{kind:'line'|'arc';end:Point;centre?:Point}[]};
type IntentPanel={id:string;name:string;material:CncMaterialMapping;length:number;width:number;thickness:number;grainAxis:string|null;datum:string;faceA:string;faceB:string;xmlIncluded:boolean;issues:string[];requestedContour:IntentBoundary|null};
type IntentFeature={panelId:string;operationId:string;purpose:string;kind:string;face:string;faceDescription:string;depth:number;through:boolean;edged:boolean;x:number;y:number;diameter:number|null;width:number|null;height:number|null;angle:number;radius:number|null;roundStart:boolean;roundEnd:boolean;profile:IntentBoundary|null;xmlStatus:string};
export function createMachiningIntentXml(packet:{records:IntentPanel[];operationRecords:IntentFeature[]},project:string):string{
 const point2=(tag:string,p:Point)=>node(tag,val('X',p[0])+val('Y',p[1]));
 const segmentXml=(s:{kind:'line'|'arc';end:Point;centre?:Point},start:Point)=>node('SEGMENT',val('KIND',s.kind)+point2('START',start)+point2('END',s.end)+(s.centre?point2('CENTRE',s.centre)+val('SWEEP','CLOCKWISE_IN_DRAWING_DATUM'):''));
 const pathXml=(start:Point,segments:{kind:'line'|'arc';end:Point;centre?:Point}[])=>node('FINISHED_BOUNDARY',point2('REQUESTED_START',start)+segments.map((s,i)=>segmentXml(s,i?segments[i-1].end:start)).join('')+point2('END',segments.length?segments[segments.length-1].end:start));
 const panels=packet.records.map(r=>{
  const ops=packet.operationRecords.filter(o=>o.panelId===r.id).map(o=>{
   const kind=o.kind==='mark'?'REFERENCE_ONLY':o.through?'THROUGH_FEATURE':o.kind==='circle'?'BLIND_ROUND_FEATURE':o.kind==='groove'?'GROOVE':'BLIND_POCKET';
   const geometry=point2('CENTRE',[o.x,o.y])+(o.diameter!=null?val('DIAMETER',o.diameter):'')+(o.width!=null?val('WIDTH',o.width):'')+(o.height!=null?val('HEIGHT',o.height):'')+val('ANGLE_DEG',o.angle)+(o.radius!=null?val('RADIUS',o.radius):'')+val('ROUND_START',o.roundStart)+val('ROUND_END',o.roundEnd)+(o.profile?pathXml(o.profile.start,o.profile.segments):'');
   return node('FEATURE',val('ID',o.operationId)+val('PURPOSE',o.purpose)+val('INTENT',kind)+val('FACE',o.face)+val('FACE_DESCRIPTION',o.faceDescription)+val('DEPTH_FROM_FACE',o.depth)+val('THROUGH',o.through)+val('INTERNAL_EDGING',o.edged)+geometry+val('PROCESSOR_MAPPING',o.xmlStatus));
  }).join('');
  return node('PANEL',val('ID',r.id)+val('NAME',r.name)+val('MATERIAL',r.material.name)+val('LENGTH',r.length)+val('WIDTH',r.width)+val('THICKNESS',r.thickness)+val('GRAIN_AXIS',r.grainAxis??'UNSPECIFIED')+val('DATUM',r.datum)+val('FACE_A',r.faceA)+val('FACE_B',r.faceB)+val('XML_TRIAL_INCLUDED',r.xmlIncluded)+node('REVIEW_ISSUES',r.issues.map(i=>val('ISSUE',i)).join(''))+node('FEATURES',ops)+node('OUTER_PROFILE',val('INTENT','FINISHED_PANEL_OUTLINE; CUT ONLY IF RAW STOCK REQUIRES IT')+(r.requestedContour?pathXml(r.requestedContour.start,r.requestedContour.segments):val('STATUS','NO VERIFIED CONTOUR'))));
 }).join('');
 return '<?xml version="1.0" encoding="windows-1252"?>\r\n'+node('DELTA_MACHINING_INTENT',val('SCHEMA_VERSION',1)+val('PROJECT',project)+val('UNITS','mm')+val('STATUS','REVIEW_ONLY_NOT_EXECUTABLE')+val('COORDINATES','DRAWING_LOCAL; MACHINE DATUM AND FACE TRANSFORM NOT APPROVED')+val('ORDER_POLICY','FEATURES BEFORE OUTER RELEASE WHERE WORKHOLDING PERMITS; OPERATOR MUST APPROVE SETUPS AND SEQUENCE')+val('REQUIRED_MACHINE_MAPPING','Machine model and software version; stock and face transform; drill or router selection; tool diameter and compensation; approved feeds, speeds and depth passes; entry/retract and clearance; clamps or vacuum; collision simulation and operator release')+node('PANELS',panels))+'\r\n';
}

export function downloadCncManufacturingPacket(parts:CncXmlPart[],options:CncXmlOptions,project:string){
 const packet=cncManufacturingPacket(parts,options,project);
 download(new Blob([bppZip(packet.files)],{type:'application/zip'}),safe(project)+'-MANUFACTURING-REVIEW.zip');
 return packet.xmlCount;
}

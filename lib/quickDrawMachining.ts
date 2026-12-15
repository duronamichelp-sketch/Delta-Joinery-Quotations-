import {drawingCutParts,floorPlan,panelProfile,type ReferenceDesign,type UnitDimensions} from './quickDrawings';

export type MachiningKind='circle'|'rectangle'|'groove'|'mark';
export type MachiningFace='A'|'B';
export type MachiningOperation={id:string;kind:MachiningKind;face:MachiningFace;purpose:string;x:number;y:number;diameter:number;width:number;height:number;through:boolean;depth:number;edged?:boolean;hardwareSource?:string;hardwareSignature?:string;hardwarePartNumber?:string;hardwarePattern?:{x:number;y:number;diameter:number;depth:number}[]};
export type PanelMachiningRecord={signature:string;label:string;operations:MachiningOperation[]};
export type PanelMachiningMap=Record<string,PanelMachiningRecord>;
type Point=[number,number];
type CutPart=ReturnType<typeof drawingCutParts>[number];
type Filler={height:number;width:number;thickness:number};
export type BoardCore='chipboard'|'mdf'|'black-mdf'|'plywood'|'solid'|'same';
export function boardCore(material?:string,finish?:string):BoardCore{
 const s=(material??'').trim().toLowerCase(),f=(finish??'').toLowerCase();
 if(/mfc|chipboard|particleboard|melamine/.test(s))return 'chipboard';
 if(/black.?mdf/.test(s)||f==='black-mdf')return 'black-mdf';
 if(/mdf/.test(s))return 'mdf';
 if(/ply/.test(s)||f==='birch-ply')return 'plywood';
 if(/solid|timber|hardwood/.test(s))return 'solid';
 if(/glass|metal|steel|aluminium|brass|copper|mirror/.test(s)||/glass|mirror|steel|brass|copper|bronze|aluminium|chrome|black-metal/.test(f))return 'same';
 if(/^(paint-|painted-|raw-mdf)|veneer$/.test(f))return 'mdf';
 return 'chipboard';
}
export type MachiningPanel={core:BoardCore;key:string;label:string;rowIndex:number;copy:number;part:CutPart;signature:string;hardwareSignature:string;faceA:string;faceB:string;datum:string;outline:Point[];record?:PanelMachiningRecord;operations:MachiningOperation[];roundShape?:Extract<NonNullable<ReferenceDesign['panelShape']>,{type:'round'}>;legacyHoles:{x:number;y:number;diameter:number}[]};
const groupKey=(part:CutPart,solid:boolean)=>solid?'solid':part.name==='Side panels / gables'?'gable':part.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
export function machiningPanels(unit:ReferenceDesign,size:UnitDimensions,fillers:Filler[]=[]):MachiningPanel[]{
 const rows=drawingCutParts(unit,size,fillers),totals:Record<string,number>={},seen:Record<string,number>={};
 for(const p of rows){const g=groupKey(p,size.solid);totals[g]=(totals[g]??0)+p.quantity;}
 const context=size.solid?null:[size.width,size.height,size.depth,size.thickness,size.backThickness,size.leftHeight,size.rightHeight,size.shelfLevels,size.doors,unit.doorHandles??[],unit.drawers??'0',unit.drawerMode??'',unit.drawerZone??'',unit.drawerOffset??'',unit.drawerGap??'',unit.custom?unit.pieces??[]:null,unit.trim??null];
 return rows.flatMap((part,rowIndex)=>Array.from({length:part.quantity},(_,copy)=>{
  const group=groupKey(part,size.solid),n=(seen[group]??0)+1;seen[group]=n;
  const key=group+':'+n;
  let label=part.name+(totals[group]>1?' '+n:'');
  let faceA='Reference face',faceB='Opposite face',datum='X along panel length; Y along panel width, from the labelled corner.';
  if(group==='gable'){label=n===1?'Left gable':'Right gable';faceA='Cabinet interior';faceB='Cabinet exterior';datum='X from carcass base toward top; Y from front toward back.';}
  else if(['Top panel','Bottom panel','Fixed shelves'].includes(part.name)){if(part.name==='Fixed shelves')label='Shelf '+n+' (bottom to top)';faceA='Top face';faceB='Underside';datum='X from cabinet left to right; Y from panel front to back.';}
  else if(part.name==='Inset back'){faceA='Cabinet interior';faceB='Rear face';datum='X from bottom to top; Y from left to right.';}
  else if(part.name==='Doors'){label=totals[group]===2?(n===1?'Left door':'Right door'):'Door '+n;faceA='Door front';faceB='Door back / hinge face';datum='X from left edge to right; Y from bottom to top, as referenced from front.';}
  else if(part.name==='Drawer front'){label='Drawer front '+n+' (top to bottom)';faceA='Visible front';faceB='Inside face';datum='X from left to right; Y from bottom to top.';}
  else if(size.solid){label=unit.componentName?.trim()||part.name;faceA=unit.type==='worktop'?'Top face':'Reference front face';faceB=unit.type==='worktop'?'Underside':'Reverse face';datum=unit.type==='worktop'?'X from left; Y from front.':'X from left; Y from bottom.';}
  else if(part.name==='Plinth'||part.name==='Cornice'){faceA='Visible front';faceB='Back face';datum='X along length; Y from bottom edge.';}
  else if(part.name==='Divider'){faceA='Left face';faceB='Right face';datum='X from bottom to top; Y from front toward back.';}
  else if(part.name==='Corner filler'){faceA='Visible front';faceB='Rear face';datum='X from bottom to top; Y across filler width.';}
  const roundShape=size.solid&&unit.panelShape?.type==='round'?unit.panelShape:undefined;
  const outline:Point[]=roundShape?(panelProfile(unit,size)?.points??[[0,0],[part.length,0],[part.length,part.width],[0,part.width]]):[[0,0],[part.length,0],[part.length,part.width],[0,part.width]];
  const signature=JSON.stringify([unit.type,group,n,totals[group],part.length,part.width,part.thickness,part.note,context,size.solid?unit.panelShape??null:null,size.solid?Boolean(unit.upsideDown):false]);
  // Motion animation is deliberately excluded. Changes to hardware position,
  // count, type or fixings invalidate generated machining without touching manual holes.
  const doors=Object.entries(unit.motion?.doors??{}).sort(([a],[b])=>a.localeCompare(b)).map(([id,v])=>[id,v.hinge??null,v.count??null,v.inset??null]);
  const hardwareSignature=JSON.stringify([signature,doors,unit.fixings??null]);
  const record=unit.panelMachining?.[key];
  const front=['Doors','Drawer front','Plinth','Cornice','Corner filler'].includes(part.name);
  return {core:boardCore(unit.material,front?unit.finishes?.front??unit.finishes?.body:unit.finishes?.body),key,label,rowIndex,copy,part,signature,hardwareSignature,faceA,faceB,datum,outline,record,operations:record?.operations??[],roundShape,legacyHoles:size.solid?(unit.panelHoles??[]):[]};
 }));
}
const fmt=(n:number)=>String(Math.round(n*1e6)/1e6);
export function featureDepth(op:MachiningOperation,thickness:number){return op.kind==='mark'?0:op.through?thickness:op.depth;}
export function featureSize(op:MachiningOperation){return op.kind==='circle'?'Dia '+fmt(op.diameter)+' mm':op.kind==='mark'?'Position mark':fmt(op.width)+' x '+fmt(op.height)+' mm';}
export function featureLabel(op:MachiningOperation){return op.purpose.trim()||({circle:'Round hole',rectangle:'Rectangular cut-out / pocket',groove:'Groove',mark:'Location mark'}[op.kind]);}
export function featureDescription(op:MachiningOperation,thickness:number){return featureLabel(op)+' | Face '+op.face+' | X '+fmt(op.x)+' Y '+fmt(op.y)+' mm | '+featureSize(op)+' | '+(op.kind==='mark'?'REFERENCE ONLY':op.through?'THROUGH '+fmt(thickness)+' mm':'BLIND '+fmt(op.depth)+' mm deep')+(op.kind==='mark'?'':op.edged?' | Internal edging: matching finish':' | Exposed core');}
export function featureLayer(op:MachiningOperation,i:number,thickness:number){return 'M'+(i+1)+'-FACE-'+op.face+'-'+op.kind.toUpperCase()+'-'+(op.kind==='mark'?'MARK':op.through?'THROUGH':'BLIND')+'-D'+fmt(featureDepth(op,thickness))+(op.kind==='mark'?'':op.edged?'-EDGED':'-RAW')+'-'+featureLabel(op).toUpperCase().replace(/[^A-Z0-9-]+/g,'-').slice(0,28);}
export function featureRect(op:MachiningOperation):Point[]{const a=op.x-op.width/2,b=op.y-op.height/2,c=op.x+op.width/2,d=op.y+op.height/2;return [[a,b],[c,b],[c,d],[a,d]];}
export function featureMark(op:MachiningOperation,w:number,h:number):[Point,Point][]{const r=Math.min(3,w/30,h/30);return [[[Math.max(0,op.x-r),op.y],[Math.min(w,op.x+r),op.y]],[[op.x,Math.max(0,op.y-r)],[op.x,Math.min(h,op.y+r)]]];}
function inOutline(panel:MachiningPanel,x:number,y:number){
 const {length:w,width:h}=panel.part;
 if(x<0||y<0||x>w||y>h)return false;
 const s=panel.roundShape;if(!s)return true;
 return (s.corners?.length?s.corners:[s.corner]).every(c=>{const px=c.endsWith('left')?x:w-x,py=c.startsWith('bottom')?y:h-y;return px>=s.radius||py>=s.radius||Math.hypot(s.radius-px,s.radius-py)<=s.radius+1e-7;});
}
export function validateFeature(panel:MachiningPanel,op:MachiningOperation):string|null{
 if(!['circle','rectangle','groove','mark'].includes(op.kind)||!['A','B'].includes(op.face)||![op.x,op.y].every(Number.isFinite))return 'Invalid feature or position.';
 if(op.kind==='mark')return inOutline(panel,op.x,op.y)?null:'The mark must be inside the panel.';
 if(!op.through&&(!Number.isFinite(op.depth)||op.depth<=0||op.depth>=panel.part.thickness))return 'Blind depth must be greater than zero and less than '+fmt(panel.part.thickness)+' mm. Use Through for a full cut.';
 if(op.kind==='circle'){if(!Number.isFinite(op.diameter)||op.diameter<=0)return 'Enter a positive hole diameter.';}
 else if(![op.width,op.height].every(n=>Number.isFinite(n)&&n>0))return 'Enter positive X and Y sizes.';
 const r=op.kind==='circle'?op.diameter/2:op.width/2,t=op.kind==='circle'?op.diameter/2:op.height/2;
 return [[op.x-r,op.y-t],[op.x+r,op.y-t],[op.x+r,op.y+t],[op.x-r,op.y+t]].every(([x,y])=>inOutline(panel,x,y))?null:'The entire feature must fit inside the panel outline.';
}
export function panelMachiningIssues(panel:MachiningPanel){
 if(!panel.operations.length)return [];
 const issues:string[]=[];
 if(panel.record?.signature!==panel.signature)issues.push('Panel dimensions, shape or arrangement changed. Review the features before export.');
 panel.operations.forEach((op,i)=>{const issue=validateFeature(panel,op);if(issue)issues.push('M'+(i+1)+': '+issue);
  if(op.hardwareSignature&&op.hardwareSignature!==panel.hardwareSignature)issues.push('M'+(i+1)+': hardware settings or geometry changed. Regenerate the hardware drilling pattern before export.');
 });
 return issues;
}
export function assertMachiningReady(design:ReferenceDesign){
 const plan=floorPlan(design);if(!plan)return;
 for(const {unit,size,index} of plan.items){
  if(!unit.panelMachining)continue;
  const panels=machiningPanels(unit,size,plan.fillers.filter(f=>f.owner===index));
  for(const key of Object.keys(unit.panelMachining)){const record=unit.panelMachining[key];if(record.operations?.length&&!panels.some(p=>p.key===key))throw new Error('Unit '+(index+1)+': a machined panel was removed. Open Dissect and review or remove its saved machining.');}
  for(const p of panels){const issues=panelMachiningIssues(p);if(issues.length)throw new Error('Unit '+(index+1)+' / '+p.label+': '+issues[0]+' Open Dissect to review.');}
 }
}

// The reference face datum is shared by the 2D view, reverse face, PDF and CNC.
// Gables, dividers, inset backs and corner fillers have X as height.
export function isUprightMachiningDatum(panel:Pick<MachiningPanel,'key'>){
 return /^(gable|inset-back|divider|corner-filler):/.test(panel.key);
}
export function centreDimensions(panel:Pick<MachiningPanel,'key'|'part'>,point:{x:number;y:number}){
 const upright=isUprightMachiningDatum(panel),w=upright?panel.part.width:panel.part.length,h=upright?panel.part.length:panel.part.width;
 const left=upright?point.y:point.x,bottom=upright?point.x:point.y;
 const horizontal=panel.part.name==='Top panel'||panel.part.name==='Bottom panel'||panel.part.name==='Fixed shelves'||panel.part.name.toLowerCase().includes('worktop');
 return {left,right:w-left,bottom,top:h-bottom,width:w,height:h,horizontal,nearLabel:horizontal?'Front':'Bottom',farLabel:horizontal?'Back':'Top'};
}
export function centreDimensionText(panel:Pick<MachiningPanel,'key'|'part'>,point:{x:number;y:number}){
 const d=centreDimensions(panel,point);
 return 'Left '+fmt(d.left)+' | Right '+fmt(d.right)+' | '+d.nearLabel+' '+fmt(d.bottom)+' | '+d.farLabel+' '+fmt(d.top)+' mm to centre';
}

import {drawingCutParts,floorPlan,panelProfile,drawerFace,drawerFaceOutline,internalDrawerBank,hangingRailLayout,HANGING_RAIL_MOUNT_PITCH,HANGING_RAIL_PILOT_DIAMETER,HANGING_RAIL_PILOT_DEPTH,type ReferenceDesign,type UnitDimensions} from './quickDrawings';

export type MachiningKind='circle'|'rectangle'|'groove'|'mark';
export type MachiningFace='A'|'B';
export type MachiningOperation={id:string;kind:MachiningKind;face:MachiningFace;purpose:string;x:number;y:number;diameter:number;width:number;height:number;through:boolean;depth:number;edged?:boolean;angle?:number;radius?:number;roundStart?:boolean;roundEnd?:boolean;hardwareSource?:string;hardwareSignature?:string;hardwarePartNumber?:string;hardwarePattern?:{x:number;y:number;diameter:number;depth:number}[]};
export type PanelMachiningRecord={signature:string;label:string;operations:MachiningOperation[]};
export type PanelMachiningMap=Record<string,PanelMachiningRecord>;
type Point=[number,number];
type CutPart=ReturnType<typeof drawingCutParts>[number];
type Filler={height:number;width:number;thickness:number;auto?:boolean;fixingReturn?:boolean};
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
export function cleanPanelName(name:string){return name.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,100);}
export function renameDrawingPanel(design:ReferenceDesign,unitIndex:number,panelKey:string,name:string):ReferenceDesign{
 const plan=floorPlan(design),item=plan?.items[unitIndex];
 if(!plan||!item||!machiningPanels(item.unit,item.size,plan.fillers.filter(f=>f.owner===unitIndex)).some(p=>p.key===panelKey))return design;
 const names={...item.unit.panelNames},value=cleanPanelName(name);
 if(value)names[panelKey]=value;else delete names[panelKey];
 if(JSON.stringify(names)===JSON.stringify(item.unit.panelNames??{}))return design;
 const update=(unit:ReferenceDesign)=>({...unit,panelNames:names});
 return unitIndex===0?update(design):{...design,adjacentUnits:(design.adjacentUnits??[]).map((u,i)=>i===unitIndex-1?update(u):u)};
}
/** Derived operations follow the current rail, never become stale saved manual data. */
export function isHangingRailDrilling(op:Pick<MachiningOperation,'id'>){return op.id.startsWith('hanging-rail-pilot:');}
export function hangingRailDrilling(unit:ReferenceDesign,size:UnitDimensions,key:string):MachiningOperation[]{
 const rail=hangingRailLayout(unit,size);
 if(!rail||!unit.hangingRail||!/^gable:[12]$/.test(key))return [];
 const diameter=unit.hangingRail.pilotDiameter??HANGING_RAIL_PILOT_DIAMETER;
 const depth=unit.hangingRail.pilotDepth??HANGING_RAIL_PILOT_DEPTH;
 return [-1,1].map((side,i)=>({id:'hanging-rail-pilot:'+key+':'+i,kind:'circle',face:'A',purpose:'Hanging rail end mount pilot '+(i+1),x:rail.y,y:rail.fromFront+side*HANGING_RAIL_MOUNT_PITCH/2,diameter,depth,width:0,height:0,through:false,edged:false}));
}
// A routed drawer pull lives in the board's outline, not in the manual
// drilling operation list. Include it even on a newly installed drawer.
export function hasBoardGeometryOverrides(unit:ReferenceDesign,size:UnitDimensions){
 return Boolean(unit.panelMachining||(size.solid&&unit.panelHoles?.length)||(!size.solid&&unit.drawerFaces?.some(face=>face?.style==='notch')));
}
export function requiresMachinedBoard(panel:MachiningPanel){
 return panel.operations.length>0||panel.legacyHoles.length>0||(panel.part.name==='Drawer front'&&panel.outline.length>4);
}
export function machiningPanels(unit:ReferenceDesign,size:UnitDimensions,fillers:Filler[]=[]):MachiningPanel[]{
 const rows=drawingCutParts(unit,size,fillers),totals:Record<string,number>={},seen:Record<string,number>={};
 for(const p of rows){const g=groupKey(p,size.solid);totals[g]=(totals[g]??0)+p.quantity;}
 const context=size.solid?null:[size.width,size.height,size.depth,size.thickness,size.backThickness,size.leftHeight,size.rightHeight,size.shelfLevels,size.doors,unit.doorHandles??[],unit.drawers??'0',unit.drawerMode??'',unit.drawerZone??'',unit.drawerOffset??'',unit.drawerGap??'',unit.custom?unit.pieces??[]:null,unit.trim??null,...(unit.drawerMode==='internal'&&unit.internalDrawers?[unit.internalDrawers]:[]),...(unit.drawerHeights?[unit.drawerHeights,unit.drawerBoxDepth??null]:[]),...(unit.drawerGroups?[unit.drawerGroups]:[]),...(unit.drawerExternalFlush&&unit.drawerMode==='external'?['external-flush']:[]),...(unit.doorLayout&&size.doors?[unit.doorLayout]:[])];
 return rows.flatMap((part,rowIndex)=>Array.from({length:part.quantity},(_,copy)=>{
  const group=groupKey(part,size.solid),n=(seen[group]??0)+1;seen[group]=n;
  const key=group+':'+n;
  let label=part.name+(totals[group]>1?' '+n:'');
  let faceA='Reference face',faceB='Opposite face',datum='X along panel length; Y along panel width, from the labelled corner.';
  if(group==='gable'){label=n===1?'Left gable':'Right gable';faceA='Cabinet interior';faceB='Cabinet exterior';datum='X from carcass base toward top; Y from front toward back.';}
  else if(['Top panel','Bottom panel','Fixed shelves'].includes(part.name)){if(part.name==='Fixed shelves')label='Shelf '+n+' (bottom to top)';faceA='Top face';faceB='Underside';datum='X from cabinet left to right; Y from panel front to back.';}
  else if(part.name==='Inset back'){faceA='Cabinet interior';faceB='Rear face';datum='X from bottom to top; Y from left to right.';}
  else if(part.name==='Doors'){label=totals[group]===2?(n===1?'Left door':'Right door'):'Door '+n;faceA='Door front';faceB='Door back / hinge face';datum='X from left edge to right; Y from bottom to top, as referenced from front.';}
  else if(part.name.startsWith('Door frame ')){faceA='Frame front';faceB='Frame back';datum='X from left edge to right; Y from bottom to top, as referenced from front.';}
  else if(part.name==='Drawer front'){label='Drawer front '+n+' (top to bottom)';faceA='Visible front';faceB='Inside face';datum='X from left to right; Y from bottom to top.';}
  else if(size.solid){label=unit.componentName?.trim()||part.name;faceA=unit.type==='worktop'?'Top face':'Reference front face';faceB=unit.type==='worktop'?'Underside':'Reverse face';datum=unit.type==='worktop'?'X from left; Y from front.':'X from left; Y from bottom.';}
  else if(part.name==='Plinth'||part.name==='Cornice'){faceA='Visible front';faceB='Back face';datum='X along length; Y from bottom edge.';}
  else if(part.name==='Left drawer hinge filler'||part.name==='Right drawer hinge filler'){faceA='Runner mounting face';faceB='Gable face';datum='X from bottom to top; Y from front toward back.';}
  else if(part.name==='Divider'){faceA='Left face';faceB='Right face';datum='X from bottom to top; Y from front toward back.';}
  else if(part.name==='Corner filler'){faceA='Visible front';faceB='Rear face';datum='X from bottom to top; Y across filler width.';}
  else if(part.name==='Corner filler fixing return'){faceA='Fixing face';faceB='Opposite face';datum='X from bottom to top; Y along fixing return depth.';}
  const customName=unit.panelNames?.[key];
  if(typeof customName==='string'&&customName.trim())label=cleanPanelName(customName)||label;
  const roundShape=size.solid&&unit.panelShape?.type==='round'?unit.panelShape:undefined;
  const outline:Point[]=part.name==='Drawer front'&&!unit.custom?drawerFaceOutline(drawerFace(unit,n-1),part.length,part.width):roundShape?(panelProfile(unit,size)?.points??[[0,0],[part.length,0],[part.length,part.width],[0,part.width]]):[[0,0],[part.length,0],[part.length,part.width],[0,part.width]];
  const signature=JSON.stringify([unit.type,group,n,totals[group],part.length,part.width,part.thickness,part.note,context,...(part.name==='Drawer front'&&outline.length>4?[outline]:[]),size.solid?unit.panelShape??null:null,size.solid?Boolean(unit.upsideDown):false]);
  // Motion animation is deliberately excluded. Changes to hardware position,
  // count, type or fixings invalidate generated machining without touching manual holes.
  const doors=Object.entries(unit.motion?.doors??{}).sort(([a],[b])=>a.localeCompare(b)).map(([id,v])=>[id,v.hinge??null,v.count??null,v.inset??null]);
  const hardwareSignature=JSON.stringify([signature,doors,unit.fixings??null]);
  const record=unit.panelMachining?.[key];
  const front=['Doors','Drawer front','Plinth','Cornice','Corner filler'].includes(part.name)||part.name.startsWith('Door frame ');
  return {core:boardCore(unit.material,front?unit.finishes?.front??unit.finishes?.body:unit.finishes?.body),key,label,rowIndex,copy,part:{...part,edgingSizes:unit.panelEdging?.[key]??part.edgingSizes},signature,hardwareSignature,faceA,faceB,datum,outline,record,operations:[...(record?.operations??[]).filter(op=>!isHangingRailDrilling(op)),...hangingRailDrilling(unit,size,key)],roundShape,legacyHoles:size.solid?(unit.panelHoles??[]):[]};
 }));
}
const fmt=(n:number)=>String(Math.round(n*1e6)/1e6);
export function featureDepth(op:MachiningOperation,thickness:number){return op.kind==='mark'?0:op.through?thickness:op.depth;}
export function featureSize(op:MachiningOperation){return op.kind==='circle'?'Dia '+fmt(op.diameter)+' mm':op.kind==='mark'?'Position mark':fmt(op.width)+' x '+fmt(op.height)+' mm'+(op.angle?' | '+fmt(op.angle)+' deg':'')+(op.kind==='groove'&&(op.roundStart||op.roundEnd)?' | '+(op.roundStart?'Round':'Square')+'/'+(op.roundEnd?'Round':'Square')+' ends R'+fmt(op.radius??op.height/2):op.kind==='rectangle'&&op.radius?' | R'+fmt(op.radius):'');}
export function featureLabel(op:MachiningOperation){return op.purpose.trim()||({circle:'Round hole',rectangle:'Rectangular cut-out / pocket',groove:'Groove',mark:'Location mark'}[op.kind]);}
export function featureDescription(op:MachiningOperation,thickness:number){return featureLabel(op)+' | Face '+op.face+' | X '+fmt(op.x)+' Y '+fmt(op.y)+' mm | '+featureSize(op)+' | '+(op.kind==='mark'?'REFERENCE ONLY':op.through?'THROUGH '+fmt(thickness)+' mm':'BLIND '+fmt(op.depth)+' mm deep')+(op.kind==='mark'?'':op.edged?' | Internal edging: matching finish':' | Exposed core');}
export function featureLayer(op:MachiningOperation,i:number,thickness:number){return 'M'+(i+1)+'-FACE-'+op.face+'-'+op.kind.toUpperCase()+'-'+(op.kind==='mark'?'MARK':op.through?'THROUGH':'BLIND')+'-D'+fmt(featureDepth(op,thickness))+(op.kind==='mark'?'':op.edged?'-EDGED':'-RAW')+'-'+featureLabel(op).toUpperCase().replace(/[^A-Z0-9-]+/g,'-').slice(0,28);}
export function featureRect(op:MachiningOperation):Point[]{const a=op.x-op.width/2,b=op.y-op.height/2,c=op.x+op.width/2,d=op.y+op.height/2;return [[a,b],[c,b],[c,d],[a,d]];}

// Analytic clockwise profile in the unmirrored machining datum. Width is
// the overall longitudinal length, height the transverse width. A round
// end with R = height/2 is a semicircle (two exact quarter arcs).
export type FeatureSegment={kind:'line';end:Point}|{kind:'arc';end:Point;centre:Point};
export function featureRadii(op:MachiningOperation):[number,number,number,number]{
 if(op.kind==='rectangle'){const r=op.radius??0;return [r,r,r,r];}
 if(op.kind==='groove'){const r=op.radius??op.height/2;return [op.roundStart?r:0,op.roundStart?r:0,op.roundEnd?r:0,op.roundEnd?r:0];}
 return [0,0,0,0];
}
export function featureHasProfile(op:MachiningOperation){
 return (op.kind==='rectangle'||op.kind==='groove')&&(Boolean(op.angle&&op.angle%360)||featureRadii(op).some(r=>r!==0));
}
export function featureOutline(op:MachiningOperation):{start:Point;segments:FeatureSegment[]}{
 const w=op.width,h=op.height,[bl,tl,tr,br]=featureRadii(op),angle=(op.angle??0)*Math.PI/180;
 const p=([x,y]:Point):Point=>[op.x+x*Math.cos(angle)-y*Math.sin(angle),op.y+x*Math.sin(angle)+y*Math.cos(angle)];
 const a=-w/2,b=-h/2,c=w/2,d=h/2;
 const start=p([a+bl,b]);let current=start;
 const segments:FeatureSegment[]=[];
 function line(q:Point){const end=p(q);if(Math.hypot(current[0]-end[0],current[1]-end[1])>1e-8){segments.push({kind:'line',end});current=end;}}
 function arc(q:Point,o:Point){const end=p(q);segments.push({kind:'arc',end,centre:p(o)});current=end;}
 if(bl>0)arc([a,b+bl],[a+bl,b+bl]);
 line([a,d-tl]);if(tl>0)arc([a+tl,d],[a+tl,d-tl]);
 line([c-tr,d]);if(tr>0)arc([c,d-tr],[c-tr,d-tr]);
 line([c,b+br]);if(br>0)arc([c-br,b],[c-br,b+br]);
 line([a+bl,b]);
 return {start,segments};
}
// The mesh/PDF use sampled contours; DXF and BPP retain true arc segments.
export function featureContour(op:MachiningOperation):Point[]{
 if(op.kind==='circle')return Array.from({length:96},(_,i):Point=>{const a=i*Math.PI*2/96;return [op.x+op.diameter/2*Math.cos(a),op.y+op.diameter/2*Math.sin(a)];});
 if(!featureHasProfile(op))return featureRect(op);
 const outline=featureOutline(op),points:Point[]=[outline.start];let from=outline.start;
 for(const seg of outline.segments){
  if(seg.kind==='arc'){
   const [cx,cy]=seg.centre,r=Math.hypot(from[0]-cx,from[1]-cy),a=Math.atan2(from[1]-cy,from[0]-cx),end=Math.atan2(seg.end[1]-cy,seg.end[0]-cx);
   let sweep=end-a;while(sweep>=0)sweep-=Math.PI*2;
   // Include exact cardinal extrema, so the bounding box is never rounded inwards.
   const fractions=Array.from({length:24},(_,i)=>(i+1)/24);
   for(let k=-8;k<=8;k++){const f=(k*Math.PI/2-a)/sweep;if(f>1e-9&&f<1-1e-9)fractions.push(f);}
   fractions.sort((u,v)=>u-v);
   for(const f of fractions)points.push(f===1?seg.end:[cx+r*Math.cos(a+sweep*f),cy+r*Math.sin(a+sweep*f)]);
  }else points.push(seg.end);
  from=seg.end;
 }
 return points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>1e-8).filter((p,i)=>!i||i!==points.length-1||Math.hypot(p[0]-points[0][0],p[1]-points[0][1])>1e-8);
}
export function featureBounds(op:MachiningOperation):[number,number,number,number]{
 if(op.kind==='mark')return [op.x,op.y,op.x,op.y];
 if(op.kind==='circle')return [op.x-op.diameter/2,op.y-op.diameter/2,op.x+op.diameter/2,op.y+op.diameter/2];
 const p=featureContour(op);return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
}
export function featureAreaPerimeter(op:MachiningOperation){
 if(op.kind==='mark')return {area:0,perimeter:0};
 if(op.kind==='circle')return {area:Math.PI*(op.diameter/2)**2,perimeter:Math.PI*op.diameter};
 const radii=featureRadii(op),sum=radii.reduce((a,b)=>a+b,0),squares=radii.reduce((a,b)=>a+b*b,0);
 return {area:op.width*op.height-(1-Math.PI/4)*squares,perimeter:2*(op.width+op.height)-(2-Math.PI/2)*sum};
}
export function grooveEndpoints(op:MachiningOperation):{start:Point;end:Point}{
 const a=(op.angle??0)*Math.PI/180,dx=Math.cos(a)*op.width/2,dy=Math.sin(a)*op.width/2;
 return {start:[op.x-dx,op.y-dy],end:[op.x+dx,op.y+dy]};
}
// Conservative footprint check mirrors the 3D mesh restrictions. Do not
// pretend an overlapping or edge-breaking pocket is a verified operation.
export function featurePlacementIssue(panel:MachiningPanel,op:MachiningOperation,others:MachiningOperation[]=panel.operations):string|null{
 const invalid=validateFeature(panel,op);if(invalid)return invalid;
 if(op.kind==='mark')return null;
 const [a,b,c,d]=featureBounds(op),eps=1e-5;
 if(a<=eps||b<=eps||c>=panel.part.length-eps||d>=panel.part.width-eps)return 'Feature touches a panel edge; edge-breakout machining requires a separate profile.';
 const overlaps=([x,y,X,Y]:[number,number,number,number])=>a<=X+eps&&c>=x-eps&&b<=Y+eps&&d>=y-eps;
 for(const old of others)if(old.id!==op.id&&old.kind!=='mark'&&!validateFeature(panel,old)&&overlaps(featureBounds(old)))return 'Feature footprints overlap or touch ('+featureLabel(old)+'). Review clearance.';
 if(panel.legacyHoles.some(h=>overlaps([h.x-h.diameter/2,h.y-h.diameter/2,h.x+h.diameter/2,h.y+h.diameter/2])))return 'Feature overlaps or touches an existing through-hole.';
 return null;
}
export function featureMark(op:MachiningOperation,w:number,h:number):[Point,Point][]{const r=Math.min(3,w/30,h/30);return [[[Math.max(0,op.x-r),op.y],[Math.min(w,op.x+r),op.y]],[[op.x,Math.max(0,op.y-r)],[op.x,Math.min(h,op.y+r)]]];}
function inOutline(panel:MachiningPanel,x:number,y:number){
 const {length:w,width:h}=panel.part;
 if(x<0||y<0||x>w||y>h)return false;
 if(panel.part.name==='Drawer front'&&panel.outline.length===8){const left=panel.outline[5][0],right=panel.outline[4][0],bottom=panel.outline[4][1];if(x>left&&x<right&&y>bottom)return false;}
 const s=panel.roundShape;if(!s)return true;
 return (s.corners?.length?s.corners:[s.corner]).every(c=>{const px=c.endsWith('left')?x:w-x,py=c.startsWith('bottom')?y:h-y;return px>=s.radius||py>=s.radius||Math.hypot(s.radius-px,s.radius-py)<=s.radius+1e-7;});
}
export function validateFeature(panel:MachiningPanel,op:MachiningOperation):string|null{
 if(!['circle','rectangle','groove','mark'].includes(op.kind)||!['A','B'].includes(op.face)||![op.x,op.y].every(Number.isFinite))return 'Invalid feature or position.';
 if(op.kind==='mark')return inOutline(panel,op.x,op.y)?null:'The mark must be inside the panel.';
 if(!op.through&&(!Number.isFinite(op.depth)||op.depth<=0||op.depth>=panel.part.thickness))return 'Blind depth must be greater than zero and less than '+fmt(panel.part.thickness)+' mm. Use Through for a full cut.';
 if(op.kind==='circle'){if(!Number.isFinite(op.diameter)||op.diameter<=0)return 'Enter a positive hole diameter.';}
 else if(![op.width,op.height].every(n=>Number.isFinite(n)&&n>0))return 'Enter positive X and Y sizes.';
 if(op.kind!=='circle'){
  const [bl,tl,tr,br]=featureRadii(op);
  if(op.kind==='groove'&&(op.roundStart||op.roundEnd)&&op.radius!==undefined&&op.radius<=0)return 'Rounded ends need a positive radius or automatic half-width radius.';
  if(![op.angle??0,bl,tl,tr,br].every(Number.isFinite)||[bl,tl,tr,br].some(r=>r<0)||bl+tl>op.height+1e-8||tr+br>op.height+1e-8||tl+tr>op.width+1e-8||bl+br>op.width+1e-8)return 'Corner/end radius exceeds the profile dimensions.';
 }
 const [a,b,c,d]=featureBounds(op);
 if(panel.part.name==='Drawer front'&&panel.outline.length===8&&c>panel.outline[5][0]&&a<panel.outline[4][0]&&d>panel.outline[4][1])return 'The feature overlaps the drawer pull notch.';
 // Conservative bounds for curved panel corners; no geometry outside the panel.
 return [[a,b],[c,b],[c,d],[a,d]].every(([x,y])=>inOutline(panel,x,y))?null:'The entire feature must fit inside the panel outline.';
}
export function panelMachiningIssues(panel:MachiningPanel){
 if(!panel.operations.length)return [];
 const issues:string[]=[];
 if(panel.record?.operations.some(op=>!isHangingRailDrilling(op))&&panel.record.signature!==panel.signature)issues.push('Panel dimensions, shape or arrangement changed. Review the features before export.');
 panel.operations.forEach((op,i)=>{const issue=isHangingRailDrilling(op)?featurePlacementIssue(panel,op):validateFeature(panel,op);if(issue)issues.push('M'+(i+1)+': '+issue);
  if(op.hardwareSignature&&op.hardwareSignature!==panel.hardwareSignature)issues.push('M'+(i+1)+': hardware settings or geometry changed. Regenerate the hardware drilling pattern before export.');
 });
 return issues;
}
export function assertMachiningReady(design:ReferenceDesign,scope?:NonNullable<ReturnType<typeof floorPlan>>){
 const plan=scope??floorPlan(design);if(!plan)return;
 for(const {unit,size,index} of plan.items){
  const bank=internalDrawerBank(unit,size);
  if(bank&&!bank.valid)throw new Error('Unit '+(index+1)+': internal drawer fillers or spacing do not fit.');
  if(bank?.shelfConflict)throw new Error('Unit '+(index+1)+': a shelf crosses the internal drawer bank. Adjust the shelf or drawer section before manufacture.');
  if(unit.hangingRail&&!hangingRailLayout(unit,size))throw new Error('Unit '+(index+1)+': hanging rail does not fit. Adjust or remove it before export.');
  const panels=machiningPanels(unit,size,plan.fillers.filter(f=>f.owner===index));
  for(const key of Object.keys(unit.panelMachining??{})){const record=unit.panelMachining![key];if(record.operations?.length&&!panels.some(p=>p.key===key))throw new Error('Unit '+(index+1)+': a machined panel was removed. Open Dissect and review or remove its saved machining.');}
  for(const p of panels){const issues=panelMachiningIssues(p);if(issues.length)throw new Error('Unit '+(index+1)+' / '+p.label+': '+issues[0]+' Open Dissect to review.');}
 }
}

// The reference face datum is shared by the 2D view, reverse face, PDF and CNC.
// Gables, dividers, inset backs and corner fillers have X as height.
export function isUprightMachiningDatum(panel:Pick<MachiningPanel,'key'>){
 return /^(gable|inset-back|divider|corner-filler|corner-filler-fixing-return|left-drawer-hinge-filler|right-drawer-hinge-filler):/.test(panel.key);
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



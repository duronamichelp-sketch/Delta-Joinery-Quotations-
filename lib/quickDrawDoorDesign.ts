import {doorFronts,doorHandleSide,drawerFronts,drawerGroupUnits,drawerFrontZ,internalDrawerBank,unitDimensions,type DoorHardwareDesign,type DoorLayout,type HandleSide,type ReferenceDesign,type UnitDimensions} from './quickDrawings';
import {doorMotion,hingeTypes,movingParts,isBlumHingeType,type HingeType} from './quickDrawMotion';
import {featurePlacementIssue,machiningPanels,type MachiningOperation,type PanelMachiningMap} from './quickDrawMachining';
import {parseDrillRows} from './quickDrawHardwareDrilling';
import {blumHingeCad} from './blumHardware';

export type DoorLeafDesign=DoorHardwareDesign & {handleSide:HandleSide;hingeType:HingeType;hingeCount:number;hingeInset:number};
export type DoorDesign={count:0|1|2;layout:DoorLayout;leaves:DoorLeafDesign[]};
const round=(n:number)=>Math.round(n*1e6)/1e6;
const own=(op:MachiningOperation)=>op.id.startsWith('door-designer:');

export function initialDoorDesign(unit:ReferenceDesign,size:UnitDimensions):DoorDesign{
 const count=(size.doors===2?2:1) as 1|2;
 const layout=unit.doorLayout??{mode:'external',widthClearance:5,heightClearance:5,setback:0};
 const parts=movingParts(unit,size);
 const leaves=Array.from({length:2},(_,i):DoorLeafDesign=>{
  const id='door-'+i,p=parts.find(p=>p.id===id),height=p?.height??size.height-5,width=p?.width??size.width/count-5;
  const motion=p?doorMotion(unit,p):undefined,hw=unit.doorHardware?.[id];
  return {handleSide:doorHandleSide(unit,i),hingeType:motion?.hinge??'standard',hingeCount:motion?.count||Math.max(2,Math.min(8,Math.ceil(height/600))),hingeInset:motion?.inset??Math.min(100,height/3),
   handle:hw?.handle??{count:0,edgeOffset:Math.min(50,width/4),centreY:round(height/2),pitch:96,orientation:'vertical',diameter:5},
   hinge:hw?.hinge??{enabled:false,cupOffset:Math.min(22,width*.2),cupDiameter:35,cupDepth:12,partNumber:'',pilotRows:''}};
 });
 return {count,layout:{...layout},leaves};
}

// Designer holes are explicit machining records, not inferred manufacturer templates.
export function applyDoorDesign(unit:ReferenceDesign,design:DoorDesign,fillers:{height:number;width:number;thickness:number}[]=[]):{unit?:ReferenceDesign;error?:string;count?:number}{
 try{
  const before=unitDimensions(unit);
  if(!before||before.solid||unit.custom||unit.locked)throw Error('Select an unlocked standard cabinet or wardrobe.');
  const {count,layout,leaves}=design;
  const frame=layout.frame;
  if(![0,1,2].includes(count)||!['external','internal'].includes(layout.mode)||![layout.widthClearance,layout.heightClearance,layout.setback].every(Number.isFinite)||layout.widthClearance<=0||layout.heightClearance<=0||layout.setback<0)throw Error('Enter positive door clearances and a non-negative setback.');
  if(count&&frame&&count===2&&(leaves[0]?.handleSide!=='right'||leaves[1]?.handleSide!=='left'))throw Error('A double door frame needs the hinges on the outer jambs: left door hinged left, right door hinged right.');
  if(count&&Number(unit.drawers)>0&&drawerGroupUnits(unit).some(g=>g.unit.drawerMode!=='internal'))throw Error('Full-height doors would overlap the external drawer fronts. Remove or convert the external drawers first.');
  const models={...unit.hardwareModels?.doors},motion={...unit.motion?.doors},hardware:NonNullable<ReferenceDesign['doorHardware']>={},sides:NonNullable<ReferenceDesign['doorHandles']>=[];
  for(let i=0;i<count;i++){
   const leaf=leaves[i],id='door-'+i;if(!leaf)throw Error('Missing door settings.');
   if(!['left','right'].includes(leaf.handleSide)||!hingeTypes.some(h=>h.id===leaf.hingeType)||!Number.isInteger(leaf.hingeCount)||leaf.hingeCount<1||leaf.hingeCount>8||!Number.isFinite(leaf.hingeInset)||leaf.hingeInset<0)throw Error('Check hinge side, count and top/bottom offset.');
   sides[i]=leaf.handleSide;hardware[id]={handle:{...leaf.handle},hinge:{...leaf.hinge}};
   const blum=isBlumHingeType(leaf.hingeType)&&!frame;
   if(blum)models[id]=blumHingeCad.id;
   else if(leaf.hingeType==='none'||frame||unit.motion?.doors?.[id]?.hinge!==leaf.hingeType)delete models[id];
   motion[id]={...motion[id],angle:blum?90:0,hinge:leaf.hingeType,count:leaf.hingeCount,inset:leaf.hingeInset};
  }
  for(const id of Object.keys(motion))if(/^door-[01]$/.test(id)&&!hardware[id])delete motion[id];
  for(const id of Object.keys(models))if(/^door-[01]$/.test(id)&&!hardware[id])delete models[id];
  const next:ReferenceDesign={...unit,doors:String(count),doorLayout:count?{...layout}:undefined,doorHandles:sides,doorHardware:hardware,hardwareModels:{...unit.hardwareModels,doors:models},motion:{...unit.motion,doors:motion}};
  const size=unitDimensions(next);if(!size||doorFronts(size).length!==count)throw Error(frame?'The frame, door clearances or setback do not fit. For inset doors the frame depth must accommodate both setback and leaf thickness.':'The doors or inset setback do not fit this cabinet.');
  if(count&&layout.mode==='internal'&&Number(next.drawers)>0){
   const bank=internalDrawerBank(next,size);
   if(!drawerFronts(next,size).length||drawerFrontZ(next,size)<layout.setback-(frame?.depth??0)+size.thickness+5)throw Error('Internal doors need extra clearance in front of the drawer stack. Increase its setback before fitting these doors.');
  }
  if(count&&frame&&Number(next.drawers)>0){
   const fronts=drawerFronts(next,size);
   if(fronts.some(p=>p.x<frame.jambWidth||p.x+p.width>size.width-frame.jambWidth||p.y<frame.headWidth||p.y+p.height>size.height-frame.bottomWidth))throw Error('The drawer fronts do not clear the frame opening. Adjust the frame or drawer stack.');
  }
  const panels=machiningPanels(next,size,fillers),parts=movingParts(next,size).filter(p=>p.kind==='door'),oldPanels=machiningPanels(unit,before,fillers);
  const map:PanelMachiningMap={...unit.panelMachining};let total=0;
  // Never discard manually authored or separately generated machining when a leaf is removed.
  for(const old of oldPanels.filter(p=>p.part.name==='Doors'||p.part.name.startsWith('Door frame '))){
   if(!panels.some(p=>p.key===old.key)&&old.record?.operations.some(op=>!own(op)))throw Error(old.label+': remove unrelated machining in Dissect before deleting this door.');
   if(!panels.some(p=>p.key===old.key))delete map[old.key];
   else if(old.part.name.startsWith('Door frame ')&&old.record?.operations.length&&panels.find(p=>p.key===old.key)?.signature!==old.record.signature)throw Error(old.label+': review existing frame machining in Dissect before changing its dimensions.');
  }
  for(let i=0;i<parts.length;i++){
   const p=parts[i],leaf=leaves[i],panel=panels.find(x=>x.key==='doors:'+(i+1));
   if(!panel)throw Error('Door geometry could not be matched to the cutting list.');
   const prior=panel.record,ops=(prior?.operations??[]).filter(op=>!own(op));
   if(prior&&prior.signature!==panel.signature&&ops.length)throw Error(panel.label+': review existing manual or hardware drilling in Dissect before changing geometry.');
   const add=(op:MachiningOperation)=>{
    if(next.trim?.doorStyle&&next.trim.doorStyle!=='flat')throw Error('Door designer drilling is available on flat doors only. Verify profiled rails in Dissect.');
    const issue=featurePlacementIssue(panel,op,ops);if(issue)throw Error(panel.label+' — '+op.purpose+': '+issue);
    ops.push(op);total++;
   };
   const circle=(id:string,purpose:string,x:number,y:number,diameter:number,depth:number,through:boolean,face:'A'|'B',hinge=false):MachiningOperation=>({id:'door-designer:'+p.id+':'+id,purpose,kind:'circle',face,x:round(x),y:round(y),diameter,depth,through,width:0,height:0,edged:false,...(hinge?{hardwareSource:'hinge:'+leaf.hingeType,hardwareSignature:panel.hardwareSignature,hardwarePartNumber:leaf.hinge.partNumber.trim()}: {})});
   const h=leaf.handle;
   if(![0,1,2].includes(h.count)||!['horizontal','vertical'].includes(h.orientation)||![h.edgeOffset,h.centreY,h.pitch,h.diameter].every(Number.isFinite)||h.diameter<=0||h.edgeOffset<0||h.centreY<0||h.pitch<=0)throw Error(panel.label+': invalid handle settings.');
   if(h.count){
    const x=leaf.handleSide==='left'?h.edgeOffset:p.width-h.edgeOffset;
    for(let j=0;j<h.count;j++){
     const delta=h.count===1?0:(j===0?-h.pitch/2:h.pitch/2);
     add(circle('handle-'+j,'Handle fixing '+(j+1),x+(h.orientation==='horizontal'?delta:0),h.centreY+(h.orientation==='vertical'?delta:0),h.diameter,size.thickness,true,'A'));
    }
   }
   const hinge=leaf.hinge,m=doorMotion(next,p);
   if(!Number.isFinite(hinge.cupOffset)||hinge.cupOffset<=0||hinge.cupOffset>=p.width||leaf.hingeInset>p.height/2||m.count>1&&leaf.hingeInset===p.height/2)throw Error(panel.label+': hinge centres do not fit the door.');
   if(hinge.enabled&&m.count){
    if(!hinge.partNumber.trim())throw Error(panel.label+': enter the actual hinge part number before machining.');
    if(![hinge.cupDiameter,hinge.cupDepth].every(n=>Number.isFinite(n)&&n>0))throw Error(panel.label+': enter the measured cup diameter and blind depth.');
    const rows=hinge.pilotRows.trim()?parseDrillRows(hinge.pilotRows):[];
    const xFromEdge=(n:number)=>p.hingeSide==='right'?p.width-n:n;
    m.positions.forEach((y,j)=>{
     add(circle('cup-'+j,'Hinge '+(j+1)+' cup',xFromEdge(hinge.cupOffset),y,hinge.cupDiameter,hinge.cupDepth,false,'B',true));
     rows.forEach((r,k)=>add(circle('pilot-'+j+'-'+k,'Hinge '+(j+1)+' pilot '+(k+1),xFromEdge(r.x),y+r.y,r.diameter,r.depth,false,'B',true)));
    });
   }
   if(ops.length)map[panel.key]={signature:panel.signature,label:panel.label,operations:ops};
   else delete map[panel.key];
  }
  return {unit:{...next,panelMachining:map},count:total};
 }catch(error){return {error:error instanceof Error?error.message:'Door configuration could not be applied.'};}
}


import {drawerFace,drawerFronts,drawerSection,drawerGroupUnits,drawerUsesOpening,drawerFrontZ,internalDrawerBank,unitDimensions,type DrawerGroup,type ReferenceDesign,type UnitDimensions} from './quickDrawings';
import {drawerBoxGeometry,movingParts} from './quickDrawMotion';
import {blumRunnerPair} from './blumHardware';

export type DrawerStackDesign={preset?:boolean;independent?:boolean;groupIndex?:number;sourceSlots?:(number|null)[];accessoryPosition?:'above'|'below';faces?:ReferenceDesign['drawerFaces'];capShelf?:boolean;inserts?:ReferenceDesign['drawerInserts'];mode:'internal'|'external';externalFlush?:boolean;heights:number[];gap:number;setback:number;leftFiller?:number;rightFiller?:number;boxDepth?:number;offset:number};
export type StagedDrawerStack={design:DrawerStackDesign;sourceIndex?:number;sourceId?:string};
/** New staged installs are always independent unless they explicitly edit a source bank. */
export function prepareDrawerStage(stage:StagedDrawerStack):StagedDrawerStack{
 return stage.sourceIndex===undefined?{...stage,design:{...stage.design,independent:true,sourceSlots:undefined,groupIndex:undefined}}:stage;
}
/** Detach only newly added fronts from a connected draft, leaving the installed source untouched. */
export function separateNewDrawerStage(stage:StagedDrawerStack):StagedDrawerStack|undefined{
 if(stage.sourceIndex===undefined)return prepareDrawerStage(stage);
 const slots=stage.design.sourceSlots;
 if(!slots)return undefined;
 const indices=slots.flatMap((slot,i)=>slot===null?[i]:[]);
 if(!indices.length)return undefined;
 const d=stage.design;
 return prepareDrawerStage({design:{...d,heights:indices.map(i=>d.heights[i]),inserts:indices.map(i=>d.inserts?.[i]??'plain'),faces:indices.map(i=>drawerFace({drawerFaces:d.faces,drawerInserts:d.inserts},i)),accessoryPosition:undefined,offset:d.offset}});
}
export type DrawerPlacement={unit:ReferenceDesign;offset:number;height:number;frontWidth:number;frontZ:number;boxDepth:number;warnings:string[];snapped:boolean;frontIds?:string[];sourceSlots?:(number|null)[]};
export const defaultDrawerSetback=85;
// Cabinet locks restrict carcass position/dimensions, not fitting installation.
export const drawerCabinetEligible=(unit:ReferenceDesign,size:UnitDimensions|null|undefined)=>Boolean(size&&!size.solid&&!unit.custom);
const near=(a:number,b:number)=>Math.abs(a-b)<.05;
const round=(n:number)=>Math.round(n*20)/20;
export const drawerStackUsesOpening=(draft:Pick<DrawerStackDesign,'mode'|'externalFlush'>)=>draft.mode==='internal'||draft.mode==='external'&&draft.externalFlush===true;
export const drawerStackHeight=(draft:DrawerStackDesign)=>round(draft.heights.reduce((a,b)=>a+round(b),0)+(draft.heights.length+(drawerStackUsesOpening(draft)?1:0))*draft.gap);
export function drawerOpenings(unit:ReferenceDesign,size:UnitDimensions,mode:DrawerStackDesign['mode'],externalFlush=false){
 // Automatic shelves above an existing bank reflow when it grows. Fixed positions remain obstacles.
 const autoShelfCount=Number(unit.drawers)>0&&size.shelvesAboveDrawers&&!unit.shelfHeights?.some(h=>h.trim())?Number(unit.shelves):0;
 if(unit.drawerCapShelf||autoShelfCount)size=unitDimensions({...unit,drawerCapShelf:false,...(autoShelfCount?{shelves:'0'}:{})})??size;
 if(mode==='external'&&!externalFlush&&!size.raked&&!autoShelfCount)return [{start:0,end:size.height}];
 const t=size.thickness,base=drawerStackUsesOpening({mode,externalFlush})?t:0,available=Math.min(size.height,size.leftHeight,size.rightHeight)-(size.raked?t*Math.hypot(1,(size.rightHeight-size.leftHeight)/size.width):t)-base-(autoShelfCount?autoShelfCount*t+(unit.drawerCapShelf?t:0):0);
 if(available<=0)return [];
 // Coordinates measured up from the top of the bottom carcass panel.
 const occupied=size.shelfLevels.map(y=>({start:size.height-y-t-base,end:size.height-y-base})).filter(s=>s.end>0&&s.start<available).sort((a,b)=>a.start-b.start);
 // A hanging rail and its end mounts occupy a real vertical interval too.
 if(unit.hangingRail){const axis=size.height-unit.hangingRail.fromTop-base;occupied.push({start:axis-20,end:axis+20});occupied.sort((a,b)=>a.start-b.start);}
 const bays:{start:number;end:number}[]=[];let at=0;
 for(const o of occupied){const a=Math.max(0,o.start),b=Math.min(available,o.end);if(a>at)bays.push({start:at,end:a});at=Math.max(at,b);}
 if(at<available)bays.push({start:at,end:available});
 return bays;
}
export function initialDrawerStack(unit:ReferenceDesign,size:UnitDimensions,groupIndex=0):DrawerStackDesign{
 if(unit.drawerGroups?.length){
  const group=drawerGroupUnits(unit)[groupIndex]??drawerGroupUnits(unit)[0];
  const draft=initialDrawerStack(group.unit,size);
  return {...draft,groupIndex:group.index,sourceSlots:draft.heights.map((_,i)=>group.start+i)};
 }
 const fronts=drawerFronts(unit,size),old=internalDrawerBank(unit,size);
 if(fronts.length){
  const mode=unit.drawerMode==='internal'?'internal':'external',t=mode==='internal'?size.thickness:0;
  return {mode,sourceSlots:fronts.map((_,i)=>i),faces:unit.drawerFaces,capShelf:unit.drawerCapShelf??true,inserts:unit.drawerInserts,externalFlush:unit.drawerExternalFlush===true,heights:fronts.map(p=>round(p.height)),gap:Number(unit.drawerGap??2),setback:unit.internalDrawers?.setback??defaultDrawerSetback,leftFiller:unit.internalDrawers?.leftFiller!==undefined?Number(unit.internalDrawers.leftFiller):old?.left,rightFiller:unit.internalDrawers?.rightFiller!==undefined?Number(unit.internalDrawers.rightFiller):old?.right,boxDepth:unit.drawerBoxDepth,offset:drawerSection(unit,size).offset};
 }
 const bays=drawerOpenings(unit,size,'internal'),first=bays[0],height=Math.min(600,first?first.end-first.start:size.height-2*size.thickness);
 const count=Math.max(1,Math.min(4,Math.floor(height/100))),gap=3;
 return {mode:size.doors?'internal':'external',capShelf:true,externalFlush:!size.doors,heights:Array(count).fill(Math.floor(Math.max(70,(height-(count+1)*gap)/count)*20)/20),gap,setback:defaultDrawerSetback,offset:first?.start??0};
}

/** Add a fitting on the selected side. Top-to-bottom order is also the saved front order.
 * Below keeps the old fronts at their height where possible, or lifts the bank
 * just enough to fit against the carcass bottom. */
export function addDrawerFitting(draft:DrawerStackDesign,height:number,insert:NonNullable<DrawerStackDesign['inserts']>[number],face:NonNullable<DrawerStackDesign['faces']>[number],position:'above'|'below'):DrawerStackDesign{
 const old=draft.heights.map((_,i)=>({height:draft.heights[i],insert:draft.inserts?.[i]??'plain',face:drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},i),slot:draft.sourceSlots?.[i]??null}));
 const entry={height,insert,face,slot:null},rows=position==='above'?[entry,...old]:[...old,entry];
 return {...draft,accessoryPosition:position,sourceSlots:rows.map(r=>r.slot),heights:rows.map(r=>r.height),inserts:rows.map(r=>r.insert),faces:rows.map(r=>r.face),offset:position==='above'?draft.offset:Math.max(0,round(draft.offset-height-draft.gap)),capShelf:true};
}
export function positionAddedFitting(draft:DrawerStackDesign,position:'above'|'below',originalOffset:number):DrawerStackDesign{
 const slots=draft.sourceSlots;
 if(!slots||slots.filter(s=>s===null).length!==1)return draft;
 const index=slots.indexOf(null);
 const order=slots.map((_,i)=>i).filter(i=>i!==index);
 if(position==='above')order.unshift(index);else order.push(index);
 return {...draft,accessoryPosition:position,sourceSlots:order.map(i=>slots[i]),heights:order.map(i=>draft.heights[i]),inserts:order.map(i=>draft.inserts?.[i]??'plain'),faces:order.map(i=>drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},i)),offset:position==='above'?originalOffset:Math.max(0,round(originalOffset-draft.heights[index]-draft.gap))};
}
function singleDrawerStackPlacement(target:ReferenceDesign,draft:DrawerStackDesign,requestedOffset=draft.offset):{placement?:DrawerPlacement;error?:string}{
 const size=unitDimensions({...target,drawerCapShelf:false});
 if(!size||!drawerCabinetEligible(target,size))return {error:'Choose a placed cabinet or wardrobe.'};
 if(!draft.heights.length||draft.heights.length>12||draft.heights.some(h=>!Number.isFinite(h)||h<65)||!Number.isFinite(draft.gap)||draft.gap<0||draft.gap>15)return {error:'Use 1–12 drawer fronts, at least 65 mm high, with gaps of 0–15 mm.'};
 if(!Number.isFinite(draft.setback)||draft.setback<0||[draft.leftFiller,draft.rightFiller].some(v=>v!==undefined&&(!Number.isFinite(v)||v<0)))return {error:'Use non-negative setback and filler dimensions.'};
 const height=drawerStackHeight(draft),bays=drawerOpenings(target,size,draft.mode,draft.externalFlush);
 if(draft.mode==='external'&&size.doors>0)return {error:'External fronts need a cabinet without hinged doors. Select Internal or remove the doors first.'};
 const candidates=bays.filter(b=>b.end-b.start+.001>=height).map(b=>Math.min(b.end-height,Math.max(b.start,Number.isFinite(requestedOffset)?requestedOffset:0)));
 if(!candidates.length)return {error:'The '+height+' mm stack will not fit between shelves. Largest clear opening: '+round(Math.max(0,...bays.map(b=>b.end-b.start)))+' mm.'};
 const offset=round(candidates.sort((a,b)=>Math.abs(a-requestedOffset)-Math.abs(b-requestedOffset))[0]);
 const next:ReferenceDesign={...target,drawers:String(draft.heights.length),drawerMode:draft.mode,drawerExternalFlush:draft.mode==='external'&&draft.externalFlush?true:undefined,drawerGap:String(draft.gap),drawerZone:String(height),drawerOffset:String(offset),drawerHeights:draft.heights.map(round),drawerInserts:draft.inserts?.slice(0,draft.heights.length),drawerFaces:draft.faces?.slice(0,draft.heights.length),drawerCapShelf:draft.capShelf!==false,drawerBoxDepth:draft.boxDepth,internalDrawers:draft.mode==='internal'?{leftFiller:draft.leftFiller===undefined?undefined:String(draft.leftFiller),rightFiller:draft.rightFiller===undefined?undefined:String(draft.rightFiller),setback:draft.setback}:undefined};
 const finalSize=unitDimensions(next);
 if(!finalSize||size.shelvesAboveDrawers&&Number(next.shelves)>0&&!finalSize.shelvesAboveDrawers)return {error:'The drawer bank and shelves do not fit within this cabinet.'};
 const bank=internalDrawerBank(next,finalSize);
 if(draft.mode==='internal'&&(!bank?.valid||bank.shelfConflict))return {error:'Check the filler widths, hinge setback and available drawer opening.'};
 const fronts=drawerFronts(next,finalSize);
 if(fronts.length!==draft.heights.length||fronts.some(p=>p.width<100))return {error:'The drawer fronts do not fit. Reduce the filler widths or choose a wider cabinet.'};
 for(let i=0;i<fronts.length;i++){const p=fronts[i],face=draft.faces?.[i];if(face?.style==='notch'&&(!Number.isFinite(face.notchWidth??100)||!Number.isFinite(face.notchDepth??20)||(face.notchWidth??100)<10||(face.notchWidth??100)>p.width-20||(face.notchDepth??20)<3||(face.notchDepth??20)>p.height-10))return {error:'Drawer '+(i+1)+': notch must fit inside the front, leaving at least 10 mm on each side and below.'};}
 const parts=movingParts(next,finalSize).filter(p=>p.kind==='drawer');
 if(!parts.length||parts.some(p=>(p.boxDepth??0)<60))return {error:'There is not enough usable depth behind the drawer front. Reduce the setback or choose a deeper cabinet.'};
 if(draft.boxDepth!==undefined&&(!Number.isFinite(draft.boxDepth)||draft.boxDepth<60||parts.some(p=>!near(p.boxDepth??0,draft.boxDepth!))))return {error:'The specified drawer-box depth is too large or too small for this cabinet.'};
 const warnings:string[]=[];
 if(draft.inserts?.some(x=>x!=='plain'))warnings.push('Fitting previews only. Confirm bought-in inserts, glass sizes and hardware separately before cutting.');
 if(draft.mode==='internal'){
  if(draft.setback<defaultDrawerSetback)warnings.push('Check the hinge arm projection and mounting clearance: setback is below the 85 mm starting allowance.');
  if(parts.some(p=>{const box=drawerBoxGeometry(next,finalSize,p);return box.runner===blumRunnerPair.id&&!box.realRunner||box.lock!==''&&!box.realLock;}))warnings.push('Some drawers are too small for the supplied original-scale Blum runner or locking clip CAD. Compact working previews are shown; verify the correct physical hardware.');
 }
 return {placement:{unit:next,offset,height,frontWidth:fronts[0].width,frontZ:parts[0].frontZ,boxDepth:parts[0].boxDepth??0,warnings,snapped:!near(offset,requestedOffset)}};
}
function groupRecord(unit:ReferenceDesign,size:UnitDimensions):DrawerGroup{
 const section=drawerSection(unit,size);
 return {count:section.count,zone:section.zone,offset:section.offset,gap:section.gap,capShelf:!!unit.drawerCapShelf,mode:unit.drawerMode==='internal'?'internal':'external',externalFlush:unit.drawerExternalFlush,boxDepth:unit.drawerBoxDepth,internalDrawers:unit.internalDrawers};
}
/** A fitted independent bank occupies only its own interval. Other banks
 * retain their exact offsets, fronts, gaps and hardware configuration. */
function separateDrawerPlacement(target:ReferenceDesign,draft:DrawerStackDesign,requestedOffset:number):{placement?:DrawerPlacement;error?:string}{
 const size=unitDimensions(target);
 if(!size||!drawerCabinetEligible(target,size))return {error:'Select a standard cabinet or wardrobe to install the fitting.'};
 const existing=drawerGroupUnits(target),replace=draft.independent?-1:draft.groupIndex??-1,oldCount=existing.reduce((n,g)=>n+Number(g.unit.drawers),0);
 if(!draft.heights.length||oldCount-(replace>=0?Number(existing[replace]?.unit.drawers??0):0)+draft.heights.length>12||draft.heights.some(h=>!Number.isFinite(h)||h<65)||!Number.isFinite(draft.gap)||draft.gap<0||draft.gap>15)return {error:'Use 1–12 total fronts, each at least 65 mm high, and gaps of 0–15 mm.'};
 if(!Number.isFinite(draft.setback)||draft.setback<0||[draft.leftFiller,draft.rightFiller].some(v=>v!==undefined&&(!Number.isFinite(v)||v<0)))return {error:'Use non-negative setback and filler dimensions.'};
 if(draft.mode==='external'&&size.doors>0)return {error:'Use an internal fitting behind hinged doors.'};
 const t=size.thickness,height=drawerStackHeight(draft),base=drawerStackUsesOpening(draft)?t:0;
 const autos=size.shelvesAboveDrawers&&!target.shelfHeights?.some(h=>h.trim())?Number(target.shelves):0;
 const top=Math.min(size.height,size.leftHeight,size.rightHeight)-(size.raked?t*Math.hypot(1,(size.rightHeight-size.leftHeight)/size.width):t)-autos*t;
 const cap=draft.capShelf!==false?t:0,available=top-base;
 const occupied:{start:number;end:number}[]=[];
 for(const g of existing){
  if(g.index===replace)continue;
  const section=drawerSection(g.unit,size),bottom=(section.opening?t:0)+section.offset,upper=bottom+section.zone;
  const capLevel=size.height-upper-t,hasCap=size.drawerCapLevels.some(y=>Math.abs(y-capLevel)<.05);
  occupied.push({start:bottom-base,end:upper+(hasCap?t:0)-base});
 }
 if(!autos)for(const y of size.shelfLevels)if(!size.drawerCapLevels.includes(y))occupied.push({start:size.height-y-t-base,end:size.height-y-base});
 if(target.hangingRail){const axis=size.height-target.hangingRail.fromTop-base;occupied.push({start:axis-20,end:axis+20});}
 occupied.sort((a,b)=>a.start-b.start);
 const bays:{start:number;end:number}[]=[];let at=0;
 for(const o of occupied){const a=Math.max(0,o.start),b=Math.min(available,o.end);if(a>at)bays.push({start:at,end:Math.min(a,available)});at=Math.max(at,b);}
 if(at<available)bays.push({start:at,end:available});
 const want=Number.isFinite(requestedOffset)?requestedOffset:0;
 const candidates=bays.filter(b=>b.end-b.start+.001>=height+cap).map(b=>round(Math.min(b.end-height-cap,Math.max(b.start,want)))).sort((a,b)=>Math.abs(a-want)-Math.abs(b-want));
 if(!candidates.length)return {error:'No clear opening for this fitting. Choose another height or reduce its size.'};
 for(const offset of candidates){
  const record:DrawerGroup={count:draft.heights.length,zone:height,offset,gap:draft.gap,capShelf:draft.capShelf!==false,mode:draft.mode,externalFlush:draft.mode==='external'&&draft.externalFlush?true:undefined,boxDepth:draft.boxDepth,internalDrawers:draft.mode==='internal'?{leftFiller:draft.leftFiller===undefined?undefined:String(draft.leftFiller),rightFiller:draft.rightFiller===undefined?undefined:String(draft.rightFiller),setback:draft.setback}:undefined};
  const rows=existing.map(g=>({record:groupRecord(g.unit,size),heights:drawerFronts(g.unit,size).map(p=>round(p.height)),inserts:drawerFronts(g.unit,size).map((_,i)=>g.unit.drawerInserts?.[i]??'plain'),faces:drawerFronts(g.unit,size).map((_,i)=>drawerFace(g.unit,i)),slots:drawerFronts(g.unit,size).map((_,i)=>g.start+i) as (number|null)[],newGroup:false}));
  const fresh={record,heights:draft.heights.map(round),inserts:draft.heights.map((_,i)=>draft.inserts?.[i]??'plain'),faces:draft.heights.map((_,i)=>drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},i)),slots:draft.heights.map((_,i)=>replace<0?null:draft.sourceSlots?.[i]??null),newGroup:true};
  if(replace>=0)rows[replace]=fresh;else rows.push(fresh);
  const records=rows.map(r=>r.record),first=records[0],sourceSlots=rows.flatMap(r=>r.slots),newStart=rows.slice(0,rows.findIndex(r=>r.newGroup)).reduce((n,r)=>n+r.heights.length,0);
  const next:ReferenceDesign={...target,drawers:String(records.reduce((n,r)=>n+r.count,0)),drawerGroups:records,drawerMode:first.mode,drawerExternalFlush:first.externalFlush,drawerGap:String(first.gap),drawerZone:String(first.zone),drawerOffset:String(first.offset),drawerCapShelf:first.capShelf,drawerBoxDepth:first.boxDepth,internalDrawers:first.internalDrawers,drawerHeights:rows.flatMap(r=>r.heights),drawerInserts:rows.flatMap(r=>r.inserts),drawerFaces:rows.flatMap(r=>r.faces)};
  const finalSize=unitDimensions(next);if(!finalSize||autos&&!finalSize.shelvesAboveDrawers)continue;
  const all=drawerFronts(next,finalSize),bank=internalDrawerBank(next,finalSize);
  if(all.length!==Number(next.drawers)||bank&&(!bank.valid||bank.shelfConflict))continue;
  // Neither a shelf nor another fitting may cut through the new or existing spans.
  if(drawerGroupUnits(next).some(g=>{const q=drawerSection(g.unit,finalSize);return finalSize.shelfLevels.some(y=>y<q.top+q.zone-.05&&y+t>q.top+.05);}))continue;
  const frontIds=draft.heights.map((_,i)=>'drawer-'+(newStart+i));
  const parts=movingParts(next,finalSize).filter(p=>frontIds.includes(p.id)),fronts=all.filter(p=>frontIds.includes(p.id));
  if(parts.length!==draft.heights.length||parts.some(p=>p.width<100||(p.boxDepth??0)<60||draft.boxDepth!==undefined&&!near(p.boxDepth??0,draft.boxDepth)))continue;
  if(fronts.some((p,i)=>{const face=draft.faces?.[i];return face?.style==='notch'&&((face.notchWidth??100)<10||(face.notchWidth??100)>p.width-20||(face.notchDepth??20)<3||(face.notchDepth??20)>p.height-10);}))return {error:'The CNC pull notch does not fit the new front.'};
  return {placement:{unit:next,offset,height,frontWidth:fronts[0].width,frontZ:parts[0].frontZ,boxDepth:parts[0].boxDepth??0,warnings:[],snapped:!near(offset,want),frontIds,sourceSlots}};
 }
 return {error:'This fitting cannot fit without overlapping a shelf or another fitting.'};
}
export function drawerStackPlacement(target:ReferenceDesign,draft:DrawerStackDesign,requestedOffset=draft.offset){
 if(Number(target.drawers)>0&&(draft.independent||target.drawerGroups?.length&&draft.groupIndex!==undefined))return separateDrawerPlacement(target,draft,requestedOffset);
 return singleDrawerStackPlacement(target,draft,requestedOffset);
}
const drawerKey=(key:string)=>/^(drawer-front|left-drawer-hinge-filler|right-drawer-hinge-filler):/.test(key);
const drawerEntries=<T>(map:Record<string,T>|undefined,keep:boolean)=>Object.fromEntries(Object.entries(map??{}).filter(([k])=>drawerKey(k)===keep));
export function removeDrawerStack(unit:ReferenceDesign):ReferenceDesign{
 return {...unit,drawers:'0',drawerGroups:undefined,drawerExternalFlush:undefined,drawerHeights:undefined,drawerInserts:undefined,drawerFaces:undefined,drawerCapShelf:undefined,drawerBoxDepth:undefined,drawerZone:undefined,drawerOffset:undefined,internalDrawers:undefined,
  motion:unit.motion?{...unit.motion,drawers:undefined}:undefined,hardwareModels:unit.hardwareModels?{...unit.hardwareModels,drawers:undefined,locks:undefined}:undefined,
  panelNames:drawerEntries(unit.panelNames,false),panelEdging:drawerEntries(unit.panelEdging,false)};
}
// Only explicitly placed banks become part of the drawing. Moving one has a single
// undo entry and never silently replaces another bank or deletes CNC operations.
export function applyDrawerStack(design:ReferenceDesign,stage:StagedDrawerStack,targetIndex:number,offset:number):{design?:ReferenceDesign;placement?:DrawerPlacement;error?:string}{
 const units=[design,...(design.adjacentUnits??[])],target=units[targetIndex],source=stage.sourceIndex===undefined?undefined:units[stage.sourceIndex];
 if(!target)return {error:'Choose a cabinet.'};
 if(stage.sourceIndex!==undefined&&(!source||source.id!==stage.sourceId||!Number(source.drawers)))return {error:'The source drawer bank has changed. Open the designer again.'};
 if(Number(target.drawers)>0&&targetIndex!==stage.sourceIndex&&!stage.design.independent)return {error:'This stack is linked to another cabinet. Separate the new fitting or use the original unit.'};
 if(source?.drawerGroups?.length&&targetIndex!==stage.sourceIndex)return {error:'Move this fitting within its own cabinet.'};
 if(source&&targetIndex!==stage.sourceIndex&&Object.entries(source.panelMachining??{}).some(([k,r])=>drawerKey(k)&&r.operations.length))return {error:'This bank has saved CNC machining. Review its machining in Dissect before moving it to another unit.'};
 const result=drawerStackPlacement(target,stage.design,offset);if(!result.placement)return result;
 let next=result.placement.unit;
 const activeIds=Array.from({length:Number(next.drawers)},(_,i)=>'drawer-'+i);
 const dataSource=source??(stage.design.independent&&Number(target.drawers)>0?target:undefined);
 const slots=result.placement.sourceSlots??stage.design.sourceSlots??activeIds.map((_,i)=>i);
 const originalId=(i:number)=>slots[i]===null||slots[i]===undefined?undefined:'drawer-'+slots[i];
 const keep=<T>(map:Record<string,T>|undefined)=>Object.fromEntries(activeIds.flatMap((id,i)=>{const old=originalId(i);return old!==undefined&&map?.[old]!==undefined?[[id,map[old]]]:[];}));
 const motionDrawers=Object.fromEntries(activeIds.map((id,i)=>{const old=originalId(i);return [id,{...(old===undefined?undefined:dataSource?.motion?.drawers?.[old]),extension:0}];}));
 const remapFronts=<T>(map:Record<string,T>|undefined)=>Object.fromEntries(Object.entries(map??{}).flatMap(([key,value])=>{
  const match=/^drawer-front:(\d+)$/.exec(key);
  if(!match)return [[key,value]];
  // Some older drawings used zero-based drawer metadata keys.
  const keyBase=map?.['drawer-front:0']!==undefined?0:1;
  const index=slots.indexOf(Number(match[1])-keyBase);
  return index<0?[]:[['drawer-front:'+(index+keyBase),value]];
 }));
 if(dataSource&&(stage.design.sourceSlots||result.placement.sourceSlots)&&Object.entries(dataSource.panelMachining??{}).some(([key,record])=>{const match=/^drawer-front:(\d+)$/.exec(key);return match&&record.operations.length&&!slots.includes(Number(match[1])-(dataSource.panelMachining?.['drawer-front:0']!==undefined?0:1));}))return {error:'Review the saved drawer machining in Dissect before removing that front.'};
 if(dataSource&&(targetIndex===stage.sourceIndex||stage.design.independent)&&(stage.design.sourceSlots||result.placement.sourceSlots)){
  next={...next,panelNames:remapFronts(dataSource.panelNames),panelEdging:remapFronts(dataSource.panelEdging),panelMachining:remapFronts(dataSource.panelMachining)};
 }
 // The imported pair/locking clips are default hardware for all new internal
 // drawings. Explicit overrides are retained only for an existing same-type bank.
 const preserve=!!result.placement.sourceSlots||source?.drawerMode===stage.design.mode;
 next={...next,motion:{...next.motion,drawers:motionDrawers},hardwareModels:{...next.hardwareModels,drawers:preserve?keep(dataSource?.hardwareModels?.drawers):{},locks:preserve?keep(dataSource?.hardwareModels?.locks):{}}};
 if(stage.design.mode==='internal'&&Number(next.doors)>0){const parts=movingParts(next,unitDimensions(next)!);const doors={...next.motion?.doors};for(const p of parts.filter(p=>p.kind==='door'))doors[p.id]={...doors[p.id],angle:90};next.motion={...next.motion,doors};}
 if(source&&targetIndex!==stage.sourceIndex){
  next={...next,panelNames:{...drawerEntries(target.panelNames,false),...remapFronts(drawerEntries(source.panelNames,true))},panelEdging:{...drawerEntries(target.panelEdging,false),...remapFronts(drawerEntries(source.panelEdging,true))}};
  units[stage.sourceIndex!]=removeDrawerStack(source);
 }
 units[targetIndex]=next;
 return {design:{...units[0],adjacentUnits:units.slice(1)},placement:{...result.placement,unit:next}};
}



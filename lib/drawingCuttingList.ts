import {assemblyPieces} from './quickDrawGroups';
import {drawingFinish} from './quickDrawFinishes';
import {floorPlan,pieceFits,shelfMm,internalDrawerBank,type ReferenceDesign} from './quickDrawings';
import {optimize,partEdges,positionFromCorner,restorePositions,ticks,type Part,type PlacementEdit,type Settings} from './cuttingList';
import {stickerStock} from './panelLabels';

type Plan=NonNullable<ReturnType<typeof floorPlan>>;
export type DrawingCutPart=Part & {unitIndex:number;panelKey:string};
export type DrawingCutBatch={id:string;material:string;title:string;parts:DrawingCutPart[]};
export type DrawingCutPreferences=Pick<Settings,'length'|'width'|'kerf'|'trim'|'grainEnabled'|'startCorner'>;
export type DrawingCutBatchSetup={preferences:DrawingCutPreferences;positions:Record<string,PlacementEdit>;signature:string};
export type DrawingCutSetup=Record<string,DrawingCutBatchSetup>;
export const defaultDrawingCutPreferences:DrawingCutPreferences={length:'2440',width:'1220',kerf:'3.20',trim:'5',grainEnabled:true,startCorner:'top-left'};
export function drawingPanelFinish(unit:ReferenceDesign,partName:string){
 const front=['Doors','Drawer front','Plinth','Cornice'].includes(partName)||partName.startsWith('Door frame '),explicitFront=front&&Boolean(unit.finishes?.front);
 const finishId=explicitFront?unit.finishes?.front:unit.finishes?.body;
 const image=front?(unit.finishImages?.front??(explicitFront?undefined:unit.finishImages?.body)):unit.finishImages?.body;
 if(!image&&finishId&&/^paint(?:ed)?-/i.test(finishId))return 'PAINTED';
 return image?.name||drawingFinish(finishId)?.name;
}
export function drawingPanelName(piece:ReturnType<typeof assemblyPieces>[number]){
 const {item,panel,assemblyName}=piece,{unit,size,index}=item;
 if(unit.panelNames?.[panel.key]?.trim())return panel.label;
 const component=unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(index+1));
 const panelName=size.solid?component:component+' — '+panel.label.replace(/\b(gable|panel|door|shelf|front|back)\b/g,s=>s[0].toUpperCase()+s.slice(1));
 return assemblyName?assemblyName+' — '+panelName:panelName;
}
export function drawingCutBatches(plan:Plan):DrawingCutBatch[]{
 for(const {unit,size,index} of plan.items){
  if(unit.custom&&(unit.pieces??[]).some(p=>!pieceFits(p,size)))throw new Error('Check custom pieces in unit '+(index+1));
  const bank=internalDrawerBank(unit,size);
  if(bank&&!bank.valid)throw new Error('Internal drawer fillers or spacing do not fit in unit '+(index+1));
  if(bank?.shelfConflict)throw new Error('A shelf crosses the internal drawer bank in unit '+(index+1)+'. Adjust the shelf or drawer section first.');
 }
 const batches=new Map<string,DrawingCutBatch>(),idCounts=new Map<string,number>();
 for(const item of plan.items)idCounts.set(item.unit.id,(idCounts.get(item.unit.id)??0)+1);
 for(const piece of assemblyPieces(plan)){
  const {item,panel,assemblyRef}=piece,{unit,index}=item,part=panel.part;
  if(![part.length,part.width,part.thickness].every(n=>Number.isFinite(n)&&n>0))throw new Error('Invalid size in '+assemblyRef);
  // Different finishes stay separate conservatively: never assume they refer to the same board.
  const stock=stickerStock(part.thickness+' mm '+(unit.material?.trim()||'board'),drawingPanelFinish(unit,part.name));
  const id=JSON.stringify([part.thickness,stock.material,stock.finish??'']);
  const batch=batches.get(id)??{id,material:stock.material,title:stock.material+(stock.finish?' · '+stock.finish:''),parts:[]};
  const sourceId=unit.id&&idCounts.get(unit.id)===1?unit.id:'index-'+index;
  const edgingSides=partEdges.filter(edge=>part.edgingSizes?.[edge]);
  batch.parts.push({id:JSON.stringify([sourceId,panel.key]),name:drawingPanelName(piece),unitIndex:index,panelKey:panel.key,length:shelfMm(part.length),width:shelfMm(part.width),qty:'1',
   grain:Boolean(part.grainAxis),grainAxis:part.grainAxis==='width'?'width':undefined,rotate:true,stickerFinish:stock.finish,assemblyRef,
   ...(edgingSides.length?{edging:true,edgingSides,edgingSizes:part.edgingSizes}:{})});
  batches.set(id,batch);
 }
 return Array.from(batches.values());
}
export function drawingCutSignature(batch:DrawingCutBatch,preferences:DrawingCutPreferences){
 return JSON.stringify([preferences.length,preferences.width,preferences.kerf,preferences.trim,preferences.grainEnabled,batch.parts.map(p=>[p.id,p.length,p.width,p.qty,p.grain,p.grainAxis,p.rotate,p.edgingSides,p.edgingSizes])]);
}
export function drawingCutResult(batch:DrawingCutBatch,project:string,setup?:DrawingCutBatchSetup,previous?:{signature:string;automatic:ReturnType<typeof optimize>;batch?:DrawingCutBatch}){
 const preferences={...defaultDrawingCutPreferences,...setup?.preferences};
 const settings:Settings={project,material:batch.material,...preferences};
 const signature=drawingCutSignature(batch,preferences);
 const positions=setup?.signature===signature?setup.positions:{};
 const sameNames=previous?.batch?.parts.length===batch.parts.length&&batch.parts.every((p,i)=>previous?.batch?.parts[i]?.name===p.name&&previous?.batch?.parts[i]?.assemblyRef===p.assemblyRef);
 const automatic=previous?.signature===signature&&sameNames?previous.automatic:optimize(settings,batch.parts);
 const bounds={usableL:automatic.usableL,usableW:automatic.usableW,kerf:ticks(settings.kerf)};
 const corner=settings.startCorner??'top-left';
 const sheets=automatic.sheets.map(sheet=>restorePositions(sheet,positions,bounds).map(piece=>({...piece,...positionFromCorner(piece,bounds,corner)})));
 const area=sheets.flat().reduce((sum,p)=>sum+p.w*p.h,0);
 const stockArea=ticks(settings.length)*ticks(settings.width)*sheets.length;
 return {batch,settings,preferences,signature,positions,automatic,bounds,sheets,waste:stockArea>0?100*(1-area/stockArea):0};
}
export type DrawingCutResult=ReturnType<typeof drawingCutResult>;

import {floorPlan,type ReferenceDesign,type UnitDimensions} from './quickDrawings';
import {assemblyPieces} from './quickDrawGroups';
import {drawingPanelName} from './drawingCuttingList';
import {movingParts} from './quickDrawMotion';
import type {WorkshopSticker} from './panelLabels';

type Plan=NonNullable<ReturnType<typeof floorPlan>>;
export type PieceFocus={unitIndex:number;panelKey:string};
export type StickerPiece=PieceFocus&{ref:string;name:string;unitLabel:string;length:number;width:number;thickness:number;position?:string};
export type StickerAssemblySnapshot={version:1;project:string;assembly:string;plan:Plan;pieces:StickerPiece[]};
export type StickerShare={id:string;assembly_ref:string;project:string;created_at:string};

/** Physical machining key, not board dimensions or display name. */
export function visualPanelKey(unit:ReferenceDesign,size:UnitDimensions,part:string){
 if(part==='left'||part==='right')return 'gable:'+(part==='left'?1:2);
 if(part==='base')return 'bottom-panel:1';
 if(part==='top'||part.startsWith('top-'))return 'top-panel:1';
 if(part==='back')return 'inset-back:1';
 if(/^shelf-\d+$/.test(part))return 'fixed-shelves:'+(size.shelves-Number(part.slice(6)));
 const shelves=(unit.custom?unit.pieces??[]:[]).filter(p=>p.type==='shelf'),dividers=(unit.pieces??[]).filter(p=>p.type==='divider');
 const shelf=shelves.findIndex(p=>p.id===part),divider=dividers.findIndex(p=>p.id===part);
 if(shelf>=0)return 'fixed-shelves:'+(size.shelves+shelf+1);
 if(divider>=0)return 'divider:'+(divider+1);
 const fronts=movingParts(unit,size),door=fronts.filter(p=>p.kind==='door').findIndex(p=>p.id===part),drawer=fronts.filter(p=>p.kind==='drawer').findIndex(p=>p.id===part);
 if(door>=0)return 'doors:'+(door+1);
 if(drawer>=0)return 'drawer-front:'+(drawer+1);
 if(part==='cornice-cap')return 'cornice:1';
 if(part==='plinth'||part==='cornice'||part.startsWith('door-frame-')||part.endsWith('-drawer-hinge-filler'))return part+':1';
 if(/^filler-\d+$/.test(part))return 'corner-filler:'+(Number(part.slice(7))+1);
 if(size.solid&&['solid','bend'].includes(part)||size.solid&&part.startsWith('round-'))return 'solid:1';
 return '';
}
export function shelfLocation(unit:ReferenceDesign,size:UnitDimensions,key:string){
 if(!key.startsWith('fixed-shelves:'))return undefined;
 const n=Number(key.split(':')[1]);
 const regular=size.shelfLevels.map((s,i)=>({key:'fixed-shelves:'+(size.shelves-i),height:size.height-s-size.thickness}));
 const custom=(unit.custom?unit.pieces??[]:[]).filter(p=>p.type==='shelf').map((p,i)=>({key:'fixed-shelves:'+(size.shelves+i+1),height:size.height-p.y-p.height}));
 const all=[...regular,...custom].sort((a,b)=>a.height-b.height),index=all.findIndex(p=>p.key===key);
 if(!n||index<0)return undefined;
 const p=all[index],where=all.length===1?'Only shelf':index===0?'Bottom shelf':index===all.length-1?'Top shelf':all.length===3?'Middle shelf':'Shelf '+(index+1)+' from bottom';
 return where+' · '+(index+1)+' of '+all.length+' · underside '+Number(p.height.toFixed(2))+' mm above carcass base';
}
/** Share ONLY the assembly associated with each printed reference. No room,
 * adjacent project data, prices, private notes or custom texture uploads. */
export function stickerSnapshots(plan:Plan,project:string,labels:WorkshopSticker[]):StickerAssemblySnapshot[]{
 const pieces=assemblyPieces(plan),requested=new Set(labels.map(l=>l.assemblyRef));
 if(labels.some(l=>!l.assemblyRef||!pieces.some(p=>p.assemblyRef===l.assemblyRef)))throw new Error('Some stickers do not match a physical drawing piece. Reopen the drawing cutting list.');
 const letters=new Set(pieces.filter(p=>requested.has(p.assemblyRef)).map(p=>p.assemblyRef.replace(/\d+$/,'')));
 return Array.from(letters).map(assembly=>{
  const members=pieces.filter(p=>p.assemblyRef.replace(/\d+$/,'')===assembly);
  const oldIndices=Array.from(new Set(members.map(p=>p.item.index))),indices=new Map(oldIndices.map((i,n)=>[i,n]));
  const items=oldIndices.map((i,index)=>{
   const item=plan.items[i],{adjacentUnits,room,notes,cuttingSetup,measurements,finishImages,...unit}=item.unit;
   return {...item,index,unit:{...unit,notes:''}};
  });
  const fillers=plan.fillers.filter(f=>indices.has(f.owner)).map(f=>({...f,owner:indices.get(f.owner)!}));
  const corners=items.flatMap(i=>i.corners),minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0])),minZ=Math.min(...corners.map(p=>p[1])),maxZ=Math.max(...corners.map(p=>p[1]));
  const scoped:Plan={...plan,items,fillers,collisions:[],runs:[],minX,maxX,minZ,maxZ,width:maxX-minX,depth:maxZ-minZ};
  return {version:1,project,assembly,plan:scoped,pieces:members.map(p=>({ref:p.assemblyRef,unitIndex:indices.get(p.item.index)!,panelKey:p.panel.key,name:drawingPanelName(p),unitLabel:p.item.unit.componentName?.trim()||'Unit '+(p.item.index+1),length:p.panel.part.length,width:p.panel.part.width,thickness:p.panel.part.thickness,position:shelfLocation(p.item.unit,p.item.size,p.panel.key)}))};
 });
}
export function stickerUrl(origin:string,id:string,ref:string){return new URL('/piece/'+id+'/'+ref,origin).href;}

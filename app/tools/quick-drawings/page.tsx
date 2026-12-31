'use client';
import DesignCheck from './DesignCheck';
import FurnitureProfileEditor from './FurnitureProfileEditor';
import MultiBendEditor from './MultiBendEditor';
import FurnitureReuseTools from './FurnitureReuseTools';
import {repeatFurniture,pasteFurnitureComponent} from '../../../lib/furnitureReuse';
import type {FurnitureDoorMode,FurnitureDoorStyle} from '../../../lib/furnitureDoorPreview';
import type {ProfilePoint} from '../../../lib/furnitureProfiles';
import {autoFitWallSpan,wallFitSpans,type DesignIssue} from '../../../lib/cabtrixDesignCheck';
import {useStaffTranslation} from '../../staffLanguage';

import dynamic from 'next/dynamic';
import {usePathname,useRouter} from 'next/navigation';
import {isTeamRoute,teamHref} from '../../../lib/workspaceRoutes';
import {partEdges,type EdgeBandSize,type PartEdge} from '../../../lib/cuttingList';
import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {useDeltaAccount} from '../../CloudSync';
import {read} from '../../../lib/data';
import {drawingsKey,type JoineryDrawing} from '../../../lib/joineryDrawings';
import {faceShift,openWardrobe,panelHoleAnnotations,panelProfile,duplicateDrawingUnit,resizeDrawingUnit,updateDrawingDimensions,flippedPanelShape,doorHandleSide,fromTemplate,layoutTools,makePiece,pieceFits,placeUnit,templates,unitDimensions,unitView,wallView,floorPlan,hangingRailLayout,defaultHangingRail,HANGING_RAIL_DIAMETER,HANGING_RAIL_MOUNT_PITCH,HANGING_RAIL_PILOT_DIAMETER,HANGING_RAIL_PILOT_DEPTH,shelfMeasurements,shelfAnnotations,shelfMm,type RoomLayout,type DrawingPoint,type CornerAnchor,type PanelShape,type HandleSide,type LayoutPiece,type PieceType,type ReferenceDesign,type UnitDimensions,type UnitSizeField,type UnitType,type Turn,type View} from '../../../lib/quickDrawings';
import {QuickDrawTool,type QuickIcon} from './QuickDrawTool';
import ArchitecturalPlan from './ArchitecturalPlan';
import CabtrixStart,{type ProjectCategory,type StartShortcut} from './CabtrixStart';
import SavedProjects from './SavedProjects';
import StairBuilder from './StairBuilder';
import FreeBuild,{type Installed} from './FreeBuild';
import {Box3} from 'three';
import {placedFreeAsset,disposeFreeAsset,validateFreeBuild,type FreeBuildAsset,type FreeBuildPlacement,type Vec3} from '../../../lib/freeBuild';
import {activeWalls,activeObjects,allFloors,powerPreview,switchFloor} from '../../../lib/roomArchitect';
import {constructionComponents,constructionHasSpecial,straightStringerFit,stringerDimensions,upgradeLegacyHousedFlights,type ConstructionSpec} from '../../../lib/cabtrixStairs';
import {toolAllowed,contextAllowed,productionAllowed,furnitureEligible,insertFurniture} from '../../../lib/cabtrixWorkspace';
import {importSavedRoom} from '../../../lib/cabtrixRoomImport';
import PrecisionCalculator from './PrecisionCalculator';
import {applyDrivingMeasurement,type MeasuredSpan} from '../../../lib/quickDrawDimensionEdit';
import {buildToolGroups,defaultContextTools,normalizeContextTools,type BuildTool} from '../../../lib/quickDrawTools';
import ContextOptions from './ContextOptions';
import PanelHoles from './PanelHoles';
import DissectUnit from './DissectUnit';
import DrawerDesigner,{DrawerOperation} from './DrawerDesigner';
import DoorDesigner from './DoorDesigner';
import RoomDoorDesigner from './RoomDoorDesigner';
import RoomDoorDissect from './RoomDoorDissect';
import {downloadRoomDoorPdf} from '../../../lib/quickDrawRoomDoorPdf';
import {applyDoorDesign,initialDoorDesign} from '../../../lib/quickDrawDoorDesign';
import {applyDrawerStack,initialDrawerStack,addDrawerFitting,prepareDrawerStage,separateNewDrawerStage,removeDrawerStack,type StagedDrawerStack,type DrawerStackDesign} from '../../../lib/quickDrawDrawerBank';
import {assertMachiningReady,machiningPanels,renameDrawingPanel,type PanelMachiningMap} from '../../../lib/quickDrawMachining';
import FinishPicker from './FinishPicker';
import EdgingPicker from './EdgingPicker';
import RoomBuilder from './RoomBuilder';
import AssemblyShare from './AssemblyShare';
import {printDrawingStickers,stickerEdging,stickerStock,workshopLabelLayout,type LabelLayout,type WorkshopSticker} from '../../../lib/panelLabels';
import {stickerSnapshots,stickerUrl} from '../../../lib/stickerAssembly';
import StickerLinkManager from './StickerLinkManager';
import {drawingPanelFinish,drawingPanelName,drawingCutBatches,type DrawingCutBatch,type DrawingCutSetup} from '../../../lib/drawingCuttingList';
import DrawingCuttingList from './DrawingCuttingList';
import {emptyRoom,moveRoomPart,roomHasGeometry,scaledRoomPlan,roundRoomMm,wallEnd,wallPoint,wallCentreOffset} from '../../../lib/quickDrawRoom';
import ProductionTools from './ProductionTools';
import {downloadDxf} from '../../../lib/quickDrawDxf';
import BppExport from './BppExport';
import CncXmlExport from './CncXmlExport';
import {movingParts,doorMotion,doorHingeModel,drawerMotion,drawerBoxGeometry,updateMotion} from '../../../lib/quickDrawMotion';
import {blumHingeCad,blumRunnerPair,blumRunnerNegative,blumRunnerPositive,blumDrawerLock} from '../../../lib/blumHardware';
import {fixingCatalog,fixingCount,fixingCountFields,fixingId,fixingSchedule,fixingWarnings,fixingZones,panelFixingEdges,panelFixingChoices,panelFaceRowPreset,type PanelRowPreset,type PanelFixingEdge,type PanelFixingSetting,type PanelFace,type PanelFaceRow,type FixingSettings,type FixingZone} from '../../../lib/quickDrawFixings';
import type {WorkspaceCapture} from './Workspace3D';
import type {WorkspaceCameraAngle} from '../../../lib/quickDrawCamera';
import ReportComposer from './ReportComposer';
import {assignSection} from '../../../lib/quickDrawReport';
import {assemblyMembers,assemblyPieces,assignAssembly,moveAssembly,elevateAssembly,snapAssemblyTranslation,type PlacementSnapMode} from '../../../lib/quickDrawGroups';
import './quick-drawings.css';
import './cabtrix-layout.css';

type SavedDrawing = JoineryDrawing & {componentPreset?:boolean;reference?:ReferenceDesign; updatedAt?:string; display?:{showDoors:boolean;transparentWalls:boolean;showUnitAxes?:boolean;roomOnly?:boolean}};
const buildTools=buildToolGroups.flatMap<readonly [BuildTool,QuickIcon,string]>(group=>[...group.tools]);
const countOptions=Array.from({length:17},(_,index)=>index);

function ProjectDialog({title,onClose,children}:{title:string;onClose?:()=>void;children:ReactNode}){
 const tr=useStaffTranslation();
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const element=dialog.current;
  element?.showModal();
  return ()=>element?.close();
 },[]);
 return <dialog ref={dialog} className="dj-reference-card dj-quick-panel dj-quick-project-dialog" aria-label={title} onCancel={event=>{event.preventDefault();onClose?.();}}>
  <div className="dj-quick-panel-header"><h2>{title}</h2>{onClose&&<button type="button" onClick={onClose}>{tr("Close")}</button>}</div>
  {children}
 </dialog>;
}
const manualDrawingEnabled = false;
const Workspace3D=dynamic(()=>import('./Workspace3D'),{ssr:false,loading:()=> <div className="dj-workspace-loading" role="status"><span className="dj-workspace-loading-spinner" aria-hidden="true"/><span>Opening 3D workspace…</span></div>});
function QuantityStepper({label,value,onChange,min=0,max=16,disabled=false}:{label:string;value:number;onChange:(value:number)=>void;min?:number;max?:number;disabled?:boolean}){
 const tr=useStaffTranslation(),id=useId(),current=Number.isFinite(value)?value:min;
 return <div className="dj-quantity-field">
  <label htmlFor={id}>{label}</label>
  <div className="dj-quantity-stepper">
   <button type="button" aria-label={tr("Decrease")+" "+label} disabled={disabled||current<=min} onClick={()=>onChange(Math.max(min,current-1))}>−</button>
   <select id={id} disabled={disabled} value={current} onChange={event=>onChange(Number(event.target.value))}>{Array.from({length:max-min+1},(_,i)=>min+i).map(count=><option key={count} value={count}>{count}</option>)}</select>
   <button type="button" aria-label={tr("Increase")+" "+label} disabled={disabled||current>=max} onClick={()=>onChange(Math.min(max,current+1))}>+</button>
  </div>
 </div>;
}
const views = { front:'Front', side:'Side', top:'Top', isometric:'3D' } as const;

function FrontOperation({unit,size,kind,onChange,onPreview}:{unit:ReferenceDesign;size:UnitDimensions;kind:'door'|'drawer';onChange:(update:(unit:ReferenceDesign)=>ReferenceDesign)=>void;onPreview:()=>void}){
 const parts=movingParts(unit,size),items=parts.filter(p=>p.kind===kind);
 if(!items.length)return null;
 const title=kind==='door'?'doors':'drawers';
 function apply(id:string|null,value:number|'open'){
  onChange(current=>{
   const dims=unitDimensions(current);if(!dims)return current;
   const all=movingParts(current,dims);
   return all.filter(p=>p.kind===kind&&(id===null||p.id===id)).reduce((next,p)=>updateMotion(next,all,p,value==='open'?(kind==='door'?doorMotion(next,p).maxAngle:100):value),current);
  });
  onPreview();
 }
 return <div className="dj-quick-fields">
  <strong>{kind==='door'?'Door operation':'Drawer operation'}</strong>
  <div className="dj-reference-actions"><button type="button" onClick={()=>apply(null,'open')}>Open all {title}</button><button type="button" onClick={()=>apply(null,0)}>Close all {title}</button></div>
  {kind==='door'&&!unit.doorLayout?.frame&&<button type="button" onClick={()=>{
   onChange(current=>{
    const dims=unitDimensions(current);if(!dims)return current;const all=movingParts(current,dims),doors=all.filter(p=>p.kind==='door'&&doorMotion(current,p).count>0);
    const opened=doors.reduce((next,p)=>updateMotion(next,all,p,doorMotion(next,p).maxAngle),current);
    return {...opened,hardwareModels:{...opened.hardwareModels,doors:{...opened.hardwareModels?.doors,...Object.fromEntries(doors.map(p=>[p.id,blumHingeCad.id]))}}};
   });onPreview();
  }}>Fit Blum hinges to all doors &amp; open</button>}
  {kind==='door'&&unit.doorLayout?.frame&&<small>Frame swing uses a geometric hinge preview. Confirm mounting and the manufacturer's actual travel before cutting.</small>}
  {items.map(p=>{const door=kind==='door',motion=doorMotion(unit,p),drawer=drawerMotion(unit,p),box=drawerBoxGeometry(unit,size,p),value=door?motion.angle:drawer.extension,max=door?motion.maxAngle:100;
   return <div key={p.id} className="dj-quick-fields"><label>{p.label} · {door?shelfMm(value)+'°':shelfMm(drawer.travel)+' mm extended'}<input type="range" min="0" max={max} step="1" value={value} onChange={event=>apply(p.id,Number(event.target.value))}/></label><button type="button" onClick={()=>apply(p.id,value>0?0:'open')}>{value>0?'Close ':'Open '}{p.label.toLowerCase()}</button>
   {door&&motion.count>0&&!unit.doorLayout?.frame&&<><label>3D hinge model<select value={doorHingeModel(unit,p.id)} onChange={event=>{
    const real=event.currentTarget.value===blumHingeCad.id;
    onChange(current=>{
     const dims=unitDimensions(current);if(!dims)return current;const all=movingParts(current,dims),part=all.find(v=>v.id===p.id);if(!part)return current;
     const next=real?updateMotion(current,all,part,doorMotion(current,part).maxAngle):current;
     return {...next,hardwareModels:{...next.hardwareModels,doors:{...next.hardwareModels?.doors,[p.id]:real?blumHingeCad.id:''}}};
    });onPreview();
   }}><option value="">Standard visual hardware</option><option value={blumHingeCad.id}>{blumHingeCad.label}</option></select></label>
   {doorHingeModel(unit,p.id)===blumHingeCad.id&&<small>Supplied Blum reference CAD cup and fixed arm at original scale; exact hinge variant not verified. {motion.count} hinges at the existing centres. The connecting linkage is a simplified visual preview; manufacturer-specific installation and kinematics are not verified. <a href={blumHingeCad.url} download>Download GLB</a></small>}</>}
   {!door&&<><label>3D drawer runners<select value={box.runner} onChange={event=>{
    const id=event.currentTarget.value;
    onChange(current=>({...current,hardwareModels:{...current.hardwareModels,drawers:{...current.hardwareModels?.drawers,[p.id]:id}},motion:id&&current.motion?.drawers?.[p.id]?.runner==='none'?{...current.motion,drawers:{...current.motion.drawers,[p.id]:{...current.motion.drawers[p.id],runner:'full'}}}:current.motion}));onPreview();
   }}><option value="">Standard working runners</option><option value={blumRunnerPair.id}>Blum runner pair — original CAD ({shelfMm(box.boxD)} mm drawer)</option></select></label>
   {box.runner===blumRunnerPair.id&&<small>{box.realRunner?'Original left and right Blum CAD models are mounted in the cabinet. Supplemental telescopic guides move with the drawer at its configured depth.':'The original imported CAD is too large for this drawer. A compact working guide is shown until the drawer is large enough.'} <a href={blumRunnerNegative.url} download>CAD 44449735</a> · <a href={blumRunnerPositive.url} download>CAD 44182964</a></small>}
   <label className="dj-reference-check"><input type="checkbox" checked={box.lock===blumDrawerLock.id} onChange={event=>{
    const id=event.currentTarget.checked?blumDrawerLock.id:'';
    onChange(current=>({...current,hardwareModels:{...current.hardwareModels,locks:{...current.hardwareModels?.locks,[p.id]:id}}}));onPreview();
   }}/> Blum drawer locking device (CAD 43107713)</label>
   {box.lock===blumDrawerLock.id&&<small>{box.realLock?'Left and right locking clips are mounted under the drawer and follow its moving guides. The opposite hand is mirrored as a visual reference.':'Compact locking clip previews are used because the supplied CAD does not fit this drawer.'} <a href={blumDrawerLock.url} download>Download GLB</a></small>}</>}
   </div>;
  })}
 </div>;
}

function Preview({design,size,view,showDoors,transparentWalls,pieces,tool,selected,onAdd,activeUnit,onSelectUnit,onMoveUnit,layout,roomSelection,onSelectRoom,onMoveRoom,roomPencil,onDrawWall,onTogglePencil,onReturn3D}:{
 design:ReferenceDesign;
 size:UnitDimensions;view:View;showDoors:boolean;transparentWalls:boolean;pieces:LayoutPiece[];tool:PieceType|null;
 selected:string;onAdd:(piece:LayoutPiece)=>void;
 activeUnit:number;onSelectUnit:(index:number)=>void;onMoveUnit?:(index:number,delta:DrawingPoint)=>void;
 roomPencil?:boolean;onTogglePencil?:()=>void;onReturn3D?:()=>void;onDrawWall?:(a:DrawingPoint,b:DrawingPoint)=>void;layout?:ReturnType<typeof floorPlan>;roomSelection:string|null;onSelectRoom:(id:string)=>void;onMoveRoom?:(id:string,delta:DrawingPoint)=>void;
}){
 const baseImage=wallView(design,view,showDoors,transparentWalls)??{...unitView(size,view,showDoors,pieces,transparentWalls),wallWidth:size.width,wallHeight:size.height,wallDepth:size.depth};
 const plan=layout??floorPlan(design);
 const level=design.room?.floor?.elevation??0,upper=design.room?allFloors(design.room).map(f=>f.elevation??0).filter(y=>y>level+.1).sort((a,b)=>a-b)[0]??Infinity:Infinity;
 const planItems=(plan?.items??[]).filter(i=>!design.room?.floor||i.size.elevation>=level-.1&&i.size.elevation<upper);
 const top=view==='top'?scaledRoomPlan(design.room,planItems,plan?.fillers.filter(f=>f.elevation>=level-.1&&f.elevation<upper)??[]):null;
 const [planCamera,setPlanCamera]=useState({zoom:1,x:0,y:0});
 const [planEditing,setPlanEditing]=useState(true);
 const [planDragging,setPlanDragging]=useState(false);
 const planSvg=useRef<SVGSVGElement>(null);
 const planPointers=useRef(new Map<number,DrawingPoint>());
 const planNavigating=useRef(false);
 const planCameraRef=useRef(planCamera);
 const planSpace=useRef(false);
 const image=top?{...baseImage,width:top.width,height:top.depth,wallWidth:top.width,wallDepth:top.depth}:baseImage;
 const minX=top?.minX??plan?.minX??0,minZ=top?.minZ??plan?.minZ??0;
 const roomDrag=useRef<{id:string;pointer:number;start:DrawingPoint;clientX:number;clientY:number}|null>(null);
 const [roomDraft,setRoomDraft]=useState<(DrawingPoint&{id:string})|null>(null);
 const pencilPointer=useRef<{id:number;start:DrawingPoint;clientX:number;clientY:number}|null>(null);
 const [pencilStart,setPencilStart]=useState<DrawingPoint|null>(null);
 const [pencilEnd,setPencilEnd]=useState<DrawingPoint|null>(null);
 useEffect(()=>{if(!roomPencil){pencilPointer.current=null;setPencilStart(null);setPencilEnd(null);}},[roomPencil]);
 const worldPoint=(p:DrawingPoint)=>({x:roundRoomMm(p.x+minX),y:roundRoomMm(p.y+minZ)});
 const unitDrag=useRef<{index:number;pointer:number;start:DrawingPoint;clientX:number;clientY:number}|null>(null);
 const [unitDraft,setUnitDraft]=useState<(DrawingPoint&{index:number})|null>(null);
 const gesture=useRef<{origin:DrawingPoint;pointer:number;clientX:number;clientY:number}|null>(null);
 const [anchor,setAnchor]=useState<DrawingPoint|null>(null);
 const [draft,setDraft]=useState<Omit<LayoutPiece,'id'>|null>(null);
 const [feedback,setFeedback]=useState('');
 const drawing=view==='front'&&tool!==null;
 const selectedPiece=view==='front'?pieces.find(piece=>piece.id===selected):undefined;
 function point(event:PointerEvent<SVGSVGElement>){
  const matrix=event.currentTarget.getScreenCTM();
  if(!matrix)return null;
  const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  return {x,y};
 }
 function cancelPoint(){
  gesture.current=null;
  setAnchor(null);
  setDraft(null);
  setFeedback('');
 }
 function start(event:PointerEvent<SVGSVGElement>){
  if(view==='top'&&roomPencil&&event.button===0){
   const p=point(event);if(!p)return;const start=worldPoint(p);
   pencilPointer.current={id:event.pointerId,start,clientX:event.clientX,clientY:event.clientY};
   if(!pencilStart)setPencilStart(start);setPencilEnd(start);
   event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);return;
  }
  if(view!=='front'||!tool||event.button!==0||gesture.current)return;
  const origin=point(event);
  if(!origin||origin.x<0||origin.y<0||origin.x>size.width||origin.y>size.height){
   setFeedback(anchor?'Pick the end point inside the unit.':'Start inside the unit outlined on the front view.');
   return;
  }
  event.preventDefault();
  event.currentTarget.focus({preventScroll:true});
  event.currentTarget.setPointerCapture(event.pointerId);
  gesture.current={origin,pointer:event.pointerId,clientX:event.clientX,clientY:event.clientY};
  setFeedback('');
 }
 function startRoom(event:PointerEvent<SVGElement>,id:string){
  if(roomPencil||event.button!==0||unitDrag.current||roomDrag.current)return;
  onSelectRoom(id);
  const svg=event.currentTarget.ownerSVGElement,matrix=svg?.getScreenCTM();
  if(!onMoveRoom||!svg||!matrix)return;
  event.preventDefault();event.stopPropagation();
  svg.setPointerCapture(event.pointerId);
  const {clientX,clientY}=event,{x,y}=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  roomDrag.current={id,pointer:event.pointerId,start:{x,y},clientX,clientY};
 }
 function startUnit(event:PointerEvent<SVGPolygonElement>,index:number){
  if(roomPencil||event.button!==0||unitDrag.current)return;
  onSelectUnit(index);
  const svg=event.currentTarget.ownerSVGElement;
  const matrix=svg?.getScreenCTM();
  if(!onMoveUnit||!svg||!matrix||plan?.items[index]?.unit.locked)return;
  event.preventDefault();
  svg.setPointerCapture(event.pointerId);
  const {clientX,clientY}=event;
  const {x,y}=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  unitDrag.current={index,pointer:event.pointerId,start:{x,y},clientX,clientY};
 }
 function unitDelta(event:PointerEvent<SVGSVGElement>,start:DrawingPoint){
  const current=point(event);
  return current?{x:Math.round(current.x-start.x),y:Math.round(current.y-start.y)}:null;
 }
 function update(event:PointerEvent<SVGSVGElement>){
  if(view==='top'&&roomPencil){const p=point(event);if(p&&pencilStart)setPencilEnd(worldPoint(p));return;}
  const roomMoving=roomDrag.current;
  if(roomMoving?.pointer===event.pointerId){const delta=unitDelta(event,roomMoving.start);if(delta)setRoomDraft({id:roomMoving.id,...delta});return;}
  const moving=unitDrag.current;
  if(moving?.pointer===event.pointerId){
   const delta=unitDelta(event,moving.start);
   if(delta)setUnitDraft({index:moving.index,...delta});
   return;
  }
  const active=gesture.current;
  const origin=anchor??active?.origin;
  if((active&&active.pointer!==event.pointerId)||!origin||!tool)return;
  const end=point(event);
  if(end)setDraft(makePiece(tool,origin,end,size));
 }
 function finish(event:PointerEvent<SVGSVGElement>){
  if(view==='top'&&roomPencil){
   const p=pencilPointer.current;if(!p||p.id!==event.pointerId)return;pencilPointer.current=null;
   if(event.type!=='pointerup'){setPencilStart(null);setPencilEnd(null);return;}
   const end=point(event);if(!end)return;const b=worldPoint(end),a=pencilStart??p.start;
   const distance=Math.hypot(b.x-a.x,b.y-a.y);
   if(distance>=5&&(Math.hypot(event.clientX-p.clientX,event.clientY-p.clientY)>=4||Math.hypot(p.start.x-a.x,p.start.y-a.y)>=5)){
    onDrawWall?.(a,b);setPencilStart(null);setPencilEnd(null);
   }else{setPencilStart(a);setPencilEnd(b);}return;
  }
  const roomMoving=roomDrag.current;
  if(roomMoving?.pointer===event.pointerId){roomDrag.current=null;setRoomDraft(null);if(event.type==='pointerup'&&Math.hypot(event.clientX-roomMoving.clientX,event.clientY-roomMoving.clientY)>=4){const delta=unitDelta(event,roomMoving.start);if(delta&&(delta.x||delta.y))onMoveRoom?.(roomMoving.id,delta);}return;}
  const moving=unitDrag.current;
  if(moving?.pointer===event.pointerId){
   unitDrag.current=null;
   setUnitDraft(null);
   if(event.type==='pointerup'&&Math.hypot(event.clientX-moving.clientX,event.clientY-moving.clientY)>=4){
    const delta=unitDelta(event,moving.start);
    if(delta&&(delta.x||delta.y))onMoveUnit?.(moving.index,delta);
   }
   return;
  }
  const active=gesture.current;
  if(!active||active.pointer!==event.pointerId)return;
  gesture.current=null;
  if(event.type!=='pointerup'||!tool){setDraft(null);return;}
  const dragged=Math.hypot(event.clientX-active.clientX,event.clientY-active.clientY)>=4;
  if(!anchor&&!dragged){setAnchor(active.origin);setDraft(null);return;}
  const end=point(event);
  const item=end&&makePiece(tool,anchor??active.origin,end,size);
  if(!item){
   setFeedback('Move the end point farther away to give the piece a size.');
   setAnchor(anchor??active.origin);
   setDraft(null);
   return;
  }
  cancelPoint();
  onAdd({...item,id:crypto.randomUUID()});
 }
 const gutter=Math.max(image.width,image.height)*0.13;
 const font=gutter*0.26;
 const fitWidth=image.width+2*gutter,fitHeight=image.height+gutter*1.6;
 const fitX=-gutter,fitY=-gutter*.8;
 const fitRef=useRef({x:fitX,y:fitY,width:fitWidth,height:fitHeight});
 fitRef.current={x:fitX,y:fitY,width:fitWidth,height:fitHeight};
 const camera=top?planCamera:{zoom:1,x:0,y:0};
 function setCamera(next:typeof planCamera){
  planCameraRef.current=next;
  // Update the actual SVG immediately so the next pointer movement uses its new transform.
  const f=fitRef.current,w=f.width/next.zoom,h=f.height/next.zoom;
  planSvg.current?.setAttribute('viewBox',`${f.x+(f.width-w)/2+next.x} ${f.y+(f.height-h)/2+next.y} ${w} ${h}`);
  setPlanCamera(next);
 }
 function planPoint(clientX:number,clientY:number){
  const matrix=planSvg.current?.getScreenCTM();
  if(!matrix)return null;
  const {x,y}=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());return {x,y};
 }
 function zoomPlan(factor:number,anchor?:DrawingPoint,at?:DrawingPoint){
  const c=planCameraRef.current,f=fitRef.current;
  const zoom=Math.max(.25,Math.min(8,c.zoom*factor)),ratio=c.zoom/zoom;
  const centre={x:f.x+f.width/2+c.x,y:f.y+f.height/2+c.y};
  const a=anchor??centre,b=at??a;
  setCamera({zoom,x:c.x+(a.x-centre.x)*(1-ratio)+(a.x-b.x)*ratio,y:c.y+(a.y-centre.y)*(1-ratio)+(a.y-b.y)*ratio});
 }
 useEffect(()=>{
  const svg=planSvg.current;if(!svg||view!=='top')return;
  function wheel(e:WheelEvent){
   e.preventDefault();e.stopPropagation();
   const anchor=planPoint(e.clientX,e.clientY);if(!anchor)return;
   const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1);
   zoomPlan(Math.exp(-Math.max(-100,Math.min(100,delta))*.0015),anchor);
  }
  svg.addEventListener('wheel',wheel,{passive:false});
  return ()=>svg.removeEventListener('wheel',wheel);
 },[view]);
 // Refit when a floor changes or walls are added/removed, not while editing an existing wall.
 const fitRoomKey=top?[(design.room?.floor?.id??''),level,top.parts.filter(p=>p.kind==='wall'||p.kind==='floor').map(p=>p.id).join(',')].join(':'):'';
 useEffect(()=>{if(view==='top')setCamera({zoom:1,x:0,y:0});},[view,fitRoomKey]);
 function cancelPlanEdit(){
  roomDrag.current=null;unitDrag.current=null;pencilPointer.current=null;
  setRoomDraft(null);setUnitDraft(null);setPencilStart(null);setPencilEnd(null);
 }
 function planDown(e:PointerEvent<SVGSVGElement>){
  if(!top)return;
  const pts=planPointers.current;
  if(e.pointerType==='touch'||e.button===0||e.button===1||e.button===2)pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  else return;
  if(pts.size>1||(!roomPencil&&(!planEditing||e.target===e.currentTarget))||e.button!==0||planSpace.current){
   if(!planNavigating.current&&pts.size>1)cancelPlanEdit();
   planNavigating.current=true;setPlanDragging(true);
   e.preventDefault();e.stopPropagation();e.currentTarget.focus({preventScroll:true});
   for(const id of Array.from(pts.keys()))e.currentTarget.setPointerCapture(id);
  }
 }
 function planMove(e:PointerEvent<SVGSVGElement>){
  if(!top)return;
  const pts=planPointers.current,old=pts.get(e.pointerId);if(!old)return;
  const next={x:e.clientX,y:e.clientY};
  if(planNavigating.current){
   e.preventDefault();e.stopPropagation();
   const other=Array.from(pts.entries()).find(([id])=>id!==e.pointerId)?.[1];
   if(other){
    const previous=Math.hypot(old.x-other.x,old.y-other.y),distance=Math.hypot(next.x-other.x,next.y-other.y);
    const a=planPoint((old.x+other.x)/2,(old.y+other.y)/2),b=planPoint((next.x+other.x)/2,(next.y+other.y)/2);
    if(a&&b&&previous>3&&distance>3)zoomPlan(distance/previous,a,b);
   }else{
    const a=planPoint(old.x,old.y),b=planPoint(next.x,next.y),c=planCameraRef.current;
    if(a&&b)setCamera({...c,x:c.x+a.x-b.x,y:c.y+a.y-b.y});
   }
  }
  pts.set(e.pointerId,next);
 }
 function planEnd(e:PointerEvent<SVGSVGElement>){
  if(!top)return;
  const pts=planPointers.current;
  if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);
  if(planNavigating.current){e.stopPropagation();if(!pts.size){planNavigating.current=false;setPlanDragging(false);}}
 }
 const dockStyle={position:'absolute' as const,bottom:12,left:'50%',transform:'translateX(-50%)',zIndex:7,display:'flex',flexWrap:'wrap' as const,justifyContent:'center' as const,alignItems:'center' as const,width:'max-content',maxWidth:'calc(100% - 24px)',gap:5,background:'#19242df5',padding:7,borderRadius:10,border:'1px solid #536e80',color:'#f0f7ff',boxShadow:'0 2px 12px #0003'};
 const activePlanWalls=top?(design.room?.walls??[]).filter(w=>top.parts.some(p=>p.kind==='wall'&&p.id===w.id)):[];
 return <>
  {top&&<style>{`
body main.dj-reference.dj-quick-workspace .dj-quick-shell[data-view="top"] .dj-quick-body>.dj-quick-drawing {background:#f6f7f5;top:var(--quick-panel-top);left:var(--quick-overlay-left);right:var(--quick-right);bottom:8px;overflow:hidden}
@media(min-width:900px){body main.dj-reference.dj-quick-workspace .dj-quick-shell[data-view="top"]:has(#quick-draw-build:not([hidden])) .dj-quick-body>.dj-quick-drawing{right:calc(var(--quick-right) + 350px)}}
body main.dj-reference.dj-quick-workspace .dj-quick-shell[data-view="top"] .dj-quick-drawing>.dj-reference-svg {width:100%;height:100%;max-width:none;display:block;background:#f6f7f5}
body main.dj-reference.dj-quick-workspace .dj-room-plan-dock button {min-height:34px!important;white-space:nowrap;color:#eff5fa!important;background:#344454!important;border:1px solid #5b7083!important}
body main.dj-reference.dj-quick-workspace .dj-room-plan-dock button[aria-pressed=true]{background:#336b99!important;border-color:#a2d4ff!important}
`}</style>}
  {top&&<div className="dj-reference-actions dj-room-plan-dock" style={dockStyle} aria-label="Plan navigation">
   <button type="button" aria-pressed={!planEditing&&!roomPencil} onClick={()=>{setPlanEditing(false);if(roomPencil)onTogglePencil?.();}}>Pan</button>
   <button type="button" aria-pressed={planEditing&&!roomPencil} onClick={()=>{setPlanEditing(true);if(roomPencil)onTogglePencil?.();}}>Edit objects</button>
   <button type="button" aria-label="Zoom out" onClick={()=>zoomPlan(1/1.35)}>−</button>
   <span aria-live="polite" style={{minWidth:40,textAlign:'center'}}>{Math.round(planCamera.zoom*100)}%</span>
   <button type="button" aria-label="Zoom in" onClick={()=>zoomPlan(1.35)}>+</button>
   <button type="button" onClick={()=>setCamera({zoom:1,x:0,y:0})}>Fit plan</button>
   {onTogglePencil&&<button type="button" aria-pressed={roomPencil} onClick={onTogglePencil}>{roomPencil?'Finish pencil':'Draw wall'}</button>}
   {onReturn3D&&<button type="button" onClick={onReturn3D}>3D view</button>}
  </div>}
  {drawing&&<div className="dj-reference-draw-status">
   <p role="status">{feedback||(anchor?'Choose the end point inside the unit.':`Draw a ${layoutTools[tool].toLowerCase()} by dragging inside the unit, or click or tap a start and end point.`)}</p>
   {anchor&&<button type="button" onClick={cancelPoint}>Cancel point</button>}
  </div>}
  <svg ref={planSvg} style={top?{touchAction:'none',userSelect:'none',cursor:planDragging?'grabbing':roomPencil?'crosshair':planEditing?'default':'grab'}:undefined} className={'dj-reference-svg'+(drawing?' dj-reference-drawing':view==='top'&&onMoveUnit?' dj-reference-placement':'')} role={view==='top'?'group':'img'}
  tabIndex={drawing||top?0:undefined} onContextMenu={e=>{if(top)e.preventDefault();}}
  onPointerDownCapture={planDown} onPointerMoveCapture={planMove} onPointerUpCapture={planEnd} onPointerCancelCapture={planEnd}
  onBlur={()=>{planSpace.current=false;}} onKeyUp={e=>{if(e.code==='Space')planSpace.current=false;}}
  onKeyDown={event=>{if(top&&event.target===event.currentTarget){
   const key=event.key,c=planCameraRef.current;
   if(event.code==='Space'){event.preventDefault();planSpace.current=true;}
   if(key==='+'||key==='='){event.preventDefault();zoomPlan(1.35);}
   if(key==='-'){event.preventDefault();zoomPlan(1/1.35);}
   if(key==='Home'){event.preventDefault();setCamera({zoom:1,x:0,y:0});}
   const direction:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
   if(direction[key]){event.preventDefault();const [x,y]=direction[key];setCamera({...c,x:c.x+x*fitWidth/c.zoom*.1,y:c.y+y*fitHeight/c.zoom*.1});}
  }if(event.key==='Escape'){cancelPoint();unitDrag.current=null;setUnitDraft(null);roomDrag.current=null;setRoomDraft(null);pencilPointer.current=null;setPencilStart(null);setPencilEnd(null);}}}
  onPointerDown={start} onPointerMove={update}
  onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={e=>{planEnd(e);finish(e);}} aria-label={views[view]+' drawing with dimensions'}
  viewBox={`${fitX+(fitWidth-fitWidth/camera.zoom)/2+camera.x} ${fitY+(fitHeight-fitHeight/camera.zoom)/2+camera.y} ${fitWidth/camera.zoom} ${fitHeight/camera.zoom}`}>
  {top&&<><defs><pattern id="cbx-plan-grid" width="500" height="500" patternUnits="userSpaceOnUse"><path d="M500 0H0V500" fill="none" stroke="#d4dce0" strokeWidth="1" vectorEffect="non-scaling-stroke"/></pattern></defs><rect x={fitX+camera.x-fitWidth*20} y={fitY+camera.y-fitHeight*20} width={fitWidth*41} height={fitHeight*41} fill="url(#cbx-plan-grid)" pointerEvents="none"/></>}
  {top?.parts.map(part=>{
   const selected=roomSelection===part.id,moved=roomDraft?.id===part.id?roomDraft:null;
   const points=part.corners.map(([x,z])=>[x-minX,z-minZ]);
   const centre=points.reduce(([x,z],p)=>[x+p[0]/points.length,z+p[1]/points.length],[0,0]);
   const wall=activePlanWalls.find(w=>w.id===part.id),mid=wall?wallPoint(wall,wall.length/2):null;
   const wallFont=Math.min(font,100),centreOffset=wall?wallCentreOffset(wall,design.room):0,labelPoint=wall&&mid?wallPoint(wall,wall.length/2,centreOffset+(centreOffset>0?1:-1)*(wall.thickness/2+wallFont*.8)):null;
   const rotation=mid?((mid.angle+90)%180+180)%180-90:0;
   const obj=design.room?.objects?.find(o=>o.id===part.id),path=(ps:number[][])=>'M'+ps.map(p=>p.join(',')).join('L')+'Z';
   return <g key={part.id} transform={moved?`translate(${moved.x} ${moved.y})`:undefined}>
    <path d={path(points)+(part.holes??[]).map(h=>path(h.map(([x,z])=>[x-minX,z-minZ]))).join('')} fillRule="evenodd" fill={part.kind==='floor'?'#f8f6f0':obj?.kind==='window'?'#b9dbe9':obj?.kind==='door'?'#fff':part.kind==='object'?'#e1cfad':'#46535b'} stroke={selected?'#168ac2':part.kind==='wall'?'none':'#27353e'} strokeWidth={selected?2.5:1.35} vectorEffect="non-scaling-stroke" onPointerDown={e=>startRoom(e,part.id)} style={{cursor:planDragging?'grabbing':roomPencil?'crosshair':planEditing&&onMoveRoom?'move':'grab'}}/>
    {obj?.kind==='window'&&<path d={`M${(points[0][0]+points[3][0])/2},${(points[0][1]+points[3][1])/2}L${(points[1][0]+points[2][0])/2},${(points[1][1]+points[2][1])/2}`} stroke="#287b9b" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
    <text x={labelPoint?labelPoint.x-minX:centre[0]} y={labelPoint?labelPoint.z-minZ:centre[1]} transform={labelPoint?`rotate(${rotation} ${labelPoint.x-minX} ${labelPoint.z-minZ})`:undefined} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(font,part.kind==='floor'?140:100)} fill="#263a48" paintOrder="stroke" stroke="#f6f7f5" strokeWidth={part.kind==='wall'?8:0} pointerEvents="none">{part.label}</text>
   </g>;
  })}
  {view==='top'&&design.room?.power?.xray&&(()=>{const p=design.room.power!,sim=powerPreview(p);return <g pointerEvents="none">{p.links.map(l=>{const a=p.nodes.find(n=>n.id===l.from),b=p.nodes.find(n=>n.id===l.to);if(!a||!b)return null;return <polyline key={l.id} points={[a,...l.via,b].map(n=>[n.x-minX,n.z-minZ].join(',')).join(' ')} fill="none" stroke={sim.invalid.has(l.id)?'#d73434':sim.active.has(b.id)?'#e59b16':'#257ca3'} strokeWidth="2.5" strokeDasharray="6 4" vectorEffect="non-scaling-stroke"/>;})}{p.nodes.filter(n=>n.y>=level&&n.y<upper).map(n=><g key={n.id}><circle cx={n.x-minX} cy={n.z-minZ} r={Math.max(28,font*.4)} fill={sim.active.has(n.id)?'#fbbf24':'#d5e5ec'} stroke="#28738c" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><text x={n.x-minX} y={n.z-minZ-font*.6} textAnchor="middle" fontSize={Math.min(90,font*.7)} fill="#254151">{n.label}</text></g>)}</g>;})()}
  {view==='top'&&plan?[...planItems.filter(item=>item.index!==unitDraft?.index),...planItems.filter(item=>item.index===unitDraft?.index)].map(item=>{
   const {index,corners,size}=item;
   const highlighted=activeUnit===index;
   const moved=unitDraft?.index===index?unitDraft:null;
   const footprint=corners.map(([x,z])=>[x-minX,z-minZ]);
   const centre=footprint.reduce(([x,z],p)=>[x+p[0]/footprint.length,z+p[1]/footprint.length],[0,0]);
   const [start,end]=footprint;
   const shape=footprint.map(p=>p.join(',')).join(' ');
   return <g key={index} role="button" aria-pressed={highlighted} aria-label={'Select unit '+(index+1)} tabIndex={0}
    className="dj-reference-unit-shape" style={{cursor:planDragging?'grabbing':roomPencil?'crosshair':planEditing?'move':'grab'}} transform={moved?`translate(${moved.x} ${moved.y})`:undefined}
    onKeyDown={event=>{
     if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelectUnit(index);}
     const directions:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
     const direction=directions[event.key];
     if(direction&&onMoveUnit){
      event.preventDefault();
      onSelectUnit(index);
      const step=event.shiftKey?10:1;
      onMoveUnit(index,{x:direction[0]*step,y:direction[1]*step});
     }
    }}>
    <polygon points={shape} fill={highlighted?'#b8dcca':'#dceae2'} stroke={highlighted?'#176747':'#28474f'} strokeWidth={highlighted?2.5:1.35}
     vectorEffect="non-scaling-stroke" onPointerDown={event=>startUnit(event,index)}/>
    <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke="#176747" strokeWidth="2.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>
    <text x={centre[0]} y={centre[1]} fill="#174936" textAnchor="middle" dominantBaseline="central"
     fontSize={Math.min(font,size.width/6,size.depth/4)} fontWeight={highlighted?700:400} pointerEvents="none">{item.unit.componentName||item.unit.assemblyGroup?.name||'Unit '+(index+1)}</text>
   </g>;
  }):image.faces.map((face,index)=>{
   const highlighted='unitIndex' in face&&face.unitIndex===activeUnit;
   return <polygon key={index} points={face.points.map(point=>point.join(',')).join(' ')}
    fill={face.fill} stroke={highlighted?'#176747':'#28474f'} strokeWidth={highlighted?2:1.35} strokeDasharray={face.dashed?'4 3':undefined}
    vectorEffect="non-scaling-stroke" onClick={!drawing&&'unitIndex' in face&&typeof face.unitIndex==='number'?()=>onSelectUnit(face.unitIndex as number):undefined}/>;
  })}
  {view==='front'&&panelHoleAnnotations(design).map(hole=><ellipse key={hole.index+':'+hole.id} cx={hole.cx} cy={hole.cy} rx={hole.rx} ry={hole.diameter/2} fill="#f8faf8" stroke="#28474f" vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
  {view==='top'&&plan?.fillers.map((filler,index)=><polygon key={index}
   points={filler.corners.map(([x,z])=>[x-minX,z-minZ].join(',')).join(' ')}
   fill="#c7dde1" stroke="#28474f" vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
  {roomPencil&&pencilStart&&pencilEnd&&<line x1={pencilStart.x-minX} y1={pencilStart.y-minZ} x2={pencilEnd.x-minX} y2={pencilEnd.y-minZ} stroke="#168ac2" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeDasharray="5 3" pointerEvents="none"/>}
  {[selectedPiece,draft].map((piece,index)=>piece&&<rect key={index} x={piece.x} y={piece.y} width={piece.width} height={piece.height}
   fill={index?'#9bd8e4':'none'} fillOpacity=".55" stroke={pieceFits(piece,size)?'#176d8b':'#9e302a'}
   strokeWidth="2" strokeDasharray={index?'5 3':undefined} vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
  {anchor&&<circle cx={anchor.x} cy={anchor.y} r={font*.33} fill="#176d8b" stroke="#f8fbfa" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
  <g stroke="#3b626a" fill="none" strokeWidth="1.15" vectorEffect="non-scaling-stroke">
   <path d={`M0 ${image.height+gutter*.35}H${image.width} M0 ${image.height+gutter*.22}v${gutter*.26} M${image.width} ${image.height+gutter*.22}v${gutter*.26}`}/>
   {view!=='isometric'&&<path d={`M${-gutter*.47} 0V${image.height} M${-gutter*.6} 0h${gutter*.26} M${-gutter*.6} ${image.height}h${gutter*.26}`}/>}
  </g>
  {view==='front'&&shelfAnnotations(design).map(a=><g key={a.unit+':'+a.index} fill="#174936" stroke="#477664" strokeWidth="1" pointerEvents="none">
   <path d={`M${a.x} ${a.previousY}V${a.y} M${a.x-a.font*.25} ${a.previousY}h${a.font*.5} M${a.x-a.font*.25} ${a.y}h${a.font*.5}`} fill="none" vectorEffect="non-scaling-stroke"/>
   <g stroke="none" fontSize={a.font} fontWeight="600" textAnchor="middle">
    <text x={a.x+a.font*.7} y={(a.previousY+a.y)/2} transform={`rotate(-90 ${a.x+a.font*.7} ${(a.previousY+a.y)/2})`} paintOrder="stroke" stroke="#f4f8f5" strokeWidth={a.font*.16}>{shelfMm(a.spacing)} mm</text>
    <text x={a.labelX} y={a.y-a.font*.25} paintOrder="stroke" stroke="#f4f8f5" strokeWidth={a.font*.16}>{shelfMm(a.centre)} mm ↑</text>
    <text x={a.labelX} y={a.y+a.font*1.1} paintOrder="stroke" stroke="#f4f8f5" strokeWidth={a.font*.16}>{[design,...(design.adjacentUnits??[])][a.unit]?.thickness} mm thick</text>
   </g>
  </g>)}
  <g fill="#203d46" textAnchor="middle" fontSize={font} fontWeight="650">
   <text x={image.width/2} y={image.height+gutter*.72}>{view==='isometric'? `${image.wallWidth} × ${image.wallHeight} × ${image.wallDepth} mm` : `${roundRoomMm(view==='top'?image.wallWidth:view==='side'?image.wallDepth:image.wallWidth)} mm`}</text>
   {view!=='isometric'&&<text transform={`translate(${-gutter*.67} ${image.height/2}) rotate(-90)`}>{shelfMm(image.height)} mm</text>}
  </g>
 </svg>
 </>;
}

export default function QuickDrawings(){
 const tr=useStaffTranslation();

 const account=useDeltaAccount();
 const router=useRouter();
 const pathname=usePathname();
 const [history,setHistory]=useState(()=>({past:[] as ReferenceDesign[],present:fromTemplate('cabinet'),future:[] as ReferenceDesign[]}));
 const design=history.present;
 const category=design.workspaceCategory;
 const specialConstruction=constructionHasSpecial(design);
 const [section,setSection]=useState('Units & Editing');
 const [toolSearch,setToolSearch]=useState('');
 const [toolGroup,setToolGroup]=useState('Add');
 const [toolFocus,setToolFocus]=useState('');
 const [radiusRequest,setRadiusRequest]=useState<{index:number;type:'bend'|'round';id:number}>();
 const [fixingCategory,setFixingCategory]=useState('');
 const [fixingChoice,setFixingChoice]=useState('');
 const [sectionCut,setSectionCut]=useState<{axis:'x'|'y'|'z';percent:number;reverse:boolean}|undefined>();
 const furnitureSections=[
  {name:'Units & Editing',groups:[['Add','add-panel','add-unit','add-worktop'],['Material','material-body','material-front','material-handle','edging'],['Edit','edit-selected','doors','drawers','shelves','worktop','fillers','bend','multi-bend','variable-radius','offset-curve','round','chamfer','taper','notch','custom-profile','holes','dissect','position','align','transform','mirror','duplicate','group','lock','connected','multi-select','repeat','components','objects','insert','free-build','loft','sweep','extrude','solid-operations','trim-intersections','face-edit'],['Accessories','accessory-handles','hanging-rail','shelves','preset-plain','preset-glass','preset-trouser','preset-shoes','preset-basket','preset-clothes','preset-tray','drawers']]},
  {name:'Materials & Style',groups:[['Materials','finishes'],['Edging','edging'],['Design styles','trim','door-motion']]},
  {name:'Hardware & Fixings',groups:[['Handles','handles','accessory-handles'],['Hinges & Runners','fixing-hinges','fixing-runners'],['Screws & Connectors','assembly','minifix','rafix','bracket','fixings'],['Lighting','fixing-led'],['Legs & Supports','fixing-legs'],['Hardware Library','free-build']]},
  {name:'Room & Stairs',groups:[['Floor plan','room'],['Openings','room-door'],['Stair design','stairs-builder','under-stairs']]},
  {name:'Production',groups:[['Workshop','production','details','file'],['Panel machining','holes','dissect']]},
  {name:'Precision & View',groups:[['View options','view','section-view'],['Precision','precision'],['Design review','test-design']]},
 ] as const;
 const [insertId,setInsertId]=useState('');
 const [roomImportId,setRoomImportId]=useState('');
 const [includePlanUnits,setIncludePlanUnits]=useState(true);
 const [insertX,setInsertX]=useState('');const [insertZ,setInsertZ]=useState('');
 function setDesign(action:ReferenceDesign|((current:ReferenceDesign)=>ReferenceDesign)){setHistory(h=>{const result=typeof action==='function'?action(h.present):action;const next=result===h.present?result:{...result,workspaceCategory:result.workspaceCategory??h.present.workspaceCategory,workspaceEmpty:result.workspaceEmpty??h.present.workspaceEmpty};return next===h.present?h:{past:[...h.past.slice(-49),h.present],present:next,future:[]};});}
 function undo(){setHiddenIndices([]);setHistory(h=>h.past.length?{past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]}:h);setActiveUnit(0);setDirty(true);}
 function redo(){setHiddenIndices([]);setHistory(h=>h.future.length?{past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}:h);setActiveUnit(0);setDirty(true);}
 const [saved,setSaved]=useState<Record<string,SavedDrawing>>({});
 const [savedSearch,setSavedSearch]=useState('');
 const [shareProject,setShareProject]=useState<SavedDrawing|null>(null);
 const [manageStickerLinks,setManageStickerLinks]=useState(false);
 const [savedNotice,setSavedNotice]=useState('');
 const [projectPrompt,setProjectPrompt]=useState<'initial'|'new'|null>('initial');
 const [projectName,setProjectName]=useState('');
 const [freeBuild,setFreeBuild]=useState<{name:string;initial?:FreeBuildAsset;tab?:'shape'|'profile'|'solids'|'mesh';solidMode?:'loft'|'sweep'}|null>(null);
 const [toolbarHost,setToolbarHost]=useState<HTMLDivElement|null>(null);
 const [calculatorOpen,setCalculatorOpen]=useState(false);
 const calculatorStorageKey='dj.quickdraw.calculator.v1.'+(account?.email?.toLowerCase()??'local');
 function closeCalculator(){setCalculatorOpen(false);document.getElementById('quick-draw-calculator-button')?.focus();}
 const [transformHost,setTransformHost]=useState<HTMLDivElement|null>(null);
 const [contextItems,setContextItems]=useState<string[]>(()=>[...defaultContextTools]);
 const menuStorageKey='dj.quickdraw.context.v1.'+(account?.email?.toLowerCase()??'local');
 useEffect(()=>{try{const saved=localStorage.getItem(menuStorageKey);setContextItems(saved?normalizeContextTools(JSON.parse(saved)):[...defaultContextTools]);}catch{setContextItems([...defaultContextTools]);}},[menuStorageKey]);
 const [buildTool,setBuildTool]=useState<BuildTool>('dimensions');
 const [cuttingBatches,setCuttingBatches]=useState<DrawingCutBatch[]>([]);
 const [cuttingDraft,setCuttingDraft]=useState<DrawingCutSetup>({});
 const [workspacePanel,setWorkspacePanel]=useState<'build'|'saved'|'file'|'bpp'|'cnc-xml'|'dissect'|'context-options'|'report'|'cutting'|'drawer-designer'|'door-designer'|'room-door-dissect'|'batch'|'design-check'|null>(null);
 const [drawerDesigner,setDrawerDesigner]=useState<{index:number;sourceIndex?:number;draft?:DrawerStackDesign}|null>(null);
 const [pendingDrawerStack,setPendingDrawerStack]=useState<StagedDrawerStack|null>(null);
 const [dissectIndex,setDissectIndex]=useState(0);
 const [dissectPanelKey,setDissectPanelKey]=useState<string|undefined>();
 const [treeFilter,setTreeFilter]=useState('');
 const [treeExpanded,setTreeExpanded]=useState(false);
 function toggleSidebarObjects(){if(!treeExpanded){setToolGroup('');setToolSearch('');}setTreeExpanded(!treeExpanded);setTreeFilter('');setTreeSearchOpen(false);}
 const [treeSearchOpen,setTreeSearchOpen]=useState(false);
 const [contextDockOpen,setContextDockOpen]=useState(true);
 const [expandedTreeUnit,setExpandedTreeUnit]=useState<number|null>(null);

 const savedProjects=useMemo(()=>Object.values(saved)
  .filter(item=>!item.componentPreset&&item.reference&&item.name.toLowerCase().includes(savedSearch.trim().toLowerCase()))
  .sort((a,b)=>(b.updatedAt??'').localeCompare(a.updatedAt??'')||a.name.localeCompare(b.name)),[saved,savedSearch]);
 const buildPanel=useRef<HTMLFieldSetElement>(null);
 useEffect(()=>{
  if(workspacePanel==='build'&&buildPanel.current)buildPanel.current.scrollTop=0;
 },[workspacePanel,buildTool]);
 const workspace=useRef<HTMLElement>(null);
 const ribbonRef=useRef<HTMLElement>(null);
 const railRef=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  const header=ribbonRef.current,shell=header?.parentElement;
  if(!header||!shell)return;
  const measure=()=>shell.style.setProperty('--quick-panel-top',Math.ceil(header.offsetTop+header.offsetHeight+8)+'px');
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(measure);
  observer?.observe(header);window.addEventListener('resize',measure);measure();
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);shell.style.removeProperty('--quick-panel-top');};
 },[]);
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>{
  const mobile=window.matchMedia('(pointer: coarse) and (max-width: 1024px), (pointer: coarse) and (max-height: 600px)');
  if(mobile.matches)setExpanded(true);
 },[]);
 const [view,setCameraView]=useState<WorkspaceCameraAngle>('isometric');
 const [cameraRequest,setCameraRequest]=useState(0);
 const [hiddenIndices,setHiddenIndices]=useState<number[]>([]);
 const [roomPlan,setRoomPlan]=useState(false);
 function setView(next:WorkspaceCameraAngle){setRoomPlan(false);setCameraView(next);}
 function chooseView(next:WorkspaceCameraAngle){setView(next);setCameraRequest(value=>value+1);}
 function openRoomView(next:'top'|'isometric'){setView(next);if(next==='top')setRoomPlan(true);else setCameraRequest(value=>value+1);}
 const [showDoors,setShowDoors]=useState(true);
 const [transparentWalls,setTransparentWalls]=useState(false);
 const [showFixings,setShowFixings]=useState(false);
 const [fixingFocus,setFixingFocus]=useState<'all'|FixingZone>('all');
 const [fixingsAllUnits,setFixingsAllUnits]=useState(true);
 const [showUnitAxes,setShowUnitAxes]=useState(true);
 const captureRef=useRef<WorkspaceCapture|null>(null);
 const [busy,setBusy]=useState(false);
 const [dirty,setDirty]=useState(false);
 const [magnetic,setMagnetic]=useState(true);
 const [placementSnap,setPlacementSnap]=useState<Exclude<PlacementSnapMode,'off'>>('edge');
 const [seamOffset,setSeamOffset]=useState(0);
 const [notice,setNotice]=useState('');
 const [tool,setTool]=useState<PieceType|null>(null);
 const [selected,setSelected]=useState('');
 const [activeUnit,setActiveUnit]=useState(0);
 const [multiMode,setMultiMode]=useState(false);
 const [multiIndices,setMultiIndices]=useState<number[]>([]);
 const [batchSizes,setBatchSizes]=useState<Partial<Record<UnitSizeField,string>>>({});
 const [groupSelection,setGroupSelection]=useState<number[]>([]);
 const grouping=workspacePanel==='build'&&buildTool==='group';
 const [groupName,setGroupName]=useState('');
 const [draft,setDraft]=useState<ReferenceDesign|null>(null);
 const emptyLayout=Boolean(design.workspaceEmpty);
 async function toggleFullscreen(){
  if(expanded){
   if(document.fullscreenElement===workspace.current)await document.exitFullscreen().catch(()=>{});
   setExpanded(false);
   return;
  }
  setExpanded(true);
  try{
   await workspace.current?.requestFullscreen?.();
   if(workspace.current&&document.fullscreenElement===workspace.current){
    const orientation=screen.orientation as ScreenOrientation & {lock?:(value:string)=>Promise<void>};
    await orientation?.lock?.('landscape').catch(()=>{});
   }
  }catch{/* Use the landscape layout when browser fullscreen is unavailable. */}
 }
 useEffect(()=>{
  const previous=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const onFullscreenChange=()=>{
   if(!document.fullscreenElement){setExpanded(false);screen.orientation?.unlock?.();}
  };
  const onKey=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('dialog[open]'))return;
   if(!document.fullscreenElement)setExpanded(false);
   setWorkspacePanel(null);
  };
  document.addEventListener('fullscreenchange',onFullscreenChange);
  document.addEventListener('keydown',onKey);
  return ()=>{
   document.body.style.overflow=previous;
   document.removeEventListener('fullscreenchange',onFullscreenChange);
   document.removeEventListener('keydown',onKey);
  };
 },[]);
 const room:RoomLayout=design.room??emptyRoom();
 const hasRoom=roomHasGeometry(room);
 const [roomSelection,setRoomSelection]=useState<string|null>(null);
 const [roomPencil,setRoomPencil]=useState(false);
 useEffect(()=>{if(!roomPlan)setRoomPencil(false);},[roomPlan]);
 function drawRoomWall(a:DrawingPoint,b:DrawingPoint){
  const id=crypto.randomUUID();
  editRoom(r=>{
   const walls=activeWalls(r),ends=walls.flatMap(w=>[{x:w.x,y:w.z},{x:wallEnd(w).x,y:wallEnd(w).z}]);
   const snap=(p:DrawingPoint)=>{let nearest=p,best=50;for(const q of ends){const distance=Math.hypot(q.x-p.x,q.y-p.y);if(distance<best){nearest=q;best=distance;}}return nearest;};
   const a1=snap(a),b1=snap(b),start={x:roundRoomMm(a1.x),y:roundRoomMm(a1.y)},end={x:roundRoomMm(b1.x),y:roundRoomMm(b1.y)},dx=end.x-start.x,dz=end.y-start.y,length=roundRoomMm(Math.hypot(dx,dz));if(length<5)return r;
   const previous=walls[walls.length-1];
   return {...r,visible:true,walls:[...r.walls,{id,measurement:'inside',x:roundRoomMm(start.x),z:roundRoomMm(start.y),length,height:previous?.height??2400,thickness:previous?.thickness??100,angle:Math.atan2(dz,dx)*180/Math.PI,elevation:previous?.elevation??r.floor?.elevation??0}]};
  });
  setRoomSelection(id);
 }
 function editRoom(update:(current:RoomLayout)=>RoomLayout){setDesign(current=>({...current,room:update(current.room??emptyRoom())}));setDirty(true);}
 function selectRoomPart(id:string){setMultiMode(false);setMultiIndices([]);setRoomSelection(id);setBuildTool(room.objects?.some(o=>o.id===id&&o.roomDoor)?'room-door':'room');setWorkspacePanel('build');}
 function moveRoom(id:string,delta:DrawingPoint){editRoom(r=>moveRoomPart(r,id,delta.x,delta.y));}
 const units=emptyLayout?[]:[design,...(design.adjacentUnits??[])];
 const multiSelected=multiMode?multiIndices.filter(i=>i>=0&&i<units.length):[];
 const batchCount=multiSelected.length;
 useEffect(()=>{setMultiMode(false);setMultiIndices([]);setBatchSizes({});},[units.length]);
 function selectWorkspaceUnit(index:number,additive=false){
  if(index<0||index>=units.length)return;
  if(grouping){setGroupSelection(current=>current.includes(index)?current.filter(i=>i!==index):[...current,index]);setActiveUnit(index);setRoomSelection(null);return;}
  setRoomSelection(null);setContextDockOpen(true);
  if(additive||multiMode){
   const prior=multiMode?multiIndices:contextDockOpen&&units[activeUnit]?[activeUnit]:[];
   const selected=prior.includes(index)?prior.filter(i=>i!==index):[...prior,index];
   setMultiMode(true);setMultiIndices(selected);setBatchSizes({});
   if(selected.length)setActiveUnit(selected.includes(index)?index:selected[selected.length-1]);
   else setContextDockOpen(false);
  }else{setActiveUnit(index);setMultiIndices([]);}
 }
 function clearMulti(){setMultiMode(false);setMultiIndices([]);setBatchSizes({});if(workspacePanel==='batch')setWorkspacePanel(null);}
 function toggleMulti(){if(multiMode){clearMulti();return;}setMultiMode(true);setMultiIndices([]);setContextDockOpen(false);setWorkspacePanel(null);}
 function editSelectedFinish(update:(unit:ReferenceDesign)=>ReferenceDesign){
  if(!multiMode){editActive(update);return;}
  if(!batchCount){setNotice('Select at least one piece.');return;}
  const selected=new Set(multiSelected);
  setDesign(current=>({... (selected.has(0)?update(current):current),adjacentUnits:current.adjacentUnits?.map((u,i)=>selected.has(i+1)?update(u):u)}));setDirty(true);
 }
 const batchCanResize=batchCount>0&&multiSelected.every(i=>{const u=units[i];return !u.locked&&!u.constructionKind&&!u.profileOutline&&!u.floorOutline&&!u.rakedTop;});
 function applyBatchSizes(){
  if(!batchCanResize)return;
  const values=Object.fromEntries(Object.entries(batchSizes).filter(([,v])=>v?.trim()).map(([k,v])=>[k,Number(v)])) as Partial<Record<UnitSizeField,number>>;
  if(!Object.keys(values).length||Object.values(values).some(v=>!Number.isFinite(v)||v!<=0)){setNotice('Enter a positive size.');return;}
  let next=design;
  for(const i of multiSelected){const layout=floorPlan(next);if(!layout){setNotice('Selected pieces could not be resized. No changes applied.');return;}const changed=updateDrawingDimensions(next,layout,i,values);if(changed===next||!floorPlan(changed)){setNotice('A selected piece cannot use these dimensions. No changes applied.');return;}next=changed;}
  setDesign(next);setDirty(true);setNotice('Updated '+batchCount+' selected pieces.');setBatchSizes({});setWorkspacePanel(null);
 }
 const editingDraft=draft!==null&&activeUnit===units.length;
 const active=editingDraft?draft:units[activeUnit]??design;
 const size=unitDimensions(design);
 const plan=useMemo(()=>{
  const layout=floorPlan(design);
  return layout&&emptyLayout?{...layout,items:[],fillers:[],collisions:[],runs:[],minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0}:layout;
 },[design,emptyLayout]);
 const lastValid=useRef<{size:UnitDimensions;plan:NonNullable<ReturnType<typeof floorPlan>>;design:ReferenceDesign}|null>(null);
 if(size&&plan)lastValid.current={size,plan,design};
 const [mobileDrawing,setMobileDrawing]=useState(false);
 useEffect(()=>{setMobileDrawing(window.matchMedia('(pointer: coarse)').matches);},[]);
 const displayGeometry=size&&plan?{size,plan,design}:mobileDrawing?lastValid.current:null;
 const validWall=Boolean(size&&plan);
 const collision=Boolean(plan?.collisions.length);
 const doorCount=active.custom?0:Number(active.doors);
 const activeSize=unitDimensions(active);
 const activePlinthRun=editingDraft?undefined:plan?.items[activeUnit]?.size.plinthRun;
 const coveredByPlinth=activePlinthRun&&!activePlinthRun.draw;
 const shelfKeys=active.custom?(active.pieces??[]).filter(piece=>piece.type==='shelf').map(piece=>piece.id)
  :(activeSize?.shelfLevels??[]).map((_,index)=>'shelf-'+index).reverse();
 const hardwareCabinet=(!emptyLayout||editingDraft)&&active.type!=='panel'&&active.type!=='worktop';
 const carcassBase=(Number(active.elevation)||0)+(activeSize?.legHeight??0);
 function elevationField(){
  return <label>Height from ground (mm)<input type="number" inputMode="decimal" min="0" step=".05" value={active.elevation??'0'} disabled={Boolean(active.locked)} onChange={event=>{const value=event.target.value;if(value===''||(Number.isFinite(Number(value))&&Number(value)>=0))editActive(unit=>({...unit,elevation:value}));}} onBlur={event=>{if(!event.target.value.trim())editActive(unit=>({...unit,elevation:'0'}));}}/><small>Measured to the bottom of the component, including any fitted legs.{activeSize?' Top: '+shelfMm(activeSize.totalHeight)+' mm above ground.':''}</small></label>;
 }
 function moveUnit(index:number,delta:DrawingPoint,angle?:number,snap=magnetic){
  setDesign(current=>{
   const layout=floorPlan(current);
   if(!layout?.items[index])return current;
   const snapped=snap&&(angle===undefined||angle===layout.items[index].angle)?snapAssemblyTranslation(layout,index,{x:delta.x,y:0,z:delta.y},placementSnap,false,current.room,hiddenIndices,seamOffset):{x:delta.x,y:0,z:delta.y};
   return moveAssembly(current,layout,index,{x:snapped.x,y:snapped.z},angle,false);
  });
  setDirty(true);
 }
 const pieces=design.custom?(design.pieces??[]):[];
 const selectedPiece=pieces.find(piece=>piece.id===selected);
 const invalidPiece=Boolean(size&&pieces.some(piece=>!pieceFits(piece,size)));
 const hasDoors=[...units,...(draft?[draft]:[])].some(unit=>unit.custom?unit.pieces?.some(piece=>piece.type==='door'):Number(unit.doors)>0||Number(unit.drawers)>0);
 function setPieces(items:LayoutPiece[]){
  setDesign(current=>({...current,pieces:items}));
  setDirty(true);
 }
 useEffect(()=>{
  const refresh=()=>setSaved(read<Record<string,SavedDrawing>>(drawingsKey,{}));
  const synced=(event:Event)=>{if((event as CustomEvent).detail===drawingsKey)refresh();};
  refresh();
  window.addEventListener('dj-cloud-received',synced);
  return ()=>window.removeEventListener('dj-cloud-received',synced);
 },[]);
 function addMeasurement(from:CornerAnchor,to:CornerAnchor){
  const id=crypto.randomUUID();
  setDesign(current=>({...current,measurements:[...(current.measurements??[]),{id,from,to}]}));
  setDirty(true);
 }
 function deleteMeasurement(id:string){
  setDesign(current=>({...current,measurements:current.measurements?.filter(item=>item.id!==id)}));
  setDirty(true);
 }
 function editMeasuredDimension(span:MeasuredSpan,value:number){
  if(busy||emptyLayout)return 'Drawing is not available for resizing.';
  const result=applyDrivingMeasurement(design,span,value);
  if(!result.ok)return result.message;
  setDesign(result.design);setActiveUnit(span.from.unit);setRoomSelection(null);setDirty(true);
  let notice='Dimension updated. Board thicknesses retained.';
  try{assertMachiningReady(result.design);}catch{notice+=' Machining details retained. Review changed panels in Dissect before CNC export.';}
  setNotice(notice);
  return null;
 }
 function resizeUnit(index:number,axis:'width'|'height'|'depth',value:number){
  if(units[index]?.locked)return;
  const layout=floorPlan(design);
  if(!layout)return;
  const next=resizeDrawingUnit(design,layout,index,axis,value);
  if(next===design){setNotice('This size does not fit the existing shelves, panels or radius.');return;}
  setDesign(next);
  setNotice('');
  setDirty(true);
 }
 function editDimensions(index:number,dimensions:Partial<Record<UnitSizeField,number>>){
  if(units[index]?.locked)return false;
  if(!plan)return false;
  const next=updateDrawingDimensions(design,plan,index,dimensions);
  if(next===design)return false;
  setDesign(next);
  setNotice('');
  setDirty(true);
  return true;
 }
 function elevateUnit(index:number,value:number,snap=false){
  if(!Number.isFinite(value))return;
  setDesign(current=>{
   const layout=floorPlan(current),item=layout?.items[index];
   if(!layout||!item||item.unit.locked)return current;
   const elevation=snap&&magnetic?item.size.elevation+snapAssemblyTranslation(layout,index,{x:0,y:value-item.size.elevation,z:0},placementSnap,true,current.room,hiddenIndices,seamOffset).y:value;
   return elevateAssembly(current,layout,index,elevation);
  });
  setDirty(true);
 }
 function placeOnTop(index:number){
  if(units[index]?.locked)return;
  const item=plan?.items[index];if(!item||!plan)return;
  const xs=item.corners.map(p=>p[0]),zs=item.corners.map(p=>p[1]);
  const supports=plan.items.filter(other=>other.index!==index&&!other.size.solid&&Math.min(Math.max(...xs),Math.max(...other.corners.map(p=>p[0])))>Math.max(Math.min(...xs),Math.min(...other.corners.map(p=>p[0])))&&Math.min(Math.max(...zs),Math.max(...other.corners.map(p=>p[1])))>Math.max(Math.min(...zs),Math.min(...other.corners.map(p=>p[1]))));
  if(!supports.length){setNotice('Move the selected item over a cabinet first.');return;}
  elevateUnit(index,Math.max(...supports.map(other=>other.size.totalHeight)));
 }
 function flipUpsideDown(index:number){
  if(units[index]?.locked)return;
  const unit=units[index];if(!unit||(unit.type!=='panel'&&unit.type!=='worktop'))return;
  if(unit.profileOutline||unit.floorOutline){setNotice('Use Mirror outline or edit the coordinates in Advanced outline shaping.');return;}
  const shape=unit.panelShape;
  if(shape?.type==='round'){const corners={'top-left':'bottom-left','top-right':'bottom-right','bottom-left':'top-left','bottom-right':'top-right'} as const;const face=unit.type==='worktop'?Number(unit.depth):Number(unit.height);const fields={panelShape:{...shape,corner:corners[shape.corner],corners:shape.corners?.map(corner=>corners[corner])},panelHoles:unit.panelHoles?.map(hole=>({...hole,y:face-hole.y}))};setDesign(current=>index===0?{...current,...fields}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,...fields}:row)});setDirty(true);return;}
  if(shape?.type==='bend'){changeRadius(index,flippedPanelShape(shape));return;}
  const fields={upsideDown:!unit.upsideDown,panelHoles:unit.panelHoles?.map(hole=>({...hole,y:Number(unit.type==='worktop'?unit.depth:unit.height)-hole.y}))};
  setDesign(current=>index===0?{...current,...fields}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,...fields}:row)});
  setDirty(true);
 }
 function flipUnit(index:number,sideways=false){
  if(units[index]?.locked)return;
  const unit=units[index];
  if(unit?.profileOutline||unit?.floorOutline){setNotice('Use Advanced outline shaping to edit this profile.');return;}
  if(sideways&&unit&&(unit.type==='panel'||unit.type==='worktop')&&!unit.panelShape&&!unit.panelHoles?.length){
   if(!plan)return;
   const fields:Partial<ReferenceDesign>=unit.type==='panel'?{type:'worktop',depth:unit.height,height:unit.thickness}:{type:'panel',height:unit.depth,depth:unit.thickness};
   if(!unitDimensions({...unit,...fields}))return;
   setDesign(current=>{const layout=floorPlan(current);if(!layout)return current;const fixed=placeUnit(current,layout,-1,{x:0,y:0},undefined,false);return index===0?{...fixed,...fields}:{...fixed,adjacentUnits:fixed.adjacentUnits.map((row,i)=>i===index-1?{...row,...fields}:row)};});
   setDirty(true);return;
  }
  if(unit?.panelShape&&(unit.type==='panel'||unit.type==='worktop')){const fields={panelShape:flippedPanelShape(unit.panelShape),panelHoles:unit.panelShape.type==='round'?unit.panelHoles?.map(hole=>({...hole,x:Number(unit.width)-hole.x})):unit.panelHoles};setDesign(current=>index===0?{...current,...fields}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,...fields}:row)});setDirty(true);return;}
  if(!unit||unit.custom||!Number(unit.doors))return;
  if(unit.doorLayout){
   const dims=unitDimensions(unit);if(!dims)return;
   const door=initialDoorDesign(unit,dims);
   door.leaves=door.leaves.map(leaf=>({...leaf,handleSide:leaf.handleSide==='left'?'right':'left'}));
   const result=applyDoorDesign(unit,door,plan?.fillers.filter(f=>f.owner===index)??[]);
   if(!result.unit){setNotice(result.error??'Cannot flip the doors.');return;}
   const next=result.unit,fields={doorHandles:next.doorHandles,doorHardware:next.doorHardware,motion:next.motion,panelMachining:next.panelMachining};
   setDesign(current=>index===0?{...current,...fields}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,...fields}:row)});setDirty(true);return;
  }
  const flip=(door:number)=>doorHandleSide(unit,door)==='left'?'right':'left';
  const doorHandles:ReferenceDesign['doorHandles']=[flip(0),flip(1)];
  setDesign(current=>index===0?{...current,doorHandles}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,doorHandles}:row)});
  setDirty(true);
 }
 function changeRadius(index:number,shape:PanelShape|undefined){
  if(units[index]?.locked)return false;
  const unit=units[index],dimensions=unit&&unitDimensions(unit);
  if(!dimensions||!dimensions.solid&&(unit.custom||dimensions.raked||shape?.type==='bend'))return false;
  if(unit.profileOutline||unit.floorOutline){setNotice('Restore the rectangular outline in Advanced outline shaping before setting a bend or radius.');return false;}
  const updated={...unit,panelShape:shape};
  if(!unitDimensions(updated))return false;
  setDesign(current=>index===0?{...current,panelShape:shape}:{...current,adjacentUnits:current.adjacentUnits?.map((row,i)=>i===index-1?{...row,panelShape:shape}:row)});
  setDirty(true);
  return true;
 }
 function previewMotion(){setView('isometric');setShowDoors(true);}
 function toggleMovingPart(index:number,id:string){
  if(busy||!units[index])return;
  if(id.startsWith('door-')&&units[index].furnitureDoorPreview){setDesign(current=>{const apply=(u:ReferenceDesign)=>({...u,furnitureDoorPreview:{...u.furnitureDoorPreview!,open:u.furnitureDoorPreview!.open>0?0:100}});return index===0?apply(current):{...current,adjacentUnits:current.adjacentUnits?.map((u,i)=>i===index-1?apply(u):u)};});setDirty(true);setShowDoors(true);return;}
  const apply=(unit:ReferenceDesign)=>{
   const size=unitDimensions(unit);if(!size)return unit;
   const parts=movingParts(unit,size),part=parts.find(p=>p.id===id);if(!part)return unit;
   return updateMotion(unit,parts,part,part.kind==='door'?(doorMotion(unit,part).angle>0?0:doorMotion(unit,part).maxAngle):(drawerMotion(unit,part).extension>0?0:100));
  };
  setDesign(current=>index===0?apply(current):{...current,adjacentUnits:(current.adjacentUnits??[]).map((u,i)=>i===index-1?apply(u):u)});
  setShowDoors(true);setDirty(true);
 }
 const selectedRoomDoor=room.objects?.find(o=>o.id===roomSelection&&o.roomDoor);
 function openRoomDoorDissect(){if(!busy&&selectedRoomDoor?.roomDoor)setWorkspacePanel('room-door-dissect');}
 function openDissect(index:number,panelKey?:string){const shape=units[index]?.panelShape;if(units[index]?.furnitureDoorPreview||shape?.type==='bend'&&shape.arcs||units[index]?.floorOutline||units[index]?.rakedTop||units[index]?.profileOutline||units[index]?.constructionKind==='stairs'){setNotice('Use the reference cut schedule in the construction designer. Shaped machining is not validated.');return;}if(busy||!plan?.items[index])return;setActiveUnit(index);setDissectIndex(index);setDissectPanelKey(panelKey);setWorkspacePanel('dissect');}
 function changeDissectEdging(key:string,edge:PartEdge,size?:EdgeBandSize){
  setDesign(current=>{
   const layout=floorPlan(current),item=layout?.items[dissectIndex];if(!layout||!item)return current;
   const panel=machiningPanels(item.unit,item.size,layout.fillers.filter(f=>f.owner===dissectIndex)).find(p=>p.key===key);if(!panel)return current;
   const edging={...panel.part.edgingSizes};if(size)edging[edge]=size;else delete edging[edge];
   const patch={panelEdging:{...item.unit.panelEdging,[key]:edging}};
   return dissectIndex===0?{...current,...patch}:{...current,adjacentUnits:(current.adjacentUnits??[]).map((u,i)=>i===dissectIndex-1?{...u,...patch}:u)};
  });setDirty(true);
 }
 function renamePiece(unitIndex:number,panelKey:string,name:string){
  const next=renameDrawingPanel(design,unitIndex,panelKey,name);
  if(next===design)return;
  if(workspacePanel==='cutting'){
   const layout=floorPlan(next);if(!layout)return;
   setCuttingBatches(drawingCutBatches(layout));
  }
  setDesign(next);setDirty(true);
 }
 function changeDissect(map:PanelMachiningMap){setDesign(current=>dissectIndex===0?{...current,panelMachining:map}:{...current,adjacentUnits:(current.adjacentUnits??[]).map((u,i)=>i===dissectIndex-1?{...u,panelMachining:map}:u)});setDirty(true);}
 function editActive(update:(unit:ReferenceDesign)=>ReferenceDesign){
  if(editingDraft){setDraft(current=>current?update(current):current);return;}
  const apply=(unit:ReferenceDesign)=>{const next=update(unit);return unit.locked?{...next,elevation:unit.elevation,placement:unit.placement,turn:unit.turn,width:unit.width,height:unit.height,depth:unit.depth,thickness:unit.thickness,type:unit.type,sideHeights:unit.sideHeights,legHeight:unit.legHeight}:next;};
  setDesign(current=>activeUnit===0?apply(current):({...current,adjacentUnits:(current.adjacentUnits??[]).map((unit,i)=>i===activeUnit-1?apply(unit):unit)}));
  setDirty(true);
 }
 function previewFixings(focus:'all'|FixingZone){
  setShowFixings(true);
  setFixingFocus(focus);
  setView('isometric');
 }
 function changeFixings(settings:FixingSettings,focus:'all'|FixingZone){
  editActive(unit=>({...unit,fixings:{...unit.fixings,...settings}}));
  previewFixings(focus);
 }
 function panelFaceRows(face:PanelFace):PanelFaceRow[]{
  const saved=active.fixings?.panelFaceRows?.[face],legacy=active.fixings?.panelEdges?.[face];
  return saved??(legacy&&legacy.id!=='none'?[{...legacy,key:'legacy',at:(active.type==='worktop'?activeSize?.depth??0:activeSize?.height??0)/2}]:[]);
 }
 function setPanelFaceRows(face:PanelFace,rows:PanelFaceRow[]){
  editActive(unit=>({...unit,fixings:{...unit.fixings,panelFaceRows:{...unit.fixings?.panelFaceRows,[face]:rows}}}));
  previewFixings('all');
 }
 function addPanelFaceRow(face:PanelFace,preset:PanelRowPreset){
  if(!activeSize)return;
  const rows=panelFaceRows(face),placement=panelFaceRowPreset(active,activeSize,face,preset,editingDraft?undefined:plan?.items[activeUnit],plan?.items);
  // Avoid accidentally adding a second row on top of the same screw centres.
  if(rows.some(row=>row.id!=='none'&&Math.abs(row.at-placement.at)<.05&&Math.abs((row.start??placement.start!)-placement.start!)<.05&&Math.abs((row.end??placement.end!)-placement.end!)<.05))return;
  const last=rows.find(row=>row.id!=='none');
  setPanelFaceRows(face,[...rows,{key:Date.now().toString(36)+':'+rows.length,id:last?.id??'screw-60',count:last?.count??2,...placement}]);
 }
 function changePanelFixings(edge:PanelFixingEdge,patch:Partial<PanelFixingSetting>){
  editActive(unit=>({...unit,fixings:{...unit.fixings,panelEdges:{...unit.fixings?.panelEdges,[edge]:{id:'none',count:2,...unit.fixings?.panelEdges?.[edge],...patch}}}}));
  previewFixings('all');
 }
 function changeShelfFixings(key:string,side:'left'|'right',value:string){
  editActive(unit=>({
   ...unit,fixings:{...unit.fixings,shelfCounts:{
    ...unit.fixings?.shelfCounts,
    [key]:{...unit.fixings?.shelfCounts?.[key],[side]:value===''?undefined:Number(value)},
   }},
  }));
  previewFixings('shelves');
 }
 function applyFixingsToAll(){
  const settings:FixingSettings={
   carcass:fixingId(active,'carcass'),back:fixingId(active,'back'),
   legs:fixingId(active,'legs'),shelves:fixingId(active,'shelves'),
   edgeCount:active.fixings?.edgeCount??2,legCount:active.fixings?.legCount??4,
  };
  for(const field of fixingCountFields)settings[field.id]=fixingCount(active,field.id);
  const apply=(unit:ReferenceDesign)=>unit.type==='panel'||unit.type==='worktop'?unit:{...unit,fixings:{...unit.fixings,...settings}};
  setDesign(current=>({...apply(current),adjacentUnits:current.adjacentUnits?.map(apply)}));
  setDirty(true);
  setFixingsAllUnits(true);
  previewFixings('all');
 }
 function change(key:'name'|'notes'|'width'|'height'|'depth'|'thickness'|'shelves'|'doors',value:string){
  if(key==='name'||key==='notes')setDesign(current=>({...current,[key]:value}));
  else if(key==='shelves'&&Number(active.drawers)>0){
   const next={...active,shelves:value||'0'};
   const size=unitDimensions(next);
   if(!size||(Number(next.shelves)>0&&!size.shelvesAboveDrawers)){setNotice('Not enough clear space above the drawer bank for that many shelves.');return;}
   editActive(unit=>({...unit,shelves:next.shelves}));setNotice('');
  }else editActive(unit=>({...unit,[key]:value}));
  setDirty(true);
 }
 function toggleLock(index:number){
  if(busy||!units[index])return;
  setDesign(current=>{const layout=floorPlan(current);if(!layout?.items[index])return current;const anchored=placeUnit(current,layout,-1,{x:0,y:0},undefined,false);const members=assemblyMembers(layout.items.map(row=>row.unit),index),locked=!members.every(i=>layout.items[i].unit.locked),selected=new Set(members);return {...anchored,...(selected.has(0)?{locked}:{}),adjacentUnits:anchored.adjacentUnits?.map((row,i)=>selected.has(i+1)?{...row,locked}:row)};});
  setDirty(true);
 }
 function duplicateObject(index:number){
  if(busy||emptyLayout||!units[index])return;
  const copied=duplicateDrawingUnit(design,index,crypto.randomUUID());
  if(!copied){setNotice('Check the drawing dimensions before duplicating this piece.');return;}
  setDesign(copied.design);setActiveUnit(copied.index);setRoomSelection(null);setWorkspacePanel(null);setDirty(true);
  setNotice('Piece copied. Drag the selected copy into position.'+(draft?' Your unfinished piece is retained.':'')+(copied.omittedFillerMachining?' Site-generated corner filler machining stays with the original location.':''));
 }
 useEffect(()=>{
  const keydown=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.repeat||!(event.ctrlKey||event.metaKey)||event.shiftKey||event.altKey||event.key.toLowerCase()!=='d')return;
   const target=event.target;
   if(target instanceof HTMLElement&&(target.isContentEditable||target.closest('input,textarea,select,[role="dialog"],dialog,[contenteditable="true"]')))return;
   if(workspacePanel||projectPrompt||busy||roomSelection||!units[activeUnit])return;
   event.preventDefault();duplicateObject(activeUnit);
  };
  document.addEventListener('keydown',keydown);return()=>document.removeEventListener('keydown',keydown);
 });
 function removeObject(index:number){
  if(busy||!units[index])return;
  const name=units[index].componentName?.trim()||'this '+(units[index].type==='worktop'?'worktop':units[index].type==='panel'?'panel':'unit');
  if(!window.confirm('Delete '+name+' from the drawing?'))return;
  setHiddenIndices(current=>current.filter(i=>i!==index).map(i=>i>index?i-1:i));
  if(index===0)setShowUnitAxes(false);
  if(units.length===1){setDesign(current=>({...fromTemplate('cabinet'),id:current.id,name:current.name,notes:current.notes,room:current.room,workspaceEmpty:true}));setDraft(null);setActiveUnit(0);setView('isometric');setDirty(true);return;}
  setDesign(current=>{const layout=floorPlan(current);if(!layout)return current;const anchored=placeUnit(current,layout,-1,{x:0,y:0},undefined,false);const remaining=[anchored,...(anchored.adjacentUnits??[])].filter((_,i)=>i!==index);const measurements=current.measurements?.filter(row=>row.from.unit!==index&&row.to.unit!==index).map(row=>{const shift=(point:CornerAnchor)=>({...point,unit:point.unit>index?point.unit-1:point.unit});return {...row,from:shift(row.from),to:shift(row.to)};});return {...remaining[0],room:current.room,cuttingSetup:current.cuttingSetup,measurements,id:current.id,name:current.name,notes:current.notes,turn:undefined,cornerClearance:undefined,adjacentUnits:remaining.slice(1).map(unit=>({...unit,adjacentUnits:undefined}))};});
  setActiveUnit(i=>editingDraft?units.length-1:Math.max(0,Math.min(i>index?i-1:i,units.length-2)));setDirty(true);
 }
 function alignFronts(targetIndex:number){
  const source=plan?.items[activeUnit],target=plan?.items[targetIndex];
  if(!plan||!source||!target)return;
  const delta=faceShift(source,target);
  const members=assemblyMembers(units,activeUnit);
  if(!delta||members.includes(targetIndex)||members.some(i=>units[i]?.locked)){setNotice('Choose an unlocked unit and a separate unit facing the same way.');return;}
  const next=moveAssembly(design,plan,activeUnit,delta,undefined,false),result=floorPlan(next);
  if(!result||result.collisions.some(c=>!plan.collisions.includes(c))){setNotice('Alignment would overlap another unit. Check the spacing.');return;}
  const remaining=faceShift(result.items[activeUnit],result.items[targetIndex]);
  if(!remaining||Math.hypot(remaining.x,remaining.y)>.051){setNotice('Check the unit position and group before aligning.');return;}
  setDesign(next);setDirty(true);setNotice('Aligned the finished fronts with unit '+(targetIndex+1)+'.');
 }
 function buildUnit(){
  if(!draft||draft.type==='panel'||draft.type==='worktop')setDraft({...fromTemplate('cabinet'),id:crypto.randomUUID(),elevation:String(room.floor?.elevation??0)});
  setActiveUnit(units.length);
  setView('isometric');
 }
 function buildSolid(type:'panel'|'worktop'){
  const elevation=type==='worktop'?Math.max(0,...units.filter(unit=>unit.type!=='worktop'&&unit.type!=='panel').map(unit=>unitDimensions(unit)?.totalHeight??0)):0;
  if(draft?.type!==type)setDraft({...fromTemplate(type),id:crypto.randomUUID(),elevation:String(elevation),material:''});
  setActiveUnit(units.length);setView('isometric');
 }
 function placeDraft(position:DrawingPoint){
  if(!draft||!unitDimensions(draft)||busy)return;
  setWorkspacePanel(null);
  if(emptyLayout){
   setDesign({...draft,room:design.room,id:design.id,name:design.name,notes:design.notes,workspaceCategory:category,workspaceEmpty:false,placement:{...position,angle:0}});
   setDraft(null);
   setActiveUnit(0);
   setDirty(true);
   return;
  }
  setDesign(current=>{
   const layout=floorPlan(current);
   if(!layout)return current;
   const anchored=placeUnit(current,layout,-1,{x:0,y:0});
   const next={...anchored,adjacentUnits:[...(anchored.adjacentUnits??[]),{...draft,placement:{...position,angle:0}}]};
   const nextPlan=floorPlan(next);
   if(!magnetic||!nextPlan)return next;
   const index=nextPlan.items.length-1,d=snapAssemblyTranslation(nextPlan,index,{x:0,y:0,z:0},placementSnap,false,current.room,hiddenIndices,seamOffset);
   return moveAssembly(next,nextPlan,index,{x:d.x,y:d.z},undefined,false);
  });
  setDraft(null);
  setActiveUnit(units.length);
  setDirty(true);
 }
 function placeDraftBeside(){
  if(plan)placeDraft(emptyLayout?{x:0,y:0}:{x:plan.maxX+50,y:plan.minZ});
 }
 function changeLayout(custom:boolean){
  if(custom===Boolean(design.custom)){
   if(custom)setView('front');
   return;
  }
  setDesign(current=>({...current,custom}));
  setTool(custom?'shelf':null);
  setShowDoors(!custom);
  setSelected('');
  setView(custom?'front':'isometric');
  setDirty(true);
 }

 function startCabtrix(category:ProjectCategory,name:string){
  if(category==='free-build'){setFreeBuild({name});return;}
  if(category==='floor-plan'){
   if(!open({...fromTemplate('cabinet'),name,workspaceCategory:'floor-plan',room:emptyRoom()},true))return;
   setDraft(null);setRoomSelection(null);setBuildTool('room');setWorkspacePanel(null);openRoomView('top');return;
  }
  if(!open({...fromTemplate('cabinet'),name,workspaceCategory:undefined},true))return;
  // A new project begins as a genuinely empty, unrestricted workspace.
  // Choose construction tools when needed rather than staging a cabinet automatically.
  setDraft(null);setRoomSelection(null);setBuildTool('dimensions');setWorkspacePanel(null);chooseView('isometric');
 }
 function openStartShortcut(shortcut:StartShortcut,name:string){
  if(shortcut==='cnc'){openSavedProjects();setSavedNotice('Open a saved drawing, then use File to choose CNC XML, BPP or DXF export.');return;}
  if(!open({...fromTemplate('cabinet'),name,workspaceCategory:undefined},true))return;
  setBuildTool(shortcut==='units'?'dimensions':shortcut==='materials'?'finishes':'fixings');
  setWorkspacePanel('build');chooseView('isometric');
  if(shortcut==='fixings')setShowFixings(true);
 }
 function open(next:ReferenceDesign,startEmpty=false,display?:SavedDrawing['display']){
  if(next.freeBuildAsset){setFreeBuild({name:next.name,initial:next.freeBuildAsset});return true;}
  if((dirty||draft||pendingDrawerStack)&&!window.confirm('Discard the unsaved changes to this drawing?'))return false;
  setPendingDrawerStack(null);setDrawerDesigner(null);
  clearMulti();setHiddenIndices([]);
  setTreeExpanded(false);setTreeFilter('');setTreeSearchOpen(false);setContextDockOpen(true);setExpandedTreeUnit(null);
  const upgraded=startEmpty?next:upgradeLegacyHousedFlights(next);
  const repaired=upgraded!==next;
  next=upgraded;
  setHistory({past:[],present:{...next,workspaceEmpty:startEmpty||Boolean(display?.roomOnly??next.workspaceEmpty)},future:[]});
  setRoomSelection(null);
  setDraft(startEmpty?next:null);
  setActiveUnit(0);
  setTool(next.custom?'shelf':null);
  setShowDoors(display?.showDoors??!next.custom);
  setTransparentWalls(display?.transparentWalls??false);
  setShowUnitAxes(display?.showUnitAxes??true);
  setShowFixings(false);
  setFixingFocus('all');
  setFixingsAllUnits(true);
  setProjectPrompt(null);
  setInsertId('');setRoomImportId('');setIncludePlanUnits(true);setInsertX('');setInsertZ('');
  setSavedSearch('');
  setWorkspacePanel(null);
  setSelected('');
  chooseView(next.custom?'front':'isometric');
  setNotice(repaired?'Saved stair housings corrected. Save the drawing to keep the update.':'');
  setDirty(repaired);
  if(next.workspaceCategory==='floor-plan'&&!startEmpty){setDraft(null);setBuildTool('room');setWorkspacePanel(null);openRoomView('top');}
  return true;
 }
 async function saveFreeBuild(asset:FreeBuildAsset){
  const error=validateFreeBuild(asset);if(error)throw new Error(error);
  if(!account)throw new Error('Sign in to save hardware to your account.');
  const reference:ReferenceDesign={...fromTemplate('cabinet'),id:asset.id,name:asset.name.trim(),freeBuildAsset:asset,workspaceEmpty:true};
  const record:SavedDrawing={id:asset.id,name:reference.name,panels:[],hardware:[],reference,updatedAt:new Date().toISOString()};
  await account.saveTool(drawingsKey,{...read<Record<string,SavedDrawing>>(drawingsKey,{}),[record.id]:record});
  setSaved(current=>({...current,[record.id]:record}));
 }
 function placeFreeBuild(p:FreeBuildPlacement,target:'unit'|'room',replace?:string){
  if(target==='unit'){
   if(!units[activeUnit]||emptyLayout)return;
   const apply=(u:ReferenceDesign)=>({...u,customHardware:[...(u.customHardware??[]).filter(h=>h.id!==replace),p]});
   setDesign(current=>activeUnit===0?apply(current):({...current,adjacentUnits:current.adjacentUnits?.map((u,i)=>i===activeUnit-1?apply(u):u)}));
  }else{
   if(!hasRoom)return;
   const local=placedFreeAsset({...p,position:[0,0,0],rotation:[p.rotation[0],0,p.rotation[2]]});
   const box=new Box3().setFromObject(local),width=Math.max(.05,box.max.x-box.min.x),height=Math.max(.05,box.max.y-box.min.y),depth=Math.max(.05,box.max.z-box.min.z);disposeFreeAsset(local);
   editRoom(r=>({...r,visible:true,objects:[...(r.objects??[]).filter(o=>o.id!==replace),{id:p.id,kind:'polyhaven',label:p.asset.name,width,height,depth,x:p.position[0],elevation:p.position[1],z:p.position[2],angle:-p.rotation[1],freeBuild:p}]}));
  }
  setDirty(true);chooseView('isometric');setNotice(p.asset.name+' installed. Save the drawing to retain it.');
 }
 function removeFreeBuild(target:'unit'|'room',id:string){
  if(target==='unit'){const apply=(u:ReferenceDesign)=>({...u,customHardware:u.customHardware?.filter(p=>p.id!==id)});setDesign(current=>activeUnit===0?apply(current):({...current,adjacentUnits:current.adjacentUnits?.map((u,i)=>i===activeUnit-1?apply(u):u)}));}
  else editRoom(r=>({...r,objects:r.objects?.filter(o=>o.id!==id)}));
  setDirty(true);
 }
 async function save(){
  if(busy)return;
  if(!design.name.trim()){setNotice('Enter a project name before saving.');return;}
  if(!account||!size||!validWall||invalidPiece||(emptyLayout&&!hasRoom)){setNotice('Add a room or place a valid unit and sign in before saving.');return;}
  if((draft||pendingDrawerStack)&&!window.confirm('Save the room and placed units only? Unplaced drafts will not be saved.'))return;
  const next={...design,id:design.id||crypto.randomUUID(),name:design.name.trim()};
  const record:SavedDrawing={id:next.id,name:next.name,panels:[],hardware:[],reference:next,updatedAt:new Date().toISOString(),display:{showDoors,transparentWalls,showUnitAxes,roomOnly:emptyLayout}};
  setBusy(true);
  try{
   await account.saveTool(drawingsKey,{...read<Record<string,SavedDrawing>>(drawingsKey,{}),[next.id]:record});
   setDesign(next);
   setDirty(false);
   setSaved(current=>({...current,[next.id]:record}));
   setSavedSearch('');
   setWorkspacePanel(null);
   setNotice('Full drawing saved to cloud. Find it under Saved drawings.');
  }catch(error){setNotice('Could not save this drawing: '+(error instanceof Error?error.message:'Cloud save failed. Please try again.'));}
  finally{setBusy(false);}
 }
 async function deleteSavedDrawing(item:SavedDrawing){
  if(busy||!account)return;
  if(!window.confirm('Delete the saved drawing “'+item.name+'”?'))return;
  const remaining=read<Record<string,SavedDrawing>>(drawingsKey,{});
  if(!remaining[item.id]){
   setSaved(remaining);
   setSavedNotice('This drawing has already been removed.');
   return;
  }
  delete remaining[item.id];
  setBusy(true);
  setSavedNotice('');
  try{
   await account.saveTool(drawingsKey,remaining);
   setSaved(remaining);
   if(design.id===item.id){
    const detach=(drawing:ReferenceDesign)=>drawing.id===item.id?{...drawing,id:''}:drawing;
    setHistory(current=>({past:current.past.map(detach),present:detach(current.present),future:current.future.map(detach)}));
    setDirty(true);
   }
   setSavedNotice('Deleted “'+item.name+'”.');
  }catch(error){
   setSavedNotice('Could not delete the drawing. '+(error instanceof Error?error.message:'Please try again.'));
  }finally{setBusy(false);}
 }
 async function printLinkedStickers(stickers:WorkshopSticker[],layout:LabelLayout=workshopLabelLayout){
  if(!account||!plan)throw new Error('Sign in before printing model QR stickers.');
  const snapshots=stickerSnapshots(plan,design.name.trim()||'CABTRIX',stickers);
  const preview=window.open('','_blank');if(!preview)throw new Error('Allow pop-ups to preview labels.');
  preview.document.title='Preparing QR stickers';preview.document.body.textContent='Preparing read-only assembly links…';
  setBusy(true);
  try{
   const rows=await account.createStickerShares(design.id||'unsaved',snapshots);
   const ids=new Map(rows.map(r=>[r.assembly_ref,r.id]));
   const linked=stickers.map(label=>{const ref=label.assemblyRef!,id=ids.get(ref.replace(/\d+$/,''));if(!id)throw new Error('Missing assembly link for '+ref);return {...label,qrUrl:stickerUrl(window.location.origin,id,ref)};});
   printDrawingStickers(linked,layout,preview);
  }catch(e){if(!preview.closed)preview.close();throw e;}finally{setBusy(false);}
 }
 async function printStickers(){
  if(specialConstruction){setNotice('Production stickers are unavailable for shaped construction; use the reference cut schedule.');return;}
  if(busy||emptyLayout||!plan||!validWall||invalidPiece)return;
  try{
   if(draft&&!window.confirm('Print stickers for placed units only? The unplaced draft will not be included.'))return;
   for(const {unit,size,index} of plan.items)if(unit.custom&&(unit.pieces??[]).some(p=>!pieceFits(p,size)))throw new Error('Check custom pieces in unit '+(index+1));
   const stickers:WorkshopSticker[]=assemblyPieces(plan).map(piece=>{
    const {item,panel,assemblyRef}=piece,{unit,index}=item,part=panel.part;
    return {name:drawingPanelName(piece),length:part.length,width:part.width,project:design.name.trim()||'CABTRIX',
      reference:'U'+(index+1)+'-P'+(panel.rowIndex+1)+'-'+(panel.copy+1),assemblyRef,
      ...stickerStock(part.thickness+' mm '+(unit.material?.trim()||'board'),drawingPanelFinish(unit,part.name)),
      edging:stickerEdging(partEdges.filter(side=>Boolean(part.edgingSizes?.[side])),part.edgingSizes)};
   });
   await printLinkedStickers(stickers);
   setNotice('Sticker print preview opened.');
  }catch(e){setNotice(e instanceof Error?e.message:'Could not print stickers.');}
 }
 function openCuttingList(){
  if(specialConstruction){setNotice('Use Download reference cut schedule in the construction designer. Automatic CNC cutting is unavailable for shaped construction.');return;}
  if(busy)return;
  if(emptyLayout||!plan){setNotice('Place valid components before opening Cutting List.');return;}
  if(draft&&!window.confirm('Open Cutting List for placed objects only? The unplaced draft will not be included.'))return;
  try{
   const batches=drawingCutBatches(plan);if(!batches.length)throw new Error('No physical panels to cut.');
   setCuttingBatches(batches);setCuttingDraft(design.cuttingSetup??{});setWorkspacePanel('cutting');
  }catch(e){setNotice(e instanceof Error?e.message:'Could not prepare the cutting list.');}
 }
 function closeCuttingList(){
  if(JSON.stringify(design.cuttingSetup??{})!==JSON.stringify(cuttingDraft)){
   setDesign(current=>({...current,cuttingSetup:cuttingDraft}));setDirty(true);
  }
  setWorkspacePanel(null);
 }
 function download(){
  if(specialConstruction){setNotice('Use the measured construction reference cut schedule. Standard cabinet PDF machining details are not validated for sloping panels.');return;}
  const roomDoors=(room.objects??[]).filter(o=>o.roomDoor),selectedDoor=roomDoors.find(o=>o.id===roomSelection);
  if(!busy&&(selectedDoor||emptyLayout&&roomDoors.length)){void downloadRoomDoorPdf(selectedDoor?[selectedDoor]:roomDoors,design.name.trim()||'Room doors').catch(e=>setNotice(e instanceof Error?e.message:'Could not create door PDF.'));return;}
  if(emptyLayout||!size||!validWall||invalidPiece||busy)return;
  if(draft){setNotice('Place or discard the unplaced component before creating a report.');return;}
  if(roomPlan)setView('isometric');setWorkspacePanel('report');
 }
 function assignReportSection(indices:number[],name:string){
  setDesign(current=>assignSection(current,indices,name));setDirty(true);
 }
 function openGroup(index:number){
  if(busy||emptyLayout||draft||!units[index])return;
  setGroupSelection(multiMode&&multiIndices.length?multiIndices.filter(i=>units[i]):[index]);setGroupName(units[index].assemblyGroup?.name??'');setContextDockOpen(false);setMultiMode(false);setMultiIndices([]);
  setBuildTool('group');setWorkspacePanel('build');
 }
 function saveAssemblyGroup(){
  const indices=groupSelection.filter(i=>units[i]);const name=groupName.trim();if(indices.length<2||!name)return;
  const old=units[indices[0]].assemblyGroup,existing=old&&indices.every(i=>units[i].assemblyGroup?.id===old.id)&&assemblyMembers(units,indices[0]).length===indices.length?old.id:undefined;
  const id=existing??crypto.randomUUID(),members=indices;
  setDesign(current=>assignAssembly(current,members,{id,name}));setActiveUnit(indices[0]);setDirty(true);setWorkspacePanel(null);setNotice('Grouped '+members.length+' objects as '+name+'.');
 }
 function ungroupSelected(){
  const members=Array.from(new Set(groupSelection.flatMap(i=>assemblyMembers(units,i))));if(!members.length)return;
  setDesign(current=>assignAssembly(current,members));setDirty(true);setGroupName('');setWorkspacePanel(null);setNotice('Selected assembly ungrouped.');
 }
 function openDoorDesigner(index:number){
  if(draft){setNotice('Place the new cabinet before designing doors.');return;}
  const item=plan?.items[index];
  if(!item||item.size.solid||item.unit.custom||item.unit.locked){setNotice('Select an unlocked standard cabinet or wardrobe to design doors.');return;}
  setActiveUnit(index);setWorkspacePanel('door-designer');
 }
 function installDoorDesign(unit:ReferenceDesign,holes:number){
  editActive(current=>({...current,doors:unit.doors,furnitureDoorPreview:undefined,doorLayout:unit.doorLayout,doorHardware:unit.doorHardware,doorHandles:unit.doorHandles,motion:unit.motion,hardwareModels:unit.hardwareModels,panelMachining:unit.panelMachining}));setShowDoors(true);setRoomPlan(false);chooseView('isometric');
  setBuildTool('doors');setWorkspacePanel('build');setNotice((unit.doorLayout?.frame?'Door and frame installed':'Door design installed')+' — '+holes+' drilling operation(s). Use Open / Close to test in 3D.');
 }
 function openDrawerDesigner(index:number){
  if(draft){setNotice('Place the new cabinet before designing its drawer stack.');return;}
  const item=plan?.items[index];const selected=item&&!item.size.solid&&!item.unit.custom?item:plan?.items.find(i=>!i.size.solid&&!i.unit.custom);
  if(!selected){setNotice('Place a cabinet or wardrobe before adding drawers.');return;}
  setActiveUnit(selected.index);setDrawerDesigner({index:selected.index,sourceIndex:Number(selected.unit.drawers)>0?selected.index:undefined});
  setWorkspacePanel('drawer-designer');
 }
 function placeDrawerStack(stage:StagedDrawerStack,index:number,offset=stage.design.offset){
  const prepared=prepareDrawerStage(stage);
  const result=applyDrawerStack(design,prepared,index,offset);
  if(!result.design||!result.placement){const message=result.error??'The stack cannot be placed here.';setNotice(message);return message;}
  setDesign(result.design);setDirty(true);setActiveUnit(index);setPendingDrawerStack(null);setDrawerDesigner(null);setRoomSelection(null);setShowDoors(true);
  setBuildTool('drawers');setWorkspacePanel('build');chooseView('isometric');setNotice((prepared.design.independent?'Independent fitting':'Drawer stack')+' installed in unit '+(index+1)+' at '+shelfMm(result.placement.offset)+' mm above '+(stage.design.mode==='internal'||stage.design.externalFlush?'the inside bottom.':'the carcass base.'));
 }
 function stageDrawerStack(stage:StagedDrawerStack,index:number){
  setPendingDrawerStack(prepareDrawerStage(stage));setActiveUnit(index);setWorkspacePanel(null);setDrawerDesigner(null);setRoomSelection(null);setRoomPlan(false);chooseView('front');
  setNotice('Drag the drawer stack onto the cabinet at the desired height, or place it in the selected unit.');
 }
 function deleteDrawerStack(){
  if(Object.entries(active.panelMachining??{}).some(([k,r])=>/^(drawer-front|left-drawer-hinge-filler|right-drawer-hinge-filler):/.test(k)&&r.operations.length)){setNotice('Remove the saved drawer machining in Dissect before deleting this bank.');return;}
  if(window.confirm('Remove this complete drawer stack?')){editActive(removeDrawerStack);setNotice('Drawer stack removed.');}
 }
 function openDrawingTool(tool:BuildTool){
  if(busy||!toolAllowed(undefined,tool))return;
  if(multiMode&&!['finishes','handles','objects','group'].includes(tool))clearMulti();
  if(specialConstruction&&['production','holes'].includes(tool)){setNotice('Use the construction reference cut schedule for shaped parts.');return;}
  if(tool==='doors'){openDoorDesigner(activeUnit);return;}
  if(tool==='room'){setBuildTool(tool);if(!roomPlan){setWorkspacePanel(null);openRoomView('top');}else setWorkspacePanel(workspacePanel==='build'&&buildTool==='room'?null:'build');return;}
  if(tool==='room-door'){setRoomPlan(false);chooseView('isometric');setBuildTool(tool);setWorkspacePanel('build');return;}
  if(tool==='drawers'){openDrawerDesigner(activeUnit);return;}
  if(tool==='fixings'&&showFixings){
   setShowFixings(false);
   if(workspacePanel==='build'&&buildTool==='fixings')setWorkspacePanel(null);
   return;
  }
  if(tool==='fixings'&&workspacePanel==='build'&&buildTool==='fixings'){previewFixings('all');return;}
  if(workspacePanel==='build'&&buildTool===tool){setWorkspacePanel(null);return;}
  if(tool==='group'){openGroup(activeUnit);return;}
  if((tool==='panel'||tool==='worktop')&&active.type!==tool)buildSolid(tool);
  if(tool==='dimensions'&&emptyLayout&&!draft)buildUnit();
  if(tool==='dimensions'&&(active.type==='panel'||active.type==='worktop')){const cabinet=units.findIndex(unit=>unit.type!=='panel'&&unit.type!=='worktop');if(cabinet>=0)setActiveUnit(cabinet);else buildUnit();}
  if(tool==='finishes'||tool==='handles')setView('isometric');
  if(tool==='fixings')previewFixings('all');
  setBuildTool(tool);setWorkspacePanel('build');
 }
 const stairFits=(plan?.items??[]).flatMap(item=>{
  const fit=straightStringerFit(item.unit),id=item.unit.assemblyGroup?.id;if(!fit||!id)return [];
  const stair=units.find(u=>u.assemblyGroup?.id===id&&u.constructionSpec?.kind==='stairs')?.constructionSpec;
  if(stair?.kind!=='stairs'||stair.values.sections?.length)return [];
  return [{...fit,id,label:(item.unit.assemblyGroup?.name??'Stair flight')+' · '+Math.round(fit.width)+' mm',depth:Math.max(1,stair.values.width-2*Number(item.unit.thickness)),item}];
 });
 function addConstruction(spec:ConstructionSpec,replace:boolean){
  if(busy)return;
  try{
   const sourceStairId=spec.kind==='under-stairs'?spec.values.sourceStairId:undefined;
   const matched=sourceStairId?stairFits.find(f=>f.id===sourceStairId):undefined;
   if(spec.kind==='under-stairs'&&spec.values.sourceStairId&&!matched)throw Error('The linked stair flight is missing. Choose another staircase or manual dimensions.');
   if(spec.kind==='under-stairs'&&matched)spec={kind:'under-stairs',values:{...spec.values,high:matched.high,low:matched.low,width:matched.width,highSide:matched.highSide,depth:Math.min(spec.values.depth,matched.depth)}};
   const result=constructionComponents(spec,()=>crypto.randomUUID());
   const current=emptyLayout?[]:(plan?.items??[]).map(i=>({...i.unit,placement:{x:i.origin[0],y:i.origin[1],angle:i.angle}}));
   const group=units[activeUnit]?.assemblyGroup?.id;
   const source=replace&&group?current.filter(u=>u.assemblyGroup?.id===group):[];
   if(replace&&!source.length){setNotice('Select the assembly to replace.');return;}
   if(replace&&!window.confirm('Replace this complete generated assembly? Other objects and saved projects are unchanged.'))return;
   if(draft||pendingDrawerStack){setNotice('Place or discard the unfinished draft first.');return;}
   const prior=source[0],oldAngle=matched?.item.angle??prior?.placement?.angle??0;
   const rotation=oldAngle*Math.PI/2,c=Math.cos(rotation),si=Math.sin(rotation);
   const priorSpec=source.find(u=>u.constructionSpec)?.constructionSpec;
   const legacyFlight=priorSpec?.kind==='stairs'&&source.some(u=>u.componentName?.startsWith('Left stringer')&&!u.stairHousing)&&!priorSpec.values.sections?.length;
   const anchorSpec=legacyFlight&&priorSpec?.kind==='stairs'?{kind:'stairs' as const,values:{...priorSpec.values,stringers:false}}:priorSpec;
   const anchor=anchorSpec?constructionComponents(anchorSpec,()=>'' ).units[0].placement:undefined;
   const dx=matched?matched.item.origin[0]+matched.offsetX*c-(spec.kind==='under-stairs'?spec.values.thickness:0)*si:prior?.placement?prior.placement.x-(anchor?(anchor.x*c-anchor.y*si):0):(current.length?(plan?.maxX??0)+100:0),dz=matched?matched.item.origin[1]+matched.offsetX*si+(spec.kind==='under-stairs'?spec.values.thickness:0)*c:prior?.placement?prior.placement.y-(anchor?(anchor.x*si+anchor.y*c):0):(current.length?(plan?.minZ??0):0);
   const baseHeight=matched?matched.item.size.elevation:source.length?Math.min(...source.map(u=>Number(u.elevation??0))):room.floor?.elevation??0;
   const generated=result.units.map(u=>{const p=u.placement!;return {...u,...(replace&&prior?.assemblyGroup?{assemblyGroup:prior.assemblyGroup}:{}),elevation:String(roundRoomMm(Number(u.elevation??0)+baseHeight)),placement:{x:dx+p.x*c-p.y*si,y:dz+p.x*si+p.y*c,angle:(p.angle+oldAngle)%4}};});
   const kept=replace?current.filter(u=>u.assemblyGroup?.id!==group):current;
   const all=[...kept,...generated];const first=all[0];
   const clean=({adjacentUnits,room,measurements,cuttingSetup,workspaceCategory,workspaceEmpty,...u}:ReferenceDesign)=>u;
   const next:ReferenceDesign={...clean(first),id:design.id,name:design.name,notes:design.notes,room:design.room,workspaceCategory:category,workspaceEmpty:false,cuttingSetup:design.cuttingSetup,measurements:replace?(design.measurements??[]).flatMap(m=>{const a=current[m.from.unit],b=current[m.to.unit],ai=a?kept.indexOf(a):-1,bi=b?kept.indexOf(b):-1;return ai<0||bi<0?[]:[{...m,from:{...m.from,unit:ai},to:{...m.to,unit:bi}}];}):design.measurements,adjacentUnits:all.slice(1).map(clean)};
   if(!floorPlan(next))throw Error('Generated construction has invalid geometry.');
   setDesign(next);setDraft(null);setActiveUnit(kept.length);setRoomSelection(null);setShowDoors(true);setShowFixings(false);setHiddenIndices([]);setDirty(true);chooseView('isometric');setNotice(result.message);setWorkspacePanel(null);
  }catch(e){setNotice(e instanceof Error?e.message:'Could not create construction.');}
 }
 function placeSavedRoom(){
  const item=saved[roomImportId],source=item?.reference;
  if(!source?.room||!roomHasGeometry(source.room)||item.id===design.id){setNotice('Choose a saved floor plan first.');return;}
  if(pendingDrawerStack){setNotice('Finish placing the drawer assembly first.');return;}
  const include=includePlanUnits&&!item.display?.roomOnly&&!source.workspaceEmpty;
  if(include&&draft){setNotice('Place or cancel the unfinished component before importing saved furniture, or untick Include placed furniture.');return;}
  if(hasRoom&&!window.confirm('Replace the room in this drawing with a copy of the saved floor plan? Your existing joinery units will stay in place.'))return;
  const result=importSavedRoom(design,source,include,()=>crypto.randomUUID());
  if('error' in result){setNotice(result.error);return;}
  setDesign(result.design);setRoomSelection(null);setDirty(true);setWorkspacePanel(null);openRoomView('top');
  setNotice('Complete floor plan imported. Existing joinery stays in place. '+result.warnings.join(' '));
 }
 function savedRoomImport(){
  const rooms=Object.values(saved).filter(item=>item.id!==design.id&&roomHasGeometry(item.reference?.room)).sort((a,b)=>a.name.localeCompare(b.name));
  const source=saved[roomImportId];
  return <section className="dj-quick-fields" aria-label="Import floor plan">
   <h3>{tr('Import floor plan')}</h3>
   <label>{tr('Saved floor plan')}<select value={roomImportId} onChange={event=>setRoomImportId(event.target.value)}><option value="">{tr('Choose a saved floor plan')}</option>{rooms.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
   {source?.reference&&!source.display?.roomOnly&&!source.reference.workspaceEmpty&&<label className="dj-reference-check"><input type="checkbox" checked={includePlanUnits} onChange={event=>setIncludePlanUnits(event.target.checked)}/>{tr('Include placed furniture')}</label>}
   <button type="button" className="dj-reference-primary" disabled={busy||!rooms.some(item=>item.id===roomImportId)} onClick={placeSavedRoom}>{tr('Import full floor plan')}</button>
   <small>{tr(rooms.length?'Copies all floors, walls, openings and room objects. Your existing joinery stays in place.':'Save a floor plan project first to add it to this drawing.')}</small>
  </section>;
 }
 function placeSavedFurniture(){
  const item=saved[insertId];
  if(!item?.reference||!furnitureEligible(item.reference,Boolean(item.display?.roomOnly))){setNotice('Choose a saved cabinet or furniture drawing.');return;}
  if(draft||pendingDrawerStack){setNotice('Place or cancel the unfinished component before inserting furniture.');return;}
  const result=insertFurniture(design,item.reference,emptyLayout,()=>crypto.randomUUID(),insertX.trim()?Number(insertX):undefined,insertZ.trim()?Number(insertZ):undefined);
  if(!result.design){setNotice(result.error??'Could not insert furniture.');return;}
  setDesign(result.design);setActiveUnit(result.index??0);setRoomSelection(null);setDirty(true);setWorkspacePanel(null);openRoomView('top');
  setNotice('Furniture inserted as a movable assembly. '+(result.warnings??[]).join(' '));
 }
 function openSavedProjects(){
  setSavedSearch('');
  setSavedNotice('');
  setShareProject(null);setManageStickerLinks(false);
  setWorkspacePanel('saved');
 }
 function contextTool(index:number,id:string){
  if(specialConstruction&&['project:pdf','project:dxf','project:xml','project:bpp','project:cutting','project:stickers','dissect','build:production','build:holes'].includes(id)){setNotice('Use the construction reference cut schedule for shaped parts.');return;}
  if(busy||!units[index]||draft||!contextAllowed(undefined,id))return;
  setActiveUnit(index);setRoomSelection(null);
  if(id.startsWith('build:')){
   const tool=id.slice(6) as BuildTool;
   if(!buildTools.some(([key])=>key===tool))return;
   const unit=units[index];
   if(tool==='doors'){openDoorDesigner(index);return;}
   if(tool==='drawers'){openDrawerDesigner(index);return;}
   if(tool==='group'){openGroup(index);return;}
   if(tool==='panel'||tool==='worktop'){if(unit.type!==tool)buildSolid(tool);}
   else if(tool==='dimensions'&&(unit.type==='panel'||unit.type==='worktop'))buildUnit();
   if(tool==='finishes'||tool==='handles')setView('isometric');
   setBuildTool(tool);setWorkspacePanel('build');return;
  }
  switch(id){
   case 'project:save':void save();break;
   case 'project:saved':openSavedProjects();break;
   case 'project:undo':undo();break;
   case 'project:redo':redo();break;
   case 'project:pdf':void download();break;
   case 'project:dxf':try{downloadDxf(design);}catch(e){setNotice(e instanceof Error?e.message:'Could not download DXF.');}break;
   case 'project:xml':setWorkspacePanel('cnc-xml');break;
   case 'project:bpp':setWorkspacePanel('bpp');break;
   case 'project:cutting':openCuttingList();break;
   case 'project:stickers':printStickers();break;
   case 'project:top':chooseView('top');break;
   case 'project:front':chooseView('front');break;
   case 'project:side':chooseView('side');break;
   case 'project:bottom':chooseView('bottom');break;
  }
 }
 function drawingTools(entries:readonly (readonly [BuildTool,QuickIcon,string])[]){
  return entries.filter(([tool])=>toolAllowed(undefined,tool)).map(([tool,icon,label])=><QuickDrawTool key={tool} icon={icon} label={tool==='insert'?'Saved drawings':label}
   disabled={busy} aria-expanded={tool==='objects'?treeExpanded||workspacePanel==='build'&&buildTool===tool:workspacePanel==='build'&&buildTool===tool}
   aria-pressed={tool==='fixings'?showFixings:undefined} aria-controls={tool==='objects'?undefined:'quick-draw-build'} onClick={()=>{
    if(tool==='objects'&&window.matchMedia('(min-width:1050px) and (pointer:fine)').matches){toggleSidebarObjects();return;}
    setToolFocus('');
    if(tool==='fixings')setFixingCategory('');
    openDrawingTool(tool);
   }}/>);
 }
 const [interiorRequest,setInteriorRequest]=useState(0);
 const [reviewHighlight,setReviewHighlight]=useState(false);
 function locateDesignIssue(issue:DesignIssue){setWorkspacePanel(null);if(issue.roomId){setRoomSelection(issue.roomId);openRoomView('top');}else if(issue.unit!==undefined){selectWorkspaceUnit(issue.unit);chooseView('isometric');}setReviewHighlight(true);setNotice(issue.title+' — '+issue.description);}
 const projectControls=<div className="dj-quick-dock dj-quick-file-dock dj-ribbon-group" data-ribbon-group="Project" role="group" aria-label="Workspace controls"><span className="dj-ribbon-title">{tr("Project")}</span><div className="dj-ribbon-buttons">
     <button type="button" className="dj-quick-icon" disabled={busy||(emptyLayout&&!hasRoom)||!!draft&&!hasRoom||!history.past.length} onClick={undo} aria-label="Undo">↶<span>{tr("Undo")}</span></button>
     <button type="button" className="dj-quick-icon" disabled={busy||!!draft&&!hasRoom||!history.future.length} onClick={redo} aria-label="Redo">↷<span>{tr("Redo")}</span></button>
     <QuickDrawTool icon="save" label="Save" disabled={busy||(emptyLayout&&!hasRoom)||!size||!validWall||invalidPiece||!account} onClick={save}/>
     <QuickDrawTool icon="files" label="Saved" onClick={openSavedProjects} aria-haspopup="dialog"/>
     <QuickDrawTool icon="file" label="File" aria-expanded={workspacePanel==='file'} onClick={()=>setWorkspacePanel(current=>current==='file'?null:'file')}/>
     <QuickDrawTool icon="full" label={expanded?'Exit':'Full screen'} aria-pressed={expanded} onClick={toggleFullscreen}/>
    </div></div>;
 const installedFreeBuild:Installed[]=[
  ...(units[activeUnit]?.customHardware??[]).map(placement=>({placement,target:'unit' as const,label:'Unit '+(activeUnit+1)})),
  ...(room.objects??[]).filter(o=>o.freeBuild).map(o=>({placement:{...o.freeBuild!,position:[o.x,o.elevation,o.z] as Vec3,rotation:[o.freeBuild!.rotation[0],-o.angle,o.freeBuild!.rotation[2]] as Vec3},target:'room' as const,label:'Room'}))
 ];
 const precisionControls=<div className="dj-quick-dock dj-ribbon-group" data-ribbon-group="Precision" role="group" aria-label="Precision"><span className="dj-ribbon-title">{tr("Precision")}</span><div className="dj-ribbon-buttons"><div className="dj-ribbon-buttons dj-precision-3d-host" ref={setToolbarHost}/><label style={{display:'flex',flexDirection:'column',alignSelf:'center',gap:2,fontSize:10,color:'#c4cbd0'}}>Snap<select aria-label="Placement snap mode" title="Edge: align nearby edges. Centre: centre on contacting face. Free on face: slide along a contacting face. Off: no snapping." style={{background:'#1c2024',color:'#e4e9ec',border:'1px solid #44494f',borderRadius:4,fontSize:11,maxWidth:105}} value={magnetic?placementSnap:'off'} onChange={event=>{const mode=event.target.value as PlacementSnapMode;if(mode==='off')setMagnetic(false);else{setPlacementSnap(mode);setMagnetic(true);}}}><option value="edge">Edge</option><option value="centre">Centre</option><option value="face">Free on face</option><option value="seam">Cover seam</option><option value="off">Off</option></select></label>{magnetic&&placementSnap==='seam'&&<label style={{fontSize:10}}>Seam offset (mm)<input type="number" step=".05" style={{width:68}} value={seamOffset} onChange={event=>setSeamOffset(Number(event.target.value)||0)} title="0 = centred overlap; negative or positive shifts the strip across the seam"/></label>}<QuickDrawTool id="quick-draw-calculator-button" icon="calculator" label="Calculator" aria-expanded={calculatorOpen} aria-controls="quick-draw-calculator" onClick={()=>setCalculatorOpen(value=>!value)}/></div></div>;
 const selectionItem=plan?.items[activeUnit],selectionName=selectionItem?(selectionItem.unit.componentName?.trim()||((selectionItem.unit.type==='panel'?'Panel':selectionItem.unit.type==='worktop'?'Worktop':'Unit')+' '+(activeUnit+1))):'';
 const selectedStringer=selectionItem?stringerDimensions(selectionItem.unit):null;
 const selectedRoomPart=roomSelection==='floor'?room.floor:room.walls.find(w=>w.id===roomSelection)??room.objects?.find(o=>o.id===roomSelection);
 const treeMatch=(label:string)=>!treeFilter.trim()||label.toLowerCase().includes(treeFilter.trim().toLowerCase());
 const panelGroups=useMemo(()=>{
  if(!selectionItem||selectionItem.unit.rakedTop||selectionItem.unit.profileOutline||selectionItem.unit.constructionKind==='stairs')return [];
  try{const grouped=new Map<string,ReturnType<typeof machiningPanels>>();for(const panel of machiningPanels(selectionItem.unit,selectionItem.size,plan?.fillers.filter(f=>f.owner===activeUnit)??[])){const name=panel.part.name;const list=grouped.get(name)??[];list.push(panel);grouped.set(name,list);}return Array.from(grouped.entries());}catch{return [];}
 },[selectionItem,plan,activeUnit]);
 function selectTreeUnit(i:number){
  setActiveUnit(i);setRoomSelection(null);setContextDockOpen(true);
  setBuildTool(units[i]?.type==='panel'?'panel':units[i]?.type==='worktop'?'worktop':'dimensions');setWorkspacePanel('build');
 }
 const categoryGroups=furnitureSections.find(g=>g.name===section)?.groups??[];
 const hardwareOptions:Record<string,{title:string;kind:string;zone:FixingZone;initial:string}>={assembly:{title:'Assembly screws',kind:'screw',zone:'carcass',initial:'screw-60'},minifix:{title:'Minifixes',kind:'cam',zone:'carcass',initial:'minifix-15'},rafix:{title:'Rafixes',kind:'rafix',zone:'carcass',initial:'rafix-19'},bracket:{title:'Shelf brackets',kind:'bracket',zone:'shelves',initial:'shelf-bracket'}};
 function openConnector(key:string){const option=hardwareOptions[key];setFixingCategory(key);const current=fixingCatalog.find(f=>f.id===fixingId(active,option.zone));setFixingChoice(current?.kind===option.kind?current.id:option.initial);setBuildTool('fixings');setWorkspacePanel('build');previewFixings(option.zone);}
 const namedTools:Record<string,{title:string;icon:QuickIcon;keywords?:string}>={
  'add-panel':{title:'Panel',icon:'panel'},'add-unit':{title:'Unit',icon:'unit'},'add-worktop':{title:'Worktop',icon:'worktop'},'material-body':{title:'Carcass / internal',icon:'finish',keywords:'materials colour texture'},'material-front':{title:'Doors, drawer fronts & plinth',icon:'finish',keywords:'external material colour texture'},'material-handle':{title:'Handle colour',icon:'finish'},'edit-selected':{title:'Edit selected panel / unit',icon:'dimensions'},'accessory-handles':{title:'Handles & pulls',icon:'door'},'preset-plain':{title:'Standard drawer',icon:'drawer'},'preset-glass':{title:'Glass-front drawer',icon:'drawer'},'preset-trouser':{title:'Pull-out trouser rack',icon:'drawer'},'preset-shoes':{title:'Pull-out shoe rack',icon:'drawer'},'preset-basket':{title:'Pull-out laundry basket',icon:'drawer'},'preset-clothes':{title:'Clothes drawer',icon:'drawer'},'preset-tray':{title:'Divided accessory tray',icon:'drawer'},'fixing-hinges':{title:'Hinges & door hardware',icon:'fixings'},'fixing-runners':{title:'Drawer systems & runners',icon:'drawer'},'fixing-led':{title:'LED lighting & channels',icon:'panel'},'fixing-legs':{title:'Legs & supports',icon:'legs'},
  'section-view':{title:'Section view',icon:'view',keywords:'cutaway cross section'},bend:{title:'Bend panel',icon:'bend',keywords:'radius curve curved bend'},'multi-bend':{title:'Multi-point bending',icon:'bend',keywords:'S shape'},'variable-radius':{title:'Variable-radius curves',icon:'bend',keywords:'bending'},'offset-curve':{title:'Curved panel offset',icon:'copy',keywords:'radius copy'},round:{title:'Round corners',icon:'round',keywords:'radius'},chamfer:{title:'Chamfer corners',icon:'cut'},taper:{title:'Taper / angled cuts',icon:'cut'},notch:{title:'Cutouts & notches',icon:'hole'},'custom-profile':{title:'Custom panel outlines',icon:'panel',keywords:'profiles'},
  loft:{title:'Loft between profiles',icon:'panel'},sweep:{title:'Extrude along a path',icon:'bend',keywords:'sweep'},extrude:{title:'Extrude custom profile',icon:'panel'},'solid-operations':{title:'Merge / subtract / intersect',icon:'objects',keywords:'boolean union'},'trim-intersections':{title:'Trim intersections',icon:'cut'},'face-edit':{title:'Edit faces / edges / vertices',icon:'resize'},fillers:{title:'Corner fillers & returns',icon:'panel'},align:{title:'Align finished fronts',icon:'position',keywords:'flush snap'},mirror:{title:'Mirror / flip',icon:'rotate'},lock:{title:active.locked?'Unlock component':'Lock component',icon:'objects'},connected:{title:'Keep assembly flush',icon:'objects'},repeat:{title:'Repeat component / pattern',icon:'copy',keywords:'slats shelves array'},'free-build':{title:'Free Build',icon:'new'},'door-motion':{title:'Door styles / motion',icon:'door'},'components':{title:'Save / reuse component',icon:'files'},duplicate:{title:'Duplicate',icon:'copy'},'multi-select':{title:'Multi-select',icon:'objects'},dissect:{title:'Dissect',icon:'hole'},'test-design':{title:'Test design',icon:'dimensions'},file:{title:'Export / file',icon:'file'}
 };
 function openNamedTool(key:string){
  setToolFocus(key);
  if(['add-panel','add-unit','add-worktop'].includes(key)){if(draft){setNotice('Place or discard the current new component first.');return;}const tool=key==='add-unit'?'dimensions':key==='add-panel'?'panel':'worktop';if(tool==='dimensions')buildUnit();else buildSolid(tool);setBuildTool(tool);setWorkspacePanel('build');return;}
  if(['material-body','material-front','material-handle'].includes(key)){setBuildTool(key==='material-handle'?'handles':'finishes');setWorkspacePanel('build');chooseView('isometric');return;}
  if(key==='edit-selected'){if(emptyLayout&&!draft){setNotice('Add or select an object first.');return;}setBuildTool(active.type==='panel'?'panel':active.type==='worktop'?'worktop':'dimensions');setWorkspacePanel('build');return;}
  if(key==='accessory-handles'||key==='fixing-hinges'){openDoorDesigner(activeUnit);return;}
  if(key==='fixing-runners'){openDrawerDesigner(activeUnit);return;}
  if(key==='fixing-led'||key==='fixing-legs'){setBuildTool(key==='fixing-led'?'trim':'legs');setWorkspacePanel('build');return;}
  if(key.startsWith('preset-')){const presets:Record<string,{insert:NonNullable<ReferenceDesign['drawerInserts']>[number];height:number}>={'preset-plain':{insert:'plain',height:150},'preset-glass':{insert:'glass',height:180},'preset-trouser':{insert:'rack',height:150},'preset-shoes':{insert:'shoe',height:200},'preset-basket':{insert:'basket',height:350},'preset-clothes':{insert:'clothes',height:200},'preset-tray':{insert:'tray',height:100}};const preset=presets[key];if(!preset)return;if(draft){setNotice('Place the unfinished component first.');return;}const selected=plan?.items.find(i=>i.index===activeUnit);if(!selected||selected.size.solid){setNotice('Select a placed cabinet or wardrobe, not a loose panel.');return;}if(selected.unit.custom){setNotice('Unit '+(selected.index+1)+' is selected, but its custom layout cannot yet accept automatic drawer banks.');return;}const d=initialDrawerStack(selected.unit,selected.size),existing=Number(selected.unit.drawers)>0&&d.heights.length>0;const face={style:(preset.insert==='glass'?'glass':'handle') as 'glass'|'handle'};if(existing&&d.heights.length>=12){setNotice('This unit already contains 12 drawers. Edit its drawer bank to replace a fitting.');return;}const next:DrawerStackDesign={...d,preset:true,independent:true,groupIndex:undefined,sourceSlots:undefined,accessoryPosition:undefined,mode:existing?d.mode:selected.size.doors?'internal':'external',externalFlush:existing?d.externalFlush:!selected.size.doors,heights:[preset.height],inserts:[preset.insert],faces:[face],offset:0,capShelf:true};setPendingDrawerStack(null);setActiveUnit(selected.index);setNotice('');setDrawerDesigner({index:selected.index,sourceIndex:existing?selected.index:undefined,draft:next});setWorkspacePanel('drawer-designer');return;}
  if(key==='section-view'){setBuildTool('view');setWorkspacePanel('build');setSectionCut(v=>v??{axis:'z',percent:50,reverse:false});chooseView('isometric');return;}
  if(['bend','round'].includes(key)){
   if(emptyLayout||editingDraft||!units[activeUnit]||key==='bend'&&active.type!=='panel'){setNotice(key==='bend'?'Select a placed panel first.':'Select a placed component first.');return;}
   if(active.locked){setNotice('Unlock the component before shaping.');return;}
   if(active.custom||active.rakedTop||active.constructionKind){setNotice('Use the component construction designer to shape this generated part.');return;}
   setWorkspacePanel(null);chooseView('isometric');setRadiusRequest({index:activeUnit,type:key==='bend'?'bend':'round',id:Date.now()});return;
  }
  if(['multi-bend','variable-radius','offset-curve','chamfer','taper','notch','custom-profile'].includes(key)){
   const multi=['multi-bend','variable-radius','offset-curve'].includes(key);
   if(active.type!=='panel'&&(multi||active.type!=='worktop')||emptyLayout&&!editingDraft){setNotice('Select a panel or create one under Units & Carcasses first.');return;}
   if(active.locked){setNotice('Unlock the component before editing its shape.');return;}
   if(key==='offset-curve'&&!(active.panelShape?.type==='bend'&&active.panelShape.arcs)){setNotice('Apply a multi-radius bend before creating an offset copy.');}
   setBuildTool(active.type as 'panel'|'worktop');setWorkspacePanel('build');chooseView('isometric');return;
  }
  if(['loft','sweep','extrude','solid-operations','trim-intersections','face-edit'].includes(key)){
   setFreeBuild({name:'Custom furniture component',tab:key==='loft'||key==='sweep'?'solids':key==='extrude'?'profile':'mesh',solidMode:key==='sweep'?'sweep':'loft'});return;
  }
  if(key==='mirror'){if(emptyLayout||draft||!units[activeUnit]){setNotice('Select a placed panel or cabinet first.');return;}if(active.locked){setNotice('Unlock the component before flipping it.');return;}if(active.profileOutline||active.floorOutline){setToolFocus('custom-profile');setBuildTool(active.type==='worktop'?'worktop':'panel');setWorkspacePanel('build');return;}if(active.panelShape||Number(active.doors)>0){flipUnit(activeUnit);return;}setNotice('This component has no curved shape or door side to flip.');return;}
  if(key==='lock'){if(!emptyLayout&&!draft&&units[activeUnit])toggleLock(activeUnit);else setNotice('Select a placed component first.');return;}
  if(key==='connected'&&!active.assemblyGroup){setNotice('Select at least two components to form an assembly first.');openGroup(activeUnit);return;}
  if(key==='align'&&(!plan||plan.items.length<2||editingDraft)){setNotice('Place at least two units facing the same direction before aligning their fronts.');return;}
  if(key==='repeat'&&(emptyLayout||draft||!units[activeUnit])){setNotice('Select a placed component to repeat.');return;}
  setBuildTool('position');setWorkspacePanel('build');
 }
 function sidebarTool(key:string){
  const standard=buildTools.filter(([tool])=>tool===key);if(standard.length)return drawingTools(standard);
  const option=hardwareOptions[key];if(option)return <QuickDrawTool key={key} icon="fixings" label={option.title} aria-pressed={workspacePanel==='build'&&buildTool==='fixings'&&fixingCategory===key} disabled={busy} onClick={()=>openConnector(key)}/>;
  if(key.startsWith('add-')||key.startsWith('material-')||key.startsWith('preset-')||key.startsWith('fixing-')||key==='edit-selected'||key==='accessory-handles'){const t=namedTools[key];return <QuickDrawTool key={key} icon={t.icon} label={t.title} disabled={busy} aria-pressed={toolFocus===key} onClick={()=>openNamedTool(key)}/>;}
  if(['section-view','bend','round','multi-bend','variable-radius','offset-curve','chamfer','taper','notch','custom-profile','loft','sweep','extrude','solid-operations','trim-intersections','face-edit','fillers','align','mirror','lock','connected','repeat'].includes(key)){const t=namedTools[key];return <QuickDrawTool key={key} icon={t.icon} label={t.title} disabled={busy} aria-pressed={toolFocus===key} onClick={()=>openNamedTool(key)}/>;}
  switch(key){
   case 'duplicate':return <QuickDrawTool key={key} icon="copy" label="Duplicate" disabled={busy||emptyLayout||!units[activeUnit]||!!roomSelection} onClick={()=>duplicateObject(activeUnit)}/>;
   case 'multi-select':return <QuickDrawTool key={key} icon="objects" label={multiMode?'Multi-select ('+batchCount+')':'Multi-select'} disabled={busy||emptyLayout||!!draft} onClick={toggleMulti}/>;
   case 'free-build':return <QuickDrawTool key={key} icon="new" label="Free Build" disabled={busy} onClick={()=>setFreeBuild({name:'Custom furniture component'})}/>;
   case 'door-motion':return <QuickDrawTool key={key} icon="door" label="Door styles / motion" disabled={busy||!hardwareCabinet} onClick={()=>{setToolFocus('door-motion');setBuildTool('doors');setWorkspacePanel('build');}}/>;
   case 'components':return <QuickDrawTool key={key} icon="files" label="Save / reuse component" disabled={busy} onClick={()=>openNamedTool('components')}/>;
   case 'dissect':return <QuickDrawTool key={key} icon="hole" label="Dissect" disabled={busy||(!selectedRoomDoor&&(emptyLayout||!!draft||!units[activeUnit]))} onClick={()=>selectedRoomDoor?openRoomDoorDissect():openDissect(activeUnit)}/>;
   case 'test-design':return <QuickDrawTool key={key} icon="dimensions" label="Test design" disabled={busy} onClick={()=>setWorkspacePanel('design-check')}/>;
   case 'file':return <QuickDrawTool key={key} icon="file" label="Export / file" onClick={()=>setWorkspacePanel('file')}/>;
  }
 }
 const connector=hardwareOptions[fixingCategory];
 return <main ref={workspace} className={'dj-reference dj-quick-workspace'+(expanded?' is-expanded':'')}>
  <div className="dj-reference-content dj-quick-shell" data-cad-layout="true" data-cabtrix-layout="true" data-view={roomPlan?'top':'isometric'} data-has-left={true}>
   <header ref={ribbonRef} className="dj-quick-toolbar">
    <div className="cabtrix-project-bar">
     <div className="dj-quick-title"><h1 className="dj-cad-wordmark">CABTRIX</h1><QuickDrawTool icon="back" label="Tools" aria-label="Back to Tools" onClick={()=>{if((dirty||draft||pendingDrawerStack)&&!window.confirm('Leave CABTRIX and discard the unsaved changes?'))return;router.push(isTeamRoute(pathname)?teamHref('/tools'):'/tools');}}/></div>
     <button type="button" className="cabtrix-project-name" onClick={openSavedProjects}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 5h7l3 3h8v12H3z"/></svg><span>{design.name.trim()||'Untitled project'}</span><span>⌄</span></button>
     <div className="cabtrix-project-spacer"/>
     <label className="cabtrix-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><input aria-label="Find tool" placeholder="Find tool" value={toolSearch} onChange={e=>{setToolSearch(e.target.value);if(e.target.value.trim()){setTreeExpanded(false);setTreeSearchOpen(false);}}}/></label>
     {projectControls}
    </div>
    <nav className="cabtrix-tabs" aria-label="Furniture tool sections">
     {furnitureSections.map(group=><button type="button" key={group.name} aria-pressed={section===group.name&&!toolSearch} onClick={()=>{setSection(group.name);setTreeExpanded(false);setTreeSearchOpen(false);setToolGroup(group.name==='Hardware & Fixings'?'Screws & Connectors':group.name==='Units & Editing'?'Add':group.groups[0][0]);setToolSearch('');}}>{tr(group.name)}</button>)}
    </nav>
   </header>
   <div className="dj-glass-view-cube" role="group" aria-label="View navigation">
    <button type="button" className="dj-cube-top" aria-pressed={view==='top'} disabled={emptyLayout&&!hasRoom} onClick={()=>hasRoom?openRoomView('top'):chooseView('top')}>Top</button>
    <button type="button" className="dj-cube-front" aria-pressed={view==='front'&&!roomPlan} disabled={emptyLayout&&!hasRoom} onClick={()=>chooseView('front')}>Front</button>
    <button type="button" className="dj-cube-side" aria-pressed={view==='side'&&!roomPlan} disabled={emptyLayout&&!hasRoom} onClick={()=>chooseView('side')}>Side</button>
    <button type="button" className="dj-cube-bottom" aria-pressed={view==='bottom'&&!roomPlan} disabled={emptyLayout&&!hasRoom} onClick={()=>chooseView('bottom')}>Bottom</button>
    <button type="button" className="dj-cube-perspective" aria-pressed={view==='isometric'&&!roomPlan} onClick={()=>chooseView('isometric')}>3D</button>
   </div>
   <aside ref={railRef} className="dj-quick-side-toolbar dj-cad-sidebar" data-tree-open={treeExpanded} aria-label={tr('Project objects and additional tools')}>
    <div className="cabtrix-tool-groups">
     {toolSearch.trim()?<div className="cabtrix-tool-items">{drawingTools(buildTools.filter(([, ,label])=>label.toLowerCase().includes(toolSearch.trim().toLowerCase())))}{[...Object.keys(hardwareOptions),...Object.keys(namedTools)].filter(k=>((hardwareOptions[k]?.title??namedTools[k]?.title??'')+' '+(namedTools[k]?.keywords??'')).toLowerCase().includes(toolSearch.trim().toLowerCase())).map(sidebarTool)}</div>:categoryGroups.map(([name,...keys])=><section className="cabtrix-tool-group" key={name}>
      <button type="button" className="cabtrix-group-heading" aria-expanded={toolGroup===name} onClick={()=>{setTreeExpanded(false);setTreeSearchOpen(false);setToolGroup(v=>v===name?'':name);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={name==='Add'?'M12 4v16M4 12h16M4 4h16v16H4z':name==='Material'?'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5':name==='Edit'?'m4 16 11-11 5 5-11 11H4zM13 7l4 4':name==='Accessories'?'M4 5h16v5H4zM4 14h16v5H4zM10 7.5h4M10 16.5h4':name==='Screws & Connectors'?'M8 3h8v4H8zM10 7v12l2 3 2-3V7m-4 3 4 2m-4 2 4 2':'M4 5h16v14H4zM4 10h16M9 10v9'}/></svg><span>{tr(name)}</span><span className="cabtrix-chevron">{toolGroup===name?'⌃':'⌄'}</span></button>
      <div className="cabtrix-tool-items" hidden={toolGroup!==name}>{keys.filter(k=>k!=='transform'&&k!=='precision').map(sidebarTool)}{name==='Edit'&&<div className="dj-ribbon-transform" ref={setTransformHost}/>}{name==='Precision'&&precisionControls}</div>
     </section>)}

    </div>
    <section className="dj-cad-tree">
     <header><strong>{tr('Objects')}</strong><div className="dj-cad-tree-actions">{treeExpanded&&<button type="button" className="dj-cad-tree-toggle" aria-label="Search objects" aria-expanded={treeSearchOpen} onClick={()=>{setTreeSearchOpen(v=>!v);setTreeFilter('');}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" width="15" height="15"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>}<button type="button" className="dj-cad-tree-toggle" aria-label={treeExpanded?'Close objects':'Open objects'} aria-expanded={treeExpanded} onClick={()=>{toggleSidebarObjects();}}>{treeExpanded?'×':'+'}</button></div></header>
     {treeExpanded&&<>{treeSearchOpen&&<input autoFocus aria-label="Search project objects" value={treeFilter} onChange={e=>setTreeFilter(e.target.value)} placeholder={tr('Search objects')}/>}
      {(['Staircase','Cabinets','Fillers','Panels','Worktops','Other'] as const).map(folder=>{
       const members=units.map((u,i)=>({u,i})).filter(({u})=>{
        const name=u.componentName?.trim()||'';
        return (/filler|scribe/i.test(name)?'Fillers':u.constructionKind==='stairs'?'Staircase':u.constructionKind==='under-stairs'?'Cabinets':u.type==='panel'?'Panels':u.type==='worktop'?'Worktops':u.constructionKind?'Other':'Cabinets')===folder;
       });
       if(!members.length)return null;
       return <details className="dj-cad-object-folder" key={folder} open={treeFilter.trim()?true:undefined}><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={folder==='Staircase'?'M3 19h18V5h-5v5h-5v5H3z':folder==='Cabinets'?'M4 3h16v18H4zM12 3v18M9 10v4m6-4v4':folder==='Fillers'?'M8 3h8v18H8zM11 6v12':'M4 6h16v14H4zM4 6l3-3h10l3 3'}/></svg>{tr(folder)}</summary>
      {members.map(({u,i})=>{const label=u.componentName?.trim()||((u.type==='panel'?'Panel':u.type==='worktop'?'Worktop':'Unit')+' '+(i+1));const selected=(multiMode?multiSelected.includes(i):i===activeUnit)&&!roomSelection;return (treeMatch(label)||selected&&panelGroups.some(([group,panels])=>treeMatch(group)||panels.some(panel=>treeMatch(panel.label))))&&<div key={u.id||i} className="dj-cad-tree-unit">
       <div className="dj-cad-unit-row"><button type="button" className="dj-cad-node" aria-pressed={selected} onClick={event=>{selectWorkspaceUnit(i,event.ctrlKey||event.metaKey);setWorkspacePanel(null);}}><span>{label}{hiddenIndices.includes(i)?' · hidden':''}</span></button><button type="button" className="dj-cad-unit-expand" aria-label={(selected&&expandedTreeUnit===i?'Collapse ':'Expand ')+label} aria-expanded={selected&&expandedTreeUnit===i} onClick={()=>{clearMulti();setActiveUnit(i);setRoomSelection(null);setContextDockOpen(true);setExpandedTreeUnit(v=>selected&&v===i?null:i);}}>{selected&&expandedTreeUnit===i?'▾':'▸'}</button></div>
       {i===activeUnit&&!multiMode&&(expandedTreeUnit===i||Boolean(treeFilter.trim()))&&panelGroups.map(([group,panels])=>{const visible=panels.filter(panel=>treeMatch(label)||treeMatch(group)||treeMatch(panel.label));return visible.length>0&&<details className="dj-cad-panel-group" key={group} open={treeFilter.trim()?true:undefined}><summary>{group} <span>({visible.length})</span></summary>{visible.map(panel=><button type="button" className="dj-cad-node dj-cad-parts" key={panel.key} onClick={()=>openDissect(i,panel.key)}><span className="dj-cad-node-symbol">□</span><span>{panel.label}</span></button>)}</details>;})}
      </div>;})}</details>;})}
      {hasRoom&&<details className="dj-cad-room-tree" open={treeFilter.trim()?true:undefined}><summary>{tr('Room')}</summary>{room.floor&&treeMatch('Floor')&&<button type="button" className="dj-cad-node" aria-pressed={roomSelection==='floor'} onClick={()=>{selectRoomPart('floor');openRoomView('top');}}>Floor</button>}{activeWalls(room).map((w,i)=>treeMatch('Wall '+(i+1))&&<button key={w.id} type="button" className="dj-cad-node" aria-pressed={roomSelection===w.id} onClick={()=>{selectRoomPart(w.id);openRoomView('top');}}>Wall {i+1}</button>)}{activeObjects(room).map(o=>treeMatch(o.label??o.kind)&&<button key={o.id} type="button" className="dj-cad-node" aria-pressed={roomSelection===o.id} onClick={()=>selectRoomPart(o.id)}>{o.label??o.kind}</button>)}</details>}
      {!units.length&&!hasRoom&&<small>{tr('Add a unit or room from the toolbar.')}</small>}<button type="button" className="dj-cad-manage-objects" onClick={()=>{setTreeExpanded(false);openDrawingTool('objects');}}>{tr('Manage objects')}</button></>}
    </section>
   </aside>
   <div className="dj-quick-body">
    {!workspacePanel&&contextDockOpen&&(selectedRoomPart||selectionItem)&&<aside className="dj-cad-inspector dj-cad-floating-properties" aria-label="Selected object properties">
      <header><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/></svg><strong>{selectedRoomPart?(roomSelection==='floor'?'Floor':'Room component'):multiMode?batchCount+' pieces selected':selectionName}</strong><button type="button" className="dj-cad-properties-close" aria-label="Close properties" onClick={()=>setContextDockOpen(false)}>×</button></header>
      {selectedRoomPart?<div className="dj-cad-inspector-content"><button type="button" onClick={()=>{setBuildTool('room');setWorkspacePanel('build');}}>{tr('Edit room')}</button></div>:multiMode&&batchCount>0?<div className="dj-cad-inspector-content">
       <small>Click pieces or Ctrl / Command-click to add or remove them.</small>
       <div className="dj-cad-property-actions"><QuickDrawTool icon="dimensions" label="Edit" onClick={()=>{setBatchSizes({});setWorkspacePanel('batch');}}/><QuickDrawTool icon="finish" label="Material" onClick={()=>{setBuildTool('finishes');setWorkspacePanel('build');}}/></div>
       <button type="button" onClick={clearMulti}>Clear selection</button>
      </div>:selectionItem&&<div className="dj-cad-inspector-content">
       <dl>{selectedStringer?<><div><dt>Board width</dt><dd>{selectedStringer.boardWidth} mm</dd></div><div><dt>Full blank length</dt><dd>{selectedStringer.blankLength} mm</dd></div><div><dt>Horizontal run</dt><dd>{selectedStringer.horizontalRun} mm</dd></div><div><dt>Thickness</dt><dd>{selectedStringer.thickness} mm</dd></div></>:<><div><dt>{tr('Width')}</dt><dd>{shelfMm(selectionItem.size.width)} mm</dd></div><div><dt>{tr('Height')}</dt><dd>{shelfMm(selectionItem.size.height)} mm</dd></div><div><dt>{tr('Depth')}</dt><dd>{shelfMm(selectionItem.size.depth)} mm</dd></div></>}</dl>
       <div className="dj-cad-property-actions"><QuickDrawTool icon="dimensions" label="Edit" onClick={()=>selectTreeUnit(activeUnit)}/><QuickDrawTool icon="finish" label="Material" onClick={()=>{setBuildTool('finishes');setWorkspacePanel('build');}}/></div>
      </div>}
    </aside>}
    <PrecisionCalculator key={calculatorStorageKey} open={calculatorOpen} onClose={closeCalculator} storageKey={calculatorStorageKey} project={design.name}/>
    <section id="quick-draw-file" className="dj-reference-card dj-quick-panel dj-quick-file" hidden={workspacePanel!=='file'} aria-label="Drawing file actions">
     <QuickDrawTool icon="new" label="New" disabled={busy} onClick={()=>{setWorkspacePanel(null);setProjectName('');setProjectPrompt('new');}} aria-label="New drawing"/>
     <QuickDrawTool icon="save" label="Save" disabled={busy||(emptyLayout&&!hasRoom)||!size||!validWall||invalidPiece||!account} onClick={save} aria-label="Save drawing"/>
     {(productionAllowed(category)&&!specialConstruction||category==="doors")&&<QuickDrawTool icon="pdf" label="Workshop PDF" disabled={busy||(emptyLayout&&!room.objects?.some(o=>o.roomDoor))||!size||!validWall||invalidPiece} onClick={download} aria-label="Download PDF"/>}
     {productionAllowed(category)&&!specialConstruction&&<QuickDrawTool icon="file" label="Download DXF" disabled={busy||emptyLayout||!size||!validWall||invalidPiece} onClick={()=>{try{downloadDxf(design);}catch(e){setNotice(e instanceof Error?e.message:'Could not download DXF.');}}} aria-label="Download DXF"/>}
     {productionAllowed(category)&&!specialConstruction&&<QuickDrawTool icon="file" label="XML Processor" disabled={busy||emptyLayout||!size||!validWall||invalidPiece} onClick={()=>setWorkspacePanel('cnc-xml')} aria-label="Export CNC XML for processor"/>}
     {productionAllowed(category)&&!specialConstruction&&<QuickDrawTool icon="file" label="BPP Geometry" disabled={busy||emptyLayout||!size||!validWall||invalidPiece} onClick={()=>setWorkspacePanel('bpp')} aria-label="Download BPP geometry only"/>}
     {productionAllowed(category)&&!specialConstruction&&<QuickDrawTool icon="cut" label="Cutting List" disabled={busy} onClick={openCuttingList} aria-label="Open drawing cutting list"/>}
     {productionAllowed(category)&&!specialConstruction&&<QuickDrawTool icon="file" label="Stickers" disabled={busy||emptyLayout||!size||!validWall||invalidPiece} onClick={printStickers} aria-label="Print panel stickers"/>}
    </section>
   {freeBuild?<ProjectDialog key="free-build" title="Free Build" onClose={()=>setFreeBuild(null)}><FreeBuild name={freeBuild.name} initial={freeBuild.initial} initialTab={freeBuild.tab} solidMode={freeBuild.solidMode} library={Object.values(saved).flatMap(s=>s.reference?.freeBuildAsset?[s.reference.freeBuildAsset]:[])} installed={projectPrompt?[]:installedFreeBuild} drivers={!projectPrompt&&plan?.items[activeUnit]?movingParts(plan.items[activeUnit].unit,plan.items[activeUnit].size).map(p=>({id:p.id,label:p.label})):[]} canUnit={!projectPrompt&&!emptyLayout&&Boolean(units[activeUnit])} canRoom={!projectPrompt&&hasRoom} onSave={saveFreeBuild} onPlace={placeFreeBuild} onRemove={removeFreeBuild} onClose={()=>setFreeBuild(null)}/></ProjectDialog>:workspacePanel==='room-door-dissect'&&selectedRoomDoor?.roomDoor?<ProjectDialog key={'room-door-dissect:'+selectedRoomDoor.id} title="Dissect — Door & frame" onClose={()=>setWorkspacePanel('build')}><RoomDoorDissect spec={selectedRoomDoor.roomDoor}/></ProjectDialog>:workspacePanel==='door-designer'&&plan?.items[activeUnit]?<ProjectDialog key={'door-designer:'+activeUnit} title="Door designer" onClose={()=>setWorkspacePanel(null)}><DoorDesigner item={plan.items[activeUnit]} fillers={plan.fillers.filter(f=>f.owner===activeUnit)} onInstall={installDoorDesign} onCancel={()=>setWorkspacePanel(null)}/></ProjectDialog>:workspacePanel==='drawer-designer'&&drawerDesigner?<ProjectDialog key={'drawer-designer:'+drawerDesigner.index} title="Drawer stack designer" onClose={()=>setWorkspacePanel(null)}><DrawerDesigner items={plan?.items??[]} initialIndex={drawerDesigner.index} sourceIndex={drawerDesigner.sourceIndex} initialDraft={drawerDesigner.draft} onCancel={()=>setWorkspacePanel(null)} onStage={stageDrawerStack} onInstall={placeDrawerStack}/></ProjectDialog>:workspacePanel==='cutting'?<ProjectDialog key="cutting" title="Drawing Cutting List" onClose={closeCuttingList}><DrawingCuttingList project={design.name.trim()||'CABTRIX'} batches={cuttingBatches} setup={cuttingDraft} onChange={setCuttingDraft} onRename={renamePiece} onPrintStickers={printLinkedStickers}/></ProjectDialog>:workspacePanel==='report'&&plan?<ProjectDialog key="report" title="Sections & 3D workshop PDF" onClose={()=>setWorkspacePanel(null)}><ReportComposer design={design} plan={plan} activeUnit={activeUnit} hiddenIndices={hiddenIndices} captureRef={captureRef} showDoors={showDoors} onShowDoors={setShowDoors} transparentWalls={transparentWalls} onAssign={assignReportSection} onClose={()=>setWorkspacePanel(null)}/></ProjectDialog>:workspacePanel==='context-options'?<ProjectDialog key="context-options" title="Edit right-click options" onClose={()=>setWorkspacePanel(null)}><ContextOptions items={contextItems} onCancel={()=>setWorkspacePanel(null)} onSave={ids=>{setContextItems(ids);try{localStorage.setItem(menuStorageKey,JSON.stringify(ids));}catch{setNotice('Menu updated for this session; browser storage is unavailable.');}setWorkspacePanel(null);}}/></ProjectDialog>:workspacePanel==='dissect'&&plan?.items[dissectIndex]?<ProjectDialog key={'dissect-'+dissectIndex+':'+(dissectPanelKey??'')} title={'Dissect — Unit '+(dissectIndex+1)} onClose={()=>{setWorkspacePanel(null);setView('isometric');}}><DissectUnit contextPreview={panelKey=>{try{const target=document.createElement('canvas'),result=captureRef.current?.({focusPanel:{unitIndex:dissectIndex,panelKey},angle:'current',includeRoom:true,previewSize:true,target});return result?target.toDataURL('image/png'):undefined;}catch{return undefined;}}} initialPanel={dissectPanelKey} unit={plan.items[dissectIndex].unit} size={plan.items[dissectIndex].size} fillers={plan.fillers.filter(f=>f.owner===dissectIndex)} onChange={changeDissect} onEdgingChange={changeDissectEdging} onRename={(key,name)=>renamePiece(dissectIndex,key,name)}/></ProjectDialog>:workspacePanel==='cnc-xml'?<ProjectDialog key="cnc-xml" title="CNC XML — Processor" onClose={()=>setWorkspacePanel('file')}><CncXmlExport design={design}/></ProjectDialog>:workspacePanel==='bpp'?<ProjectDialog key="bpp" title="Biesse BPP export" onClose={()=>setWorkspacePanel('file')}><BppExport design={design}/></ProjectDialog>:workspacePanel==='design-check'?<ProjectDialog key="design-check" title="Test design" onClose={()=>setWorkspacePanel(null)}><DesignCheck design={design} onApply={next=>{setDesign(next);setDirty(true);}} onLocate={locateDesignIssue}/></ProjectDialog>:workspacePanel==='saved'?(manageStickerLinks||shareProject?.reference?<ProjectDialog key="saved-tools" title={manageStickerLinks?'Sticker QR links':'Share assembly'} onClose={()=>{setManageStickerLinks(false);setShareProject(null);}}>
    {manageStickerLinks?<StickerLinkManager onBack={()=>setManageStickerLinks(false)}/>:shareProject?.reference&&<AssemblyShare project={{id:shareProject.id,name:shareProject.name,reference:shareProject.reference,roomOnly:Boolean(shareProject.display?.roomOnly)}} onBack={()=>setShareProject(null)}/>}
   </ProjectDialog>:<SavedProjects projects={savedProjects} search={savedSearch} onSearch={setSavedSearch} onOpen={item=>{open({...item.reference!,name:item.name},false,item.display);}} onShare={setShareProject} onDelete={item=>void deleteSavedDrawing(item)} onManage={()=>setManageStickerLinks(true)} onBack={()=>{setManageStickerLinks(false);setShareProject(null);setWorkspacePanel(null);}} busy={busy} canManage={Boolean(account)} notice={savedNotice}/>):projectPrompt&&<CabtrixStart name={projectName} onName={setProjectName} onStart={startCabtrix} onSaved={openSavedProjects} onSettings={()=>setWorkspacePanel('context-options')} onShortcut={openStartShortcut} email={account?.email} onSignOut={account?.signOut} onClose={projectPrompt==='new'?()=>setProjectPrompt(null):undefined} onBack={projectPrompt==='initial'?()=>router.push(isTeamRoute(pathname)?teamHref('/tools'):'/tools'):undefined}/>}
    <fieldset id="quick-draw-build" ref={buildPanel} className="dj-reference-card dj-reference-controls dj-quick-panel" hidden={workspacePanel!=='build'&&workspacePanel!=='batch'} disabled={busy} aria-label="Build drawing">
     <div className="dj-quick-panel-header"><h2>{workspacePanel==='batch'?'Edit '+batchCount+' pieces':buildTool==='holes'?'Panel holes':buildTool==='insert'?'Saved drawings':buildTool==='fixings'&&connector?connector.title:toolFocus&&namedTools[toolFocus]&&(['panel','worktop','position'].includes(buildTool))?namedTools[toolFocus].title:buildTools.find(([tool])=>tool===buildTool)?.[2]}</h2><button type="button" onClick={()=>{if(draft){setDraft(null);setActiveUnit(index=>Math.max(0,Math.min(index,units.length-1)));}setToolFocus('');setWorkspacePanel(null);}}>{tr("Close")}</button></div>
     {workspacePanel==='batch'?<section className="dj-quick-fields">
      <small>Apply a size to all selected pieces. Leave fields blank to keep their individual values.</small>
      {!batchCanResize?<p>Locked or generated shaped pieces cannot be resized together. Use the Stair designer for generated stairs, or edit the individual profiles.</p>:<><div className="dj-reference-dimensions">{(['width','height','depth','thickness'] as const).map(field=><label key={field}>{field[0].toUpperCase()+field.slice(1)} (mm)<input type="number" min=".05" step=".05" placeholder="Keep existing" value={batchSizes[field]??''} onChange={e=>setBatchSizes(v=>({...v,[field]:e.target.value}))}/></label>)}</div><button type="button" onClick={applyBatchSizes}>Apply to {batchCount} pieces</button></>}
      <button type="button" onClick={()=>{setBuildTool('finishes');setWorkspacePanel('build');}}>Change selected materials</button>
     </section>:<>
     <section hidden={buildTool!=='production'}>{buildTool==='production'&&<ProductionTools design={design} empty={emptyLayout}/>}</section>
     <section hidden={buildTool!=='view'}>
      <label className="dj-reference-check"><input type="checkbox" checked={!!sectionCut} onChange={e=>{setSectionCut(e.target.checked?{axis:'z',percent:50,reverse:false}:undefined);if(e.target.checked)chooseView('isometric');}}/> Section cut (3D)</label>
      {sectionCut&&<><label>Cut plane<select value={sectionCut.axis} onChange={e=>setSectionCut({...sectionCut,axis:e.target.value as 'x'|'y'|'z'})}><option value="x">Width</option><option value="y">Height</option><option value="z">Depth</option></select></label><label>Cut position {sectionCut.percent}%<input type="range" min="0" max="100" step="1" value={sectionCut.percent} onChange={e=>setSectionCut({...sectionCut,percent:Number(e.target.value)})}/></label><label className="dj-reference-check"><input type="checkbox" checked={sectionCut.reverse} onChange={e=>setSectionCut({...sectionCut,reverse:e.target.checked})}/> Reverse visible side</label></>}

      <label className="dj-reference-check dj-animated-switch"><input type="checkbox" role="switch" checked={transparentWalls} onChange={event=>setTransparentWalls(event.target.checked)}/> {tr("Transparent walls")}</label>
      {hasDoors&&<label className="dj-reference-check dj-animated-switch"><input type="checkbox" role="switch" checked={showDoors} onChange={event=>setShowDoors(event.target.checked)}/> {tr("Show doors / drawers")}</label>}
     </section>
     {(buildTool==='stairs-builder'||buildTool==='under-stairs')&&workspacePanel==='build'&&<StairBuilder key={buildTool+':'+(active.assemblyGroup?.id??'new')} kind={buildTool==='stairs-builder'?'stairs':'under-stairs'} initial={units.find(u=>u.assemblyGroup?.id&&u.assemblyGroup.id===active.assemblyGroup?.id&&u.constructionSpec)?.constructionSpec} stairFits={stairFits} onPlace={addConstruction}/>}
     {buildTool==='room-door'&&workspacePanel==='build'&&<RoomDoorDesigner room={room} selection={roomSelection} onSelect={setRoomSelection} onDissect={openRoomDoorDissect} onChange={editRoom} onView={v=>{setRoomPlan(false);chooseView(v);}} startX={emptyLayout?0:(plan?.maxX??0)+200}/>}
     {buildTool==='insert'&&workspacePanel==='build'&&<section className="dj-quick-fields">
      {savedRoomImport()}
      <h3>{tr('Insert furniture')}</h3>
      <small>{tr("Design and save your furniture separately, then insert a copy into this room. The original drawing stays unchanged.")}</small>
      <label>{tr("Saved furniture")}<select value={insertId} onChange={event=>setInsertId(event.target.value)}><option value="">{tr("Choose a saved project")}</option>{Object.values(saved).filter(item=>!item.componentPreset&&item.id!==design.id&&item.reference&&furnitureEligible(item.reference,Boolean(item.display?.roomOnly))).sort((a,b)=>a.name.localeCompare(b.name)).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className="dj-reference-dimensions"><label>{tr("Start X (mm)")}<input type="number" step=".05" value={insertX} placeholder="Auto" onChange={event=>setInsertX(event.target.value)}/></label><label>{tr("Start Z (mm)")}<input type="number" step=".05" value={insertZ} placeholder="Auto" onChange={event=>setInsertZ(event.target.value)}/></label></div>
      <button type="button" className="dj-reference-primary" disabled={!insertId||!hasRoom||busy} onClick={placeSavedFurniture}>{tr("Insert furniture")}</button>
      {!hasRoom&&<small>{tr("Build a room first.")}</small>}
      <small>{tr("Leave coordinates blank to centre the assembly on the floor. Drag it into position or rotate it using the existing controls.")}</small>
     </section>}
     <section className="dj-quick-fields" hidden={buildTool!=='room'}>
      {buildTool==='room'&&savedRoomImport()}
      {buildTool==='room'&&<RoomBuilder room={room} selection={roomSelection} onSelect={setRoomSelection} onChange={editRoom} onView={openRoomView} onEditRoomDoor={()=>{setBuildTool('room-door');setRoomPlan(false);chooseView('isometric');}}/>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='group'}>
      <label>Group name<input value={groupName} maxLength={70} onChange={event=>setGroupName(event.target.value)} placeholder="e.g. Shelf units"/></label>
      <small>Click individual objects in the drawing (or tick the list). Click again to deselect. Only the highlighted objects will be grouped.</small>
      <div className="dj-reference-unit-list" style={{display:'grid',gap:6,maxHeight:'40vh',overflowY:'auto'}}>
       {units.map((unit,i)=><label className="dj-reference-check" key={i}><input type="checkbox" checked={groupSelection.includes(i)} onChange={event=>{const checked=event.currentTarget.checked;setGroupSelection(current=>checked?Array.from(new Set([...current,i])):current.filter(n=>n!==i));}}/>{unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(i+1))}{unit.assemblyGroup?' · '+unit.assemblyGroup.name:''}</label>)}
      </div>
      <div className="dj-reference-actions"><button type="button" className="dj-reference-primary" disabled={groupSelection.length<2||!groupName.trim()} onClick={saveAssemblyGroup}>Group {groupSelection.length} objects</button><button type="button" disabled={!groupSelection.some(i=>units[i]?.assemblyGroup)} onClick={ungroupSelected}>Ungroup</button></div>
      <small>Grouped objects move, rotate and share one assembly letter. Select individual panels for machining or edging.</small>
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='objects'}>
     <div className="dj-reference-unit-list" style={{display:'grid',gap:6}}>
      <button type="button" disabled={busy||emptyLayout||!validWall||invalidPiece} onClick={download}>Sections &amp; 3D PDF</button>
      {hiddenIndices.length>0&&<button type="button" onClick={()=>{setHiddenIndices([]);chooseView(view);}}>Show all objects ({hiddenIndices.length} hidden)</button>}
      {units.map((unit,i)=><div key={unit.id||i} className="dj-object-list-row">
       <button type="button" className="dj-object-list-title" aria-pressed={i===activeUnit} onClick={()=>setActiveUnit(i)}><strong>{unit.componentName?.trim()||((unit.type==='panel'?'Panel':unit.type==='worktop'?'Worktop':'Unit')+' '+(i+1))}</strong><small>{unit.width} mm{unit.assemblyGroup?' · Group: '+unit.assemblyGroup.name:unit.sectionName?' · '+unit.sectionName:''}{hiddenIndices.includes(i)?' · Hidden':''}{unit.locked?' · Locked':''}</small></button>
       <div className="dj-reference-actions dj-object-list-actions"><button type="button" onClick={()=>{setHiddenIndices(current=>current.includes(i)?current.filter(n=>n!==i):[...current,i]);if(roomPlan)setView('isometric');}}>{hiddenIndices.includes(i)?'Show':'Hide'}</button><button type="button" onClick={()=>{setHiddenIndices(units.map((_,n)=>n).filter(n=>n!==i));setActiveUnit(i);chooseView(roomPlan?'isometric':view);}}>Show only</button><button type="button" onClick={()=>toggleLock(i)}>{unit.locked?'Unlock':'Lock'}</button><button type="button" onClick={()=>openDissect(i)}>Dissect</button><button type="button" onClick={()=>openGroup(i)}>Group</button><button type="button" disabled={busy||!units[i]} onClick={()=>duplicateObject(i)}>{tr("Duplicate")}</button><button type="button" onClick={()=>removeObject(i)}>{tr("Delete")}</button></div>
      </div>)}
      {units.length===0&&<small>Add a unit, panel or worktop to start.</small>}
      {!editingDraft&&units.length>0&&elevationField()}
     </div>
     </section>
     {draft&&editingDraft&&(buildTool==='dimensions'||buildTool==='panel'||buildTool==='worktop')&&<div className="dj-reference-actions">
      <button type="button" className="dj-reference-primary" disabled={!plan||!unitDimensions(draft)} onClick={placeDraftBeside}>Place in drawing</button>
      <button type="button" onClick={()=>{setDraft(null);setActiveUnit(index=>Math.max(0,Math.min(index,units.length-1)));}}>Discard new unit</button>
     </div>}
     
     <section className="dj-quick-fields" hidden={buildTool!=='position'}>{!editingDraft&&active.assemblyGroup&&<label className="dj-reference-check"><input type="checkbox" checked={!!active.keepAssemblyFlush} onChange={e=>editActive(u=>({...u,keepAssemblyFlush:e.target.checked}))}/> Keep aligned group members flush when resizing</label>}
     {buildTool==='position'&&workspacePanel==='build'&&<FurnitureReuseTools key={(account?.email??'local')+':'+toolFocus} focus={toolFocus} presets={Object.values(saved).flatMap(item=>item.componentPreset&&item.reference?[{id:item.id,name:item.name,unit:item.reference}]:[])} onSave={async(name,unit)=>{if(!account)throw Error('Sign in before saving a component.');const id=crypto.randomUUID(),record:SavedDrawing={id,name,panels:[],hardware:[],componentPreset:true,reference:{...unit,id,name,componentName:name},updatedAt:new Date().toISOString()};const next={...read<Record<string,SavedDrawing>>(drawingsKey,{}),[id]:record};await account.saveTool(drawingsKey,next);setSaved(next);}} onRemove={async id=>{if(!account)throw Error('Sign in before editing your library.');const next=read<Record<string,SavedDrawing>>(drawingsKey,{});if(!next[id]?.componentPreset)throw Error('Component not found.');delete next[id];await account.saveTool(drawingsKey,next);setSaved(next);}} unit={!editingDraft&&!emptyLayout?units[activeUnit]:undefined}
      onRepeat={(count,step,axis)=>{if(busy||draft||pendingDrawerStack)return;const result=repeatFurniture(design,activeUnit,count,step,axis,()=>crypto.randomUUID());if(!result){setNotice('Pattern would overlap another component or has invalid spacing.');return;}setDesign(result.design);setActiveUnit(result.index);setDirty(true);setView('isometric');setNotice(count+' components repeated.');}}
      onInsert={component=>{if(busy||draft||pendingDrawerStack){setNotice('Place or discard the unfinished draft first.');return;}const result=pasteFurnitureComponent(design,component,emptyLayout,()=>crypto.randomUUID());if(!result){setNotice('Cannot insert this saved component.');return;}setDesign(result.design);setActiveUnit(result.index);setRoomSelection(null);setDirty(true);setView('isometric');setNotice('Component inserted. Move it into position.');}}/>}

     {!editingDraft&&plan&&plan.items.length>1&&<label>Align finished front with
      <select value="" disabled={Boolean(active.locked)} onChange={e=>{if(e.target.value!=='')alignFronts(Number(e.target.value));}}>
       <option value="">Choose a unit or door face</option>
       {plan.items.filter(o=>o.angle===plan.items[activeUnit]?.angle&&!assemblyMembers(units,activeUnit).includes(o.index)&&!hiddenIndices.includes(o.index)).map(o=><option key={o.index} value={o.index}>Unit {o.index+1} · {o.unit.componentName||o.unit.type}{o.size.doors?' · doors':''}</option>)}
      </select><small>Moves the selected unit or group in depth. Handles are ignored.</small></label>}
     {elevationField()}{!editingDraft&&units.length>0&&<button type="button" disabled={busy||!units[activeUnit]} onClick={()=>duplicateObject(activeUnit)}>{tr("Duplicate")}</button>}{!editingDraft&&units.length>0&&<button type="button" onClick={()=>toggleLock(activeUnit)}>{active.locked?'Unlock position':'Lock position'}</button>}{!editingDraft&&<button type="button" disabled={Boolean(active.locked)} onClick={()=>placeOnTop(activeUnit)}>Place on top of unit</button>}{(active.type==='panel'||active.type==='worktop')&&<>{!editingDraft&&<><button type="button" disabled={Boolean(active.panelShape||active.panelHoles?.length)} onClick={()=>flipUnit(activeUnit,true)}>{active.type==='panel'?'Lay flat 90°':'Flip upright 90°'}</button><button type="button" onClick={()=>flipUpsideDown(activeUnit)}>Flip upside down 180°</button></>}</>}
     {!editingDraft&&plan&&(plan.hasManualPositions||view==='top')&&<label>Unit front faces<select value={plan.items[activeUnit]?.angle??0} onChange={event=>moveUnit(activeUnit,{x:0,y:0},Number(event.target.value))}>
      {['Top','Right','Bottom','Left'].map((side,i)=><option key={side} value={i}>{side} of plan</option>)}
     </select></label>}
     {!editingDraft&&!plan?.hasManualPositions&&activeUnit>0&&<><label>Direction from previous unit<select value={active.turn??'straight'} onChange={event=>editActive(unit=>({...unit,turn:event.target.value as Turn}))}><option value="straight">Straight</option><option value="left">90° left</option><option value="right">90° right</option></select></label>{active.turn&&active.turn!=='straight'&&<label>Corner clearance (mm)<input type="number" min="0" max="10000" value={active.cornerClearance??'50'} onChange={event=>editActive(unit=>({...unit,cornerClearance:event.target.value}))}/><small>Check filler and door opening requirements on site.</small></label>}</>}
     {plan&&!emptyLayout&&<div className="dj-reference-plan-summary"><strong>Overall footprint: {shelfMm(plan.width)} × {shelfMm(plan.depth)} mm</strong>{!plan.hasManualPositions&&plan.runs.map((run,i)=><div key={i}>Run {i+1}: {shelfMm(run.length)} mm of carcasses</div>)}</div>}
     {collision&&<p role="alert" className="dj-reference-error">{plan?.collisions.join('. ')}. Adjust the layout before saving or printing.</p>}

      {!editingDraft&&activeUnit>0&&active.type!=='panel'&&active.type!=='worktop'&&<details open={toolFocus==='fillers'||Boolean(plan?.fillers.some(f=>f.owner===activeUnit))}><summary>Corner fillers</summary><div className="dj-reference-dimensions"><label>Filler width (mm)<input type="number" min="0" max="300" value={active.fillerWidth??'50'} onChange={event=>editActive(unit=>({...unit,fillerWidth:event.target.value}))}/></label><label>Return width (mm)<input type="number" min="0" max="300" value={active.fillerReturn??'50'} onChange={event=>editActive(unit=>({...unit,fillerReturn:event.target.value}))}/></label><label>Fixing return depth (mm)<input type="number" min="0" max="300" step=".5" value={active.fillerFixingDepth??'50'} onChange={event=>editActive(unit=>({...unit,fillerFixingDepth:event.target.value}))}/></label><small>Full-height rear fixing boards on both sides. Set depth to zero to remove them; set either visible width to zero to disable the corner filler.</small></div></details>}
      {!editingDraft&&plan?.items[activeUnit]&&<details><summary>Position (mm)</summary><label className="dj-reference-check dj-animated-switch"><input type="checkbox" role="switch" checked={magnetic} onChange={event=>setMagnetic(event.target.checked)}/> Magnetic snapping</label><div className="dj-reference-dimensions">{(['x','y'] as const).map((axis,i)=><label key={axis}>{i?'Forward / back':'Left / right'}<input type="number" step="1" value={plan.items[activeUnit].origin[i]} onChange={event=>{const value=Number(event.target.value);if(Number.isFinite(value))moveUnit(activeUnit,{x:i?0:value-plan.items[activeUnit].origin[0],y:i?value-plan.items[activeUnit].origin[1]:0},undefined,false);}}/></label>)}</div></details>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='dimensions'&&buildTool!=='panel'&&buildTool!=='worktop'}>
      {buildTool==='dimensions'&&!editingDraft&&<button type="button" onClick={buildUnit}>{tr("Add unit")}</button>}
      {buildTool==='dimensions'&&<details><summary>Open wardrobe with drawers</summary>
       <small>900 × 2200 × 600 mm plus legs. Top shelf, hanging rail, divided tray, glass front and three drawers. No fillers. Adjust dimensions before placing.</small>
       <button type="button" onClick={()=>{
        if(editingDraft&&!window.confirm('Replace the unplaced unit with this wardrobe?'))return;
        setDraft({...openWardrobe(),id:crypto.randomUUID(),elevation:String(room.floor?.elevation??0)});
        setActiveUnit(units.length);setShowDoors(true);setView('isometric');
       }}>Start open wardrobe</button>
      </details>}
      {buildTool==='panel'&&active.type==='panel'&&<MultiBendEditor key={active.id+':'+active.width+':'+active.thickness+':'+toolFocus} open={['multi-bend','variable-radius','offset-curve'].includes(toolFocus)} unit={active} onChange={shape=>{
       if(active.locked||!unitDimensions({...active,panelShape:shape})){setNotice('Invalid bend.');return;}
       editActive(unit=>({...unit,panelShape:shape}));setView('isometric');setNotice('Panel curve updated.');
      }} onOffset={offset=>{
       const source=active.panelShape;if(editingDraft||source?.type!=='bend'||!source.arcs||!Number.isFinite(offset))return;
       const arcs=source.arcs.map(a=>{const radius=a.radius+Math.sign(a.radius)*offset;return {radius,length:a.length*Math.abs(radius/a.radius)};});
       if(arcs.some((a,i)=>Math.sign(a.radius)!==Math.sign(source.arcs![i].radius))){setNotice('Offset crosses a curve centre.');return;}
       const width=Number(active.width)*arcs.reduce((n,a)=>n+a.length,0)/source.arcs.reduce((n,a)=>n+a.length,0);
       const result=pasteFurnitureComponent(design,{...active,width:String(width),panelShape:{...source,radius:Math.abs(arcs[0].radius),arcs}},false,()=>crypto.randomUUID());
       if(!result){setNotice('Offset radius is invalid.');return;}setDesign(result.design);setActiveUnit(result.index);setDirty(true);setNotice('Radius-offset copy created beside the drawing. Position it as required.');
      }}/>}
      {(buildTool==='panel'||buildTool==='worktop')&&active.type===buildTool&&<FurnitureProfileEditor key={active.id+':'+active.width+':'+active.height+':'+active.depth+':'+toolFocus} focus={toolFocus} unit={active} onChange={(points:ProfilePoint[]|undefined)=>{
       if(active.locked||active.constructionKind)return;
       const next={...active,...(active.type==='worktop'?{floorOutline:points}:{profileOutline:points})};
       if(!unitDimensions(next)){setNotice('Invalid outline.');return;}
       editActive(unit=>({...unit,...(unit.type==='worktop'?{floorOutline:points}:{profileOutline:points})}));setView('isometric');setNotice(points?'Outline applied.':'Rectangular outline restored.');
      }}/>}
      {(buildTool==='panel'||buildTool==='worktop')&&!editingDraft&&<button type="button" onClick={()=>buildSolid(buildTool)}>Add {buildTool}</button>}
     <label>{active.type==='panel'?'Panel name':active.type==='worktop'?'Worktop name':'Unit name'}<input value={active.componentName??''} maxLength={100} placeholder={active.type==='panel'?'e.g. Left end panel':active.type==='worktop'?'e.g. Island worktop':'e.g. Wall cabinet'} onChange={event=>editActive(unit=>({...unit,componentName:event.target.value}))}/></label>
      {(active.type==='panel'||active.type==='worktop')&&<label>{tr("Material")}<input value={active.material??''} placeholder="e.g. Oak, MFC, MDF" onChange={event=>editActive(unit=>({...unit,material:event.target.value}))}/></label>}

     {active.type!=='panel'&&active.type!=='worktop'&&<label>Inset back thickness (mm)<input type="number" min="1" step="any" value={active.backThickness??active.thickness} onChange={event=>editActive(unit=>({...unit,backThickness:event.target.value}))}/><small>Inset back; shelves recessed 5 mm at front.</small></label>}
     <label>{tr("Unit type")}<select value={active.type} onChange={event=>{
      const preset=fromTemplate(event.target.value as UnitType);
      editActive(current=>({...current,...preset,id:current.id,name:current.name,notes:current.notes,custom:current.custom,pieces:current.pieces,drawers:'0',internalDrawers:undefined,shelfHeights:undefined,
       panelShape:preset.type===current.type?current.panelShape:undefined,panelHoles:preset.type===current.type?current.panelHoles:undefined}));
      setDirty(true);
     }}>{Object.entries(templates).map(([type,preset])=><option key={type} value={type}>{preset.label}</option>)}</select></label>
     {manualDrawingEnabled&&<label>{tr("Layout")}<select value={design.custom?'custom':'preset'} onChange={event=>changeLayout(event.target.value==='custom')}>
      <option value="preset">Preset layout</option><option value="custom">Draw your own</option>
     </select></label>}
     <div className="dj-reference-dimensions">
      {(['height','width','depth','thickness'] as const).filter(key=>(active.type==='panel'?key!=='depth':active.type==='worktop'?key!=='height':true)).map(key=><label key={key}>
       {{width:'Width (mm)',height:active.type==='panel'?'Panel height (mm)':'Carcass height (mm)',depth:'Depth (mm)',thickness:'Panel thickness (mm)'}[key]}
       <input type="number" min={1} max={10000}
        step="any" value={active[key]} onChange={event=>change(key,event.target.value)}/>
      </label>)}
     </div>
     {elevationField()}
     {active.type!=='panel'&&active.type!=='worktop'&&<>
      <label>Unit design<select value={active.sideHeights?'custom':'standard'} onChange={event=>{
       const custom=event.target.value==='custom';
       editActive(unit=>({...unit,sideHeights:custom?{left:unit.height,right:unit.height}:undefined}));
      }}><option value="standard">{tr("Standard unit")}</option><option value="custom">{tr("Custom unit")}</option></select></label>
      {active.sideHeights&&<><div className="dj-reference-dimensions">
       {(['left','right'] as const).map(side=><label key={side}>{side==='left'?'Left':'Right'} side height (mm)
        <input type="number" min={Number(active.thickness)||1} max="10000" step="any" value={active.sideHeights?.[side]??''}
         onChange={event=>{const value=event.target.value;editActive(unit=>({...unit,sideHeights:{left:unit.height,right:unit.height,...unit.sideHeights,[side]:value}}));}}/>
       </label>)}
      </div><small>Both sides start at the carcass base. The top, back and doors follow the carcass height.</small></>}
     </>}
     </section>
     {buildTool==='edging'&&workspacePanel==='build'&&<section className="dj-quick-fields" aria-label="Component edging">
      {activeSize&&(!emptyLayout||editingDraft)?<EdgingPicker key={activeUnit} unit={active} size={activeSize} fillers={plan?.fillers.filter(f=>f.owner===activeUnit)??[]} onChange={(part,edge,size)=>{
       editActive(unit=>{
        const edging={...unit.edging};
        const sizes={...edging[part]};
        if(size)sizes[edge]=size;
        else delete sizes[edge];
        if(Object.keys(sizes).length)edging[part]=sizes;
        else delete edging[part];
        return {...unit,edging};
       });
      }}/>:<p>Add a valid unit, panel or worktop to specify edging.</p>}
     </section>}
     {(buildTool==='finishes'||buildTool==='handles')&&workspacePanel==='build'&&<section className="dj-quick-fields" aria-label="Component finishes">
      {multiMode&&batchCount>0&&<small>Applying the finish to {batchCount} selected pieces.</small>}{multiMode&&!batchCount?<p>Select pieces first.</p>:emptyLayout&&!editingDraft?<p>Add a unit, panel or worktop to apply a finish.</p>:<FinishPicker key={activeUnit+':'+active.id+':'+buildTool+':'+toolFocus} initialTarget={buildTool==='handles'?'handle':toolFocus==='material-front'?'front':'body'} unit={active} onNameChange={(target,name)=>editSelectedFinish(unit=>({...unit,finishNames:{...unit.finishNames,[target]:name||undefined}}))} onChange={(target,id)=>{
       editSelectedFinish(unit=>({...unit,finishes:{...unit.finishes,[target]:id||undefined},...(id&&unit.finishImages?.[target]?{finishImages:{...unit.finishImages,[target]:undefined}}:{})}));
       setView('isometric');
      }} onImageChange={(target,image)=>{
       editSelectedFinish(unit=>({...unit,finishImages:{...unit.finishImages,[target]:image}}));
       setView('isometric');
      }}/>}
     </section>}
     {buildTool==='fixings'&&<section className="dj-quick-fields" aria-label="Component fixings">
      <label className="dj-reference-check dj-animated-switch"><input type="checkbox" role="switch" checked={showFixings} onChange={event=>{setShowFixings(event.target.checked);if(event.target.checked)setView('isometric');}}/> Show orange fixings (X-ray)</label>
      <label className="dj-reference-check dj-animated-switch"><input type="checkbox" role="switch" checked={fixingsAllUnits} onChange={event=>{setFixingsAllUnits(event.target.checked);if(event.target.checked)previewFixings(fixingFocus);}}/> Show all units and panels</label>
      {connector&&hardwareCabinet&&<section className="cabtrix-connector-settings"><label>{connector.kind==='screw'?'Length / diameter':'Connector'}<select value={fixingChoice} onChange={e=>setFixingChoice(e.target.value)}>{fixingCatalog.filter(f=>f.kind===connector.kind&&f.zones.includes(connector.zone)).map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>{connector.kind==='screw'&&<><label>Corner offset <output>60 mm</output></label><label>Countersink <output>2 mm</output></label></>}<button type="button" disabled={!fixingChoice} onClick={()=>changeFixings({[connector.zone]:fixingChoice},connector.zone)}>Apply to unit</button></section>}
      <small>All screw heads are countersunk 2 mm. Screw rows are not staggered.</small><label>Highlight<select value={fixingFocus} onChange={event=>previewFixings(event.target.value as 'all'|FixingZone)}>
       <option value="all">All fixings equally</option>
       {fixingZones.map(zone=><option key={zone.id} value={zone.id}>{zone.label}</option>)}
      </select></label>
      <label>Component<select value={(!emptyLayout||editingDraft)?activeUnit:''} onChange={event=>{if(event.target.value!=='')setActiveUnit(Number(event.target.value));}}>
       {emptyLayout&&!editingDraft&&<option value="">Select a component</option>}
       {units.map((unit,index)=><option key={index} value={index}>{unit.componentName?.trim()||(unit.type==='panel'?'Panel ':unit.type==='worktop'?'Worktop ':'Unit ')+(index+1)}</option>)}
       {draft&&<option value={units.length}>New {draft.type==='panel'?'panel':draft.type==='worktop'?'worktop':'cabinet'}</option>}
      </select></label>
      {(!emptyLayout||editingDraft)&&!hardwareCabinet?<>
       <small>Choose the fixing and quantity independently for each edge or face of this component. Fixings are evenly spaced in millimetres. All screws are countersunk 2 mm into their entry face. Screw lengths adjust for thicker boards; opposing screws in separate gables start on their own joining faces. No other component is changed.</small>
       {panelFixingEdges.filter(edge=>edge!=='front'&&edge!=='back').map(edge=>{const setting=active.fixings?.panelEdges?.[edge],choices=panelFixingChoices(edge),families=Array.from(new Set(choices.map(f=>f.family)));return <fieldset key={edge} className="dj-reference-dimensions"><legend>{edge==='top'?(active.type==='worktop'?'Rear edge':'Top edge'):edge==='bottom'?(active.type==='worktop'?'Front edge':'Bottom edge'):edge==='left'?'Left edge':'Right edge'}</legend><label>Fixing<select value={setting?.id??'none'} onChange={event=>changePanelFixings(edge,{id:event.target.value})}><option value="none">No fixings</option>{families.map(family=><optgroup key={family} label={family}>{choices.filter(f=>f.family===family).map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</optgroup>)}</select></label><QuantityStepper label={tr("Quantity")} disabled={!setting?.id||setting.id==='none'} value={setting?.count??2} onChange={count=>changePanelFixings(edge,{count})}/></fieldset>;})}
       {(['front','back'] as const).map(face=>{const rows=panelFaceRows(face),choices=panelFixingChoices(face),families=Array.from(new Set(choices.map(f=>f.family))),span=active.type==='worktop'?activeSize?.depth??0:activeSize?.height??0,w=activeSize?.width??0;return <fieldset key={face} className="dj-quick-fields"><legend>{face==='front'?(active.type==='worktop'?'Top face':'Front face'):(active.type==='worktop'?'Bottom face':'Back face')}</legend><small>Add lower, middle or upper rows, or as many custom rows as needed. Presets align to adjoining boards when available. Adjust each row’s fixing, quantity and centre position in millimetres.</small>{rows.map((row,index)=>{const change=(patch:Partial<PanelFaceRow>)=>setPanelFaceRows(face,rows.map((r,i)=>i===index?{...r,...patch}:r));return <fieldset key={row.key} className="dj-reference-dimensions"><legend>Joint row {index+1}</legend><label>Fixing<select value={row.id} onChange={event=>change({id:event.target.value})}><option value="none">No fixings</option>{families.map(family=><optgroup key={family} label={family}>{choices.filter(f=>f.family===family).map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</optgroup>)}</select></label><QuantityStepper label={tr("Quantity")} value={row.count} onChange={count=>change({count})}/><label>{active.type==='worktop'?'Depth from front (mm)':'Height from bottom (mm)'}<input type="number" step=".05" min="0" max={span} value={row.at} onChange={event=>change({at:Math.max(0,Math.min(span,Number(event.target.value)))})}/></label><label>Row start from left (mm)<input type="number" step=".05" min="0" max={w} value={row.start??Math.min(37,w/3)} onChange={event=>change({start:Math.max(0,Math.min(w,Number(event.target.value)))})}/></label><label>Row end from left (mm)<input type="number" step=".05" min="0" max={w} value={row.end??w-Math.min(37,w/3)} onChange={event=>change({end:Math.max(0,Math.min(w,Number(event.target.value)))})}/></label><button type="button" onClick={()=>setPanelFaceRows(face,rows.filter((_,i)=>i!==index))}>Remove row</button></fieldset>;})}<div className="dj-reference-actions">{(['lower','middle','upper'] as const).map(preset=><button type="button" key={preset} onClick={()=>addPanelFaceRow(face,preset)}>Add {preset} row</button>)}</div><button type="button" onClick={()=>{const occupied=rows.map(r=>r.at);const pos=Array.from({length:21},(_,i)=>span*(i+1)/22).sort((a,b)=>Math.min(...occupied.map(y=>Math.abs(b-y)),span)-Math.min(...occupied.map(y=>Math.abs(a-y)),span))[0]??span/2;setPanelFaceRows(face,[...rows,{key:Date.now().toString(36)+':'+rows.length,id:'screw-60',count:2,at:Math.round(pos*20)/20}]);}}>Add custom joint row</button></fieldset>;})}
       {editingDraft&&<small>Place the component to see its fixings in 3D.</small>}
       {activeSize&&<><strong>Fixing quantities</strong>{fixingSchedule(active,activeSize,plan?.items[activeUnit],plan?.items).map(row=><div key={row.panelEdge+':'+row.id} style={{display:'flex',justifyContent:'space-between',gap:8}}><small>{row.panelEdge} · {row.label}</small><strong>{row.quantity}</strong></div>)}{fixingWarnings(active,activeSize,plan?.items[activeUnit],plan?.items).map(warning=><small key={warning} role="status">{warning}</small>)}</>}
      </>:hardwareCabinet?<>
       {fixingZones.map(zone=>{
        const entries=fixingCatalog.filter(fixing=>fixing.zones.includes(zone.id));
        const families=Array.from(new Set(entries.map(fixing=>fixing.family)));
        return <label key={zone.id}>{zone.label}<select value={fixingId(active,zone.id)} onChange={event=>changeFixings({[zone.id]:event.target.value},zone.id)}>
         <option value="none">No fixings</option>
         {families.map(family=><optgroup key={family} label={family}>{entries.filter(fixing=>fixing.family===family).map(fixing=><option key={fixing.id} value={fixing.id}>{fixing.label}</option>)}</optgroup>)}
        </select></label>;
       })}
       <div className="dj-reference-dimensions">
        {fixingCountFields.map(field=><QuantityStepper key={field.id} label={field.label} value={fixingCount(active,field.id)} onChange={count=>changeFixings({[field.id]:count},field.zone)}/>)}
        <QuantityStepper label={tr("Screws per leg")} min={1} max={4} value={active.fixings?.legCount??4} onChange={count=>changeFixings({legCount:count},'legs')}/>
       </div>
       {shelfKeys.length>0&&<details><summary>Adjust an individual shelf</summary>
        {shelfKeys.map((key,index)=><fieldset className="dj-reference-dimensions" key={key}>
         <legend>Shelf {index+1}</legend>
         {(['left','right'] as const).map(side=><label key={side}>{side==='left'?'Left side':'Right side'}<select value={active.fixings?.shelfCounts?.[key]?.[side]??''} onChange={event=>changeShelfFixings(key,side,event.target.value)}>
          <option value="">Cabinet default ({fixingCount(active,side==='left'?'shelfLeftCount':'shelfRightCount')})</option>
          {countOptions.map(count=><option key={count}>{count}</option>)}
         </select></label>)}
        </fieldset>)}
       </details>}
       <button type="button" disabled={editingDraft||!units.length} onClick={applyFixingsToAll}>Apply cabinet defaults to all cabinets</button>
       {editingDraft&&<small>Place the new cabinet to see its fixings in 3D.</small>}
       {activeSize&&<><strong>Fixing quantities</strong>{fixingSchedule(active,activeSize,plan?.items[activeUnit],plan?.items).map(row=><div key={row.zone+row.id} style={{display:'flex',justifyContent:'space-between',gap:8}}><small>{fixingZones.find(zone=>zone.id===row.zone)?.label} · {row.label}</small><strong>{row.quantity}</strong></div>)}{fixingWarnings(active,activeSize,plan?.items[activeUnit],plan?.items).map(warning=><small key={warning} role="status">{warning}</small>)}</>}
      </>:<p>Add or select a unit, panel or worktop to configure its fixings.</p>}
     </section>}
     <section hidden={buildTool!=='holes'}>
      {(active.type==='panel'||active.type==='worktop')?<PanelHoles key={editingDraft?'draft:'+active.id:'placed:'+activeUnit} panel={active} onChange={panelHoles=>editActive(unit=>({...unit,panelHoles}))}/>
       :<p>{'Select a panel or worktop to add through-holes.'}</p>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='doors'}>
      {!hardwareCabinet&&<p>Select a cabinet to add doors.</p>}
      {hardwareCabinet&&!active.custom&&<button type="button" onClick={()=>openDoorDesigner(activeUnit)}>{Number(active.doors)>0?'Edit door design':'Design doors'}</button>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='drawers'}>
      {!hardwareCabinet&&<p>Select a cabinet to add drawers.</p>}
      {hardwareCabinet&&activeSize&&<><button type="button" onClick={()=>openDrawerDesigner(activeUnit)}>{Number(active.drawers)>0?'Edit drawer stack':'Design drawer stack'}</button>
       {Number(active.drawers)>0&&<><div className="dj-reference-actions"><button type="button" onClick={()=>active.drawerGroups?.length?openDrawerDesigner(activeUnit):stageDrawerStack({design:initialDrawerStack(active,activeSize),sourceIndex:activeUnit,sourceId:active.id},activeUnit)}>{active.drawerGroups?.length?'Move / edit fitting':'Move stack'}</button><button type="button" onClick={deleteDrawerStack}>{active.drawerGroups?.length?'Remove all fittings':'Remove stack'}</button></div>
        <DrawerOperation unit={active} size={activeSize} onChange={editActive} onPreview={()=>setShowDoors(true)}/>
        <details><summary>Advanced hardware settings</summary><FrontOperation unit={active} size={activeSize} kind="drawer" onChange={editActive} onPreview={()=>setShowDoors(true)}/></details></>}
      </>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='doors'}>
     {buildTool==='doors'&&hardwareCabinet&&!active.custom&&!active.rakedTop&&!active.doorLayout?.frame&&Number(active.doors)>0&&<details className="dj-quick-fields" open={toolFocus==='door-motion'||undefined}><summary>Custom door style and movement</summary>
      <label className="dj-reference-check"><input type="checkbox" checked={!!active.furnitureDoorPreview} onChange={e=>{editActive(u=>({...u,furnitureDoorPreview:e.target.checked?{mode:'swing',style:'flat',open:0}:undefined}));previewMotion();}}/> Use custom geometric door preview</label>
      {active.furnitureDoorPreview&&<><label>Front style<select value={active.furnitureDoorPreview.style} onChange={e=>{editActive(u=>({...u,furnitureDoorPreview:{...u.furnitureDoorPreview!,style:e.target.value as FurnitureDoorStyle}}));previewMotion();}}><option value="flat">Flat</option><option value="glass">Glass frame</option><option value="fluted">Fluted</option><option value="curved">Curved</option></select></label>
       {active.furnitureDoorPreview.style==='curved'&&<label>Curve radius (mm)<input type="number" step=".05" min="1" defaultValue={active.furnitureDoorPreview.curveRadius??Number(active.width)} onBlur={e=>{const radius=Number(e.target.value);if(Number.isFinite(radius)&&radius>0)editActive(u=>({...u,furnitureDoorPreview:{...u.furnitureDoorPreview!,curveRadius:radius}}));}}/></label>}
       <label>Mechanism<select value={active.furnitureDoorPreview.mode} onChange={e=>{editActive(u=>({...u,furnitureDoorPreview:{...u.furnitureDoorPreview!,mode:e.target.value as FurnitureDoorMode,open:0}}));previewMotion();}}><option value="swing">Swing</option><option value="slide">Sliding</option><option value="fold">Bi-fold</option><option value="pocket">Pocket</option><option value="lift">Lift-up</option></select></label>
       <label>Open {active.furnitureDoorPreview.open}%<input type="range" min="0" max="100" value={active.furnitureDoorPreview.open} onChange={e=>{editActive(u=>({...u,furnitureDoorPreview:{...u.furnitureDoorPreview!,open:Number(e.target.value)}}));previewMotion();}}/></label>
       <small>Geometric movement only. Tracks, hardware clearance and production machining require separate validation. Switch off to restore the normal hinged design.</small></>}
     </details>}
     {buildTool==='doors'&&hardwareCabinet&&activeSize&&!active.furnitureDoorPreview&&<FrontOperation unit={active} size={activeSize} kind="door" onChange={editActive} onPreview={previewMotion}/>}
     {hardwareCabinet&&!active.doorLayout&&(doorCount===1||doorCount===2)&&<div className="dj-reference-dimensions">
      {Array.from({length:doorCount},(_,index)=><label key={index}>
       {doorCount===1?'Door opening side':index===0?'Left door opening side':'Right door opening side'}
       <select value={doorHandleSide(active,index)==='left'?'right':'left'} onChange={event=>{
        const side:HandleSide=event.target.value==='left'?'right':'left';
        editActive(unit=>{
         const doorHandles:NonNullable<ReferenceDesign['doorHandles']>=[...unit.doorHandles??[]];
         doorHandles[index]=side;
         return {...unit,doorHandles};
        });
       }}><option value="left">{tr("Left side")}</option><option value="right">{tr("Right side")}</option></select>
      </label>)}
     </div>}
      </section>
     <section className="dj-quick-fields" hidden={buildTool!=='trim'}>
 {active.type==='panel'||active.type==='worktop'?<p>Select a cabinet for trim and recessed top lighting.</p>:<>
 <label><input type="checkbox" checked={!!active.trim?.plinth||!!coveredByPlinth} disabled={!!coveredByPlinth} onChange={e=>{const checked=e.target.checked;editActive(u=>({...u,legHeight:checked&&!(Number(u.legHeight)>0)?'100':u.legHeight,trim:{...u.trim,plinth:checked,continuousPlinth:checked?u.trim?.continuousPlinth:false}}));}}/> {tr("Front plinth")}</label>
 {coveredByPlinth&&activePlinthRun?<><small>Covered by a continuous plinth from Unit {activePlinthRun.ownerIndex+1} ({shelfMm(activePlinthRun.length)} mm).</small><button type="button" onClick={()=>setActiveUnit(activePlinthRun.ownerIndex)}>Edit continuous plinth</button></>:<>
 {active.trim?.plinth&&<label><input type="checkbox" checked={!!active.trim.continuousPlinth} onChange={e=>{const checked=e.target.checked;editActive(u=>({...u,trim:{...u.trim,continuousPlinth:checked}}));}}/> Continue plinth across adjacent units</label>}
 {active.trim?.plinth&&active.trim.continuousPlinth&&<small>{activePlinthRun?.draw?'One '+shelfMm(activePlinthRun.length)+' mm plinth across '+activePlinthRun.members.length+' units.':'Continues across touching straight units with matching plinth height and base level.'}</small>}
 </>}
 {active.trim?.plinth&&!coveredByPlinth&&<label>Plinth setback (mm)<input type="number" min="0" max={Math.max(0,Number(active.depth)-Number(active.thickness))} value={active.trim.setback??50} onChange={e=>{const v=Math.max(0,Math.min(Number(active.depth)-Number(active.thickness),Number(e.target.value)||0));editActive(u=>({...u,trim:{...u.trim,setback:v}}));}}/></label>}
 {active.trim?.plinth&&!coveredByPlinth&&<label>Plinth thickness (mm)<input type="number" min="1" max="60" step=".5" value={active.trim.plinthThickness??active.thickness} onChange={e=>{const v=Math.max(1,Math.min(60,Number(e.target.value)||1));editActive(u=>({...u,trim:{...u.trim,plinthThickness:v}}));}}/></label>}
 <label>Plinth height (mm)<input type="number" min="0" max="1000" value={active.legHeight??0} onChange={e=>{const v=Math.max(0,Math.min(1000,Number(e.target.value)||0));editActive(u=>({...u,legHeight:String(v)}));}}/></label>
 <label>Cornice height (mm; 0 = off)<input type="number" min="0" max="200" value={active.trim?.cornice??0} onChange={e=>{const v=Math.max(0,Math.min(200,Number(e.target.value)||0));editActive(u=>({...u,trim:{...u.trim,cornice:v}}));}}/></label>
 {Number(active.trim?.cornice)>0&&<>
 <label>Cornice profile<select value={active.trim?.corniceProfile??'stepped'} onChange={e=>{const v=e.target.value as 'square'|'stepped'|'cove'|'round'|'ogee';editActive(u=>({...u,trim:{...u.trim,corniceProfile:v}}));}}><option value="square">Square</option><option value="stepped">Stepped</option><option value="cove">Concave cove</option><option value="round">Convex round</option><option value="ogee">Ogee / S curve</option></select></label>
 <label>Cornice projection (mm)<input type="number" min="1" max="200" value={active.trim?.corniceProjection??30} onChange={e=>{const v=Math.max(1,Math.min(200,Number(e.target.value)||1));editActive(u=>({...u,trim:{...u.trim,corniceProjection:v}}));}}/></label></>}
 <label>{tr("Door style")}<select value={active.trim?.doorStyle??'flat'} onChange={e=>{const v=e.target.value as 'flat'|'shaker'|'framed';editActive(u=>({...u,trim:{...u.trim,doorStyle:v}}));}}><option value="flat">{tr("Flat")}</option><option value="shaker">Shaker</option><option value="framed">{tr("Framed")}</option></select></label>
 <label><input type="checkbox" checked={!!active.trim?.led} onChange={e=>{const v=e.target.checked;editActive(u=>({...u,trim:{...u.trim,led:v}}));}}/> Recessed LED in underside of top panel</label>
 {active.trim?.led&&<>
 {([['grooveWidth','Groove width (mm)',12],['grooveDepth','Groove depth (mm)',6],['grooveOffset','Distance from front (mm)',35]] as const).map(([k,label,initial])=><label key={k}>{label}<input type="number" min={k==='grooveOffset'?0:0.5} step="0.5" value={active.trim?.[k]??initial} onChange={e=>{const v=Number(e.target.value);editActive(u=>({...u,trim:{...u.trim,[k]:v}}));}}/></label>)}
 <label>Light colour<select value={active.trim.temperature??3000} onChange={e=>{const v=Number(e.target.value);editActive(u=>({...u,trim:{...u.trim,temperature:v}}));}}><option value={3000}>Warm white</option><option value={4000}>Neutral white</option><option value={6000}>Cool white</option></select></label>
 <small>Full internal width. Groove must fit within panel depth and leave material above it.</small>
 </>}
 </>}
 </section>
     <section className="dj-quick-fields" hidden={buildTool!=='legs'}>{(active.type==='panel'||active.type==='worktop')?<p>Select a cabinet to add legs.</p>:<div className="dj-reference-dimensions"><button type="button" onClick={()=>editActive(unit=>({...unit,legHeight:Number(unit.legHeight)>0?'0':'100'}))}>{Number(active.legHeight)>0?'Remove legs':'Add legs'}</button>{Number(active.legHeight)>0&&<label>{tr("Leg height (mm)")}<input type="number" min="1" max="1000" key={'leg-height:'+activeUnit+':'+active.legHeight} defaultValue={active.legHeight} inputMode="decimal" step=".05" disabled={Boolean(active.locked)} onBlur={event=>{const value=Number(event.currentTarget.value);if(!event.currentTarget.value.trim()||!Number.isFinite(value)||value<1||value>1000){event.currentTarget.value=active.legHeight??'100';return;}editActive(unit=>({...unit,legHeight:String(value)}));}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/></label>}<strong>Total height: {shelfMm(Math.max(Number(active.height),Number(active.sideHeights?.left||0),Number(active.sideHeights?.right||0))+(Number(active.legHeight)||0))} mm</strong></div>}
</section>
      <section className="dj-quick-fields" hidden={buildTool!=='hanging-rail'}>
       {activeSize&&!activeSize.solid&&(!emptyLayout||editingDraft)?<>
        {!active.hangingRail?<button type="button" className="dj-reference-primary" onClick={()=>{const rail=defaultHangingRail(active,activeSize);if(!rail){setNotice('No clear space for a hanging rail in this unit.');return;}editActive(unit=>({...unit,hangingRail:rail}));setShowDoors(false);setNotice('');}}>{tr("Add hanging rail")}</button>:<>
          {(['fromTop','fromFront'] as const).map(key=><label key={key}>{tr(key==='fromTop'?'Rail centre from top (mm)':'Rail centre from front (mm)')}
           <input type="number" inputMode="decimal" min="0" step=".05" key={activeUnit+':'+key+':'+active.hangingRail![key]} defaultValue={active.hangingRail![key]} onFocus={event=>event.currentTarget.select()} onBlur={event=>{
            const value=Number(event.currentTarget.value),previous=active.hangingRail!;
            const rail={...previous,[key]:value};
            if(!event.currentTarget.value.trim()||!hangingRailLayout({...active,hangingRail:rail},activeSize)){event.currentTarget.value=String(previous[key]);setNotice('Rail must fit clear of the cabinet panels, shelves and dividers.');return;}
            editActive(unit=>({...unit,hangingRail:rail}));setNotice('');
           }} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/></label>)}
          {hangingRailLayout(active,activeSize)?<small>{tr("Rail length")}: {shelfMm(hangingRailLayout(active,activeSize)!.length)} mm · Ø{HANGING_RAIL_DIAMETER} mm · 2 {tr("end mounts")}</small>:<p>{tr("Rail no longer fits. Adjust its position or remove it.")}</p>}
          <details open><summary>{tr("Mounting holes (CNC)")}</summary>
           <small>4 blind holes · 2 per gable · {HANGING_RAIL_MOUNT_PITCH} mm centres. Pilot size is a generic starting value: verify against the actual mounts and screws before machining.</small>
           {(['pilotDiameter','pilotDepth'] as const).map(key=>{const initial=key==='pilotDiameter'?HANGING_RAIL_PILOT_DIAMETER:HANGING_RAIL_PILOT_DEPTH;const stored=active.hangingRail![key]??initial;return <label key={key}>{tr(key==='pilotDiameter'?'Pilot diameter (mm)':'Blind depth (mm)')}
            <input type="number" inputMode="decimal" min=".05" step=".05" max={key==='pilotDepth'?activeSize.thickness-.05:8} key={activeUnit+':'+key+':'+stored} defaultValue={stored} onFocus={event=>event.currentTarget.select()} onBlur={event=>{
             const value=Number(event.currentTarget.value),max=key==='pilotDepth'?activeSize.thickness-.05:8;
             if(!event.currentTarget.value.trim()||!Number.isFinite(value)||value<=0||value>max){event.currentTarget.value=String(stored);setNotice('Pilot diameter must be 0–8 mm and blind depth must be less than the panel thickness.');return;}
             editActive(unit=>unit.hangingRail?({...unit,hangingRail:{...unit.hangingRail,[key]:value}}):unit);setNotice('');
            }} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/></label>;})}
          </details>
          <button type="button" onClick={()=>setShowDoors(current=>!current)}>{tr(showDoors?'Show inside':'Show doors / drawers')}</button>
          <button type="button" onClick={()=>{editActive(unit=>({...unit,hangingRail:undefined}));setNotice('');}}>{tr("Remove hanging rail")}</button>
         </>}
        </>:<p>{tr("Select a cabinet to add a hanging rail.")}</p>}
      </section>
     <section className="dj-quick-fields" hidden={buildTool!=='shelves'}>
     {active.type!=='panel'&&active.type!=='worktop'&&!design.custom&&<label>{tr("Shelves")}<input type="number" min="0" max="20" step="1" value={active.shelves} onChange={event=>change('shelves',event.target.value)}/></label>}
     {!active.custom&&Number.isInteger(Number(active.shelves))&&Number(active.shelves)>0&&Number(active.shelves)<=20&&<details><summary>{tr("Shelf positions (mm)")}</summary><p>Change a clear spacing or centre height to lock that shelf. The remaining unlocked shelves automatically redistribute between fixed positions. Clear an input to unlock, or reset all positions.</p>
      <div className="dj-reference-dimensions">{Array.from({length:Number(active.shelves)},(_,i)=>{
       const count=Number(active.shelves),slot=count-1-i,t=Number(active.thickness);
       const stored=active.shelfHeights?.[slot]??'';
       const rows=shelfMeasurements(active,false),actual=rows[i];
       const previous=i?rows[i-1]?.centre:0;
       const commit=(value:string,spacing:boolean,ground=false)=>{
        if(value&&!Number.isFinite(Number(value)))return;
        if(value&&spacing&&(Number(value)<0||previous===undefined))return;
        const centre=spacing?(actual?actual.centre-actual.clearGap+Number(value):previous!+Number(value)+(i?t:1.5*t)):Number(value)-(ground?carcassBase:0);
        if(value&&(!Number.isFinite(centre)||centre<0))return;
        if(value&&actual&&Math.abs(centre-actual.centre)<.011)return;
        const shelfHeights=Array.from({length:Number(active.shelves)},(_,j)=>j===slot?(value?String(centre+t/2):''):active.shelfHeights?.[j]??'');
        const nextSize=unitDimensions({...active,shelfHeights});if(!nextSize||(activeSize?.shelvesAboveDrawers&&!nextSize.shelvesAboveDrawers)){setNotice('That shelf position does not fit within the cabinet or existing shelf spacing.');return;}
        editActive(unit=>({...unit,shelfHeights}));setNotice('');
       };
       return <div key={i} className="dj-reference-shelf-row">
        <strong>Shelf {i+1} · {stored?'Locked':'Auto'}</strong>
        <label>Clear gap below<input type="number" inputMode="decimal" min="0" step="any" key={'gap:'+slot+':'+stored+':'+actual?.clearGap} defaultValue={actual?shelfMm(actual.clearGap):''} onFocus={event=>event.currentTarget.select()} onBlur={event=>commit(event.target.value,true)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>
        <label>Centre from base<input type="number" inputMode="decimal" min="0" step="any" key={'centre:'+slot+':'+stored+':'+actual?.centre} defaultValue={actual?shelfMm(actual.centre):stored?shelfMm(Number(stored)-t/2):''} onFocus={event=>event.currentTarget.select()} onBlur={event=>commit(event.target.value,false)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>
        {activeSize&&<label>{tr("Centre from top (mm)")}<input type="number" inputMode="decimal" min="0" max={activeSize.height} step=".05" key={'top:'+slot+':'+stored+':'+activeSize.height+':'+actual?.centre} defaultValue={actual?shelfMm(activeSize.height-actual.centre):''} onFocus={event=>event.currentTarget.select()} onBlur={event=>{const value=event.currentTarget.value;const distance=Number(value);if(!value.trim()){commit('',false);return;}if(!Number.isFinite(distance)||distance<0||distance>activeSize.height){setNotice('That shelf position does not fit within the cabinet or existing shelf spacing.');}else{commit(String(activeSize.height-distance),false);}event.currentTarget.value=actual?String(shelfMm(activeSize.height-actual.centre)):'';}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>}
        <label>Centre from ground (mm)<input type="number" inputMode="decimal" min={carcassBase} step=".05" key={'ground:'+slot+':'+stored+':'+carcassBase+':'+actual?.centre} defaultValue={actual?shelfMm(actual.centre+carcassBase):''} onFocus={event=>event.currentTarget.select()} onBlur={event=>{commit(event.target.value,false,true);event.target.value=actual?String(shelfMm(actual.centre+carcassBase)):'';}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>
        {actual&&<small>Centre spacing: {shelfMm(actual.spacing)} mm · {active.thickness} mm thick</small>}
        {stored&&<button type="button" onClick={()=>editActive(unit=>({...unit,shelfHeights:Array.from({length:count},(_,j)=>j===slot?'':unit.shelfHeights?.[j]??'')}))}>Unlock shelf</button>}
       </div>;
      })}</div><button type="button" onClick={()=>editActive(unit=>({...unit,shelfHeights:undefined}))}>Reset equal spacing</button></details>}
     </section>
     <section className="dj-quick-fields" hidden={buildTool!=='details'}>
      <label>{tr("Project name")}<input key={design.name} defaultValue={design.name} maxLength={100} onBlur={event=>{
       const name=event.currentTarget.value.trim();
       if(name&&name!==design.name)change('name',name);
       else event.currentTarget.value=design.name;
      }}/></label>
      <label>{tr("Job notes")}<textarea value={design.notes} maxLength={360} rows={3} onChange={event=>change('notes',event.target.value)}/></label>
     </section>
    </>}
    </fieldset>
    <section className="dj-quick-drawing" aria-label="Drawing workspace">
     {manualDrawingEnabled&&design.custom&&<div className="dj-reference-custom">
      <div className="dj-reference-actions" aria-label="Drawing tools">
       {Object.entries(layoutTools).map(([key,title])=><button type="button" key={key} disabled={!size||busy||emptyLayout}
        aria-pressed={key===tool&&view==='front'} onClick={()=>{
         setTool(key as PieceType);
         setView('front');
         setShowDoors(key==='door');
        }}>{title}</button>)}
      </div>
     </div>}
     {!roomPlan&&hiddenIndices.length>0&&<div className="dj-hidden-objects-status"><span>{hiddenIndices.length} hidden</span><button type="button" onClick={()=>{setHiddenIndices([]);chooseView(view);}}>Show all</button></div>}
     {displayGeometry&&(()=>{
      const {size,plan,design:visibleDesign}=displayGeometry;
      const preview=<ArchitecturalPlan key="architectural-plan" room={visibleDesign.room??emptyRoom()} layout={plan}
       reviewHighlight={reviewHighlight} selection={roomSelection} activeUnit={activeUnit} editable={!busy} onChange={editRoom}
       onSelect={id=>{setReviewHighlight(false);setRoomSelection(id);setMultiMode(false);setMultiIndices([]);}} onSelectUnit={index=>{setReviewHighlight(false);selectWorkspaceUnit(index);setWorkspacePanel(null);}}
       onMoveRoom={moveRoom} onMoveUnit={moveUnit}
       onProperties={id=>{if(id)selectRoomPart(id);else{setBuildTool('room');setWorkspacePanel('build');}}}
       projectName={design.name} getFitSpans={wall=>wallFitSpans(design,activeUnit,wall)} onFitUnit={(wall,start,end)=>{if(draft||pendingDrawerStack)return 'Place or discard the unfinished draft first.';if(units[activeUnit]?.constructionKind==='under-stairs'&&!window.confirm('Regenerate the under-stairs assembly to the measured span? Custom machining and drawers are not overwritten.'))return 'Fit cancelled.';const result=autoFitWallSpan(design,activeUnit,wall,start,end,()=>crypto.randomUUID());if(result.design){setDesign(result.design);setDirty(true);setRoomSelection(null);if(units[activeUnit]?.constructionKind)setActiveUnit(0);return;}return result.error??'Unable to fit.';}}
       onRender={()=>{setWorkspacePanel(null);editRoom(r=>({...r,transparentWalls:false}));setTransparentWalls(false);openRoomView('isometric');setInteriorRequest(v=>v+1);}}
       onInsert={()=>{setBuildTool('insert');setWorkspacePanel('build');}} on3D={()=>{setWorkspacePanel(null);openRoomView('isometric');}}
       onFloor={id=>{editRoom(r=>switchFloor(r,id));setRoomSelection(null);}}/>;
      return (!roomPlan||pendingDrawerStack)?<Workspace3D radiusRequest={radiusRequest} sectionCut={sectionCut} reviewHighlight={reviewHighlight} interiorRequest={interiorRequest} seamOffset={seamOffset} placementSnap={magnetic?placementSnap:'off'} drawerStage={pendingDrawerStack} onPlaceDrawerStack={(index,offset)=>{if(pendingDrawerStack)placeDrawerStack(pendingDrawerStack,index,offset);}} onDrawerStageError={setNotice} onCancelDrawerStage={()=>{setPendingDrawerStack(null);setNotice('Drawer placement cancelled.');}} onEditDrawerStage={()=>{if(pendingDrawerStack){const stage=prepareDrawerStage(pendingDrawerStack);setDrawerDesigner({index:activeUnit,sourceIndex:stage.sourceIndex,draft:stage.design});setWorkspacePanel('drawer-designer');}}} onSeparateDrawerStage={()=>{if(!pendingDrawerStack)return;const separate=separateNewDrawerStage(pendingDrawerStack);if(separate){setPendingDrawerStack(separate);setNotice('New fitting separated. Place it in any clear cabinet opening.');}}} onPlaceDrawerStackSelected={()=>{if(pendingDrawerStack)placeDrawerStack(pendingDrawerStack,activeUnit);}} cameraAngle={view} cameraRequest={cameraRequest} hiddenIndices={hiddenIndices} toolbarHost={toolbarHost} transformHost={transformHost} contextMenuItems={contextItems.filter(id=>contextAllowed(undefined,id)&&(!specialConstruction||!['project:pdf','project:dxf','project:xml','project:bpp','project:cutting','project:stickers','dissect','build:production','build:holes'].includes(id)))} onEditOptions={()=>setWorkspacePanel('context-options')} onContextTool={contextTool} onToggleLock={toggleLock} onDuplicateObject={duplicateObject} onDeleteObject={removeObject} room={design.room} roomSelection={roomSelection} onSelectRoomDoor={selectRoomPart} onToggleRoomDoor={id=>{editRoom(r=>({...r,objects:r.objects?.map(o=>o.id===id&&o.roomDoor?{...o,roomDoor:{...o.roomDoor,angle:o.roomDoor.angle>0?0:90}}:o)}));}} captureRef={captureRef} plan={plan} activeUnit={activeUnit} draft={buildTool==='room-door'||room.objects?.some(o=>o.id===roomSelection&&o.roomDoor)?null:draft} showDoors={pendingDrawerStack?false:showDoors} transparentWalls={transparentWalls} showFixings={showFixings} fixingFocus={fixingFocus} fixingsAllUnits={fixingsAllUnits} editable={!busy&&validWall}
       showUnitAxes={showUnitAxes} onToggleUnitAxes={()=>{setShowUnitAxes(value=>!value);setDirty(true);}}
       measurements={design.measurements??[]} onAddMeasurement={addMeasurement} onDeleteMeasurement={deleteMeasurement} onEditMeasurement={editMeasuredDimension}
       onResize={resizeUnit} onEditDimensions={editDimensions} onFlip={flipUnit} onElevate={elevateUnit} onPlaceOnTop={placeOnTop} onUpsideDown={flipUpsideDown} onRadius={changeRadius} onSelect={selectWorkspaceUnit} selectedIndices={grouping?groupSelection:multiMode?multiIndices:undefined} multiSelect={grouping||multiMode} onDeselect={()=>{setContextDockOpen(false);if(multiMode)setMultiIndices([]);}} onMove={moveUnit} onOpenLegs={index=>{if(!toolAllowed(undefined,'legs'))return;setActiveUnit(index);setBuildTool('legs');setWorkspacePanel('build');}} onToggleMovingPart={toggleMovingPart} onDissect={openDissect} onOpenMovingFittings={(index,kind)=>{if(!toolAllowed(undefined,kind==='door'?'doors':'drawers'))return;setActiveUnit(index);setBuildTool(kind==='door'?'doors':'drawers');setWorkspacePanel('build');}}
       onRotate={(index,delta)=>{const selected=plan.items[index];if(selected)moveUnit(index,{x:0,y:0},(selected.angle+delta+4)%4);}}
       onPlace={placeDraft} onPlaceBeside={placeDraftBeside} fallback={null}/>:preview;
     })()}
     {(!size||!plan)&&<p className="dj-reference-error dj-quick-drawing-error" role="status">Check the sizes, shelf heights, corner clearances and panel holes.</p>}
     {invalidPiece&&<p role="status">A component is outside the unit. Adjust its position or size before saving or downloading.</p>}
     {manualDrawingEnabled&&design.custom&&pieces.length>0&&<fieldset className="dj-reference-pieces" disabled={busy}>
      <label>{tr("Edit component")}<select value={selected} onChange={event=>{setSelected(event.target.value);setView('front');}}>
       <option value="">Select a component</option>
       {pieces.map((piece,index)=><option value={piece.id} key={piece.id}>{index+1}. {layoutTools[piece.type]}</option>)}
      </select></label>
      {selectedPiece&&<>
       <div className="dj-reference-dimensions" key={selectedPiece.id}>
        {(['x','y','width','height'] as const).map(key=><label key={key}>
         {{x:'From left (mm)',y:'From top (mm)',width:'Component width (mm)',height:'Component height (mm)'}[key]}
         <input type="number" step=".05" min={0} defaultValue={selectedPiece[key]} key={selectedPiece[key]} onBlur={event=>{
          const value=Number(event.target.value);
          if(!event.target.value||!Number.isFinite(value)||value<0){
           event.target.value=String(selectedPiece[key]);return;
          }
          setPieces(pieces.map(piece=>piece.id===selected?{...piece,[key]:value}:piece));
         }} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/>
        </label>)}
       </div>
       <button type="button" onClick={()=>{setPieces(pieces.filter(piece=>piece.id!==selected));setSelected('');}}>{tr("Remove component")}</button>
      </>}
     </fieldset>}
    </section>
    <footer className="dj-cad-status"><button type="button" aria-pressed={magnetic} onClick={()=>setMagnetic(v=>!v)}>{tr('Snapping')}: {magnetic?({edge:'Edge',centre:'Centre',face:'Free on face',seam:'Cover seam'}[placementSnap]):'Off'}</button><span>mm</span>{!roomPlan&&<button type="button" onClick={()=>chooseView(view)}>{tr('Fit view')}</button>}<span>{roomPlan?'Top plan':view==='isometric'?'3D':view}</span><span className="dj-cad-status-spacer"/>{selectionItem&&!roomSelection&&<span>X: {roundRoomMm(selectionItem.origin[0])} mm · Y: {roundRoomMm(selectionItem.size.elevation)} mm · Z: {roundRoomMm(selectionItem.origin[1])} mm</span>}</footer>
    {notice&&<div className="dj-quick-notice"><p role="status">{notice}</p><button type="button" aria-label="Dismiss message" onClick={()=>setNotice('')}>×</button></div>}
   </div>
  </div>
 </main>;
}





import {multiArcStrip,type BendArc} from './furnitureProfiles';
import type {FurnitureDoorPreview} from './furnitureDoorPreview';
import type {FreeBuildAsset,FreeBuildPlacement} from './freeBuild';
import type {FloorOpening,PowerPlan} from './roomArchitect';
import {rakeMetrics,rakedBoards,rakeDoorHeights} from './rakeGeometry';
import {wallCentrePoint} from './quickDrawRoom';
import type {ConstructionSpec} from './cabtrixStairs';
import type {RoomDoorSpec} from './quickDrawRoomDoor';
import {isFinishImage,type FinishImages} from './quickDrawTexture';
import type {EdgeBanding} from './cuttingList';
import type {DrawingCutSetup} from './drawingCuttingList';
import {drawingFinish,type DrawingFinishes} from './quickDrawFinishes';
import type {MotionSettings} from './quickDrawMotion';
import type {FixingSettings} from './quickDrawFixings';
import type {PanelMachiningMap} from './quickDrawMachining';

export const templates = {
  panel: { label: 'Single panel', width: 600, height: 720, depth: 18.5, shelves: 0, doors: 0 },
  worktop: { label: 'Worktop', width: 1200, height: 38, depth: 600, shelves: 0, doors: 0 },
  cabinet: { label: 'Cabinet', width: 600, height: 720, depth: 550, shelves: 1, doors: 2 },
  wardrobe: { label: 'Wardrobe', width: 1200, height: 2100, depth: 600, shelves: 2, doors: 2 },
  shelving: { label: 'Open shelving', width: 900, height: 1500, depth: 350, shelves: 3, doors: 0 },
} as const;

export type UnitType = keyof typeof templates;
export type View = 'front' | 'side' | 'top' | 'isometric';
export type Turn = 'straight'|'left'|'right';
export type HandleSide = 'left'|'right';
export type DoorFrame={jambWidth:number;headWidth:number;bottomWidth:number;depth:number};
export type DoorLayout={mode:'external'|'internal';widthClearance:number;heightClearance:number;setback:number;frame?:DoorFrame};
export const defaultDoorFrame:DoorFrame={jambWidth:45,headWidth:45,bottomWidth:45,depth:25};
export type DoorHandleDrilling={count:0|1|2;edgeOffset:number;centreY:number;pitch:number;orientation:'vertical'|'horizontal';diameter:number};
export type DoorHingeDrilling={enabled:boolean;cupOffset:number;cupDiameter:number;cupDepth:number;partNumber:string;pilotRows:string};
export type DoorHardwareDesign={handle:DoorHandleDrilling;hinge:DoorHingeDrilling};
export const layoutTools = { shelf:'Shelf', divider:'Divider', drawer:'Drawer', door:'Door' } as const;
export type PieceType = keyof typeof layoutTools;
export type LayoutPiece = { id:string; type:PieceType; x:number; y:number; width:number; height:number };
export type DrawingPoint = { x:number; y:number };
export type CornerAnchor={unit:number;part:string;vertex:number;mesh?:number;local?:[number,number,number];boxLocal?:boolean};
export type DrawingMeasure={id:string;from:CornerAnchor;to:CornerAnchor};
export type PanelCorner='top-left'|'top-right'|'bottom-left'|'bottom-right';
export type PanelShape={type:'bend';radius:number;reverse?:boolean;arcs?:BendArc[]}|{type:'round';radius:number;corner:PanelCorner;corners?:PanelCorner[]};
export type PanelHole={id:string;x:number;y:number;diameter:number};
export type CabtrixCategory='cabinets'|'furniture'|'stairs'|'under-stairs'|'doors'|'floor-plan';
export type RoomWall={measurement?:'inside'|'centre';curveSweep?:number;id:string;x:number;z:number;length:number;height:number;thickness:number;angle:number;elevation?:number};
export type RoomFloor={id?:string;name?:string;holes?:FloorOpening[];outline?:[number,number][];width:number;depth:number;x:number;z:number;elevation?:number;thickness?:number};
export type RoomObjectKind='door'|'window'|'light'|'lampshade'|'beam'|'stud'|'pillar'|'person'|'chair'|'table'|'sofa'|'plant'|'tv'|'rug'|'polyhaven';
export type RoomObject={id:string;kind:RoomObjectKind;x:number;z:number;elevation:number;width:number;height:number;depth:number;angle:number;wallId?:string;offset?:number;asset?:string;label?:string;windowSill?:{depth:number;thickness:number;overhang:number};roomDoor?:RoomDoorSpec;freeBuild?:FreeBuildPlacement};
export type RoomLayout={otherFloors?:RoomFloor[];isolateLevel?:boolean;power?:PowerPlan;autoFillers?:boolean;maxFillerGap?:number;objects?:RoomObject[];walls:RoomWall[];floor?:RoomFloor;visible:boolean;transparentWalls?:boolean};
export type ReferenceDesign = {
  workspaceCategory?:CabtrixCategory;
  freeBuildAsset?:FreeBuildAsset;
  customHardware?:FreeBuildPlacement[];
  rakedTop?:boolean;
  profileOutline?:[number,number][];
  floorOutline?:[number,number][];
  referenceCut?:{length:number;width:number;thickness:number;note:string};
  stairHousing?:{depth:number;innerFace:'near'|'far';pockets:{x:number;y:number;width:number;height:number}[]};
  stairRailTo?:[number,number,number];
  stairRailDiameter?:number;
  stairRailMaterial?:string;
  constructionKind?:ConstructionSpec['kind'];
  constructionSpec?:ConstructionSpec;
  workspaceEmpty?:boolean;
  room?:RoomLayout;
  trim?:{plinth?:boolean;continuousPlinth?:boolean;setback?:number;plinthThickness?:number;cornice?:number;corniceProjection?:number;corniceProfile?:'square'|'stepped'|'cove'|'round'|'ogee';led?:boolean;grooveWidth?:number;grooveDepth?:number;grooveOffset?:number;temperature?:number;doorStyle?:'flat'|'shaker'|'framed'};
  id: string;
  name: string;
  componentName?: string;
  sectionName?: string;
  cuttingSetup?: DrawingCutSetup;
  assemblyGroup?: {id:string;name:string};
  keepAssemblyFlush?: boolean;
  // Per-physical-panel overrides keyed by the same identifiers used in Dissect.
  panelEdging?: Record<string,EdgeBanding>;
  // Display names only: never use these to identify geometry or machining.
  panelNames?: Record<string,string>;
  type: UnitType;
  width: string;
  height: string;
  depth: string;
  thickness: string;
  backThickness?: string;
  legHeight?: string;
  drawers?: string;
  drawerGroups?: DrawerGroup[]; // Separately installed banks in stable front-ID order.
  drawerGap?: string;
  drawerMode?: 'internal'|'external';
  drawerExternalFlush?: boolean; // External face sits inside the opening, coplanar with the carcass front.
  drawerZone?: string;
  drawerOffset?: string;
  drawerInserts?: ('plain'|'tray'|'rack'|'glass'|'shoe'|'basket'|'clothes')[];
  drawerFaces?: DrawerFace[]; // Per drawer, top to bottom.
  drawerCapShelf?: boolean; // Derived closing shelf directly above the installed stack.
  drawerHeights?: number[]; // Exact front heights, top to bottom, for a designed stack.
  drawerBoxDepth?: number; // Optional visual drawer-box depth; not a manufacturer drilling template.
  // Opt-in for existing drawings; new internal drawer banks use this configuration.
  internalDrawers?: {leftFiller?: string;rightFiller?: string;setback?:number};
  fillerWidth?: string;
  fillerReturn?: string;
  fillerFixingDepth?: string; // Full-height fixing returns behind the visible corner filler.
  material?: string;
  finishes?: DrawingFinishes;
  finishNames?: Partial<Record<'body'|'front'|'handle',string>>;
  finishImages?: FinishImages;
  edging?: Record<string,EdgeBanding>;
  elevation?: string;
  locked?: boolean;
  fixings?: FixingSettings;
  motion?: MotionSettings;
  // Visual CAD models are separate from physical hardware and CNC settings.
  furnitureDoorPreview?:FurnitureDoorPreview;
  hardwareModels?: {doors?:Record<string,string|undefined>;drawers?:Record<string,string|undefined>;locks?:Record<string,string|undefined>};
  upsideDown?: boolean;
  shelves: string;
  doors: string;
  doorHandles?: [HandleSide?, HandleSide?];
  doorLayout?: DoorLayout;
  doorHardware?: Record<string,DoorHardwareDesign>;
  notes: string;
  custom?: boolean;
  pieces?: LayoutPiece[];
  shelfHeights?: string[];
  hangingRail?: {fromTop:number;fromFront:number;pilotDiameter?:number;pilotDepth?:number};
  adjacentUnits?: ReferenceDesign[];
  measurements?: DrawingMeasure[];
  panelShape?: PanelShape;
  panelHoles?: PanelHole[];
  panelMachining?: PanelMachiningMap;
  sideHeights?: {left:string;right:string};
  turn?: Turn;
  placement?: DrawingPoint & { angle:number };
  cornerClearance?: string;
};
type Point = [number, number];
type Face = { points: Point[]; fill: string; dashed?: boolean; unitIndex?: number };
export type PlanUnit={index:number;size:UnitDimensions;unit:ReferenceDesign;origin:Point;u:Point;v:Point;corners:Point[];angle:number};

export function fromTemplate(type: UnitType): ReferenceDesign {
  const size = templates[type];
  return { id: '', name: '', type, width: String(size.width), height: String(size.height),
    depth: String(size.depth), thickness: type==='worktop'?'38':'18.5', shelves: String(size.shelves), doors: String(size.doors), notes: '' };
}

export type DrawerGroup={count:number;zone:number;offset:number;gap:number;capShelf:boolean;mode:'internal'|'external';externalFlush?:boolean;boxDepth?:number;internalDrawers?:ReferenceDesign['internalDrawers']};
/** Existing single-bank drawings remain valid; separate banks project the same
 * geometry functions onto independent vertical spans, with stable front IDs. */
export function drawerGroupUnits(design:ReferenceDesign){
 if(!design.drawerGroups?.length)return [{unit:design,start:0,index:0}];
 let start=0;
 return design.drawerGroups.map((g,index)=>{
  const at=start;start+=g.count;
  const unit:ReferenceDesign={...design,drawerGroups:undefined,drawers:String(g.count),drawerZone:String(g.zone),drawerOffset:String(g.offset),drawerGap:String(g.gap),drawerCapShelf:g.capShelf,drawerMode:g.mode,drawerExternalFlush:g.externalFlush,drawerBoxDepth:g.boxDepth,internalDrawers:g.internalDrawers,drawerHeights:design.drawerHeights?.slice(at,start),drawerInserts:design.drawerInserts?.slice(at,start),drawerFaces:design.drawerFaces?.slice(at,start)};
  return {unit,start:at,index};
 });
}
export function drawerGroupForPart(unit:ReferenceDesign,id:string){
 const slot=Number(id.split('-')[1]);
 const groups=drawerGroupUnits(unit);return groups.find(g=>slot>=g.start&&slot<g.start+Number(g.unit.drawers))?.unit??groups[0].unit;
}
export function unitDimensions(design: ReferenceDesign) {
  const { width, height, depth, thickness, shelves, doors } = Object.fromEntries(
    (['width', 'height', 'depth', 'thickness', 'shelves', 'doors'] as const).map(key => [key, Number(design[key])]),
  );
  if (![width, height, depth, thickness].every(value => Number.isFinite(value) && value >= 1 && value <= 10000)) return null;
  if(design.type==='panel'||design.type==='worktop'){
   const h=design.type==='worktop'?thickness:height,d=design.type==='panel'?thickness:depth;
   const elevation=Number(design.elevation??0);
   if(!Number.isFinite(elevation)||elevation<0)return null;
   const faceHeight=design.type==='worktop'?d:h;
   if(design.floorOutline&&(design.type!=='worktop'||design.floorOutline.length<3||design.floorOutline.length>128||design.floorOutline.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<-.001||p[0]>width+.051||p[1]<-.001||p[1]>d+.051)))return null;
   if(design.profileOutline&&(design.type!=='panel'||design.profileOutline.length<3||design.profileOutline.length>64||design.profileOutline.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[0]>width+.01||p[1]<0||p[1]>h+.01)))return null;
   if(design.panelShape?.type==='bend'&&design.panelShape.arcs&&(design.profileOutline||design.floorOutline||design.panelHoles?.length||Object.keys(design.panelMachining??{}).length))return null;
   if(design.panelShape&&(!validPanelShape(design.panelShape,width,faceHeight,thickness)||design.type==='worktop'&&design.panelShape.type==='bend'))return null;
   if(design.panelHoles?.length&&!panelHolesFit(design.panelHoles,width,faceHeight,design.panelShape))return null;
   return {width,height:h,depth:d,thickness,backThickness:0,shelfDepth:d,shelves:0,doors:0,legHeight:0,totalHeight:h+elevation,doorHandles:design.doorHandles,doorLayout:undefined,doorHardware:undefined,shelfLevels:[] as number[],shelfBase:0,drawerCapLevel:undefined as number|undefined,drawerCapLevels:[] as number[],shelvesAboveDrawers:false,solid:true,raked:false,elevation,leftHeight:h,rightHeight:h};
  }
  if(design.panelShape&&(design.custom||design.rakedTop||design.panelShape.type!=='round'||!validPanelShape(design.panelShape,width,height,thickness)||design.panelShape.radius>thickness||Number(design.sideHeights?.left||height)!==height||Number(design.sideHeights?.right||height)!==height))return null;
  if (!design.custom && (!design.shelves.trim() || !Number.isInteger(shelves) || shelves < 0 || shelves > 20 || ![0, 1, 2].includes(doors))) return null;
  if (!design.custom && doors>0 && (width/doors<=5||height<=5)) return null;
  if (width <= 2 * thickness || height <= (2 + (design.custom ? 0 : shelves)) * thickness || depth <= thickness) return null;
  const backThickness=Number(design.backThickness??design.thickness);
  if(!Number.isFinite(backThickness)||backThickness<=0||backThickness>=depth)return null;
  const doorLayout=!design.custom&&doors>0?design.doorLayout:undefined;
  const innerDoor=doorLayout?.mode==='internal';
  const frame=doorLayout?.frame;
  if(frame&&(![frame.jambWidth,frame.headWidth,frame.bottomWidth,frame.depth].every(Number.isFinite)||frame.jambWidth<=0||frame.headWidth<=0||frame.bottomWidth<0||frame.depth<=0||frame.depth>1000||2*frame.jambWidth>=width||frame.headWidth+frame.bottomWidth>=height))return null;
  const innerW=width-(innerDoor?2*(frame?.jambWidth??thickness):0),innerH=height-(innerDoor?(frame?frame.headWidth+frame.bottomWidth:2*thickness):0);
  if(doorLayout&&(![doorLayout.widthClearance,doorLayout.heightClearance,doorLayout.setback].every(n=>Number.isFinite(n)&&n>=0)||doorLayout.widthClearance<=0||doorLayout.heightClearance<=0||innerW/doors<=doorLayout.widthClearance||innerH<=doorLayout.heightClearance))return null;
  if(innerDoor&&frame&&doorLayout.setback+thickness>frame.depth+1e-8)return null;
  const doorShelfRecess=innerDoor?Math.max(5,doorLayout.setback-(frame?.depth??0)+thickness+5):5;
 const hasDrawers=!design.custom&&Number(design.drawers)>0;
 // Shelves must finish behind the visible recessed drawer front, including the derived cap.
 const drawerRecess=hasDrawers?Math.max(5,...drawerGroupUnits(design).filter(g=>g.unit.drawerMode==='internal').map(g=>Math.min(Math.max(0,g.unit.internalDrawers?.setback??50),Math.max(0,depth-backThickness-thickness-5))+5)):5;
 const shelfRecess=Math.max(doorShelfRecess,drawerRecess);
  const shelfDepth=depth-backThickness-shelfRecess;
  if(shelfDepth<=0)return null;
  const count=design.custom?0:shelves;
  const leftHeight=Number(design.sideHeights?.left||height),rightHeight=Number(design.sideHeights?.right||height);
  if(![leftHeight,rightHeight].every(value=>Number.isFinite(value)&&value>=thickness&&value<=10000))return null;
  const raked=Boolean(design.rakedTop),rk=rakeMetrics(width,leftHeight,rightHeight,thickness);
  const usableTop=raked?Math.min(rk.at(thickness),rk.at(width-thickness))-rk.vertical:height-thickness;
  if(raked&&(Math.abs(height-Math.max(leftHeight,rightHeight))>.06||design.custom||design.doorLayout?.frame||design.doorLayout?.mode==='internal'||usableTop<=(count+1)*thickness||doors>0&&Math.min(leftHeight,rightHeight)<25))return null;
  // Determine the drawer bank's top and optional closing shelf before spacing shelves.
  let bankTop=thickness;
  const caps:number[]=[],occupied:{start:number;end:number}[]=[];
  if(hasDrawers){
   if(design.drawerGroups?.length&&(design.drawerGroups.reduce((n,g)=>n+g.count,0)!==Number(design.drawers)||design.drawerGroups.some(g=>!Number.isInteger(g.count)||g.count<1||![g.zone,g.offset,g.gap].every(Number.isFinite)||g.offset<0||g.zone<=0||g.gap<0)))return null;
   for(const {unit:group} of drawerGroupUnits(design)){
    const opening=drawerUsesOpening(group),base=opening?thickness:0,available=height-(opening?2*thickness:0);
    const zone=Math.min(available,Math.max(1,Number(group.drawerZone)||(group.drawerMode==='internal'?Math.min(600,available):available)));
    const offset=Math.min(available-zone,Math.max(0,Number(group.drawerOffset)||0));
    if(design.drawerGroups&&(Math.abs(zone-Number(group.drawerZone))>.05||Math.abs(offset-Number(group.drawerOffset))>.05))return null;
    const top=base+offset+zone,candidate=height-top-thickness;
    const capFits=group.drawerCapShelf&&candidate>=height-usableTop-.051&&candidate+thickness<=height-thickness+.051&&(!design.hangingRail||design.hangingRail.fromTop+20<=candidate||design.hangingRail.fromTop-20>=candidate+thickness);
    if(capFits)caps.push(candidate);
    const end=top+(capFits?thickness:0);
    occupied.push({start:base+offset,end});bankTop=Math.max(bankTop,end);
   }
   if(design.drawerGroups&&occupied.some((a,i)=>occupied.slice(i+1).some(b=>a.start<b.end-.05&&a.end>b.start+.05)))return null;
  }
  // Manual positions are anchors. Automatically divide the clear space, starting
  // at the top of the drawer bank (or its cap), not the bottom of the carcass.
  const distribute=(floor:number)=>{
   const anchors:{i:number;centre:number}[]=[{i:-1,centre:floor-thickness/2}];
   for(let i=0;i<count;i++){
    const stored=design.shelfHeights?.[count-1-i]?.trim();
    if(stored)anchors.push({i,centre:Number(stored)-thickness/2});
   }
   anchors.push({i:count,centre:usableTop+thickness/2});
   const centres:number[]=[];
   for(let k=1;k<anchors.length;k++){
    const low=anchors[k-1],high=anchors[k],step=(high.centre-low.centre)/(high.i-low.i);
    if(!Number.isFinite(step)||step<thickness-1e-8)return null;
    for(let i=low.i+1;i<=high.i&&i<count;i++)centres[i]=low.centre+(i-low.i)*step;
   }
   return centres;
  };
  const aboveBase=bankTop;
  const above=hasDrawers&&count>0?distribute(aboveBase):null;
  // Retain legacy explicitly positioned shelving if it cannot be moved above
  // the bank. The shelf editor rejects new counts that don't fit above it.
  const centres=above??distribute(thickness);
  if(!centres)return null;
  const shelfBase=above?aboveBase:thickness;
  const legHeight=Math.max(0,Math.min(1000,Number(design.legHeight)||0));
  const elevation=Number(design.elevation??0);
  if(!Number.isFinite(elevation)||elevation<0)return null;
 const shelfLevels=centres.map(c=>height-c-thickness/2).reverse();
 // Closing panel is derived, so resizing/removing the bank never leaves orphaned shelves.
 const drawerCapLevels=caps.filter(cap=>!shelfLevels.some(y=>y<cap+thickness-.05&&y+thickness>cap+.05));
 const drawerCapLevel=drawerCapLevels.length?Math.min(...drawerCapLevels):undefined;
 shelfLevels.push(...drawerCapLevels);
 shelfLevels.sort((a,b)=>a-b);
 return {solid:false,raked,elevation,width,height,leftHeight,rightHeight,legHeight,totalHeight:Math.max(height,leftHeight,rightHeight)+legHeight+elevation,depth,thickness,backThickness,shelfDepth,shelves:shelfLevels.length,doors:design.custom?0:doors,doorHandles:design.doorHandles,doorLayout,doorHardware:design.doorHardware,shelfLevels,shelfBase,drawerCapLevel,drawerCapLevels,shelvesAboveDrawers:!!above};
}

type PlinthGeometry={start:number;length:number;height:number;thickness:number;setback:number;draw:boolean};
export type ContinuousPlinth=PlinthGeometry & {ownerIndex:number;members:number[]};
export type UnitDimensions=NonNullable<ReturnType<typeof unitDimensions>> & {plinthRun?:ContinuousPlinth};
// A run is derived from placed geometry only; never save computed dimensions in the design.
export function plinthGeometry(unit:ReferenceDesign,size:UnitDimensions):PlinthGeometry|null{
 if(size.solid||!size.legHeight)return null;
 if(size.plinthRun)return size.plinthRun;
 if(!unit.trim?.plinth)return null;
 const thickness=Math.max(1,Math.min(size.depth,Number(unit.trim.plinthThickness??size.thickness)));
 const setback=Math.max(0,Math.min(size.depth-thickness-60,Number(unit.trim.setback??50)));
 if(!Number.isFinite(thickness)||!Number.isFinite(setback))return null;
 return {start:0,length:size.width,height:size.legHeight,thickness,setback,draw:true};
}
// Connect only touching, coplanar cabinets on the same base level and with room
// behind the inherited plinth for the feet. Stop at a turn, gap, or mismatched height.
function assignContinuousPlinths(items:PlanUnit[]){
 const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1],eps=.05;
 const assigned=new Set<number>();
 for(const owner of items){
  if(assigned.has(owner.index)||!owner.unit.trim?.continuousPlinth)continue;
  const geometry=plinthGeometry(owner.unit,owner.size);if(!geometry)continue;
  const start=dot(owner.origin,owner.u),front=dot(owner.origin,owner.v);
  const candidates=items.filter(other=>{
   if(other===owner)return true;
   const {size,unit}=other;
   if(assigned.has(other.index)||size.solid||other.angle!==owner.angle||Math.abs(dot(other.origin,owner.v)-front)>eps||Math.abs(size.elevation-owner.size.elevation)>eps||Math.abs(size.legHeight-geometry.height)>eps||size.depth<geometry.setback+geometry.thickness+60-eps)return false;
   // Do not swallow separately machined plinths; their records remain editable/exportable.
   return !unit.panelMachining?.['plinth:1']?.operations?.length;
  }).map(item=>({item,start:dot(item.origin,owner.u),end:dot(item.origin,owner.u)+item.size.width})).sort((a,b)=>a.start-b.start);
  const at=candidates.findIndex(c=>c.item===owner);if(at<0)continue;
  let left=at,right=at;
  while(left>0&&Math.abs(candidates[left-1].end-candidates[left].start)<=eps)left--;
  while(right+1<candidates.length&&Math.abs(candidates[right+1].start-candidates[right].end)<=eps)right++;
  const run=candidates.slice(left,right+1);if(run.length<2)continue;
  const members=run.map(c=>c.item.index),length=candidates[right].end-candidates[left].start;
  for(const {item} of run){
   item.size={...item.size,plinthRun:{...geometry,start:candidates[left].start-start,length,draw:item===owner,ownerIndex:owner.index,members}};
   assigned.add(item.index);
  }
 }
}

function panelHolesFit(holes:PanelHole[],width:number,height:number,shape?:PanelShape){
 return holes.every(({x,y,diameter},index)=>{
  const radius=diameter/2;
  return Number.isFinite(radius)&&radius>0&&x>radius&&y>radius&&x+radius<width&&y+radius<height&&
   holes.slice(0,index).every(other=>Math.hypot(x-other.x,y-other.y)>radius+other.diameter/2)&&
   (shape?.type!=='round'||roundHoleFits(x,y,radius,width,height,shape));
 });
}

// A circle must remain within the retained quadrant of every rounded corner.
function roundHoleFits(x:number,y:number,r:number,w:number,h:number,shape:Extract<PanelShape,{type:'round'}>){
 return (shape.corners?.length?shape.corners:[shape.corner]).every(corner=>{
  const R=shape.radius,px=corner.endsWith('left')?x:w-x,py=corner.startsWith('bottom')?y:h-y;
  if(px-r>=R||py-r>=R)return true;
  const dx=R-px,dy=R-py,dist=Math.hypot(dx,dy);
  const candidates:number[]=[];
  if(dx>=0&&dy>=0)candidates.push(dist+r);
  if(Math.abs(dx)<=r)candidates.push(Math.max(0,dy+Math.sqrt(Math.max(0,r*r-dx*dx))));
  if(Math.abs(dy)<=r)candidates.push(Math.max(0,dx+Math.sqrt(Math.max(0,r*r-dy*dy))));
  return candidates.every(value=>value<R-1e-6);
 });
}
function validPanelShape(shape:PanelShape,width:number,height:number,thickness:number){
 if(shape.type==='bend'&&shape.arcs)return !!multiArcStrip(shape.arcs,width,thickness,shape.reverse);
 const r=shape.radius;
 return Number.isFinite(r)&&r>0&&(shape.type==='bend'
  ?r>thickness/2&&width/r<=Math.PI
  :r<=Math.min(width,height)/2&&(shape.corners?.length?shape.corners:[shape.corner]).every(corner=>['bottom-left','bottom-right','top-right','top-left'].includes(corner)));
}

// Case corners are front-elevation roundovers through the depth of the gables.
// The radius stays within the gable thickness, preserving the top/base join.
export function unitGableProfile(unit:ReferenceDesign,size:UnitDimensions,side:'left'|'right'):Point[]|null{
 const shape=unit.panelShape;
 if(size.solid||shape?.type!=='round')return null;
 const selected=(shape.corners?.length?shape.corners:[shape.corner]).filter(c=>c.endsWith(side));
 if(!selected.length)return null;
 const {thickness:t,width:w,height:h}=size,r=shape.radius,x=side==='left'?0:w-t;
 const points:Point[]=[[0,0],[t,0],[t,h],[0,h]],centres:Point[]=[[r,r],[t-r,r],[t-r,h-r],[r,h-r]];
 const labels:PanelCorner[]=['bottom-left','bottom-right','top-right','top-left'];
 return points.flatMap((p,i)=>selected.includes(labels[i])?Array.from({length:17},(_,j):Point=>{const a=(i+2)*Math.PI/2+j*Math.PI/32;return [x+centres[i][0]+r*Math.cos(a),centres[i][1]+r*Math.sin(a)];}):[[x+p[0],p[1]] as Point]);
}
export function panelProfile(unit:ReferenceDesign,size:UnitDimensions){
 const {width:w,thickness:t}=size,h=unit.type==='worktop'?size.depth:size.height,shape=size.solid?unit.panelShape:undefined;
 if(size.solid&&unit.floorOutline?.length)return {plane:'floor' as const,points:unit.floorOutline,corners:unit.floorOutline.map((_,i)=>i),thickness:t};
 if(size.solid&&unit.profileOutline?.length)return {plane:'front' as const,points:unit.profileOutline,corners:unit.profileOutline.map((_,i)=>i),thickness:t};
 if(!shape||!validPanelShape(shape,w,h,t))return null;
 const r=shape.radius;
 if(shape.type==='bend'){
  if(shape.arcs){const profile=multiArcStrip(shape.arcs,w,t,shape.reverse);return profile?{plane:'floor' as const,...profile,thickness:h}:null;}
  const direction=shape.reverse?-1:1;
  const path=(offset:number)=>Array.from({length:49},(_,i):Point=>{
   const a=w/r*i/48;
   return [(r-direction*offset)*Math.sin(a),t/2+direction*r*(1-Math.cos(a))+offset*Math.cos(a)];
  });
  const a=path(-t/2),b=path(t/2);
  return {plane:'floor' as const,points:[...a,...b.reverse()],corners:[0,a.length-1,a.length,2*a.length-1],thickness:h};
 }
 const corners=[[0,0],[w,0],[w,h],[0,h]] as Point[];
 const selected=(shape.corners?.length?shape.corners:[shape.corner]).map(corner=>['bottom-left','bottom-right','top-right','top-left'].indexOf(corner));
 const anchors:number[]=[];
 let position=0;
 const centres=[[r,r],[w-r,r],[w-r,h-r],[r,h-r]];
 const points=corners.flatMap((p,i)=>{
  if(!selected.includes(i)){anchors.push(position++);return [p];}
  anchors.push(position,position+16);position+=17;
  return Array.from({length:17},(_,j):Point=>{
   const a=(i+2)*Math.PI/2+j*Math.PI/32;
   return [centres[i][0]+r*Math.cos(a),centres[i][1]+r*Math.sin(a)];
  });
 });
 return {plane:unit.type==='worktop'?'floor' as const:'front' as const,points,corners:anchors,thickness:t};
}

export function elevationWidth(unit:ReferenceDesign,size:UnitDimensions){
 const profile=panelProfile(unit,size);
 if(profile?.plane!=='floor')return size.width;
 const x=profile.points.map(([x])=>x);
 return Math.max(...x)-Math.min(...x);
}

export type UnitSizeField='width'|'height'|'depth'|'thickness';

export function resizeDrawingUnit(design:ReferenceDesign,plan:NonNullable<ReturnType<typeof floorPlan>>,index:number,axis:'width'|'height'|'depth',value:number){
 return updateDrawingDimensions(design,plan,index,{[axis]:value});
}

export function updateDrawingDimensions(design:ReferenceDesign,plan:NonNullable<ReturnType<typeof floorPlan>>,index:number,dimensions:Partial<Record<UnitSizeField,number>>){
 const item=plan.items[index];
 if(!item||item.unit.locked||Object.values(dimensions).some(value=>!Number.isFinite(value)))return design;
 const fields=Object.fromEntries(Object.entries(dimensions).map(([field,value])=>[field,shelfMm(value)])) as Partial<ReferenceDesign>;
 if(item.unit.profileOutline&&!item.unit.constructionKind){const sx=Number(fields.width??item.unit.width)/item.size.width,sy=Number(fields.height??item.unit.height)/item.size.height;fields.profileOutline=item.unit.profileOutline.map(([x,y])=>[x*sx,y*sy]);}
 if(item.unit.floorOutline&&!item.unit.constructionKind){const sx=Number(fields.width??item.unit.width)/item.size.width,sy=Number(fields.depth??item.unit.depth)/item.size.depth;fields.floorOutline=item.unit.floorOutline.map(([x,y])=>[x*sx,y*sy]);}
 const updated={...item.unit,...fields};
 const size=unitDimensions(updated);
 if(!size||updated.custom&&updated.pieces?.some(piece=>!pieceFits(piece,size)))return design;
 const fixed=placeUnit(design,plan,-1,{x:0,y:0},undefined,false);
 let next:ReferenceDesign=index===0?{...fixed,...fields}:{...fixed,adjacentUnits:fixed.adjacentUnits.map((unit,i)=>i===index-1?{...unit,...fields}:unit)};
 if(item.unit.assemblyGroup&&plan.items.some(p=>p.unit.assemblyGroup?.id===item.unit.assemblyGroup?.id&&p.unit.keepAssemblyFlush)){
  const group=item.unit.assemblyGroup.id,previousFace=finishedFace(item),deltaW=size.width-item.size.width,newPlan=floorPlan(next);if(!newPlan)return design;
  const updatedItem=newPlan.items[index],moves=new Map<number,DrawingPoint>();
  for(const other of plan.items){
   if(other.index===index||other.unit.assemblyGroup?.id!==group||other.angle!==item.angle||Math.abs(finishedFace(other)-previousFace)>.1)continue;
   const along=(other.origin[0]-item.origin[0])*item.u[0]+(other.origin[1]-item.origin[1])*item.u[1];
   const shift=finishedFace(updatedItem)-finishedFace(other),dw=along>=item.size.width-.1?deltaW:0;
   const dx=other.u[0]*dw+other.v[0]*shift,dy=other.u[1]*dw+other.v[1]*shift;
   if(Math.hypot(dx,dy)>.01){if(other.unit.locked)return design;moves.set(other.index,{x:dx,y:dy});}
  }
  const apply=(u:ReferenceDesign,i:number)=>{const shift=moves.get(i),old=u.placement;return shift&&old?{...u,placement:{...old,x:old.x+shift.x,y:old.y+shift.y}}:u;};
  next={...apply(next,0),adjacentUnits:next.adjacentUnits?.map((u,i)=>apply(u,i+1))};
  const verified=floorPlan(next);if(!verified||verified.collisions.some(c=>!plan.collisions.includes(c)))return design;
 }
 return next;
}

export function flippedPanelShape(shape:PanelShape):PanelShape {
 if(shape.type==='bend')return {...shape,reverse:!shape.reverse};
 const corners:Record<PanelCorner,PanelCorner>={
  'top-left':'top-right','top-right':'top-left','bottom-left':'bottom-right','bottom-right':'bottom-left',
 };
 return {...shape,corner:corners[shape.corner],corners:shape.corners?.map(corner=>corners[corner])};
}

export type DrawerFaceStyle='handle'|'handleless'|'push'|'notch'|'glass';
export type DrawerFace={style:DrawerFaceStyle;notchWidth?:number;notchDepth?:number};
export function drawerFace(unit:Pick<ReferenceDesign,'drawerFaces'|'drawerInserts'>,index:number):DrawerFace{
 return unit.drawerFaces?.[index]??{style:unit.drawerInserts?.[index]==='glass'?'glass':'handle'};
}
export function drawerFaceOutline(face:DrawerFace,width:number,height:number):[number,number][]{
 const rect:[number,number][]=[[0,0],[width,0],[width,height],[0,height]];
 if(face.style!=='notch')return rect;
 const nw=Math.min(width-20,Math.max(10,Number(face.notchWidth)||100)),nd=Math.min(height-10,Math.max(3,Number(face.notchDepth)||20));
 if(nw<=0||nd<=0)return rect;
 const left=(width-nw)/2,right=left+nw;
 return [[0,0],[width,0],[width,height],[right,height],[right,height-nd],[left,height-nd],[left,height],[0,height]];
}
export function flushExternalDrawers(unit:Pick<ReferenceDesign,'drawerMode'|'drawerExternalFlush'>){return unit.drawerMode==='external'&&unit.drawerExternalFlush===true;}
export function drawerUsesOpening(unit:Pick<ReferenceDesign,'drawerMode'|'drawerExternalFlush'>){return unit.drawerMode==='internal'||flushExternalDrawers(unit);}
export function drawerFrontZ(unit:ReferenceDesign,size:UnitDimensions,id?:string):number{if(unit.drawerGroups?.length)return id?drawerFrontZ(drawerGroupForPart(unit,id),size):Math.min(...drawerGroupUnits(unit).map(g=>drawerFrontZ(g.unit,size)));return unit.drawerMode==='internal'?(internalDrawerBank(unit,size)?.frontZ??Math.min(50,Math.max(0,size.depth-size.backThickness-size.thickness-5))):flushExternalDrawers(unit)?0:-size.thickness;}
// Signed depth of the visible front, measured along each unit's own plan normal.
export function finishedFace(item:PlanUnit){
 const {unit,size,origin,v}=item;
 const face=doorFronts(size)[0]?.frontZ??(Number(unit.drawers)>0?Math.min(0,drawerFrontZ(unit,size)):0);
 return origin[0]*v[0]+origin[1]*v[1]+Math.min(0,face);
}
export function faceShift(item:PlanUnit,reference:PlanUnit){
 if(item.angle!==reference.angle||item.unit.locked||item.index===reference.index)return null;
 const delta=finishedFace(reference)-finishedFace(item);
 return {x:item.v[0]*delta,y:item.v[1]*delta};
}
export function openWardrobe():ReferenceDesign{
 return {...fromTemplate('wardrobe'),componentName:'Open wardrobe',width:'900',height:'2200',doors:'0',shelves:'2',
  shelfHeights:['1860','787'],hangingRail:{fromTop:440,fromFront:290},legHeight:'100',
  drawers:'5',drawerMode:'external',drawerExternalFlush:true,drawerGap:'3',drawerHeights:[80,160,160,160,160],
  drawerZone:'738',drawerOffset:'0',drawerInserts:['tray','glass','plain','plain','plain']};
}
function insertNote(unit:ReferenceDesign,id:string){
 const index=Number(id.split('-')[1]),insert=unit.drawerInserts?.[index],face=drawerFace(unit,index);
 const style=face.style==='glass'?'; glass front blank only — confirm frame and glazing before machining':face.style==='notch'?'; centred top-edge CNC pull notch — outline in DXF; verify cutter radius':face.style==='push'?'; push-to-open, confirm suitable runners':face.style==='handleless'?'; no applied handle':'';
 return style+(insert==='tray'?'; divided tray insert, supplied separately':insert==='rack'?'; pull-out trouser rack assembly, supplied separately':insert==='shoe'?'; pull-out shoe tray assembly, supplied separately':insert==='basket'?'; pull-out ventilated laundry basket assembly, supplied separately':insert==='clothes'?'; clothes drawer':'');
}
export function drawerSection(unit:ReferenceDesign,size:UnitDimensions){
 const count=Math.max(0,Math.min(12,Math.floor(Number(unit.drawers)||0)));
 const gap=Math.max(0,Number(unit.drawerGap??'2')||0);
 const internal=unit.drawerMode==='internal';
 const opening=drawerUsesOpening(unit);
 const inset=opening?size.thickness:2.5;
 const available=size.height-(opening?2*size.thickness:0);
 const zone=Math.min(available,Math.max(1,Number(unit.drawerZone)|| (internal?Math.min(600,available):available)));
 const offset=Math.min(available-zone,Math.max(0,Number(unit.drawerOffset)||0));
 return {count,gap,internal,opening,inset,zone,offset,top:size.height-(opening?size.thickness:0)-offset-zone};
}
function singleInternalDrawerBank(unit:ReferenceDesign,size:UnitDimensions){
 if(size.solid||unit.custom||unit.drawerMode!=='internal'||!unit.internalDrawers)return null;
 const section=drawerSection(unit,size);
 if(!section.count)return null;
 const {width:w,thickness:t,depth:d,backThickness:bt}=size;
 const {gap,zone,top}=section;
 // 35 mm is an editable allowance, not a Blum installation specification.
 const defaultLeft=size.doors>0&&(size.doors!==1||doorHandleSide(unit,0)==='right')?35:0;
 const defaultRight=size.doors>0&&(size.doors!==1||doorHandleSide(unit,0)==='left')?35:0;
 const left=Math.max(0,Number(unit.internalDrawers.leftFiller??defaultLeft)||0);
 const right=Math.max(0,Number(unit.internalDrawers.rightFiller??defaultRight)||0);
 const requestedSetback=unit.internalDrawers.setback??50;
 const frontZ=Math.min(Math.max(0,requestedSetback),Math.max(0,d-bt-t-5));
 const depth=d-bt-frontZ;
 const frontWidth=w-2*t-left-right-2*gap;
 const exact=unit.drawerHeights;
 const fitsHeights=!exact||(exact.length===section.count&&exact.every(n=>Number.isFinite(n)&&n>=1)&&Math.abs(exact.reduce((sum,n)=>sum+n,0)+(section.count+1)*gap-zone)<.051);
 const rakeClear=!size.raked||section.offset+zone<=Math.min(size.leftHeight,size.rightHeight)-t-t*Math.hypot(1,(size.rightHeight-size.leftHeight)/w)+.051;
 const valid=rakeClear&&Number.isFinite(frontWidth)&&frontWidth>0&&depth>0&&zone>(section.count+1)*gap&&fitsHeights&&Number.isFinite(requestedSetback)&&requestedSetback>=0&&requestedSetback<=d-bt-t-5+1e-8;
 const fillers=(valid?[
  {side:'left' as const,x:t,width:left},
  {side:'right' as const,x:w-t-right,width:right},
 ]:[]).filter(f=>f.width>0).map(f=>({...f,y:top,height:zone,z:frontZ,depth}));
 const shelfConflict=size.shelfLevels.some(y=>y<top+zone-.05&&y+t>top+.05);
 return {...section,left,right,frontZ,frontWidth,valid,fillers,shelfConflict};
}
export function internalDrawerBank(unit:ReferenceDesign,size:UnitDimensions):ReturnType<typeof singleInternalDrawerBank>{
 if(!unit.drawerGroups?.length)return singleInternalDrawerBank(unit,size);
 const banks=drawerGroupUnits(unit).map(g=>singleInternalDrawerBank(g.unit,size)).filter((b):b is NonNullable<typeof b>=>!!b);
 if(!banks.length)return null;
 return {...banks[0],valid:banks.every(b=>b.valid),shelfConflict:banks.some(b=>b.shelfConflict),fillers:banks.flatMap(b=>b.fillers)};
}
export function drawerFronts(unit:ReferenceDesign,size:UnitDimensions):LayoutPiece[]{
 if(size.solid||unit.custom)return [];
 if(unit.drawerGroups?.length)return drawerGroupUnits(unit).flatMap(g=>drawerFronts(g.unit,size).map((p,i)=>({...p,id:'drawer-'+(g.start+i)})));
 const {count,gap,opening,inset,zone,top,offset}=drawerSection(unit,size);
 const bank=internalDrawerBank(unit,size);
 const height=(zone-(opening?count+1:count)*gap)/count;
 const flush=flushExternalDrawers(unit);
 const width=bank?bank.frontWidth:size.width-2*(inset+(flush?gap:0));
 const x=bank?inset+bank.left+gap:inset+(flush?gap:0);
 if(flush&&(size.doors>0||size.shelfLevels.some(y=>y<top+zone-.05&&y+size.thickness>top+.05)||unit.hangingRail&&unit.hangingRail.fromTop-20<top+zone-.05&&unit.hangingRail.fromTop+20>top+.05||size.raked&&offset+zone>Math.min(size.leftHeight,size.rightHeight)-size.thickness-size.thickness*Math.hypot(1,(size.rightHeight-size.leftHeight)/size.width)+.051))return [];
 if(!count||height<=0||width<=0||bank&&!bank.valid)return [];
 const heights=unit.drawerHeights??Array(count).fill(height);
 if(heights.length!==count||heights.some(n=>!Number.isFinite(n)||n<1)||Math.abs(heights.reduce((n,h)=>n+h,0)+(opening?count+1:count)*gap-zone)>.051)return [];
 let y=top+gap;
 return heights.map((height,i)=>{const piece:LayoutPiece={id:'drawer-'+i,type:'drawer',x,y:unit.drawerHeights?y:top+gap+i*(height+gap),width,height};y+=height+gap;return piece;});
}

export function doorHandleSide(design:Pick<ReferenceDesign,'doorHandles'>,index:number):HandleSide {
 return design.doorHandles?.[index]??(index===1?'left':'right');
}

export function doorFronts(size:UnitDimensions) {
 if(!size.doors)return [];
 const layout=size.doorLayout,frame=layout?.frame,inside=layout?.mode==='internal',edge=inside?(frame?.jambWidth??size.thickness):0;
 const bottomEdge=inside?(frame?.bottomWidth??size.thickness):0,topEdge=inside?(frame?.headWidth??size.thickness):0;
 const clearanceX=layout?.widthClearance??5,clearanceY=layout?.heightClearance??5;
 const openingW=size.width-2*edge,openingH=size.height-bottomEdge-topEdge;
 const width=openingW/size.doors-clearanceX,normalHeight=openingH-clearanceY;
 if(width<=0||normalHeight<=0)return [];
 const bottom=bottomEdge+clearanceY/2,frontZ=-(frame?.depth??0)+(inside?layout.setback:-size.thickness);
 return Array.from({length:size.doors},(_,index)=>{
  const left=edge+openingW*index/size.doors+clearanceX/2;
  const rakeHeights=size.raked?rakeDoorHeights(size,left,width,bottom,clearanceY):undefined;
  const height=rakeHeights?Math.max(...rakeHeights):normalHeight,safeHeight=rakeHeights?Math.min(...rakeHeights):height;
  const side=doorHandleSide(size,index),handle=size.doorHardware?.['door-'+index]?.handle;
  const centre=left+(handle?.count?(side==='left'?handle.edgeOffset:width-handle.edgeOffset):width*(side==='left'?.13:.87));
  const half=Math.min(9,width*.08),horizontal=handle?.orientation==='horizontal',span=handle?.count===2?handle.pitch+half*2:handle?.count===1?half*2:safeHeight*.14;
  const hw=horizontal?span:half*2,hh=horizontal?half*2:span,cy=Math.min(safeHeight-hh/2,handle?.centreY??safeHeight/2);
  return {left,right:left+width,width,height,rakeHeights,bottom,frontZ,handleLeft:centre-hw/2,handleRight:centre+hw/2,handleBottom:bottom+cy-hh/2,handleTop:bottom+cy+hh/2,hasHandle:handle?.count!==0};
 });
}
export type DoorFramePart={id:string;name:string;x:number;y:number;z:number;width:number;height:number;depth:number};
/** Local millimetres, y from carcass base and z from carcass front. Full-height jambs, rails between them. */
export function doorFrameParts(size:UnitDimensions):DoorFramePart[]{
 const f=size.doorLayout?.frame;
 if(!f||!size.doors||size.solid)return [];
 const {width:w,height:h}=size,inner=w-2*f.jambWidth;
 return [
  {id:'door-frame-left-jamb',name:'Door frame left jamb',x:0,y:0,z:-f.depth,width:f.jambWidth,height:h,depth:f.depth},
  {id:'door-frame-right-jamb',name:'Door frame right jamb',x:w-f.jambWidth,y:0,z:-f.depth,width:f.jambWidth,height:h,depth:f.depth},
  {id:'door-frame-head',name:'Door frame head',x:f.jambWidth,y:h-f.headWidth,z:-f.depth,width:inner,height:f.headWidth,depth:f.depth},
  ...(f.bottomWidth>0?[{id:'door-frame-bottom-rail',name:'Door frame bottom rail',x:f.jambWidth,y:0,z:-f.depth,width:inner,height:f.bottomWidth,depth:f.depth}]:[])
 ];
}
export function shelfFrontRecess(size:UnitDimensions){return size.depth-size.backThickness-size.shelfDepth;}

type CutPart={name:string;quantity:number;length:number;width:number;thickness:number;note:string;edgeKey:string;edgingSizes?:EdgeBanding;grainAxis?:'length'|'width'};

export function drawingCutParts(unit:ReferenceDesign,size:UnitDimensions,fillers:{height:number;width:number;thickness:number;auto?:boolean;fixingReturn?:boolean}[]=[]):CutPart[]{
 const parts:CutPart[]=[];
 const {width,height,depth,thickness,backThickness,shelfDepth,shelves}=size;
 const add=(name:string,quantity:number,length:number,width:number,note:string,boardThickness=thickness,axis:'length'|'width'='length',front=false)=>{
  const edgeKey=size.solid?'solid':name;
  const explicitFront=front&&Boolean(unit.finishes?.front);
  const image=front?(unit.finishImages?.front??(explicitFront?undefined:unit.finishImages?.body)):unit.finishImages?.body;
  const finish=explicitFront?unit.finishes?.front:unit.finishes?.body;
  const grainAxis=isFinishImage(image)
   ?image.turned?(axis==='length'?'width':'length'):axis
   :drawingFinish(finish)?.pattern==='wood'?axis:undefined;
  const specified=unit.finishNames?.[front?'front':'body']||(front?unit.finishNames?.body:undefined);const documentation=specified?[specified,drawingFinish(finish)?.name,drawingFinish(finish)?.code,drawingFinish(finish)?.texture].filter(Boolean).join(' · '):'';
  if(quantity)parts.push({name,quantity,length,width,thickness:boardThickness,note:documentation?[note,'Material: '+documentation].filter(Boolean).join('; '):note,edgeKey,edgingSizes:unit.edging?.[edgeKey],grainAxis});
 };
 if(size.raked){
  for(const p of rakedBoards(size))add(p.label,1,p.blankLength,p.blankWidth,p.note,p.thickness);
  for(const p of doorFronts(size))add('Sloping door',1,p.width,p.height,'Trapezoid; left '+shelfMm(p.rakeHeights?.[0]??p.height)+' / right '+shelfMm(p.rakeHeights?.[1]??p.height)+' mm',thickness,'width',true);
  const bank=internalDrawerBank(unit,size);
  if(bank?.valid)for(const f of bank.fillers)add(f.side+' drawer hinge filler',1,f.height,f.depth,'Internal drawer runner spacer',f.width);
  for(const p of drawerFronts(unit,size))add('Drawer front',1,p.width,p.height,(unit.drawerMode==='internal'?'Internal':flushExternalDrawers(unit)?'External; flush with carcass face':'External' )+insertNote(unit,p.id),thickness,'width',true);
  const plinth=plinthGeometry(unit,size);if(plinth?.draw)add('Plinth',1,plinth.length,plinth.height,'Front plinth',plinth.thickness,'length',true);
 for(const f of fillers)add(f.fixingReturn?'Corner filler fixing return':'Corner filler',1,f.height,f.width,f.fixingReturn?'Rear fixing board against cabinet gable; excludes legs':f.auto?'Automatic gap filler; excludes legs':'Carcass height; excludes legs',f.thickness);
  return parts;
 }
 if(size.solid){
  if(unit.referenceCut){const c=unit.referenceCut;add(unit.componentName||'Reference component',1,c.length,c.width,c.note,c.thickness,'width');return parts;}
  const shape=unit.panelShape;
  if(unit.floorOutline){add(unit.componentName||'Profiled tread / component',1,width,depth,'Plan profile, X/Z mm: '+unit.floorOutline.map(p=>p.join(',')).join(' / '),thickness,'width');return parts;}
  if(unit.profileOutline){add(unit.componentName||'Profiled panel',1,width,height,'Profile cut; outline (X,Y mm) '+unit.profileOutline.map(p=>p.join(',')).join(' / '),thickness,'width');return parts;}

  const note=(shape?.type==='round'?'Round '+(shape.corners?.length?shape.corners:[shape.corner]).join(', ')+' R'+shape.radius+' mm'
   :shape?.type==='bend'?(shape.arcs?'Multi-radius curved panel; geometry only':'Developed width; centreline R'+shape.radius+' mm'):'Solid component')+(unit.panelHoles?.length?'; '+unit.panelHoles.length+' through hole(s); see drilling schedule':'');
  add(unit.type==='worktop'?'Worktop':shape?.type==='bend'?'Bent panel blank':shape?.type==='round'?'Rounded panel blank':'Single panel',1,width,unit.type==='worktop'?depth:height,note,thickness,'width');
  return parts;
 }
 const innerWidth=width-2*thickness;
 if(unit.panelShape?.type==='round'){
  const shape=unit.panelShape;for(const side of ['left','right'] as const){const corners=(shape.corners?.length?shape.corners:[shape.corner]).filter(c=>c.endsWith(side));add('Side panels / gables',1,side==='left'?size.leftHeight:size.rightHeight,depth,(side==='left'?'Left':'Right')+' gable'+(corners.length?'; manual edge roundover R'+shelfMm(shape.radius)+' mm, '+corners.join(', ')+'; CNC rectangular blank':''));}
 }else if(size.leftHeight===size.rightHeight)add('Side panels / gables',2,size.leftHeight,depth,size.leftHeight===height?'Full height':'Equal custom heights');
 else{
  add('Side panels / gables',1,size.leftHeight,depth,'Left gable');
  add('Side panels / gables',1,size.rightHeight,depth,'Right gable');
 }
 const g=unit.trim; const groove=g?.led&&Number(g.grooveWidth??12)>0&&Number(g.grooveDepth??6)>0&&Number(g.grooveDepth??6)<thickness&&Number(g.grooveOffset??35)>=0&&Number(g.grooveOffset??35)+Number(g.grooveWidth??12)<depth;
 add('Top panel',1,innerWidth,depth,groove?'Underside LED groove: '+(g?.grooveWidth??12)+' mm wide × '+(g?.grooveDepth??6)+' mm deep; '+(g?.grooveOffset??35)+' mm from front; full panel length':'Between gables');
 const plinth=plinthGeometry(unit,size);
 if(plinth?.draw)add('Plinth',1,plinth.length,plinth.height,(size.plinthRun?'Continuous front plinth across '+size.plinthRun.members.length+' cabinets; start '+shelfMm(plinth.start)+' mm; ':'Front plinth; ')+'setback '+shelfMm(plinth.setback)+' mm from carcass face',plinth.thickness,'width',true);
 if(g?.cornice&&g.cornice>0)add('Cornice',1,width,g.cornice,'Front '+(g.corniceProfile??'stepped')+' moulding blank; projection '+(g.corniceProjection??30)+' mm',Math.max(1,Number(g.corniceProjection??30)),'width',true);
 add('Bottom panel',1,innerWidth,depth,'Between gables');
 add('Inset back',1,height-2*thickness,innerWidth,'Inside all four panels',backThickness);
 add('Fixed shelves',shelves,innerWidth,shelfDepth,shelfMm(shelfFrontRecess(size))+' mm front recess; to front face of back');
 for(const frame of doorFrameParts(size))add(frame.name,1,frame.width,frame.height,'Face frame; square butt joint',frame.depth,frame.id.endsWith('jamb')?'width':'length',true);
 const doors=doorFronts(size);
 if(doors.length)add('Doors',doors.length,doors[0].width,doors[0].height,unit.doorLayout?(unit.doorLayout.mode==='internal'?'Inset':'External')+'; '+shelfMm(unit.doorLayout.widthClearance)+' × '+shelfMm(unit.doorLayout.heightClearance)+' mm clearance per dimension':'5 mm clearance per dimension',thickness,'width',true);
 const bank=internalDrawerBank(unit,size);
 if(bank?.valid)for(const filler of bank.fillers)add(filler.side==='left'?'Left drawer hinge filler':'Right drawer hinge filler',1,filler.height,filler.depth,'Internal drawer runner spacer; '+shelfMm(filler.width)+' mm hinge clearance; depth from recessed drawer front to inset back',filler.width);
 for(const part of drawerFronts(unit,size)){const group=drawerGroupForPart(unit,part.id);add('Drawer front',1,part.width,part.height,(group.drawerMode==='internal'?'Internal; '+shelfMm(drawerFrontZ(unit,size,part.id))+' mm front recess'+(group.internalDrawers?'; hinge-clearance fillers included':''):flushExternalDrawers(group)?'External; flush with carcass face':'External; bottom edge flush when offset is zero')+insertNote(unit,part.id),thickness,'width',true);}
 for(const f of fillers)add(f.fixingReturn?'Corner filler fixing return':'Corner filler',1,f.height,f.width,f.fixingReturn?'Rear fixing board against cabinet gable; excludes legs':f.auto?'Automatic gap filler; excludes legs':'Carcass height; excludes legs',f.thickness);
 if(unit.custom)for(const part of unit.pieces??[]){
  if(part.type==='shelf')add('Fixed shelves',1,part.width,shelfDepth,'5 mm front recess');
  else if(part.type==='divider')add('Divider',1,part.height,depth-backThickness,'Reference size');
  else add(part.type==='door'?'Doors':'Drawer front',1,part.width,part.height,'Reference size',thickness,'width',true);
 }
 return parts;
}

export function makePiece(type:PieceType,from:DrawingPoint,to:DrawingPoint,size:UnitDimensions):Omit<LayoutPiece,'id'>|null {
  const {width,height,thickness:t}=size;
  const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,Math.round(n*20)/20));
  const x=clamp(Math.min(from.x,to.x),t,width-t);
  const y=clamp(Math.min(from.y,to.y),t,height-t);
  const right=clamp(Math.max(from.x,to.x),t,width-t);
  const bottom=clamp(Math.max(from.y,to.y),t,height-t);
  const piece={
    type,
    x:type==='divider'?clamp(from.x,t,width-2*t):x,
    y:type==='shelf'?clamp(from.y,t,height-2*t):y,
    width:type==='divider'?t:right-x,
    height:type==='shelf'?t:bottom-y,
  };
  return piece.width>=1&&piece.height>=1&&pieceFits(piece,size)?piece:null;
}

export function pieceFits(piece:Omit<LayoutPiece,'id'>,size:UnitDimensions){
  const t=size.thickness;
  return [piece.x,piece.y,piece.width,piece.height].every(Number.isFinite)
    && piece.width>=1 && piece.height>=1 && piece.x>=t && piece.y>=t
    && piece.x+piece.width<=size.width-t+1e-8 && piece.y+piece.height<=size.height-t+1e-8;
}

/** Original round wardrobe rail; references are measured from the outside carcass top/front to the rail axis. */
export const HANGING_RAIL_DIAMETER=25;
export const HANGING_RAIL_MOUNT_RADIUS=20;
export const HANGING_RAIL_PLATE_THICKNESS=3;
// The two socket fastener centres in the original 3D model are 32 mm apart.
export const HANGING_RAIL_MOUNT_PITCH=32;
export const HANGING_RAIL_PILOT_DIAMETER=3;
export const HANGING_RAIL_PILOT_DEPTH=10;
export function hangingRailLayout(unit:ReferenceDesign,size:UnitDimensions|null=unitDimensions(unit)){
 const rail=unit.hangingRail;
 if(!rail||!size||size.solid)return null;
 const {width:w,height:h,depth:d,thickness:t,backThickness:bt,leftHeight,rightHeight}=size;
 const {fromTop:y,fromFront:z}=rail, r=HANGING_RAIL_MOUNT_RADIUS;
 if(!Number.isFinite(y)||!Number.isFinite(z)||w-2*t<=20||y-r<Math.max(t,h-leftHeight,h-rightHeight)||y+r>h-t||z-r<0||z+r>d-bt)return null;
 if(size.shelfLevels.some(s=>y+r>s&&y-r<s+t))return null;
 if(unit.custom&&(unit.pieces??[]).some(p=>pieceFits(p,size)&&(p.type==='shelf'||p.type==='divider'||p.type==='drawer')&&y+r>p.y&&y-r<p.y+p.height))return null;
 return {fromTop:y,fromFront:z,y:h-y,diameter:HANGING_RAIL_DIAMETER,length:w-2*t-2*HANGING_RAIL_PLATE_THICKNESS,innerWidth:w-2*t,mountRadius:r,mountCount:2};
}
export function defaultHangingRail(unit:ReferenceDesign,size:UnitDimensions|null=unitDimensions(unit)):ReferenceDesign['hangingRail']{
 if(!size||size.solid)return undefined;
 const {height:h,thickness:t,depth:d,backThickness:bt,leftHeight,rightHeight}=size;
 const fromFront=Math.round((d-bt)/2*100)/100;
 const first=Math.max(t,h-leftHeight,h-rightHeight)+HANGING_RAIL_MOUNT_RADIUS;
 const last=h-t-HANGING_RAIL_MOUNT_RADIUS;
 const preferred=Math.min(last,Math.max(first,75));
 const options=[preferred,first,...size.shelfLevels.map(s=>s+t+HANGING_RAIL_MOUNT_RADIUS),...(unit.custom?(unit.pieces??[]).map(p=>p.y+p.height+HANGING_RAIL_MOUNT_RADIUS):[])].sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
 for(const fromTop of options){
  const rail={fromTop,fromFront};
  if(hangingRailLayout({...unit,hangingRail:rail},size))return rail;
 }
 return undefined;
}

export function unitView(size:UnitDimensions, view: View, showDoors: boolean, pieces:LayoutPiece[] = [], transparentWalls = false, rail:ReturnType<typeof hangingRailLayout>=null,unit?:ReferenceDesign) {
  const {width:w, height:h, depth:d, thickness:t, shelves, shelfDepth:sd,leftHeight,rightHeight} = size;
  const sf=shelfFrontRecess(size);
  const leftTop=h-leftHeight,rightTop=h-rightHeight;
  const aboveTop=Math.max(0,-leftTop,-rightTop);
  const diagonal = Math.sqrt(3) / 2;
  const project = (x:number,y:number,z:number): Point => view === 'isometric'
    ? [(x + z) * diagonal, y + aboveTop + (x + d - z) / 2] : view === 'side' ? [z,y+aboveTop] : [x,y+aboveTop];
  const faces: Face[] = [];
  const face = (fill:string, points: [number,number,number][], dashed = false) => faces.push({ fill, points: points.map(point => project(...point)), dashed });
  const front = (x:number,y:number,right:number,bottom:number,fill:string,dashed = false) => face(fill,
    [[x,y,0],[right,y,0],[right,bottom,0],[x,bottom,0]], dashed);
  if(size.solid){
   front(0,0,w,h,'#bed6cb');
   if(view==='isometric'){face('#d4e5e0',[[0,0,0],[w,0,0],[w,0,d],[0,0,d]]);face('#9bbab7',[[w,0,0],[w,0,d],[w,h,d],[w,h,0]]);}
   if(view==='side'){faces.length=0;face('#bed6cb',[[0,0,0],[0,0,d],[0,h,d],[0,h,0]]);}
   return {faces,width:view==='side'?d:view==='isometric'?(w+d)*diagonal:w,height:view==='isometric'?size.totalHeight+(w+d)/2:size.totalHeight};
  }
  if(size.raked){
   const parts=rakedBoards(size);
   const prism=(p:[number,number][],z:number,depth:number,fill:string)=>{
    const pts=(zz:number)=>p.map(([x,y]):[number,number,number]=>[x,h-y,zz]);
    if(view==='side'){const ys=p.map(v=>v[1]);face(fill,[[0,h-Math.max(...ys),z],[0,h-Math.max(...ys),z+depth],[0,h-Math.min(...ys),z+depth],[0,h-Math.min(...ys),z]]);return;}
    face(fill,pts(z));
    if(view==='isometric')for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];face('#b9cdd2',[[a[0],h-a[1],z],[b[0],h-b[1],z],[b[0],h-b[1],z+depth],[a[0],h-a[1],z+depth]]);}
   };
   for(const p of [...parts].sort((a,b)=>b.z-a.z)){if(transparentWalls&&['left','right'].includes(p.key))continue;prism(p.outline,p.z,p.depth,'#c7dde1');}
   if(showDoors)for(const p of doorFronts(size)){const [l,r]=p.rakeHeights??[p.height,p.height];prism([[p.left,p.bottom],[p.right,p.bottom],[p.right,p.bottom+r],[p.left,p.bottom+l]],p.frontZ,t,'#d7e5df');}
   return {faces,width:view==='side'?d:view==='isometric'?(w+d)*diagonal:w,height:view==='isometric'?size.totalHeight+(w+d)/2:size.totalHeight};
  }
  const gap = (h - (2 + shelves)*t) / (shelves+1);
  const levels = size.shelfLevels ?? Array.from({length:shelves}, (_,i) => t + gap + i * (gap+t));

  if (view === 'side') {
    face('#e8f0f0', [[0,leftTop,0],[0,leftTop,d],[0,h,d],[0,h,0]]);
    if(transparentWalls&&rail)face('#9da8b2',[[0,rail.fromTop-rail.diameter/2,rail.fromFront-rail.diameter/2],[0,rail.fromTop-rail.diameter/2,rail.fromFront+rail.diameter/2],[0,rail.fromTop+rail.diameter/2,rail.fromFront+rail.diameter/2],[0,rail.fromTop+rail.diameter/2,rail.fromFront-rail.diameter/2]]);
    if(transparentWalls)for (const y of levels) face('none', [[0,y,sf],[0,y,d-size.backThickness],[0,y+t,d-size.backThickness],[0,y+t,sf]], true);
    for(const piece of pieces){
      if(!transparentWalls||!pieceFits(piece,size)||piece.type==='door'&&!showDoors)continue;
      const {y,height}=piece;
      const start=piece.type==='shelf'?5:0;
      const end=piece.type==='door'?t:piece.type==='shelf'?d-size.backThickness:d;
      face('none', [[0,y,start],[0,y,end],[0,y+height,end],[0,y+height,start]],true);
    }
  } else {
    const leftProfile=unit&&unitGableProfile(unit,size,'left'),rightProfile=unit&&unitGableProfile(unit,size,'right');
    const isoGable=(p:Point[],fill:string)=>{face(fill,p.map(([x,y])=>[x,h-y,0]));for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];face(fill,[[a[0],h-a[1],0],[b[0],h-b[1],0],[b[0],h-b[1],d],[a[0],h-a[1],d]]);}};
    if (view === 'isometric') {
      face('#e6eded', [[t,t,d-size.backThickness],[w-t,t,d-size.backThickness],[w-t,h-t,d-size.backThickness],[t,h-t,d-size.backThickness]]);
      if(!rightProfile)face('#c2d7db', [[w,rightTop,0],[w,rightTop,d],[w,h,d],[w,h,0]]);
      if(!leftProfile)face('#cfe1e4', [[0,leftTop,0],[0,leftTop,d],[0,h,d],[0,h,0]]);
      face('#e5eeee', [[t,h-t,0],[w-t,h-t,0],[w-t,h-t,d],[t,h-t,d]]);
      for (const y of [...levels].reverse()) face('#d8e6e8', [[t,y,sf],[w-t,y,sf],[w-t,y,sd+sf],[t,y,sd+sf]]);
      face('#eef4f3', [[t,0,0],[w-t,0,0],[w-t,0,d],[t,0,d]]);
      if(leftProfile)isoGable(leftProfile,'#cfe1e4');else face('#cfe1e4', [[0,leftTop,0],[t,leftTop,0],[t,leftTop,d],[0,leftTop,d]]);
      if(rightProfile)isoGable(rightProfile,'#c2d7db');else face('#c2d7db', [[w-t,rightTop,0],[w,rightTop,0],[w,rightTop,d],[w-t,rightTop,d]]);
    } else front(t,t,w-t,h-t,'#f1f5f4');
    front(t,0,w-t,t,'#c7dde1');
    front(t,h-t,w-t,h,'#c7dde1');
    const caseGable=(side:'left'|'right',fill:string)=>{const profile=unit&&unitGableProfile(unit,size,side);if(profile)face(fill,profile.map(([x,y])=>[x,h-y,0]));else if(side==='left')front(0,leftTop,t,h,fill);else front(w-t,rightTop,w,h,fill);};
    caseGable('left','#c7dde1');caseGable('right','#bdd4da');
    for (const y of levels) face('#c7dde1',[[t,y,sf],[w-t,y,sf],[w-t,y+t,sf],[t,y+t,sf]]);
    if(rail){const y=rail.fromTop,z=rail.fromFront,r=rail.diameter/2,m=rail.mountRadius;face('#aeb6bf',[[t,y-r,z],[w-t,y-r,z],[w-t,y+r,z],[t,y+r,z]]);for(const x of [t,w-t-3])face('#77838e',[[x,y-m,z],[x+3,y-m,z],[x+3,y+m,z],[x,y+m,z]]);}
    const bank=unit?internalDrawerBank(unit,size):null;
    if(bank?.valid)for(const f of bank.fillers)front(f.x,f.y,f.x+f.width,f.y+f.height,'#c7dde1');
    const visiblePieces=pieces.filter(piece=>(piece.id.startsWith('drawer-')||pieceFits(piece,size))&&(showDoors||piece.type!=='door'));
    const interior=visiblePieces.filter(piece=>piece.type==='shelf'||piece.type==='divider');
    const fronts=visiblePieces.filter(piece=>piece.type==='drawer'||piece.type==='door');
    for(const piece of [...interior,...fronts]){
      const {x,y,width,height,type}=piece;
      const right=x+width,bottom=y+height;
      if(view==='isometric'&&type==='shelf')face('#d8e6e8',[[x,y,5],[right,y,5],[right,y,sd+5],[x,y,sd+5]]);
      if(view==='isometric'&&type==='divider')face('#d8e6e8',[[right,y,0],[right,y,d],[right,bottom,d],[right,bottom,0]]);
      const drawerStyle=type==='drawer'&&unit?drawerFace(unit,Number(piece.id.split('-')[1])):undefined;
      if(type==='shelf')face('#c7dde1',[[x,y,5],[right,y,5],[right,bottom,5],[x,bottom,5]]);
      else if(type==='drawer'&&drawerStyle?.style==='notch')face('#dce4ef',drawerFaceOutline(drawerStyle,width,height).map(([px,py])=>[x+px,y+height-py,0]));
      else front(x,y,right,bottom,type==='drawer'?'#dce4ef':type==='door'?'#d7e5df':'#c7dde1');
      if(type==='drawer'&&(!drawerStyle||drawerStyle.style==='handle'||drawerStyle.style==='glass'))front(x+width*.38,y+height*.43,x+width*.62,y+height*.57,'#46615c');
      if(type==='door')front(x+width*.84,y+height*.42,x+width*.89,y+height*.58,'#46615c');
    }
    // The visible gable must cover shelf geometry behind it in solid mode.
    if(view==='isometric'&&!transparentWalls){
      if(!rightProfile)face('#c2d7db', [[w,rightTop,0],[w,rightTop,d],[w,h,d],[w,h,0]]);
      if(rightProfile)isoGable(rightProfile,'#c2d7db');else face('#c2d7db', [[w-t,rightTop,0],[w,rightTop,0],[w,rightTop,d],[w-t,rightTop,d]]);
      if(!rightProfile)caseGable('right','#bdd4da');
    }
    for(const f of doorFrameParts(size)){
      const ft=h-f.y-f.height,fb=h-f.y,r=f.x+f.width;
      face('#b8c2c7',[[f.x,ft,f.z],[r,ft,f.z],[r,fb,f.z],[f.x,fb,f.z]]);
      if(view==='isometric')face('#a1b0b5',[[r,ft,f.z],[r,ft,f.z+f.depth],[r,fb,f.z+f.depth],[r,fb,f.z]]);
    }
    if(showDoors)for(const {left,right,handleLeft,handleRight,handleBottom,handleTop,hasHandle,bottom,height,frontZ} of doorFronts(size)){
      const top=h-bottom-height;
      face('#d7e5df',[[left,top,frontZ],[right,top,frontZ],[right,top+height,frontZ],[left,top+height,frontZ]]);
      if(hasHandle)face('#46615c',[[handleLeft,h-handleTop,frontZ],[handleRight,h-handleTop,frontZ],[handleRight,h-handleBottom,frontZ],[handleLeft,h-handleBottom,frontZ]]);
    }
  }

  if(size.legHeight&&view!=='top'){
    const inset=Math.min(65,w/4,d/4), l=size.legHeight;
    for(const x of [inset,w-inset])for(const z of [inset,d-inset]){
      if(view==='front'&&z!==inset||view==='side'&&x!==inset)continue;
      for(const [a,b,r] of [[0,l*.75,18],[l*.75,l*.9,22],[l*.9,l,30]]){
        face('#292929',[[x-r,h+a,z],[x+r,h+a,z],[x+r,h+b,z],[x-r,h+b,z]]);
        if(view==='side') {faces.pop();face('#292929',[[x,h+a,z-r],[x,h+a,z+r],[x,h+b,z+r],[x,h+b,z-r]]);}
      }
    }
  }
  return { faces, width: view==='side'?d:view==='isometric'?(w+d)*diagonal:w,
    height: view==='isometric'?size.totalHeight+(w+d)/2:size.totalHeight };
}

export function floorPlan(design:ReferenceDesign){
 const units=[design,...(design.adjacentUnits??[])];
 const sizes=units.map(unitDimensions);
 if(sizes.some(s=>!s))return null;
 const items:PlanUnit[]=[];
 let angle=0,origin:Point=[0,0];
 const axes:Point[]=[[1,0],[0,1],[-1,0],[0,-1]];
 const move=(p:Point,a:Point,n:number):Point=>[p[0]+a[0]*n,p[1]+a[1]*n];
 for(let i=0;i<units.length;i++){
  const unit=units[i],size=sizes[i]!;
  if(i){
   const prev=items[i-1],end=move(prev.origin,prev.u,prev.size.width);
   const turn=unit.turn??'straight',gap=turn==='straight'?0:Number(unit.cornerClearance??'50');
   if(!Number.isFinite(gap)||gap<0||gap>10000)return null;
   if(turn==='right'){
    origin=move(end,prev.u,size.depth+gap);
    angle=(angle+1)%4;
   }else if(turn==='left'){
    origin=move(move(end,prev.u,-size.depth),prev.v,-gap);
    angle=(angle+3)%4;
   }else origin=end;
  }
  if(unit.placement){
   origin=[unit.placement.x,unit.placement.y];
   angle=unit.placement.angle;
   if(!origin.every(Number.isFinite)||!Number.isFinite(angle)||angle<0||angle>=4)return null;
  }
  const u:Point=Number.isInteger(angle)?axes[angle]:[Math.cos(angle*Math.PI/2),Math.sin(angle*Math.PI/2)],v:Point=[-u[1],u[0]];
  const profile=panelProfile(unit,size);
  const corners=profile?.plane==='floor'
   ?profile.points.map(([x,z])=>move(move(origin,u,x),v,z))
   :[origin,move(origin,u,size.width),move(move(origin,u,size.width),v,size.depth),move(origin,v,size.depth)];
  items.push({index:i,size,unit,origin,u,v,corners,angle});
 }
 // Join perpendicular cabinet fronts at their nearest outward-facing ends.
 const fillers:{owner:number;origin:Point;angle:number;width:number;height:number;thickness:number;elevation:number;corners:Point[];auto?:boolean;fixingReturn?:boolean}[]=[];
 const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1];
 for(let i=1;i<items.length;i++){
  const b=items[i];if(b.size.solid||b.unit.fillerWidth==='0'||b.unit.fillerReturn==='0')continue;
  const w1=Math.max(0,Math.min(300,Number(b.unit.fillerWidth??'50')||0));
  const w2=Math.max(0,Math.min(300,Number(b.unit.fillerReturn??'50')||0));
  if(!w1||!w2)continue;
  let best:{a:PlanUnit;pa:Point;pb:Point;da:Point;db:Point;target:Point;score:number}|undefined;
  for(const a of items.slice(0,i)){
   if(a.size.solid||Math.abs(dot(a.u,b.u))>.1||design.workspaceCategory==='floor-plan'&&a.unit.assemblyGroup?.id!==b.unit.assemblyGroup?.id)continue;
   for(const ae of [0,1])for(const be of [0,1]){
    const pa=move(a.origin,a.u,ae*a.size.width),pb=move(b.origin,b.u,be*b.size.width);
    const da:Point=ae?a.u:[-a.u[0],-a.u[1]],db:Point=be?b.u:[-b.u[0],-b.u[1]];
    // Inside corner: each cabinet extends away from the other's front.
    if(dot(da,b.v)<0||dot(db,a.v)<0)continue;
    // Locate the joint on the actual exterior door planes, not the carcass fronts.
     const faceA=move(pa,a.v,-a.size.thickness);
     const corner=move(faceA,da,w1);
     const faceB=move(corner,db,-w2);
     const target=move(faceB,b.v,b.size.thickness);
    const score=Math.hypot(target[0]-pb[0],target[1]-pb[1]);
    const close=Math.hypot(pa[0]-pb[0],pa[1]-pb[1]);
    if((score<=110||close<=110)&&(!best||score<best.score))best={a,pa,pb,da,db,target,score};
   }
  }
  if(!best)continue;
  const {a,pa,pb,da,db,target}=best;
  const dx=target[0]-pb[0],dz=target[1]-pb[1];
  b.origin=[b.origin[0]+dx,b.origin[1]+dz];b.corners=b.corners.map(([x,z])=>[x+dx,z+dz]);
    const elevation=Math.max(a.size.elevation+a.size.legHeight,b.size.elevation+b.size.legHeight);
  const height=Math.min(a.size.totalHeight,b.size.totalHeight)-elevation;
  if(height<=0)continue;
  const push=(item:PlanUnit,end:Point,dir:Point,width:number)=>{
   const thickness=item.size.thickness;
   const start=dot(dir,item.u)>0?end:move(end,dir,width);
   const front=move(start,item.v,-thickness),right=move(front,item.u,width);
   const corners=[front,right,move(right,item.v,thickness),start];
   fillers.push({owner:b.index,origin:front,angle:item.angle,width,height,thickness,elevation,corners});
  };
  // Extend the first panel across the return thickness for a closed butt joint.
   // The return ends against that panel; neither panel overlaps the other.
   push(a,pa,da,w1+b.size.thickness);push(b,target,db,w2);
   // Each hidden backing board is perpendicular to its visible filler, bears
   // against the adjacent gable, and begins exactly at the filler rear face.
   // Preserve the two original visible boards and their machining IDs.
   const fixingDepth=Math.max(0,Math.min(300,Number(b.unit.fillerFixingDepth??'50')||0));
   const pushFixingReturn=(item:PlanUnit,end:Point,dir:Point,visibleWidth:number)=>{
    const thickness=item.size.thickness,width=Math.min(fixingDepth,item.size.depth);
    if(width<.05||visibleWidth+.051<thickness)return;
    const positive=dot(dir,item.u)>0;
    const start=positive?move(end,item.v,width):end;
    const u:Point=positive?[-item.v[0],-item.v[1]]:item.v;
    const angle=(item.angle+(positive?3:1))%4;
    const right=move(start,u,width);
    const corners=[start,right,move(right,dir,thickness),move(start,dir,thickness)];
    fillers.push({owner:b.index,origin:start,angle,width,height,thickness,elevation,corners,fixingReturn:true});
   };
   pushFixingReturn(a,pa,da,w1+b.size.thickness);
   pushFixingReturn(b,target,db,w2);
 }
 const bounds=(points:Point[])=>({minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))});
 // Optional gap fillers: never move units; only bridge aligned front planes and full-height walls.
 if(design.room?.autoFillers){
  const maxGap=Math.max(0,Math.min(300,Number(design.room.maxFillerGap??300)||0)),eps=.025;
  const overlaps=(a:Point[],b:Point[])=>{const p=bounds(a),q=bounds(b);return Math.min(p.maxX,q.maxX)-Math.max(p.minX,q.minX)>eps&&Math.min(p.maxZ,q.maxZ)-Math.max(p.minZ,q.minZ)>eps;};
  for(const item of items){
   if(item.size.solid)continue;
   const {size,origin,u,v}=item,t=size.thickness,elevation=size.elevation+size.legHeight,front=dot(origin,v)-t;
   // Manual corner-filler machining must not be remapped onto generated panels.
   if(Object.keys(item.unit.panelMachining??{}).some(key=>/^corner-filler(?:-fixing-return)?:/.test(key)))continue;
   for(const sign of [-1,1]){
    const edge=dot(origin,u)+(sign===1?size.width:0),height=sign===1?size.rightHeight:size.leftHeight;
    let gap=Infinity;
    for(const other of items){
     if(other===item||other.size.solid||other.angle!==item.angle)continue;
     const otherBase=other.size.elevation+other.size.legHeight,otherHeight=sign===1?other.size.leftHeight:other.size.rightHeight;
     if(Math.abs(dot(other.origin,v)-other.size.thickness-front)>eps||Math.abs(otherBase-elevation)>eps||Math.abs(otherHeight-height)>eps||Math.abs(other.size.thickness-t)>eps)continue;
     const otherEdge=dot(other.origin,u)+(sign===-1?other.size.width:0),distance=(otherEdge-edge)*sign;
     if(distance>=.05&&distance<=maxGap)gap=Math.min(gap,distance);
    }
    for(const wall of design.room.walls){
     if(wall.curveSweep)continue;
     const a=wall.angle*Math.PI/180,axis:Point=[Math.cos(a),Math.sin(a)];
     if(Math.abs(dot(axis,v))<.999999)continue;
     const centre=wallCentrePoint(wall,design.room),start:Point=[centre.x,centre.z],end=move(start,axis,wall.length),w0=dot(start,v),w1=dot(end,v),low=wall.elevation??0;
     if(Math.min(w0,w1)>front+eps||Math.max(w0,w1)<front+t-eps||low>elevation+eps||low+wall.height<elevation+height-eps)continue;
     const hasOpening=(design.room.objects??[]).some(o=>{
      if(o.wallId!==wall.id||(o.kind!=='door'&&o.kind!=='window')||!Number.isFinite(o.offset))return false;
      const centre=w0+dot(axis,v)*o.offset!;
      return centre+o.width/2>front&&centre-o.width/2<front+t&&o.elevation+o.height>elevation&&o.elevation<elevation+height;
     });
     if(hasOpening)continue;
     const face=dot(start,u)-sign*wall.thickness/2,distance=(face-edge)*sign;
     if(distance>=.05&&distance<=maxGap)gap=Math.min(gap,distance);
    }
    if(!Number.isFinite(gap))continue;
    const width=Math.floor((gap+1e-7)*20)/20;if(width<.05)continue;
    const startU=sign===1?edge:edge-width;
    const start:Point=[u[0]*startU+v[0]*front,u[1]*startU+v[1]*front],right=move(start,u,width);
    const corners=[start,right,move(right,v,t),move(start,v,t)];
    if(items.some(other=>other!==item&&Math.min(elevation+height,other.size.totalHeight)>Math.max(elevation,other.size.elevation)+eps&&overlaps(corners,other.corners)))continue;
    if(fillers.some(f=>Math.min(elevation+height,f.elevation+f.height)>Math.max(elevation,f.elevation)+eps&&overlaps(corners,f.corners)))continue;
    fillers.push({owner:item.index,origin:start,angle:item.angle,width,height,thickness:t,elevation,corners,auto:true});
   }
  }
 }
 assignContinuousPlinths(items);
 const b=bounds([...items,...fillers].flatMap(item=>item.corners));
 const asConvexStrips=(item:PlanUnit)=>{
  const corners=item.corners;
  if(item.unit.panelShape?.type!=='bend')return [corners];
  const half=corners.length/2;
  return Array.from({length:half-1},(_,i)=>[corners[i],corners[i+1],corners[corners.length-2-i],corners[corners.length-1-i]]);
 };
 const intersects=(a:Point[],b:Point[])=>[a,b].every(polygon=>polygon.every(([x,z],i)=>{
  const next=polygon[(i+1)%polygon.length];
  const axis:Point=[next[1]-z,x-next[0]];
  if(Math.hypot(...axis)<1e-8)return true;
  return Math.min(Math.max(...a.map(p=>dot(p,axis))),Math.max(...b.map(p=>dot(p,axis))))
   -Math.max(Math.min(...a.map(p=>dot(p,axis))),Math.min(...b.map(p=>dot(p,axis))))>1e-6;
 }));
 const collisions:string[]=[];
 items.forEach((a,i)=>items.slice(i+1).forEach(c=>{
  if(a.unit.constructionKind==='stairs'&&c.unit.constructionKind==='stairs'&&a.unit.assemblyGroup?.id&&a.unit.assemblyGroup.id===c.unit.assemblyGroup?.id)return;
  const x=bounds(a.corners),z=bounds(c.corners);
  if(Math.min(a.size.totalHeight,c.size.totalHeight)<=Math.max(a.size.elevation,c.size.elevation))return;
  if(Math.min(x.maxX,z.maxX)-Math.max(x.minX,z.minX)<=1e-6||Math.min(x.maxZ,z.maxZ)-Math.max(x.minZ,z.minZ)<=1e-6)return;
  if(asConvexStrips(a).some(left=>asConvexStrips(c).some(right=>intersects(left,right)))){
   collisions.push('Units '+(a.index+1)+' and '+(c.index+1)+' overlap');
  }
 }));
 const runs:{angle:number;length:number;units:number[]}[]=[];
 items.forEach(item=>{const last=runs[runs.length-1];if(last&&last.angle===item.angle){last.length+=item.size.width;last.units.push(item.index+1);}else runs.push({angle:item.angle,length:item.size.width,units:[item.index+1]});});
 return {items,fillers,...b,width:b.maxX-b.minX,depth:b.maxZ-b.minZ,collisions,runs,hasManualPositions:units.some(unit=>unit.placement),hasCorners:items.some(item=>item.angle!==0||item.unit.turn&&item.unit.turn!=='straight')};
}

export function placeUnit(design:ReferenceDesign,plan:NonNullable<ReturnType<typeof floorPlan>>,index:number,delta:DrawingPoint,angle?:number,snapping=true){
 const units=plan.items.map(item=>{
  const moving=item.index===index;
  const nextAngle=moving?(angle??item.angle):item.angle;
  let [x,y]=item.origin;
  if(moving){
   x+=delta.x;
   y+=delta.y;
  }
  if(nextAngle!==item.angle){
   // Pivot around the middle of the footprint without shifting its neighbours.
   const dx=(item.u[0]*item.size.width+item.v[0]*item.size.depth)/2;
   const dy=(item.u[1]*item.size.width+item.v[1]*item.size.depth)/2;
   const a=(nextAngle-item.angle)*Math.PI/2,rotated=[dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)];
   x+=dx-rotated[0];
   y+=dy-rotated[1];
  }
  if(moving&&snapping&&nextAngle===item.angle){
   const xs=item.corners.map(p=>p[0]+delta.x),ys=item.corners.map(p=>p[1]+delta.y);
   const snap=(edges:number[],targets:number[])=>{let best=75;let shift=0;for(const e of edges)for(const t of targets){const diff=t-e;if(Math.abs(diff)<best){best=Math.abs(diff);shift=diff;}}return shift;};
   const others=plan.items.filter(o=>o.index!==index);
   x+=snap([Math.min(...xs),Math.max(...xs)],others.flatMap(o=>o.corners.map(p=>p[0])));
   y+=snap([Math.min(...ys),Math.max(...ys)],others.flatMap(o=>o.corners.map(p=>p[1])));
  }
  // Snap the cabinet back (local +depth) to a parallel wall's finished face.
  // Keep room visibility independent of placement and do not move locked units.
  if(moving&&snapping&&!item.size.solid&&!item.unit.locked&&nextAngle===item.angle){
   const dot=(ax:number,ay:number,bx:number,by:number)=>ax*bx+ay*by;
   const [ux,uy]=item.u,[vx,vy]=item.v;
   let best=75, correction=0;
   const start=dot(x,y,ux,uy),back=dot(x,y,vx,vy)+item.size.depth;
   for(const wall of design.room?.walls??[]){
    if(wall.curveSweep)continue;
    const rad=wall.angle*Math.PI/180,wx=Math.cos(rad),wy=Math.sin(rad);
    if(Math.abs(dot(wx,wy,ux,uy))<.999999)continue;
    const low=(wall.elevation??0),high=low+wall.height;
    const base=Number(item.unit.elevation??0)||0;
    if(base>=high||base+item.size.totalHeight<=low)continue;
    const centre=wallCentrePoint(wall,design.room),a=dot(centre.x,centre.z,ux,uy),b=a+dot(wx,wy,ux,uy)*wall.length;
    if(Math.min(start+item.size.width,Math.max(a,b))-Math.max(start,Math.min(a,b))<=0)continue;
    const face=dot(centre.x,centre.z,vx,vy)-wall.thickness/2;
    const shift=face-back;
    if(Math.abs(shift)<best){best=Math.abs(shift);correction=shift;}
   }
   x+=vx*correction;y+=vy*correction;
  }
  const placement={x,y,angle:nextAngle};
  return {...item.unit,placement};
 });
 return {...design,placement:units[0].placement,adjacentUnits:units.slice(1)};
}

type WorldPoint=[number,number,number];
type Surface={points:WorldPoint[];fill:string;detail?:WorldPoint[];unitIndex:number};
type Interval={min:number;max:number};

function intervals(points:number[][]):Interval[]{
 return points[0].map((_,axis)=>{
  const values=points.map(point=>point[axis]);
  return {min:Math.min(...values),max:Math.max(...values)};
 });
}

function orderIsometricSurfaces(surfaces:Surface[],cameraX:number){
 const epsilon=1e-7;
 const entries=surfaces.map(surface=>({
  surface,
  // Increasing coordinates are nearer to the camera along each of these axes.
  spatial:intervals(surface.points.map(([x,y,z])=>[cameraX*x,-y,-z])),
  // Normals to the three projected axes test overlap of projected rectangles.
  screen:intervals(surface.points.map(([x,y,z])=>[x+cameraX*z,y-z,y+cameraX*x])),
  after:[] as number[],
  incoming:0,
 }));
 entries.forEach((a,i)=>{
  for(let j=i+1;j<entries.length;j++){
   const b=entries[j];
   if(a.screen.some((range,axis)=>{
    const other=b.screen[axis];
    return range.max<=other.min+epsilon||other.max<=range.min+epsilon;
   }))continue;
   const behind=(far:typeof a,near:typeof a)=>far.spatial.some((range,axis)=>{
    const other=near.spatial[axis];
    return range.max<=other.min+epsilon&&range.min<other.max-epsilon;
   });
   if(behind(a,b)){a.after.push(j);b.incoming++;}
   else if(behind(b,a)){b.after.push(i);a.incoming++;}
  }
 });
 const ready=entries.flatMap((entry,index)=>entry.incoming===0?[index]:[]);
 const ordered:Surface[]=[];
 for(const index of ready){
  const entry=entries[index];
  ordered.push(entry.surface);
  for(const next of entry.after)if(--entries[next].incoming===0)ready.push(next);
 }
 // Intersecting units can be previewed, even while the layout has a collision.
 return ordered.length===surfaces.length?ordered:surfaces;
}

function cornerIsometric(plan:NonNullable<ReturnType<typeof floorPlan>>,showDoors:boolean,transparentWalls:boolean){
 const diagonal=Math.sqrt(3)/2,height=Math.max(...plan.items.map(i=>i.size.totalHeight));
 const surfaces:Surface[]=[];
 // Show the fronts of the main run and as many returns as the angle permits.
 const cameraX=plan.items.reduce((score,item)=>score-item.v[0],0)<0?-1:1;
  const box=(part:{origin:Point;u:Point;v:Point;index:number;elevation:number;legHeight:number;height:number},x:number,y:number,z:number,ww:number,hh:number,dd:number,fill:string,handle?:[number,number,number,number])=>{
   const {origin,u,v,index,elevation,legHeight}=part;
   const h=part.height;
   const world=(x:number,y:number,z:number):WorldPoint=>[origin[0]+u[0]*x+v[0]*z,height-elevation-legHeight-h+y,origin[1]+u[1]*x+v[1]*z];
   if(ww<=0||hh<=0||dd<=0)return;
   const face=(points:WorldPoint[],color:string,detail?:WorldPoint[])=>{
    surfaces.push({points:points.map(p=>world(...p)),fill:color,detail:detail?.map(p=>world(...p)),unitIndex:index});
   };
   const r=x+ww,b=y+hh,k=z+dd;
   face([[x,y,z],[r,y,z],[r,y,k],[x,y,k]],'#eef4f3');
   if(cameraX*u[0]-u[1]>0)face([[r,y,z],[r,y,k],[r,b,k],[r,b,z]],fill);
   else face([[x,y,z],[x,y,k],[x,b,k],[x,b,z]],fill);
   if(cameraX*v[0]-v[1]<0){
    const detail:WorldPoint[]|undefined=handle?[[handle[0],handle[2],z],[handle[1],handle[2],z],[handle[1],handle[3],z],[handle[0],handle[3],z]]:undefined;
    face([[x,y,z],[r,y,z],[r,b,z],[x,b,z]],fill,detail);
   }
   else face([[x,y,k],[r,y,k],[r,b,k],[x,b,k]],fill);
  };
 for(const item of plan.items){
  const {size:s,unit,u,origin}=item;
  const {width:w,depth:d,height:h,thickness:t,shelfDepth:sd,backThickness:bt}=s;
  const part={...item,elevation:s.elevation,legHeight:s.legHeight,height:h};
  const panel=(x:number,y:number,z:number,w:number,h:number,d:number,fill:string,handle?:[number,number,number,number])=>box(part,x,y,z,w,h,d,fill,handle);
  const profile=panelProfile(unit,s);
  if(profile){
   const world=(x:number,y:number,z:number):WorldPoint=>[origin[0]+u[0]*x+item.v[0]*z,height-s.totalHeight+y,origin[1]+u[1]*x+item.v[1]*z];
   const floor=profile.plane==='floor';
   const profileFace=(points:WorldPoint[],fill:string)=>surfaces.push({points,fill,unitIndex:item.index});
   const point=(p:Point,depth:number)=>floor?world(p[0],h-depth,p[1]):world(p[0],h-p[1],depth);
   const p=profile.points;
   if(floor)profileFace(p.map(vertex=>point(vertex,profile.thickness)),'#eef4f3');
   else profileFace(p.map(vertex=>point(vertex,cameraX*item.v[0]-item.v[1]<0?0:d)),'#bed6cb');
   const lookX=cameraX*u[0]-u[1],lookZ=cameraX*item.v[0]-item.v[1];
   const winding=p.reduce((sum,c,i)=>{const n=p[(i+1)%p.length];return sum+c[0]*n[1]-c[1]*n[0];},0)>0?1:-1;
   p.forEach((start,i)=>{
    const end=p[(i+1)%p.length],nx=winding*(end[1]-start[1]),ny=winding*(start[0]-end[0]);
    if(nx*lookX+ny*(floor?lookZ:1)<=1e-8)return;
    profileFace([point(start,0),point(end,0),point(end,profile.thickness),point(start,profile.thickness)],'#aecac1');
   });
   continue;
  }
  if(s.solid){panel(0,0,0,w,h,d,'#bed6cb');continue;}
  if(s.raked){
   const p3=(p:[number,number],z:number):WorldPoint=>[origin[0]+u[0]*p[0]+item.v[0]*z,height-s.totalHeight+h-p[1],origin[1]+u[1]*p[0]+item.v[1]*z];
   const prism=(p:[number,number][],z:number,depth:number,fill:string)=>{
    surfaces.push({points:p.map(v=>p3(v,z)),fill,unitIndex:item.index});
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];surfaces.push({points:[p3(a,z),p3(b,z),p3(b,z+depth),p3(a,z+depth)],fill:'#c2d7db',unitIndex:item.index});}
   };
   for(const p of rakedBoards(s)){if(transparentWalls&&['left','right'].includes(p.key))continue;prism(p.outline,p.z,p.depth,'#c7dde1');}
   if(showDoors)for(const p of doorFronts(s)){const [l,r]=p.rakeHeights??[p.height,p.height];prism([[p.left,p.bottom],[p.right,p.bottom],[p.right,p.bottom+r],[p.left,p.bottom+l]],p.frontZ,t,'#d7e5df');}
   continue;
  }
  const plinth=plinthGeometry(unit,s);
  if(s.legHeight){const inset=Math.min(65,w/4,d/4),front=plinth?Math.max(inset,plinth.setback+plinth.thickness+30):inset;for(const x of [inset,w-inset])for(const z of Array.from(new Set([front,Math.max(front,d-inset)]))){panel(x-18,h,z-18,36,s.legHeight*.9,36,'#292929');panel(x-30,h+s.legHeight*.9,z-30,60,s.legHeight*.1,60,'#292929');}}
  if(plinth?.draw)panel(plinth.start,h,plinth.setback,plinth.length,plinth.height,plinth.thickness,'#c7dde1');
  const gable=(side:'left'|'right',fill:string)=>{const p=unitGableProfile(unit,s,side);if(!p){panel(side==='left'?0:w-t,h-(side==='left'?s.leftHeight:s.rightHeight),0,t,side==='left'?s.leftHeight:s.rightHeight,d,fill);return;}const world=([x,y]:Point,z:number):WorldPoint=>[origin[0]+u[0]*x+item.v[0]*z,height-s.totalHeight+h-y,origin[1]+u[1]*x+item.v[1]*z];const look=cameraX*item.v[0]-item.v[1];surfaces.push({points:p.map(v=>world(v,look<0?0:d)),fill,unitIndex:item.index});for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];surfaces.push({points:[world(a,0),world(b,0),world(b,d),world(a,d)],fill,unitIndex:item.index});}};
  if(!transparentWalls||cameraX*u[0]-u[1]>0)gable('left','#c7dde1');
  if(!transparentWalls||cameraX*u[0]-u[1]<0)gable('right','#c2d7db');
  panel(t,t,d-bt,w-2*t,h-2*t,bt,'#e6eded');
  panel(t,0,0,w-2*t,t,d,'#c7dde1');panel(t,h-t,0,w-2*t,t,d,'#c7dde1');
  s.shelfLevels.forEach(y=>panel(t,y,shelfFrontRecess(s),w-2*t,t,sd,'#d8e6e8'));
  if(unit.custom)for(const p of unit.pieces??[]){if(pieceFits(p,s)&&(p.type!=='door'||showDoors))panel(p.x,p.y,p.type==='door'?-t:p.type==='shelf'?5:0,p.width,p.height,p.type==='door'||p.type==='drawer'?t:p.type==='shelf'?sd:d-bt,'#d7e5df');}
  const bank=internalDrawerBank(unit,s);
  if(bank?.valid)for(const f of bank.fillers)panel(f.x,f.y,f.z,f.width,f.height,f.depth,'#c7dde1');
  for(const p of drawerFronts(unit,s))if(showDoors||drawerGroupForPart(unit,p.id).drawerMode==='internal')panel(p.x,p.y,drawerFrontZ(unit,s,p.id),p.width,p.height,t,'#dce4ef');
  for(const f of doorFrameParts(s))panel(f.x,h-f.y-f.height,f.z,f.width,f.height,f.depth,'#b8c2c7');
  if(showDoors)for(const {left,right,handleLeft,handleRight,handleBottom,handleTop,hasHandle,bottom,height,frontZ} of doorFronts(s)){
   panel(left,h-bottom-height,frontZ,right-left,height,t,'#d7e5df',hasHandle?[handleLeft,handleRight,h-handleTop,h-handleBottom]:undefined);
  }
 }
 for(const f of plan.fillers){
  const u:Point=[(f.corners[1][0]-f.origin[0])/f.width,(f.corners[1][1]-f.origin[1])/f.width];
  box({...f,u,v:[-u[1],u[0]],index:f.owner,legHeight:0},0,0,0,f.width,f.height,f.thickness,'#c7dde1');
 }
 const project=([x,y,z]:WorldPoint):Point=>[(-x-cameraX*z)*diagonal,y+(cameraX*x-z)/2];
 const faces:Face[]=orderIsometricSurfaces(surfaces,cameraX).flatMap(({points,fill,detail,unitIndex})=>[
  {fill,unitIndex,points:points.map(project)},
  ...(detail?[{unitIndex,fill:'#46615c',points:detail.map(project)}]:[]),
 ]);
 const points=faces.flatMap(f=>f.points);
 const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1]));
 const width=Math.max(...points.map(p=>p[0]))-minX,ph=Math.max(...points.map(p=>p[1]))-minY;
 return {faces:faces.map(f=>({...f,points:f.points.map(([x,y]):Point=>[x-minX,y-minY])})),width,height:ph,wallWidth:plan.width,wallHeight:height,wallDepth:plan.depth};
}

export function wallView(design:ReferenceDesign,view:View,showDoors:boolean,transparentWalls=false){
 const plan=floorPlan(design);
 if(!plan)return null;
 if(view==='top'){
  const faces:Face[]=plan.items.map(item=>({fill:'#dceae2',points:item.corners.map(([x,z]):Point=>[x-plan.minX,z-plan.minZ])}));
  for(const item of plan.items){
   const {origin,u,v,size}=item;
   if(panelProfile(item.unit,size)?.plane==='floor')continue;
   const p=(x:number,z:number):Point=>[origin[0]+u[0]*x+v[0]*z-plan.minX,origin[1]+u[1]*x+v[1]*z-plan.minZ];
   faces.push({fill:'#a6c5b4',points:[p(0,0),p(size.width,0),p(size.width,Math.min(size.thickness,size.depth)),p(0,Math.min(size.thickness,size.depth))]});
  }
  for(const filler of plan.fillers)faces.push({fill:'#c7dde1',points:filler.corners.map(([x,z])=>[x-plan.minX,z-plan.minZ])});
  return {faces,width:plan.width,height:plan.depth,wallWidth:plan.width,wallHeight:Math.max(...plan.items.map(i=>i.size.totalHeight)),wallDepth:plan.depth};
 }
 if(view==='isometric')return cornerIsometric(plan,showDoors,transparentWalls);
 const units=[design,...(design.adjacentUnits??[])];
 const valid=plan.items.map(item=>item.size);
 const shown=view==='side'?valid.slice(-1):valid;
 const height=Math.max(...shown.map(s=>s.totalHeight)),depth=Math.max(...shown.map(s=>s.depth)),width=view==='side'?shown[0].width:valid.reduce((sum,s,i)=>sum+elevationWidth(units[i],s),0);
 const faces:Face[]=[];
 let offset=0;
 // Draw left to right: the next unit's front occludes the preceding shared gable.
 const positions=valid.map((s,i)=>{const x=offset;offset+=elevationWidth(units[i],s);return x;});
 const order=valid.map((_,i)=>i);

 if(view==='side')order.splice(0,order.length,valid.length-1);
 for(const i of order){
  const size=valid[i],x=positions[i],unit=units[i];
  const image=unitView(size,view,showDoors,unit.custom?unit.pieces:drawerFronts(unit,size).filter(p=>showDoors||drawerGroupForPart(unit,p.id).drawerMode==='internal'),transparentWalls,hangingRailLayout(unit,size),unit);
  const dx=view==='front'?x:0;
  const dy=height-size.totalHeight;
  const profile=panelProfile(unit,size);
  if(view==='front'&&profile){
   const outline=profile.plane==='front'?profile.points:[[0,0],[elevationWidth(unit,size),0],[elevationWidth(unit,size),size.height],[0,size.height]];
   faces.push({unitIndex:i,fill:'#bed6cb',points:outline.map(([px,py])=>[x+px,dy+size.height-py])});
   continue;
  }
  faces.push(...image.faces.map(face=>({...face,unitIndex:i,points:face.points.map(([px,py]):Point=>[px+dx,py+dy])})));
 }
 for(const i of order){
  const size=valid[i],plinth=plinthGeometry(units[i],size);if(!plinth)continue;
  const y=height-size.totalHeight+size.height;
  if(view==='side'){
   faces.push({unitIndex:i,fill:'#c7dde1',points:[[plinth.setback,y],[plinth.setback+plinth.thickness,y],[plinth.setback+plinth.thickness,y+plinth.height],[plinth.setback,y+plinth.height]]});continue;
  }
  if(!plinth.draw)continue;
  const members=size.plinthRun?.members??[i],x=Math.min(...members.map(n=>positions[n])),end=Math.max(...members.map(n=>positions[n]+valid[n].width));
  // Flat front elevation arranges cabinets in list order. Do not span unrelated
  // cabinets if a manually rearranged run is not contiguous in that projection.
  const ranges=Math.abs(end-x-plinth.length)<=.1?[[x,end]]:members.map(n=>[positions[n],positions[n]+valid[n].width]);
  for(const [a,b] of ranges)faces.push({unitIndex:i,fill:'#c7dde1',points:[[a,y],[b,y],[b,y+plinth.height],[a,y+plinth.height]]});
 }
 return {faces,width:view==='side'?depth:width,height,wallWidth:width,wallHeight:height,wallDepth:depth};
}

export const shelfMm=(n:number)=>String(Math.round(n*100)/100);
export function panelHoleAnnotations(design:ReferenceDesign){
 const plan=floorPlan(design);
 if(!plan)return [];
 const height=Math.max(...plan.items.map(item=>item.size.totalHeight));
 let left=0;
 return plan.items.flatMap(({unit,size,index})=>{
  const x=left;
  left+=elevationWidth(unit,size);
  if(unit.type!=='panel')return [];
  return (unit.panelHoles??[]).map(hole=>{const shape=unit.panelShape;const profile=shape?.type==='bend'?panelProfile(unit,size):null;const minX=profile?Math.min(...profile.points.map(p=>p[0])):0;return {...hole,index,cx:x+(shape?.type==='bend'?shape.radius*Math.sin(hole.x/shape.radius)-minX:hole.x),cy:height-size.elevation-hole.y,rx:hole.diameter/2*(shape?.type==='bend'?Math.max(.001,Math.abs(Math.cos(hole.x/shape.radius))):1)};});
 });
}
export function shelfMeasurements(design:ReferenceDesign,includeDrawerCap=true){
 const size=unitDimensions(design);
 if(!size||design.custom)return [];
 const levels=[...size.shelfLevels].filter(y=>includeDrawerCap||!size.drawerCapLevels.includes(y)).reverse();
 return levels.map((y,i)=>{
  const centre=size.height-y-size.thickness/2;
  const base=includeDrawerCap?size.thickness:size.shelfBase;
  const previous=i?size.height-levels[i-1]-size.thickness/2:base-size.thickness;
  const floor=i?previous+size.thickness/2:base;
  return {centre,spacing:centre-previous,clearGap:centre-floor-size.thickness/2,y:y+size.thickness/2};
 });
}
export function shelfAnnotations(design:ReferenceDesign){
 const units=[design,...(design.adjacentUnits??[])];
 const sizes=units.map(unitDimensions);
 if(sizes.some(s=>!s))return [];
 const height=Math.max(...sizes.map(s=>s!.totalHeight));
 let offset=0;
 return units.flatMap((unit,i)=>{
  const size=sizes[i]!,x=offset;offset+=elevationWidth(unit,size);
  const rows=shelfMeasurements(unit);
  const top=height-size.height-size.legHeight-size.elevation;
  return rows.map((row,j)=>({x:x+size.width*.22,labelX:x+size.width*.55,y:top+row.y,previousY:j?top+rows[j-1].y:height-size.legHeight-size.elevation,centre:row.centre,spacing:row.spacing,font:Math.min(size.width/16,size.height/(Math.max(rows.length,1)*5),42),unit:i,index:j}));
 });
}


/** Duplicate a placed unit, standalone panel or worktop. Local component IDs
 * intentionally stay intact: door motion and machining records refer to them.
 * The copy receives an independent unit ID and independent nested data.
 */
export function duplicateDrawingUnit(design:ReferenceDesign,index:number,id:string){
 const plan=floorPlan(design),source=plan?.items[index];
 if(!plan||!source||!id||plan.items.some(p=>p.unit.id===id))return null;
 const anchored=placeUnit(design,plan,-1,{x:0,y:0},undefined,false);
 // Never duplicate project-level state (room, measurements or other units).
 const {adjacentUnits,room,measurements,placement,turn,cornerClearance,assemblyGroup,cuttingSetup,...component}=source.unit;
 const copy=JSON.parse(JSON.stringify(component)) as ReferenceDesign;
 const base=source.unit.componentName?.trim()||((copy.type==='panel'?'Panel':copy.type==='worktop'?'Worktop':'Unit')+' '+(index+1));
 const names=new Set(plan.items.map(p=>p.unit.componentName?.trim()).filter(Boolean));
 let name=base+' (copy)',n=2;while(names.has(name))name=base+' (copy '+(n++)+')';
 // Corner fillers are generated for a particular site position, not part of
 // the cabinet blank. Retain the source record; never assign its holes to a
 // different automatically generated filler.
 const omitted=Object.entries(copy.panelMachining??{}).filter(([key])=>/^corner-filler(?:-fixing-return)?:/.test(key));
 if(omitted.length&&copy.panelMachining){for(const [key] of omitted)delete copy.panelMachining[key];}
 // Put the copy clear of existing footprints/fillers, in the same orientation
 // and at the same elevation. 350 mm clears the automatic filler search range.
 const maxX=Math.max(...plan.items.flatMap(p=>p.corners.map(q=>q[0])),...plan.fillers.flatMap(p=>p.corners.map(q=>q[0])));
 const sourceMinX=Math.min(...source.corners.map(q=>q[0]));
 const x=source.origin[0]+maxX+350-sourceMinX;
 const duplicate:ReferenceDesign={...copy,id,name:'',componentName:name,locked:false,placement:{x,y:source.origin[1],angle:source.angle}};
 const next:ReferenceDesign={...anchored,adjacentUnits:[...(anchored.adjacentUnits??[]),duplicate]};
 const check=floorPlan(next);if(!check)return null;
 return {design:next,index:check.items.length-1,omittedFillerMachining:omitted.reduce((n,[,r])=>n+r.operations.length,0)};
}




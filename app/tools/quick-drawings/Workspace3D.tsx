'use client';
import {furnitureDoorLeaves} from '../../../lib/furnitureDoorPreview';
import {allFloors,activeWalls,activeObjects,powerPreview} from '../../../lib/roomArchitect';
import {rakedBoards} from '../../../lib/rakeGeometry';

import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import * as THREE from 'three';
import {createPortal} from 'react-dom';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {floorPlan,panelProfile,unitGableProfile,plinthGeometry,doorFrameParts,drawerFace,drawerFaceOutline,drawerFronts,drawerGroupForPart,internalDrawerBank,hangingRailLayout,HANGING_RAIL_PLATE_THICKNESS,pieceFits,unitDimensions,unitView,type RoomLayout,type DrawingPoint,type DrawingMeasure,type CornerAnchor,type PanelCorner,type PanelShape,type ReferenceDesign,type UnitDimensions,type UnitSizeField,shelfMm} from '../../../lib/quickDrawings';

import {createCornerMeasure,type CornerDistance,type MeasureMode} from './cornerMeasure';
import {drivingMeasurement,type MeasuredSpan} from '../../../lib/quickDrawDimensionEdit';
import {visualPanelKey,type PieceFocus} from '../../../lib/stickerAssembly';
import {createAssemblyView,type AssemblyView,type AssemblyComponent} from './assemblyView';
import {drawingFinish,polyHavenMapUrl,type PolyHavenMap} from '../../../lib/quickDrawFinishes';
import {finishImageUV,isFinishImage,type FinishImage} from '../../../lib/quickDrawTexture';
import {finishTexture} from './finishTexture';
import {veneerPreview,prepareVeneerPreview} from './veneerPreview';
import {QuickDrawTool} from './QuickDrawTool';
import {contextTools,defaultContextTools,normalizeContextTools} from '../../../lib/quickDrawTools';
import {useStaffTranslation} from '../../staffLanguage';
import {roomDoorGeometry,roomDoorIssue} from '../../../lib/quickDrawRoomDoor';
import {hardwarePrimitives} from '../../../lib/quickDrawRoomDoorHardware';
import {roomDoorPartGeometry} from './roomDoorLeafGeometry';
import {roomDoorMachining} from '../../../lib/quickDrawRoomDoorMachining';
import {placedFreeAsset,buildFreeAsset,disposeFreeAsset,type FreeBuildPlacement} from '../../../lib/freeBuild';
import {floorThickness,roomHasGeometry,roomObjectPose,openingInsideSign,windowBoardOffset,pointInFloor,roomWallBlocks,wallCorners,wallUsesInternalFace,floorCorners} from '../../../lib/quickDrawRoom';
import {fixingPoints,panelFixingPoints,panelFixingFrame,screwHeadPosition,legCentres,type FixingZone} from '../../../lib/quickDrawFixings';
import {movingParts,doorMotion,doorHingeModel,drawerMotion,drawerBoxGeometry,drawerRunnerMechanism,hingeCupOffset,doorSwingPose} from '../../../lib/quickDrawMotion';
import {pulloutKind,pulloutParts,pulloutNames} from '../../../lib/quickDrawPullouts';
import {blumHingeCad,blumRunnerNegative,blumRunnerPositive,blumDrawerLock,blumHingePreviewGeometry} from '../../../lib/blumHardware';
import {machiningPanels,hasBoardGeometryOverrides,requiresMachinedBoard,type MachiningPanel} from '../../../lib/quickDrawMachining';
import {drawerStackPlacement,drawerStackHeight,drawerStackUsesOpening,prepareDrawerStage,separateNewDrawerStage,type StagedDrawerStack} from '../../../lib/quickDrawDrawerBank';
import {assemblyMembers,snapAssemblyTranslation,type PlacementSnapMode} from '../../../lib/quickDrawGroups';
import {buildMachinedBoard,boardPoint,mapGeometry,machiningReferences,createBoardCoreMaterial,applyCoreGroups,coreUV,type BoardFrame,type ReferenceLine} from './machining3D';

type Plan=NonNullable<ReturnType<typeof floorPlan>>;
export type WorkspaceImage={data:string;width:number;height:number;missingDimensions?:string[];picked?:{anchor:CornerAnchor;point:[number,number,number]}};
export type {ReportAngle} from '../../../lib/quickDrawCamera';
import {fitCameraDistance,reportCameraDirection,workspaceCameraDirection,orbitReportDirection,reportPanOffset,defaultReportOrbit,type ReportOrbit,type ReportAngle,type WorkspaceCameraAngle} from '../../../lib/quickDrawCamera';
import {automaticReportSpans} from '../../../lib/quickDrawReportDimensions';
import {annotateReportImage,annotateExplodedReportImage} from './reportDimensionCanvas';
export type ReportCaptureOptions={focusPanel?:PieceFocus;indices?:number[];angle?:ReportAngle;exploded?:boolean;includeRoom?:boolean;dimensionIds?:string[];orbit?:ReportOrbit;manualMeasurements?:DrawingMeasure[];pendingAnchor?:CornerAnchor;pick?:{u:number;v:number;width:number;height:number;mode:MeasureMode};previewSize?:boolean;target?:HTMLCanvasElement};
export type WorkspaceCapture=(options?:ReportCaptureOptions)=>WorkspaceImage|null;
type ResizeAxis='width'|'height'|'depth';
type PieceMenu={index:number;corner:PanelCorner;x:number;y:number;touch?:boolean;motionPart?:string};
const cornerNames:PanelCorner[]=['bottom-left','bottom-right','top-left','top-right'];
const axisDirections=[
 {label:'X',color:'#ff6666',direction:new THREE.Vector3(1,0,0)},
 {label:'Y',color:'#65e989',direction:new THREE.Vector3(0,1,0)},
 {label:'Z',color:'#72a9ff',direction:new THREE.Vector3(0,0,1)},
] as const;
type Props={
 radiusRequest?:{index:number;type:'bend'|'round';id:number};
 placementSnap?:PlacementSnapMode;
 sectionCut?:{axis:"x"|"y"|"z";percent:number;reverse:boolean};
 seamOffset?:number;
 toolbarHost:HTMLDivElement|null;
 transformHost?:HTMLDivElement|null;
 contextMenuItems?:string[];
 onContextTool?:(index:number,id:string)=>void;
 onEditOptions?:()=>void;
 onToggleLock:(index:number)=>void;
 onOpenLegs:(index:number)=>void;
 onToggleMovingPart:(index:number,id:string)=>void;
 onOpenMovingFittings:(index:number,kind:'door'|'drawer')=>void;
 onDissect:(index:number)=>void;
 onDeleteObject:(index:number)=>void;
 onDuplicateObject?:(index:number)=>void;
 room?:RoomLayout;
 roomSelection?:string|null;
 onSelectRoomDoor?:(id:string)=>void;
 onToggleRoomDoor?:(id:string)=>void;
 plan:Plan;
 activeUnit:number;
 draft:ReferenceDesign|null;
 drawerStage?:StagedDrawerStack|null;
 onPlaceDrawerStack?:(index:number,offset:number)=>void;
 onDrawerStageError?:(error:string)=>void;
 onCancelDrawerStage?:()=>void;
 onEditDrawerStage?:()=>void;
 onSeparateDrawerStage?:()=>void;
 onPlaceDrawerStackSelected?:()=>void;
 showDoors:boolean;
 transparentWalls:boolean;
 showFixings:boolean;
 fixingFocus:'all'|FixingZone;
 fixingsAllUnits:boolean;
 showUnitAxes:boolean;
 onToggleUnitAxes:()=>void;
 editable:boolean;
 assemblyView?:AssemblyView;
 pieceFocus?:PieceFocus;
 cameraAngle?:WorkspaceCameraAngle;
 cameraRequest?:number;
 interiorRequest?:number;
 reviewHighlight?:boolean;
 hiddenIndices?:number[];
 onSelect:(index:number,additive?:boolean)=>void;
 selectedIndices?:number[];
 multiSelect?:boolean;
 onDeselect?:()=>void;
 onMove:(index:number,delta:DrawingPoint)=>void;
 onRotate:(index:number,delta:number)=>void;
 onEditDimensions:(index:number,values:Partial<Record<UnitSizeField,number>>)=>boolean;
 onFlip:(index:number,sideways?:boolean)=>void;
 onElevate:(index:number,value:number,snap?:boolean)=>void;
 onPlaceOnTop:(index:number)=>void;
 onUpsideDown:(index:number)=>void;
 onPlace:(position:DrawingPoint)=>void;
 onPlaceBeside:()=>void;
 fallback:React.ReactNode;
 measurements:DrawingMeasure[];
 onAddMeasurement:(from:CornerAnchor,to:CornerAnchor)=>void;
 onDeleteMeasurement:(id:string)=>void;
 onEditMeasurement?:(span:MeasuredSpan,value:number)=>string|null;
 onResize:(index:number,axis:ResizeAxis,value:number)=>void;
 onRadius:(index:number,shape:PanelShape|undefined)=>boolean;
 captureRef?:React.MutableRefObject<WorkspaceCapture|null>;
};
type Runtime=ReturnType<typeof createWorkspace>;

function createWorkspace(host:HTMLDivElement,overlay:HTMLElement,compass:SVGSVGElement,events:React.MutableRefObject<Props>,measurement:{
 enabled:()=>boolean; mode:()=>MeasureMode; resize:()=>boolean; moveMode:()=>boolean; openRadius:(index:number,corner:PanelCorner)=>void; menu:(value:PieceMenu|null)=>void; editDimension:(span:MeasuredSpan)=>void; update:(value:CornerDistance|null,started:boolean)=>void;
}){
 const scene=new THREE.Scene();
 let renderMode=false,renderExposure=1;
 const realisticMaterials=new Map<THREE.Material,THREE.MeshStandardMaterial>();
 scene.background=new THREE.Color('#10151b');
 const unitAxes=new THREE.Group();
 const axes=new THREE.AxesHelper(1);
 axes.setColors(axisDirections[0].color,axisDirections[1].color,axisDirections[2].color);
 const axisMaterial=axes.material as THREE.LineBasicMaterial;
 axisMaterial.depthTest=false;
 axisMaterial.depthWrite=false;
 axes.renderOrder=10;
 unitAxes.add(axes);
 const axisLabels:THREE.Sprite[]=[];
 for(const {label,color,direction} of axisDirections){
  const surface=document.createElement('canvas');
  surface.width=128;
  surface.height=128;
  const context=surface.getContext('2d')!;
  context.font='bold 96px sans-serif';
  context.textAlign='center';
  context.textBaseline='middle';
  context.fillStyle=color;
  context.fillText(label,64,64);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(surface),depthTest:false,depthWrite:false}));
  sprite.position.copy(direction).multiplyScalar(1.16);
  sprite.scale.set(.24,.24,1);
  sprite.renderOrder=11;
  unitAxes.add(sprite);
  axisLabels.push(sprite);
 }
 const compassLines=compass.querySelectorAll('line');
 const compassLabels=compass.querySelectorAll('text');
 const inverseCamera=new THREE.Quaternion();
 const compassDirection=new THREE.Vector3();
 const renderer=new THREE.WebGLRenderer({antialias:true});
 const pmrem=new THREE.PMREMGenerator(renderer);
 let metalEnvironment:THREE.WebGLRenderTarget|undefined;
 function reflectMetal(){if(!metalEnvironment){const room=new RoomEnvironment();metalEnvironment=pmrem.fromScene(room,.04);room.dispose();}return metalEnvironment.texture;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','Interactive 3D layout. Focus for W A S D and arrow navigation.');canvas.tabIndex=0;
 host.appendChild(canvas);
 const camera=new THREE.PerspectiveCamera(42,1,10,300000);
 const controls=new OrbitControls(camera,canvas);
 controls.enablePan=true;controls.enableZoom=true;controls.screenSpacePanning=true;controls.panSpeed=1.5;controls.zoomSpeed=1.15;
 controls.zoomToCursor=true;canvas.style.touchAction='none';
 let roomCameraMode:'orbit'|'pan'='orbit';
 function setRoomCameraMode(mode:'orbit'|'pan'){
  roomCameraMode=mode;controls.mouseButtons.LEFT=mode==='pan'?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;
  controls.mouseButtons.RIGHT=THREE.MOUSE.PAN;controls.mouseButtons.MIDDLE=THREE.MOUSE.DOLLY;
 }
 function zoomRoom(factor:number){
  const offset=camera.position.clone().sub(controls.target);
  const distance=THREE.MathUtils.clamp(offset.length()/factor,controls.minDistance,controls.maxDistance);
  camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();render();
 }
 const touchDevice=window.matchMedia('(pointer: coarse)').matches;
 if(touchDevice){canvas.style.touchAction='none';canvas.style.setProperty('-webkit-touch-callout','none');}
 controls.maxPolarAngle=Math.PI-.004;
 controls.minPolarAngle=.004;
 controls.minDistance=40;
 controls.maxDistance=200000;
 const build=new THREE.Group();
 scene.add(build);
 const box=new THREE.BoxGeometry(1,1,1);
 const crossGrainBox=box.clone();
 const crossGrainUV=crossGrainBox.getAttribute('uv');
 for(let i=0;i<crossGrainUV.count;i++){
  crossGrainUV.setXY(i,crossGrainUV.getY(i),1-crossGrainUV.getX(i));
 }
 const edges=new THREE.EdgesGeometry(box);
 const drawerGhost=new THREE.Group(),drawerGhostMaterial=new THREE.MeshBasicMaterial({color:'#86c8f9',transparent:true,opacity:.32,depthTest:false,depthWrite:false}),drawerGhostEdges=new THREE.LineBasicMaterial({color:'#b8e4ff',depthTest:false,depthWrite:false});
 scene.add(drawerGhost);let drawerGhostKey='';
 const lines=new THREE.LineBasicMaterial({color:'#444444',transparent:true,opacity:.9});
 const activeLines=new THREE.LineBasicMaterial({color:'#29b6ff'});
 const machiningLines=new THREE.LineBasicMaterial({color:'#eaa24d',depthTest:true,depthWrite:false});
 const invisible=new THREE.MeshBasicMaterial({visible:false});
 const materials=new Map<string,THREE.Material>();
 const coreMaterials=new Map<MachiningPanel['core'],THREE.MeshStandardMaterial>();
 function coreSurface(core:MachiningPanel['core']){let mat=coreMaterials.get(core);if(!mat){mat=createBoardCoreMaterial(core);coreMaterials.set(core,mat);}return mat;}
 const finishMaps=new Map<string,THREE.Texture>();
 const veneerDetails=new Map<string,{mat:THREE.MeshPhysicalMaterial;timer?:number;loading:boolean;ready:boolean;textures:THREE.Texture[];preview?:THREE.Texture}>();
 let finishFrame=0;
 function scheduleFinishRender(){if(disposed||finishFrame)return;finishFrame=requestAnimationFrame(()=>{finishFrame=0;if(!disposed)render();});}
 function visibleMaterials(){const used=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh){const list=Array.isArray(o.material)?o.material:[o.material];list.forEach(m=>used.add(m));}});return used;}
 function trimVeneerCache(){
  const used=visibleMaterials();
  const inactive=Array.from(veneerDetails.entries()).filter(([,entry])=>!used.has(entry.mat));
  // Retain two recently used full-quality sets for rapid A/B comparisons.
  for(const [key,entry] of inactive.slice(0,Math.max(0,inactive.length-2))){
   if(entry.timer!==undefined)window.clearTimeout(entry.timer);
   veneerDetails.delete(key);materials.delete(key);
   entry.preview?.dispose();entry.textures.forEach(t=>t.dispose());entry.mat.dispose();
  }
 }
 function queueVeneerDetail(key:string,asset:string){
  const entry=veneerDetails.get(key);if(!entry||entry.ready||entry.loading||entry.timer!==undefined)return;
  entry.timer=window.setTimeout(()=>{
   entry.timer=undefined;
   if(disposed||veneerDetails.get(key)!==entry||!visibleMaterials().has(entry.mat))return;
   entry.loading=true;
   const types:PolyHavenMap[]=entry.mat.metalness>0?['diff','nor_gl','rough','ao','metal']:['diff','nor_gl','rough','ao'];
   const load=(suffix:PolyHavenMap):Promise<THREE.Texture|undefined>=>new Promise(resolve=>{
    const preferred=polyHavenMapUrl(asset,suffix),remote=polyHavenMapUrl(asset,suffix,true,'1k');
    function attempt(url:string,retry:boolean){
     const texture=new THREE.TextureLoader().setCrossOrigin('anonymous').load(url,t=>{
      t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      if(suffix==='diff')t.colorSpace=THREE.SRGBColorSpace;
      if(disposed||veneerDetails.get(key)!==entry){t.dispose();resolve(undefined);}else resolve(t);
     },undefined,()=>{texture.dispose();if(!disposed&&veneerDetails.get(key)===entry&&retry)attempt(remote,false);else resolve(undefined);});
    }
    attempt(preferred,preferred!==remote);
   });
   Promise.all(types.map(load)).then(([diff,normal,rough,ao,metal])=>{
    const textures=[diff,normal,rough,ao,metal].filter((t):t is THREE.Texture=>Boolean(t));
    if(disposed||veneerDetails.get(key)!==entry){textures.forEach(t=>t.dispose());return;}
    entry.loading=false;entry.ready=Boolean(diff||entry.preview);entry.textures.push(...textures);
    const mat=entry.mat;
    if(diff){mat.map=diff;mat.color.set('#ffffff');entry.preview?.dispose();entry.preview=undefined;}
    if(normal){mat.normalMap=normal;mat.normalScale.set(.35,.35);}
    if(rough){mat.roughnessMap=rough;mat.roughness=1;}
    if(ao){mat.aoMap=ao;mat.aoMapIntensity=.65;}
    if(metal){mat.metalnessMap=metal;mat.metalness=1;}
    mat.needsUpdate=true;
    if(visibleMaterials().has(mat))scheduleFinishRender();
   });
  },160);
 }
 const imageSurfaces=new Map<string,{map:THREE.Texture;materials:Map<string,THREE.MeshPhysicalMaterial>}>();
 let disposed=false;
 const roomModels=new Map<string,Promise<THREE.Object3D|undefined>>();
 const loadedRoomModels=new Set<THREE.Object3D>();
 const roomModelSphere=new THREE.SphereGeometry(1,20,12);
 const blumModels=new Map<string,Promise<THREE.Object3D|undefined>>();
 const blumReady=new Map<string,THREE.Object3D>();
 function loadBlum(url:string){
  const cached=blumModels.get(url);if(cached)return cached;
  const task=new GLTFLoader().loadAsync(url).then(gltf=>{
   const model=gltf.scene;if(disposed){disposeRoomModel(model);return undefined;}
   model.traverse(o=>{if(o instanceof THREE.Mesh){const list=Array.isArray(o.material)?o.material:[o.material];list.forEach(m=>{if(m instanceof THREE.MeshStandardMaterial&&m.metalness>0){m.envMap=reflectMetal();m.envMapIntensity=.9;}});}});
   loadedRoomModels.add(model);blumReady.set(url,model);return model;
  }).catch(error=>{console.warn('Blum CAD model unavailable',error);blumModels.delete(url);return undefined;});
  blumModels.set(url,task);return task;
 }
 function withBlum(url:string,attach:(root:THREE.Object3D,synchronous:boolean)=>void){
  const cached=blumReady.get(url);if(cached){attach(cached,true);return;}
  void loadBlum(url).then(root=>{if(root&&!disposed)attach(root,false);});
 }
 // GLB uses metres; workspace coordinates are millimetres. Never resize hardware
 // to fit a cabinet. A reflected X coordinate accommodates opposite door handing.
 function cadAssembly(model:THREE.Object3D,anchor:readonly number[],flipX:boolean,names?:readonly string[],highlight=false){
  const outer=new THREE.Group(),source=new THREE.Group();outer.add(source);
  outer.scale.set(flipX?-1000:1000,1000,-1000);source.position.set(-anchor[0]/1000,-anchor[1]/1000,-anchor[2]/1000);
  if(names){for(const name of names){const part=model.getObjectByName(name);if(!part)return undefined;source.add(part.clone(true));}}
  else source.add(model.clone(true));
  if(highlight)source.traverse(o=>{if(o instanceof THREE.Mesh){o.material=events.current.pieceFocus?fixingHighlight:fixingMaterial;o.renderOrder=101;}});
  return outer;
 }
 function disposeRoomModel(root:THREE.Object3D){
  const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>(),maps=new Set<THREE.Texture>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{mats.add(m);Object.values(m).forEach(v=>{if(v instanceof THREE.Texture&&v!==metalEnvironment?.texture)maps.add(v);});});}});
  geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());maps.forEach(t=>t.dispose());
 }
 function loadRoomModel(asset:string){
  const cached=roomModels.get(asset);if(cached)return cached;
  const task=(async()=>{
   try{
    const response=await fetch('/api/polyhaven/model/'+encodeURIComponent(asset));if(!response.ok)throw Error('Model unavailable');
    const data=await response.json() as {url:string;dependencies?:Record<string,string>};
    const safe=(url:string)=>{try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='dl.polyhaven.org'&&u.pathname.startsWith('/file/ph-assets/');}catch{return false;}};
    if(!safe(data.url))throw Error('Invalid model URL');
    const manager=new THREE.LoadingManager();
    const deps=Object.entries(data.dependencies??{}).filter(([,url])=>safe(url));
    manager.setURLModifier(url=>{
     if(url.startsWith('blob:')||url.startsWith('data:'))return url;
     const clean=decodeURIComponent(url.split('?')[0]);
     const match=deps.find(([key])=>clean.endsWith('/'+key)||clean.endsWith('/'+key.split('/').pop()));
     if(match)return match[1];if(safe(url))return url;throw Error('Unexpected model dependency');
    });
    const loader=new GLTFLoader(manager);const gltf=await loader.loadAsync(data.url);
    const root=gltf.scene;if(disposed){disposeRoomModel(root);return undefined;}
    root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
    if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0)){disposeRoomModel(root);return undefined;}
    loadedRoomModels.add(root);return root;
   }catch(error){console.warn('[Poly Haven] Model '+asset+' unavailable',error);return undefined;}
  })();
  roomModels.set(asset,task);return task;
 }
 let assemblyController:ReturnType<typeof createAssemblyView>|undefined;
 const transparentRoomMaterial=new THREE.MeshLambertMaterial({color:'#f4f3ef',transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
 const xrayMaterial=new THREE.MeshLambertMaterial({color:'#e4e9ef',transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide});
 const fixingMaterial=new THREE.MeshBasicMaterial({color:'#ff8500',transparent:true,opacity:1,depthTest:false,depthWrite:false});
 const fixingDark=new THREE.MeshBasicMaterial({color:'#bd4a00',transparent:true,opacity:1,depthTest:false,depthWrite:false});
 const fixingHighlight=new THREE.MeshBasicMaterial({color:'#ffd762',transparent:true,opacity:1,depthTest:false,depthWrite:false});
 const fixingCylinder=new THREE.CylinderGeometry(1,1,1,16);
 const fixingCone=new THREE.ConeGeometry(1,1,16);
 const fixingSphere=new THREE.SphereGeometry(1,12,8);
 const ambientLight=new THREE.HemisphereLight('#f0f3f7','#6c6460',1.65);scene.add(ambientLight);
 const keyLight=new THREE.DirectionalLight('#fff6e9',2.05);
 keyLight.position.set(-3000,6000,-4000);
 const fillLight=new THREE.DirectionalLight('#d8e6ff',.45);fillLight.position.set(4500,2800,3500);
 scene.add(keyLight,fillLight,keyLight.target);
 const interiorLight=new THREE.PointLight('#fff1db',0,0,2);scene.add(interiorLight);
 const ray=new THREE.Raycaster();
 const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 const dragPlane=plane.clone();
 const cursor=new THREE.Vector2();
 const measure=createCornerMeasure(scene,camera,overlay,{
  update:measurement.update,add:(from,to)=>events.current.onAddMeasurement(from,to),remove:id=>events.current.onDeleteMeasurement(id),
  edit:span=>{if(!events.current.editable||!events.current.onEditMeasurement)return false;measurement.editDimension(span);return true;},
 });
 const sizeLabel=document.createElement('span');
 sizeLabel.className='dj-reference-size-tag';
 sizeLabel.hidden=true;
 overlay.append(sizeLabel);
 const resizeTools=new THREE.Group();
 scene.add(resizeTools);
 const toolMaterial=new THREE.MeshBasicMaterial({color:'#32b8ff',depthTest:false});
 const toolGeometry=new THREE.SphereGeometry(1,10,8);
 const resizeGhost=new THREE.LineSegments(edges,activeLines);
 resizeGhost.visible=false;
 scene.add(resizeGhost);
 const shapes=new Map<string,{geometry:THREE.BufferGeometry;outline:THREE.EdgesGeometry;vertices:THREE.Vector3[]}>();
 type Grab={axis:ResizeAxis;point:THREE.Vector3;direction:THREE.Vector3;value:number};
 let handles:Grab[]=[];
 let resizeDrag:{pointer:number;index:number;handle:Grab;plane:THREE.Plane;from:number;value:number}|undefined;
 let grid:THREE.GridHelper|undefined;
 let roomFloorMesh:THREE.Mesh|undefined;
 let staged:THREE.Group|undefined;
 let drag:{pointer:number;index:number;group:THREE.Group;start:THREE.Vector3;origin:THREE.Vector3;members:{group:THREE.Group;origin:THREE.Vector3}[];clientX:number;clientY:number;vertical?:boolean;plane?:THREE.Plane}|undefined;
 let groups:THREE.Group[]=[];
 let targets:THREE.Mesh[]=[];
 let bounds=new THREE.Box3();
 let updateAfterDrag=false;
 let measurePointer:{id:number;x:number;y:number}|undefined;

 function render(){
  build.updateMatrixWorld(true);
  const cut=events.current.sectionCut,plan=events.current.plan;
  if(cut&&plan.items.length){
   const axis=cut.axis,lo=axis==='x'?plan.minX:axis==='z'?plan.minZ:Math.min(...plan.items.map(i=>i.size.elevation)),hi=axis==='x'?plan.maxX:axis==='z'?plan.maxZ:Math.max(...plan.items.map(i=>i.size.totalHeight));
   const position=lo+(hi-lo)*THREE.MathUtils.clamp(cut.percent/100,0,1),normal=new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0).multiplyScalar(cut.reverse?-1:1);
   renderer.clippingPlanes=[new THREE.Plane(normal,-position*(cut.reverse?-1:1))];
  }else renderer.clippingPlanes=[];
  camera.updateMatrixWorld(true);
  // Looking from underneath must not be obscured by the cosmetic room floor.
  if(grid)grid.visible=camera.position.y>=grid.position.y;
  if(roomFloorMesh)roomFloorMesh.visible=camera.position.y>=roomFloorMesh.position.y;
  inverseCamera.copy(camera.quaternion).invert();
  axisDirections.forEach(({direction},index)=>{
   compassDirection.copy(direction).applyQuaternion(inverseCamera);
   const {x,y}=compassDirection;
   compassLines[index].setAttribute('x2',String(40+x*23));
   compassLines[index].setAttribute('y2',String(40-y*23));
   compassLabels[index].setAttribute('x',String(40+x*31));
   compassLabels[index].setAttribute('y',String(40-y*31));
  });
  measure.layout();
  resizeTools.visible=measurement.resize()&&!measurement.enabled();
  const scale=THREE.MathUtils.clamp(camera.position.distanceTo(controls.target)*.007,5,85);
  resizeTools.children.forEach(child=>child.scale.setScalar(scale));
  sizeLabel.hidden=!resizeDrag;
  resizeGhost.visible=Boolean(resizeDrag);
  if(resizeDrag){
   const {index,handle,value}=resizeDrag;
   const item=events.current.plan.items[index];
   const width=handle.axis==='width'?value:item.size.width;
   const height=handle.axis==='height'?value+item.size.legHeight:item.size.height+item.size.legHeight;
   const depth=handle.axis==='depth'?value:item.size.depth;
   resizeGhost.scale.set(width,height,depth);
   resizeGhost.rotation.y=-item.angle*Math.PI/2;
   resizeGhost.position.set(item.origin[0]+(width*item.u[0]+depth*item.v[0])/2,item.size.elevation+height/2,item.origin[1]+(width*item.u[1]+depth*item.v[1])/2);
   const projected=handle.point.clone().addScaledVector(handle.direction,value-handle.value).project(camera);
   sizeLabel.style.left=((projected.x+1)*50)+'%';
   sizeLabel.style.top=((1-projected.y)*50)+'%';
   sizeLabel.textContent=shelfMm(value)+' mm';
  }
  if(!renderMode){renderer.render(scene,camera);return;}
  // Use the same exact CAD geometry with PBR, image-based lighting and real shadow maps.
  const hidden:THREE.Object3D[]=[],swaps:{mesh:THREE.Mesh;material:THREE.Material|THREE.Material[]}[]=[];
  const oldBackground=scene.background,oldEnvironment=scene.environment,oldTone=renderer.toneMapping,oldExposure=renderer.toneMappingExposure;
  const hide=(o:THREE.Object3D)=>{if(o.visible){hidden.push(o);o.visible=false;}};
  if(grid)hide(grid);hide(unitAxes);hide(resizeTools);hide(resizeGhost);hide(drawerGhost);
  build.traverse(o=>{
   if(o instanceof THREE.Line||o instanceof THREE.LineSegments||o instanceof THREE.Sprite){hide(o);return;}
   if(!(o instanceof THREE.Mesh))return;
   const mats=Array.isArray(o.material)?o.material:[o.material];
   const pbr=mats.map(m=>{
    if(m===transparentRoomMaterial)return realisticMaterial(material('#f4f3ef'));
    if(m===xrayMaterial)return realisticMaterial(material('#e4e9ef'));
    return realisticMaterial(m);
   });
   if(pbr.some((m,i)=>m!==mats[i])){swaps.push({mesh:o,material:o.material});o.material=Array.isArray(o.material)?pbr:pbr[0];}
   o.castShadow=!pbr.some(m=>m.transparent);o.receiveShadow=true;
  });
  const f=events.current.room?.floor;
  const center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3()),span=Math.max(1500,extent.x,extent.z,extent.y);
  keyLight.position.copy(center).add(new THREE.Vector3(-span*.5,span*.85,-span*.35));keyLight.target.position.copy(center);
  keyLight.shadow.camera.left=-span;keyLight.shadow.camera.right=span;keyLight.shadow.camera.top=span;keyLight.shadow.camera.bottom=-span;keyLight.shadow.camera.near=10;keyLight.shadow.camera.far=span*5;keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.normalBias=3;keyLight.shadow.bias=-.0002;keyLight.castShadow=true;
  if(f){interiorLight.position.set(f.x+f.width/2,(f.elevation??0)+Math.min(2350,Math.max(1800,extent.y-150)),f.z+f.depth/2);interiorLight.intensity=span*span*.45;}
  ambientLight.intensity=.8;keyLight.intensity=2.2;fillLight.intensity=.65;
  scene.background=new THREE.Color('#c7d1db');scene.environment=reflectMetal();renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=renderExposure;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const restoreMeasure=measure.setVisible(false);
  try{renderer.render(scene,camera);}finally{
   restoreMeasure();hidden.forEach(o=>o.visible=true);swaps.forEach(({mesh,material})=>mesh.material=material);
   scene.background=oldBackground;scene.environment=oldEnvironment;renderer.toneMapping=oldTone;renderer.toneMappingExposure=oldExposure;renderer.shadowMap.enabled=false;keyLight.castShadow=false;keyLight.position.set(-3000,6000,-4000);keyLight.target.position.set(0,0,0);ambientLight.intensity=1.65;keyLight.intensity=2.05;fillLight.intensity=.45;interiorLight.intensity=0;
  }
 }
 function realisticMaterial(m:THREE.Material):THREE.Material{
  if(m instanceof THREE.MeshStandardMaterial)return m;
  if(!(m instanceof THREE.MeshLambertMaterial||m instanceof THREE.MeshBasicMaterial||m instanceof THREE.MeshPhongMaterial))return m;
  let p=realisticMaterials.get(m);if(!p){p=new THREE.MeshStandardMaterial({color:m.color,map:m.map,roughness:.72,metalness:0,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite});realisticMaterials.set(m,p);}return p;
 }
 function setRenderMode(enabled:boolean,exposure=1){renderMode=enabled;renderExposure=exposure;render();if(overlay)overlay.style.visibility=enabled?'hidden':'';}
 function saveRender(){if(!renderMode)return;render();const a=document.createElement('a');a.download='CABTRIX-interior.png';a.href=canvas.toDataURL('image/png');a.click();}
 function navigate(direction:'forward'|'back'|'left'|'right'|'up'|'down',distance=300){
  const front=new THREE.Vector3();camera.getWorldDirection(front);front.y=0;if(front.lengthSq()<.001)front.set(0,0,-1);front.normalize();
  const side=new THREE.Vector3().crossVectors(front,new THREE.Vector3(0,1,0)).normalize();
  const delta=direction==='forward'?front:direction==='back'?front.negate():direction==='right'?side:direction==='left'?side.negate():new THREE.Vector3(0,direction==='up'?1:-1,0);
  camera.position.addScaledVector(delta,distance);controls.target.addScaledVector(delta,distance);controls.update();render();
 }
 function enterRoom(){
  const f=events.current.room?.floor;if(!f)return;
  let x=f.x+f.width*.5,z=f.z+f.depth*.75;const y=(f.elevation??0)+1600;
  const blocked=(x:number,z:number)=>events.current.plan.items.some(i=>i.size.elevation<y&&i.size.totalHeight>y&&i.corners.length&&x>=Math.min(...i.corners.map(p=>p[0]))-150&&x<=Math.max(...i.corners.map(p=>p[0]))+150&&z>=Math.min(...i.corners.map(p=>p[1]))-150&&z<=Math.max(...i.corners.map(p=>p[1]))+150);
  if(!pointInFloor(f,x,z)||blocked(x,z)){const candidates=Array.from({length:81},(_,i)=>[f.x+f.width*(1+i%9)/10,f.z+f.depth*(1+Math.floor(i/9))/10]).filter(([a,b])=>pointInFloor(f,a,b)&&!blocked(a,b));if(candidates.length)[x,z]=candidates[0];}
  camera.position.set(x,y,z);controls.target.set(f.x+f.width*.5,y-120,f.z+f.depth*.5);controls.update();render();canvas.focus({preventScroll:true});
 }
 function navigationKey(event:KeyboardEvent){
  const keys:Record<string,'forward'|'back'|'left'|'right'|'up'|'down'>={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right',q:'down',e:'up'};
  const dir=keys[event.key]??keys[event.key.toLowerCase()];if(event.ctrlKey||event.metaKey||!events.current.room?.visible)return;
  if(event.key==='+'||event.key==='='||event.key==='-'){event.preventDefault();event.stopPropagation();zoomRoom(event.key==='-'?1/1.35:1.35);return;}
  if(event.key==='Home'){event.preventDefault();fit();return;}
  if(!dir)return;event.preventDefault();event.stopPropagation();navigate(dir,event.shiftKey?600:180);
 }
 canvas.addEventListener('keydown',navigationKey);
 function resize(){
  const {clientWidth:width,clientHeight:height}=host;
  if(!width||!height)return;
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height);
  render();
 }
 function fit(angle=events.current.cameraAngle??'isometric'){
  const centre=bounds.getCenter(new THREE.Vector3());
  const direction=workspaceCameraDirection(angle);
  const distance=fitCameraDistance(bounds.getSize(new THREE.Vector3()),direction,camera.fov,camera.aspect);
  controls.target.copy(centre);
  camera.position.copy(centre).addScaledVector(direction,distance);
  controls.update();
  render();
 }
 function capture(options:ReportCaptureOptions={}):WorkspaceImage|null {
  if(!groups.length||drag||staged||resizeDrag||!canvas.width||!canvas.height)return null;
  const {indices,angle='current',exploded=false,includeRoom=false,dimensionIds=[],orbit=defaultReportOrbit,manualMeasurements=[],pendingAnchor,pick,previewSize=false,target}=options;
  const reportMeasurements=[...events.current.measurements,...manualMeasurements];
  const selected=new Set(indices??groups.flatMap((group,i)=>group.visible?[i]:[]));
  if(!selected.size)return null;
  const visibility=build.children.map(child=>({child,visible:child.visible}));
  const moved=new Map<THREE.Object3D,THREE.Vector3>();
  const focusLines:THREE.LineSegments[]=[];
  const focusInk=options.focusPanel?new THREE.LineBasicMaterial({color:'#fbbf24',depthTest:false,depthWrite:false}):undefined;
  const move=(object:THREE.Object3D,delta:THREE.Vector3)=>{if(!moved.has(object))moved.set(object,object.position.clone());object.position.add(delta);};
  const background=scene.background,selection=activeLines.color.clone();
  const hadAxes=unitAxes.visible,hadGrid=grid?.visible,hadTools=resizeTools.visible,hadFloor=roomFloorMesh?.visible;
  const restoreMeasure=measure.setVisible(false);
  const oldSize=renderer.getSize(new THREE.Vector2()),oldRatio=renderer.getPixelRatio(),oldViewport=renderer.getViewport(new THREE.Vector4());
  try{
   unitAxes.visible=false;if(grid)grid.visible=false;resizeTools.visible=false;
   scene.background=new THREE.Color('#ffffff');activeLines.color.copy(lines.color);
   for(const {child,visible} of visibility){
    const index=groups.indexOf(child as THREE.Group);
    const filler=child.children.find(o=>typeof o.userData.measurePart==='string'&&o.userData.measurePart.startsWith('filler-'));
    child.visible=index>=0?selected.has(index):filler?selected.has(Number(filler.userData.measureUnit)):visible&&includeRoom&&!exploded;
   }
   if(options.focusPanel&&focusInk){
    const focus=options.focusPanel,item=events.current.plan.items[focus.unitIndex];
    if(!item)return null;
    build.traverse(object=>{
     if(!(object instanceof THREE.Mesh)||object.userData.measureUnit!==focus.unitIndex||typeof object.userData.measurePart!=='string')return;
     if(visualPanelKey(item.unit,item.size,object.userData.measurePart)!==focus.panelKey)return;
     const outline=new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry,15),focusInk);
     outline.renderOrder=500;focusLines.push(outline);
    });
    if(!focusLines.length)return null;
    let n=0;build.traverse(object=>{
     if(object instanceof THREE.Mesh&&object.userData.measureUnit===focus.unitIndex&&typeof object.userData.measurePart==='string'&&visualPanelKey(item.unit,item.size,object.userData.measurePart)===focus.panelKey)object.add(focusLines[n++]);
    });
   }
   build.updateMatrixWorld(true);
   // Resolve actual assembled measurements before separating geometry.
   const assembledSpans=exploded&&dimensionIds.length?(()=>{
    measure.refresh(build,reportMeasurements);
    return [...automaticReportSpans(events.current.plan,Array.from(selected),dimensionIds),...measure.reportSpans(dimensionIds)];
   })():[];
   const scopedGroups=groups.filter((_,index)=>selected.has(index));
   const groupBounds=new THREE.Box3();
   scopedGroups.forEach(group=>groupBounds.union(new THREE.Box3().setFromObject(group)));
   const centre=groupBounds.getCenter(new THREE.Vector3());
   if(exploded){
    const plan=events.current.plan;
    for(const [index,group] of Array.from(groups.entries())){
     if(!selected.has(index))continue;
     const item=plan.items[index],size=item.size;
     const distance=Math.max(100,Math.min(340,Math.max(size.width,size.height,size.depth)*.24));
     if(scopedGroups.length>1){
      const offset=new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()).sub(centre);
      if(offset.lengthSq()>1)move(group,offset.normalize().multiplyScalar(distance*.85));
     }
     if(size.solid)continue;
     const movingIds=new Set(movingParts(item.unit,size).map(p=>p.id));
     for(const child of group.children){
      if(child instanceof THREE.Group&&movingIds.has(child.name)){move(child,new THREE.Vector3(0,0,-distance*1.55));continue;}
      if(!(child instanceof THREE.Mesh)||typeof child.userData.measurePart!=='string')continue;
      const part=child.userData.measurePart as string;
      const dir=part==='left'?[-1,0,0]:part==='right'?[1,0,0]:part==='top'||part.startsWith('top-')?[0,1,0]:part==='base'||part.startsWith('leg-')||part.startsWith('foot-')?[0,-1,0]:part==='back'?[0,0,1]:[0,0,-1];
      move(child,new THREE.Vector3(...dir as [number,number,number]).multiplyScalar(part.startsWith('shelf-')?distance*.8:distance));
     }
    }
   }
   build.updateMatrixWorld(true);
   const reportBounds=new THREE.Box3();
   for(const {child} of visibility)if(child.visible)reportBounds.union(new THREE.Box3().setFromObject(child));
   if(reportBounds.isEmpty())return null;
   // Export a clean, high-resolution image from the existing geometry and materials.
   // Preview uses the existing framebuffer and a 2D canvas: no resizing or PNG encoding per gesture.
   let width=1800,height=1200;
   if(target){
    const limit=previewSize?1050:1800;
    width=Math.max(3,Math.floor(Math.min(canvas.width,canvas.height*1.5,limit)/3)*3);height=width*2/3;
    renderer.setViewport(0,0,width/oldRatio,height/oldRatio);
   }else{renderer.setPixelRatio(1);renderer.setSize(width,height,false);}
   const view=camera.clone();view.aspect=1.5;view.updateProjectionMatrix();
   const initialDirection=angle==='current'?camera.position.clone().sub(controls.target).normalize():reportCameraDirection(angle);
   const direction=orbitReportDirection(initialDirection,orbit);
   const focus=reportBounds.getCenter(new THREE.Vector3());
   const distance=fitCameraDistance(reportBounds.getSize(new THREE.Vector3()),direction,view.fov,view.aspect);
   focus.add(reportPanOffset(direction,distance,view.fov,view.aspect,orbit));
   view.position.copy(focus).addScaledVector(direction,distance/THREE.MathUtils.clamp(orbit.zoom,.45,3));
   if(roomFloorMesh)roomFloorMesh.visible=view.position.y>=roomFloorMesh.position.y;
   view.lookAt(focus);view.updateMatrixWorld(true);const oldClipping=renderer.clippingPlanes;renderer.clippingPlanes=[];try{renderer.render(scene,view);}finally{renderer.clippingPlanes=oldClipping;}
   if(target){
    if(target.width!==width)target.width=width;if(target.height!==height)target.height=height;
    const ctx=target.getContext('2d');if(!ctx)throw new Error('Preview canvas unavailable.');
    ctx.drawImage(canvas,0,canvas.height-height,width,height,0,0,width,height);
   }
   const frame=target??canvas;
   let data:string;let missingDimensions:string[]|undefined;let picked:WorkspaceImage['picked'];
   if(!exploded&&(dimensionIds.length||pick||pendingAnchor)){
    measure.refresh(build,reportMeasurements);
    if(pick){const hit=measure.snap(new THREE.Vector2(pick.u*2-1,1-pick.v*2),pick.width,pick.height,16,pick.mode,view);if(hit)picked={anchor:hit.anchor,point:hit.point.toArray() as [number,number,number]};}
    const spans=[...automaticReportSpans(events.current.plan,Array.from(selected),dimensionIds),...measure.reportSpans(dimensionIds)];
    missingDimensions=dimensionIds.filter(id=>!spans.some(span=>span.id===id));
    data=annotateReportImage(frame,view,spans,pendingAnchor?measure.reportAnchor(pendingAnchor):undefined,target);
   }else if(exploded&&dimensionIds.length){
    missingDimensions=dimensionIds.filter(id=>!assembledSpans.some(span=>span.id===id));
    data=annotateExplodedReportImage(frame,assembledSpans,target);
   }else data=target?'':canvas.toDataURL('image/png');
   return {data,width,height,missingDimensions,picked};
  }finally{
   for(const line of focusLines){line.removeFromParent();line.geometry.dispose();}focusInk?.dispose();
   for(const [object,position] of Array.from(moved.entries()))object.position.copy(position);
   for(const {child,visible} of visibility)child.visible=visible;
   scene.background=background;unitAxes.visible=hadAxes;if(grid)grid.visible=Boolean(hadGrid);if(roomFloorMesh)roomFloorMesh.visible=Boolean(hadFloor);
   activeLines.color.copy(selection);restoreMeasure();resizeTools.visible=hadTools;
   if(!target){renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);}renderer.setViewport(oldViewport);
   if(dimensionIds.length||pick||pendingAnchor||manualMeasurements.length)measure.refresh(build,events.current.measurements);
   render();
  }
 }

 function material(color:string){
  let mat=materials.get(color);
  if(!mat){
   mat=new THREE.MeshLambertMaterial({color});
   materials.set(color,mat);
  }
  return mat;
 }
 function surface(color:string,id?:string){
  const finish=drawingFinish(id);
  if(!finish)return material(color);
  const key='finish:'+finish.id;
  const cached=materials.get(key);
  if(cached){if(finish.polyHavenAsset){const entry=veneerDetails.get(key);if(entry){veneerDetails.delete(key);veneerDetails.set(key,entry);if(!entry.mat.map){const asset=finish.polyHavenAsset;void prepareVeneerPreview(asset).then(loaded=>{if(disposed||veneerDetails.get(key)!==entry||entry.mat.map||!loaded?.naturalWidth)return;const texture=new THREE.Texture(loaded);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;texture.needsUpdate=true;entry.preview=texture;entry.mat.map=texture;entry.mat.color.set('#ffffff');entry.mat.needsUpdate=true;scheduleFinishRender();});}}queueVeneerDetail(key,finish.polyHavenAsset);}return cached;}
  let map:THREE.Texture|undefined;
  // Poly Haven veneers must never display the old generated woodgrain or its tint.
  if(finish.pattern&&!finish.polyHavenAsset){
   map=finishMaps.get(finish.pattern)??finishTexture(finish.pattern);
   if(map)finishMaps.set(finish.pattern,map);
  }
  const transparent=finish.opacity!==undefined;
  const mat=new THREE.MeshPhysicalMaterial({
   color:finish.polyHavenAsset?'#ffffff':finish.color,map:map??null,metalness:finish.metalness??0,envMap:finish.metalness?reflectMetal():null,envMapIntensity:.7,roughness:finish.roughness??(finish.pattern==='metal'?.44:.75),
   clearcoat:transparent?.7:finish.pattern==='metal'?.45:0,
   transparent,opacity:finish.opacity??1,depthWrite:!transparent,
  });
  materials.set(key,mat);
  if(finish.polyHavenAsset){
   const asset=finish.polyHavenAsset;
   const entry={mat,loading:false,ready:false,textures:[] as THREE.Texture[],preview:undefined as THREE.Texture|undefined};
   veneerDetails.set(key,entry);
   const image=veneerPreview(asset);
   const applyPreview=(loaded?:HTMLImageElement)=>{
    if(disposed||veneerDetails.get(key)!==entry||(entry.ready&&mat.map&&mat.map!==entry.preview)||!loaded?.naturalWidth)return;
    const texture=new THREE.Texture(loaded);texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;
    entry.preview?.dispose();entry.preview=texture;mat.map=texture;mat.color.set('#ffffff');mat.needsUpdate=true;
    scheduleFinishRender();
   };
   if(image?.complete&&image.naturalWidth)applyPreview(image);else void prepareVeneerPreview(asset).then(applyPreview);
   queueVeneerDetail(key,asset);
  }
  return mat;
 }
 function imageSurface(image:FinishImage,id?:string){
  let entry=imageSurfaces.get(image.data);
  if(!entry){
   const data=image.data;
   const map=new THREE.TextureLoader().load(data,()=>{
    if(!disposed&&imageSurfaces.has(data))render();
   });
   map.colorSpace=THREE.SRGBColorSpace;
   map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;
   map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   entry={map,materials:new Map()};
   imageSurfaces.set(data,entry);
  }
  const key=id??'';
  const cached=entry.materials.get(key);
  if(cached)return cached;
  const finish=drawingFinish(id);
  const transparent=finish?.opacity!==undefined;
  const mat=new THREE.MeshPhysicalMaterial({
   color:'#ffffff',map:entry.map,roughness:finish?.roughness??.66,
   transparent,opacity:finish?.opacity??1,depthWrite:!transparent,
  });
  entry.materials.set(key,mat);
  return mat;
 }
 function pruneImageSurfaces(units:ReferenceDesign[]){
  const used=new Set(units.flatMap(unit=>Object.values(unit.finishImages??{})).filter(isFinishImage).map(image=>image.data));
  imageSurfaces.forEach(({map,materials},data)=>{
   if(used.has(data))return;
   materials.forEach(mat=>mat.dispose());
   map.dispose();
   imageSurfaces.delete(data);
  });
 }
 function imageGeometry(source:THREE.BufferGeometry,image:FinishImage,project:(positions:THREE.BufferAttribute,normals:THREE.BufferAttribute,i:number)=>[number,number]){
  const geometry=source.clone();
  geometry.userData={...geometry.userData,finishUV:true};
  const position=geometry.getAttribute('position') as THREE.BufferAttribute;
  const normal=geometry.getAttribute('normal') as THREE.BufferAttribute;
  const uv=new THREE.BufferAttribute(new Float32Array(position.count*2),2);
  const raw=source.getAttribute('cutCore'),prior=source.getAttribute('uv');
  for(let i=0;i<position.count;i++){if(raw?.getX(i)===1&&prior)uv.setXY(i,prior.getX(i),prior.getY(i));else uv.setXY(i,...finishImageUV(...project(position,normal,i),image));}
  geometry.setAttribute('uv',uv);
  return geometry;
 }
 // Extruded profiles use millimetre positions, not Three.js' default
 // world-unit UVs (which repeated every millimetre and blurred the grain).
 function boardGrainUV(geometry:THREE.BufferGeometry,project:(p:THREE.BufferAttribute,n:THREE.BufferAttribute,i:number)=>[number,number],image?:FinishImage){
  const pos=geometry.getAttribute('position') as THREE.BufferAttribute,norm=geometry.getAttribute('normal') as THREE.BufferAttribute;
  const uv=new THREE.BufferAttribute(new Float32Array(pos.count*2),2);
  for(let i=0;i<pos.count;i++){
   const [u,v]=project(pos,norm,i);
   uv.setXY(i,...(image?finishImageUV(u,v,image):[u/600,v/1200] as [number,number]));
  }
  geometry.setAttribute('uv',uv);
 }
 function pitchDirection(points:[number,number][]):[number,number]{
  let best=0,c=1,k=0;
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(Math.abs(dx)>1&&Math.abs(dy)>1&&l>best){best=l;c=dx/l;k=dy/l;}}
  if(c<0){c=-c;k=-k;}return [c,k];
 }
 function pitchGrain(points:[number,number][]){
  const [c,k]=pitchDirection(points);
  return (p:THREE.BufferAttribute,n:THREE.BufferAttribute,i:number):[number,number]=>{
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),along=x*c+y*k,cross=-x*k+y*c;
   if(Math.abs(n.getZ(i))>.5)return [cross,along];
   return [z,along];
  };
 }
 function texturedBox(image:FinishImage,w:number,h:number,d:number,grainAcross=false){
  return imageGeometry(box,image,(position,normal,i)=>{
   const x=(position.getX(i)+.5)*w,y=(position.getY(i)+.5)*h,z=(position.getZ(i)+.5)*d;
   const face:[number,number]=Math.abs(normal.getX(i))>.5?[z,y]:Math.abs(normal.getY(i))>.5?[x,z]:[x,y];
   return grainAcross?[face[1],-face[0]]:face;
  });
 }
 function disposeImageGeometry(group:THREE.Object3D){
  group.traverse(object=>{
   if((object instanceof THREE.Mesh||object instanceof THREE.Line)&&object.geometry&&(object.geometry.userData.finishUV||object.geometry.userData.machiningOwned))object.geometry.dispose();
   if(object instanceof THREE.Mesh||object instanceof THREE.Line)for(const m of Array.isArray(object.material)?object.material:[object.material])if(m.userData.freeBuildOwned)m.dispose();
  });
 }
 // Subdivide the developed drilled blank before wrapping it around the centreline.
 function bendBlank(flat:THREE.BufferGeometry,w:number,t:number,r:number,reverse:boolean){
  type P=[number,number,number];
  const positions=flat.getAttribute('position');
  const step=w/Math.max(1,Math.ceil(w/r/(Math.PI/90)));
  const dir=reverse?-1:1,output:number[]=[],flags:number[]=[],uv:number[]=[],raw=flat.getAttribute('cutCore');
  const clip=(poly:P[],x:number,above:boolean)=>{
   const result:P[]=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],insideA=above?a[0]>=x-1e-8:a[0]<=x+1e-8,insideB=above?b[0]>=x-1e-8:b[0]<=x+1e-8;
    if(insideA)result.push(a);
    if(insideA!==insideB){const f=(x-a[0])/(b[0]-a[0]);result.push([x,a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])]);}
   }
   return result;
  };
  const bend=([x,y,z]:P):P=>{const a=x/r,o=z-t/2;return [(r-dir*o)*Math.sin(a),y,t/2+dir*r*(1-Math.cos(a))+o*Math.cos(a)];};
  for(let i=0;i<positions.count;i+=3){
   const tri:P[]=[0,1,2].map(j=>[positions.getX(i+j),positions.getY(i+j),positions.getZ(i+j)] as P);
   const min=Math.min(...tri.map(p=>p[0])),max=Math.max(...tri.map(p=>p[0]));
   const first=Math.max(0,Math.floor(min/step)),last=Math.min(Math.ceil(w/step),Math.floor(max/step));
   for(let n=first;n<=last;n++){
    const p=clip(clip(tri,n*step,true),(n+1)*step,false);
    for(let j=1;j+1<p.length;j++){
     const a=bend(p[0]),b=bend(p[j]),c=bend(p[j+1]);
     const ab=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),ac=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
     if(ab.cross(ac).lengthSq()>1e-12){output.push(...a,...b,...c);if(raw){const flag=raw.getX(i);flags.push(flag,flag,flag);for(const q of [p[0],p[j],p[j+1]])uv.push(...coreUV(q,tri[0],tri[1],tri[2]));}}
    }
   }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(output,3));if(raw){geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));applyCoreGroups(geometry,flags);}geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();flat.dispose();return geometry;
 }
 function addMachiningReferences(parent:THREE.Object3D,refs:ReferenceLine[],project:(p:[number,number,number])=>[number,number,number]){
  for(const ref of refs){const points=ref.points.map(p=>new THREE.Vector3(...project(p)));if(ref.closed)points.push(points[0].clone());const geometry=new THREE.BufferGeometry().setFromPoints(points);geometry.userData.machiningOwned=true;const line=new THREE.Line(geometry,machiningLines);line.renderOrder=10;parent.add(line);}
 }
 function machiningEdges(geometry:THREE.BufferGeometry,mat:THREE.LineBasicMaterial){const edgeGeometry=new THREE.EdgesGeometry(geometry,20);edgeGeometry.userData.machiningOwned=true;return new THREE.LineSegments(edgeGeometry,mat);}
 function cabinet(unit:ReferenceDesign,size:UnitDimensions,angle:number,selected:boolean,index=-1){
  const group=new THREE.Group();
  const {width:w,depth:d,height:h,thickness:t,backThickness:bt,shelfDepth:sd}=size;
  const outline=selected?activeLines:lines;
  const xray=index>=0&&(Boolean(events.current.pieceFocus)||events.current.showFixings&&(events.current.fixingsAllUnits||selected));
  group.rotation.y=-angle*Math.PI/2;
  const focus=events.current.pieceFocus;
  const focusedKey=focus?.unitIndex===index?focus.panelKey:undefined;
  const highlight=(part:string)=>Boolean(focusedKey&&visualPanelKey(unit,size,part)===focusedKey);
  const pieceColor=material('#ff9c32');
  const bodyImage=unit.finishImages?.body;
  const frontImage=unit.finishImages?.front??(unit.finishes?.front?undefined:bodyImage);
  const customShelves=new Set(unit.custom?unit.pieces?.filter(piece=>piece.type==='shelf').map(piece=>piece.id):[]);
  const individual=hasBoardGeometryOverrides(unit,size)?machiningPanels(unit,size,index<0?[]:events.current.plan.fillers.filter(f=>f.owner===index)):[];
  const machiningMap=new Map(individual.filter(requiresMachinedBoard).map(p=>[p.key,p]));
  const fronts=movingParts(unit,size),doorIds=fronts.filter(p=>p.kind==='door').map(p=>p.id),drawerIds=fronts.filter(p=>p.kind==='drawer').map(p=>p.id);
  const dividers=(unit.pieces??[]).filter(p=>p.type==='divider').map(p=>p.id),shelfIds=Array.from(customShelves);
  function referenceFor(part:string):{panel:MachiningPanel;frame:BoardFrame;aHigh:boolean}|undefined{
   let key='',frame:BoardFrame='front',aHigh=false;
   if(part==='left'||part==='right'){key='gable:'+(part==='left'?1:2);frame='gable';aHigh=part==='left';}
   else if(part==='base'||part==='top'){key=(part==='base'?'bottom-panel':'top-panel')+':1';frame='horizontal';}
   else if(part==='back'){key='inset-back:1';frame='back';aHigh=true;}
   else if(/^shelf-\\d+$/.test(part)){key='fixed-shelves:'+(size.shelves-Number(part.slice(6)));frame='horizontal';}
   else if(shelfIds.includes(part)){key='fixed-shelves:'+(size.shelves+shelfIds.indexOf(part)+1);frame='horizontal';}
   else if(dividers.includes(part)){key='divider:'+(dividers.indexOf(part)+1);frame='gable';}
   else if(doorIds.includes(part))key='doors:'+(doorIds.indexOf(part)+1);
   else if(drawerIds.includes(part))key='drawer-front:'+(drawerIds.indexOf(part)+1);
   else if(/^(left|right)-drawer-hinge-filler(?:-\d+)?$/.test(part)){const m=/^((?:left|right)-drawer-hinge-filler)(?:-(\d+))?$/.exec(part)!;key=m[1]+':'+(m[2]??'1');frame='gable';aHigh=part.startsWith('left');}
   else if(part==='plinth'||part==='cornice'||part.startsWith('door-frame-'))key=part+':1';
   else if(part==='solid'){key='solid:1';frame=unit.type==='worktop'?'horizontal':'front';}
   const panel=machiningMap.get(key);return panel?{panel,frame,aHigh}:undefined;
  }
  function referenceOverlay(part:string,parent:THREE.Group,x:number,y:number,z:number){const ref=referenceFor(part);if(!ref)return;const t=ref.panel.part.thickness;addMachiningReferences(parent,machiningReferences(ref.panel,ref.aHigh),p=>{const [a,b,c]=boardPoint(ref.frame,...p,t);return [x+a,y+b,z+c];});}
  const panel=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string,part:string,parent:THREE.Group=group,motionPart?:string,finishId=color==='#ffffff'?unit.finishes?.body:undefined,image?:FinishImage,skipMachining=false)=>{
   if(Math.min(width,height,depth)<=0)return;
   const appliedImage=image??(color==='#ffffff'&&!motionPart?bodyImage:undefined);
   const texture=!xray&&isFinishImage(appliedImage)?appliedImage:undefined;
   const grainAcross=part==='base'||part==='top'||part.startsWith('top-')||part.startsWith('shelf-')||customShelves.has(part);
   const ref=!skipMachining?referenceFor(part):undefined;
   let geometry=texture?texturedBox(texture,width,height,depth,grainAcross)
    :!xray&&grainAcross&&drawingFinish(finishId)?.pattern==='wood'?crossGrainBox:box;
   let machining:ReturnType<typeof buildMachinedBoard>|undefined;
   const normalize=([a,b,c]:[number,number,number]):[number,number,number]=>[a/width-.5,b/height-.5,c/depth-.5];
   const project=(p:[number,number,number]):[number,number,number]=>normalize(boardPoint(ref!.frame,...p,ref!.panel.part.thickness));
   if(ref){const {length:l,width:b,thickness:q}=ref.panel.part;const actual=boardPoint(ref.frame,l,b,q,q);const dimensions=ref.frame==='horizontal'?[l,q,b]:ref.frame==='back'?[b,l,q]:ref.frame==='gable'?[q,l,b]:[l,b,q];if(dimensions.every((n,i)=>Math.abs(n-[width,height,depth][i])<.01)){
    if(geometry.userData.finishUV)geometry.dispose();
    machining=buildMachinedBoard(ref.panel,ref.aHigh);geometry=mapGeometry(machining.geometry,project,grainAcross);
    if(texture){const source=geometry;geometry=imageGeometry(source,texture,(position,normal,i)=>{const x=(position.getX(i)+.5)*width,y=(position.getY(i)+.5)*height,z=(position.getZ(i)+.5)*depth;const face:[number,number]=Math.abs(normal.getX(i))>.5?[z,y]:Math.abs(normal.getY(i))>.5?[x,z]:[x,y];return grainAcross?[face[1],-face[0]]:face;});source.dispose();}
   }}
   const faceMaterial=highlight(part)?pieceColor:xray?xrayMaterial:texture?imageSurface(texture,finishId):surface(color,finishId);
   const body=new THREE.Mesh(geometry,machining&&ref?[faceMaterial,xray||ref.panel.core==='same'?faceMaterial:coreSurface(ref.panel.core)]:faceMaterial);
   const finishRole=part.startsWith('door-handle-')||part.startsWith('handle-')?'handle':color==='#ffffff'?(doorIds.includes(part)||drawerIds.includes(part)||part==='plinth'||part==='cornice'||part==='cornice-cap'||part.startsWith('door-frame-')?'front':'body'):undefined;
   body.userData={measureUnit:index,measurePart:part,motionPart,finishRole,finishColor:color,grainAcross};
   body.position.set(x+width/2,y+height/2,z+depth/2);
   body.scale.set(width,height,depth);
   if(unit.constructionKind!=='stairs'||events.current.multiSelect&&selected)body.add(machining?machiningEdges(geometry,outline):new THREE.LineSegments(edges,outline));
   if(machining)addMachiningReferences(body,machining.references,project);
   parent.add(body);
  };
  function rakePrism(points:[number,number][],z:number,depth:number,part:string,parent:THREE.Group=group,motionPart?:string,finishId=unit.finishes?.body){
   const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
   const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});geometry.userData.machiningOwned=true;
   const chosenImage=motionPart?frontImage:bodyImage,texture=!xray&&isFinishImage(chosenImage)?chosenImage:undefined;
   const horizontal=part==='base'||part==='top'||part.startsWith('shelf-');
   const [c,k]=part==='top'?pitchDirection(points):[1,0];
   boardGrainUV(geometry,(p,n,i)=>{
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(horizontal){const along=x*c+y*k,cross=-x*k+y*c;return [Math.abs(n.getZ(i))>.5?cross:z,along];}
    return [Math.abs(n.getX(i))>.5?z:x,y];
   },texture);
   const mapped=geometry;
   const mesh=new THREE.Mesh(mapped,highlight(part)?pieceColor:xray?xrayMaterial:texture?imageSurface(texture,finishId):surface('#ffffff',finishId));mesh.position.z=z;
   mesh.userData={measureUnit:index,measurePart:part,finishRole:motionPart?'front':'body',finishColor:'#ffffff',measureVertices:[0,depth].flatMap(zz=>points.map(([x,y])=>new THREE.Vector3(x,y,zz))),...(motionPart?{motionPart}: {})};
   mesh.add(machiningEdges(mapped,outline));parent.add(mesh);
  }
  function addFixingHardware(){
   if(unit.profileOutline||unit.constructionKind==='stairs')return;
   if(!xray||!events.current.showFixings)return;
   const hardware=new THREE.Group();
   hardware.name='Orange fixing assemblies';
   let assembly=hardware;
   const mesh=(geometry:THREE.BufferGeometry,position:THREE.Vector3,scale:THREE.Vector3,direction:THREE.Vector3,mat=fixingMaterial)=>{
    const part=new THREE.Mesh(geometry,mat);
    part.position.copy(position);part.scale.copy(scale);part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
    part.renderOrder=mat===fixingHighlight?102:100;assembly.add(part);return part;
   };
   const rod=(origin:THREE.Vector3,axis:THREE.Vector3,length:number,radius:number,mat=fixingMaterial)=>{
    if(length<=0||radius<=0)return;
    return mesh(fixingCylinder,origin.clone().addScaledVector(axis,length/2),new THREE.Vector3(radius,length,radius),axis,mat);
   };
   const up=new THREE.Vector3(0,1,0);
   const sceneItems=events.current.plan.items,item=sceneItems.find(i=>i.index===index);
   for(const p of size.solid?panelFixingPoints(unit,size,item,sceneItems):fixingPoints(unit,size)){
    if(focus&&(!focusedKey||!(size.solid?focusedKey==='solid:1':p.panelKeys?.includes(focusedKey))))continue;
    assembly=size.solid?new THREE.Group():hardware;
    const origin=new THREE.Vector3(...p.position),axis=new THREE.Vector3(...p.direction),f=p.spec;
    const bodyMaterial=focus||p.zone===events.current.fixingFocus?fixingHighlight:fixingMaterial;
    if(f.kind==='screw'){
     // The wide face of every screw head is recessed 2 mm into its entry board.
     const head=new THREE.Vector3(...screwHeadPosition(p,p.outerThickness??0));
     const tip=Math.min(5,f.length*.2),r=f.diameter/2,headDepth=Math.min(2.4,f.length*.15);
     rod(head,axis,f.length-tip,r,bodyMaterial);
     mesh(fixingCone,head.clone().addScaledVector(axis,f.length-tip/2),new THREE.Vector3(r,tip,r),axis,bodyMaterial);
     mesh(fixingCone,head.clone().addScaledVector(axis,headDepth/2),new THREE.Vector3(r*1.9,headDepth,r*1.9),axis,fixingDark);
    }else if(f.kind==='cam'||f.kind==='rafix'){
     const centre=origin.clone().addScaledVector(axis,(p.edgeOffset??0)+f.length);
     const depth=Math.min(f.depth??12,p.thickness);
     rod(centre.clone().addScaledVector(up,-p.thickness/2),up,depth,f.diameter/2,bodyMaterial);
     rod(origin,axis,(p.edgeOffset??0)+f.length,2.7,fixingDark);
     rod(centre.clone().addScaledVector(up,-p.thickness/2-.15),up,.8,f.diameter*.23,fixingDark);
    }else if(f.kind==='lamello'||f.kind==='biscuit'){
     const centre=origin.clone().addScaledVector(axis,p.edgeOffset??0);
     const body=mesh(fixingSphere,centre,new THREE.Vector3(f.diameter/2,Math.min(f.depth??7,p.thickness)/2,f.length/2),up,bodyMaterial);
     if(Math.abs(axis.x)>.5)body.rotation.y=Math.PI/2;
    }else if(f.kind==='bracket'){
     const centre=origin.clone().addScaledVector(axis,p.edgeOffset??0);
     const rotation=Math.abs(axis.x)>.5?0:Math.PI/2;
     const plate=mesh(box,centre.clone().addScaledVector(axis,8).addScaledVector(up,-p.thickness/2),new THREE.Vector3(18,2,18),up,bodyMaterial);
     plate.rotation.y=rotation;
     const side=mesh(box,centre.clone().addScaledVector(up,-p.thickness/2-9),new THREE.Vector3(2,18,18),up,bodyMaterial);side.rotation.y=rotation;
    }else{
     const start=origin.clone().addScaledVector(axis,Math.max(0,(p.edgeOffset??0)-f.length/2));
     rod(start,axis,f.length,f.diameter/2,bodyMaterial);
    }
    if(size.solid){
     const frame=panelFixingFrame(unit,size,p);
     if(frame.upright)assembly.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
     if(frame.rotation)assembly.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(up,frame.rotation));
     assembly.position.copy(new THREE.Vector3(...frame.position).sub(origin.clone().applyQuaternion(assembly.quaternion)));
     hardware.add(assembly);
    }
   }
   group.add(hardware);
  }
  if(size.solid){
   // A housed stringer is one physical board. Extrude its unbroken outer
   // layer and the remaining inner-face regions around the blind pockets.
   if(unit.stairHousing&&unit.profileOutline?.length){
    const {depth,innerFace,pockets}=unit.stairHousing;
    if(depth>0&&depth<t&&pockets.length<=80){
     type P=[number,number];
     const poly=unit.profileOutline;
     const clip=(input:P[],axis:0|1,value:number,keepGreater:boolean):P[]=>{
      const output:P[]=[];const inside=(p:P)=>keepGreater?p[axis]>=value-1e-8:p[axis]<=value+1e-8;
      for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],ia=inside(a),ib=inside(b);if(ia)output.push(a);if(ia!==ib){const f=(value-a[axis])/(b[axis]-a[axis]);output.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}return output;
     };
     const slabs:THREE.BufferGeometry[]=[];
     const layer=(points:P[],z:number,thickness:number)=>{
      if(points.length<3||Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1];},0))<.001)return;
      const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1});geometry.translate(0,0,z);slabs.push(geometry);
     };
     const innerZ=innerFace==='near'?0:t-depth;
     layer(poly,innerFace==='near'?depth:0,t-depth);
     const xs=Array.from(new Set([0,w,...pockets.flatMap(p=>[Math.max(0,Math.min(w,p.x)),Math.max(0,Math.min(w,p.x+p.width))])])).sort((a,b)=>a-b);
     for(let i=0;i<xs.length-1;i++){
      const lo=xs[i],hi=xs[i+1];if(hi-lo<.001)continue;
      const mx=(lo+hi)/2,active=pockets.filter(p=>mx>p.x&&mx<p.x+p.width);
      const ys=Array.from(new Set([0,h,...active.flatMap(p=>[Math.max(0,Math.min(h,p.y)),Math.max(0,Math.min(h,p.y+p.height))])])).sort((a,b)=>a-b);
      for(let j=0;j<ys.length-1;j++){
       const bottom=ys[j],top=ys[j+1],my=(bottom+top)/2;if(top-bottom<.001||active.some(p=>my>p.y&&my<p.y+p.height))continue;
       layer(clip(clip(clip(clip(poly,0,lo,true),0,hi,false),1,bottom,true),1,top,false),innerZ,depth);
      }
     }
     const geometry=mergeGeometries(slabs,false);slabs.forEach(g=>g.dispose());
     if(geometry){
      geometry.userData.machiningOwned=true;
      const stringerFinish=unit.finishes?.body??'solid-oak',texture=!xray&&isFinishImage(bodyImage)?bodyImage:undefined;
      boardGrainUV(geometry,pitchGrain(poly),texture);
      const mesh=new THREE.Mesh(geometry,xray?xrayMaterial:texture?imageSurface(texture,stringerFinish):surface('#ffffff',stringerFinish));
      mesh.userData={measureUnit:index,measurePart:'profile',finishRole:'body',finishColor:'#ffffff',measureVertices:[0,t].flatMap(z=>poly.map(([x,y])=>new THREE.Vector3(x,y,z)))};
      group.add(mesh);
      if(events.current.multiSelect&&selected){const z=innerFace==='near'?t+.1:-.1;const border=new THREE.BufferGeometry().setFromPoints(poly.map(([x,y])=>new THREE.Vector3(x,y,z)));border.userData.machiningOwned=true;group.add(new THREE.LineLoop(border,activeLines));}
      return group;
     }
    }
   }
   const manual=machiningMap.get('solid:1');
   if(manual){
    const made=buildMachinedBoard(manual,false),bend=unit.panelShape?.type==='bend'?unit.panelShape:undefined,floor=unit.type==='worktop';
    const project=([x,y,z]:[number,number,number]):[number,number,number]=>{if(floor)return [x,t-z,y];if(bend){const dir=bend.reverse?-1:1,a=x/bend.radius,o=z-t/2;return [(bend.radius-dir*o)*Math.sin(a),y,t/2+dir*bend.radius*(1-Math.cos(a))+o*Math.cos(a)];}return [x,y,z];};
    let geometry=bend?mapGeometry(bendBlank(made.geometry,w,t,bend.radius,Boolean(bend.reverse)),p=>p):mapGeometry(made.geometry,project);
    const textured=!xray&&isFinishImage(bodyImage);
    if(textured){const source=geometry;geometry=imageGeometry(source,bodyImage,(p,_,i)=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(bend){const dir=bend.reverse?-1:1;return [bend.radius*Math.atan2(x,dir*(t/2+dir*bend.radius-z)),y];}return [x,floor?z:y];});source.dispose();}
    const faceMaterial=focusedKey==='solid:1'?pieceColor:xray?xrayMaterial:textured?imageSurface(bodyImage,unit.finishes?.body):surface('#ffffff',unit.finishes?.body);
    const mesh=new THREE.Mesh(geometry,[faceMaterial,xray||manual.core==='same'?faceMaterial:coreSurface(manual.core)]);
    const profile=panelProfile(unit,size);const vertices=profile?[0,profile.thickness].flatMap(level=>profile.corners.map(i=>{const [x,y]=profile.points[i];return profile.plane==='floor'?new THREE.Vector3(x,level,y):new THREE.Vector3(x,y,level);})): [0,w].flatMap(x=>[0,h].flatMap(y=>[0,d].map(z=>new THREE.Vector3(x,y,z))));
    mesh.userData={measureUnit:index,measurePart:(unit.profileOutline||unit.floorOutline)?'profile':unit.panelShape?.type==='round'?'round-'+unit.panelShape.corner:unit.panelShape?'bend':'solid',measureVertices:vertices,...(!unit.panelShape?{measureBoxSize:[w,h,d]}:{})};
    mesh.add(machiningEdges(geometry,outline));addMachiningReferences(mesh,made.references,project);group.add(mesh);addFixingHardware();return group;
   }
   const holes=unit.panelHoles??[];
   const profile=panelProfile(unit,size)??(holes.length?{plane:unit.type==='worktop'?'floor' as const:'front' as const,points:[[0,0],[w,0],[w,unit.type==='worktop'?d:h],[0,unit.type==='worktop'?d:h]] as [number,number][],corners:[0,1,2,3],thickness:t}:null);
   if(!profile){panel(0,0,0,w,h,d,'#ffffff','solid');addFixingHardware();return group;}
   const key=JSON.stringify([unit.type,unit.panelShape,unit.profileOutline,unit.floorOutline,holes,w,h,d,t]);
   let shape=shapes.get(key);
   if(!shape){
    const bent=unit.panelShape?.type==='bend'&&holes.length>0;
    const floor=profile.plane==='floor'&&!bent;
    const points=bent?[[0,0],[w,0],[w,h],[0,h]]:profile.points;
    const path=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,floor?-y:y)));
    for(const {x,y,diameter} of holes){
     const hole=new THREE.Path();
     hole.absarc(x,floor?-y:y,diameter/2,0,Math.PI*2,true);
     path.holes.push(hole);
    }
    const flat=new THREE.ExtrudeGeometry(path,{depth:bent?t:profile.thickness,bevelEnabled:false,curveSegments:24});
    const geometry=bent&&unit.panelShape?.type==='bend'?bendBlank(flat,w,t,unit.panelShape.radius,Boolean(unit.panelShape.reverse)):flat;
    if(floor)geometry.rotateX(-Math.PI/2);
    const positions=geometry.getAttribute('position');
    const uv=new Float32Array(positions.count*2);
    for(let i=0;i<positions.count;i++){
     uv[i*2]=positions.getX(i)/w;
     uv[i*2+1]=floor?positions.getZ(i)/d:positions.getY(i)/h;
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const vertices=[0,profile.thickness].flatMap(level=>profile.corners.map(i=>{
     const [x,y]=profile.points[i];
     return profile.plane==='floor'?new THREE.Vector3(x,level,y):new THREE.Vector3(x,y,level);
    }));
    shape={geometry,outline:new THREE.EdgesGeometry(geometry,20),vertices};
    shapes.set(key,shape);
   }
   const bend=unit.panelShape?.type==='bend'?unit.panelShape:undefined;
   const textured=isFinishImage(bodyImage);
   const stringerProfile=unit.constructionKind==='stairs'&&unit.componentName?.toLowerCase().includes('stringer')&&unit.profileOutline;
   const geometry=stringerProfile?shape.geometry.clone():textured?imageGeometry(shape.geometry,bodyImage,(position,_,i)=>{
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(bend&&!bend.arcs){
     const dir=bend.reverse?-1:1;
     return [bend.radius*Math.atan2(x,dir*(t/2+dir*bend.radius-z)),y];
    }
    return [x,profile.plane==='floor'?z:y];
   }):shape.geometry;
   if(stringerProfile){geometry.userData.machiningOwned=true;boardGrainUV(geometry,pitchGrain(stringerProfile),textured?bodyImage:undefined);}
   const solidFinish=stringerProfile?unit.finishes?.body??'solid-oak':unit.finishes?.body;
   const mesh=new THREE.Mesh(geometry,focusedKey==='solid:1'?pieceColor:xray?xrayMaterial:textured?imageSurface(bodyImage,solidFinish):surface('#ffffff',solidFinish));
   mesh.userData={measureUnit:index,measurePart:(unit.profileOutline||unit.floorOutline)?'profile':unit.panelShape?.type==='round'?'round-'+unit.panelShape.corner:unit.panelShape?'bend':'solid',measureVertices:shape.vertices,...(!unit.panelShape&&!unit.profileOutline&&!unit.floorOutline?{measureBoxSize:[w,h,d]}:{})};
   mesh.add(new THREE.LineSegments(shape.outline,outline));
   group.add(mesh);
   if(unit.stairRailTo){const start=new THREE.Vector3(w/2,h,d/2),end=start.clone().add(new THREE.Vector3(...unit.stairRailTo)),vector=end.clone().sub(start),radius=(unit.stairRailDiameter??55)/2;const rail=new THREE.Mesh(fixingCylinder,surface('#ffffff',unit.stairRailMaterial));rail.scale.set(radius,vector.length(),radius);rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());rail.position.copy(start).lerp(end,.5);group.add(rail);}
   addFixingHardware();return group;
  }
  const plinth=plinthGeometry(unit,size);
  if(size.legHeight){
   const l=size.legHeight,inset=Math.min(65,w/4,d/4);
   for(const [x,z] of legCentres(unit,size)){
    panel(x-18,0,z-18,36,l,36,'#292929','leg-'+Number(x===inset)+Number(z===inset));
    panel(x-30,0,z-30,60,l*.12,60,'#292929','foot-'+Number(x===inset)+Number(z===inset));
   }
   for(const child of group.children)child.position.y-=l;
  }
  if(size.raked){
   for(const part of rakedBoards(size)){if(events.current.transparentWalls&&!xray&&['left','right'].includes(part.key))continue;rakePrism(part.outline,part.z,part.depth,part.key);}
  }else{
  if(!events.current.transparentWalls||xray){
   for(const side of ['left','right'] as const){const profile=unitGableProfile(unit,size,side);if(profile){rakePrism(profile,0,d,side);referenceOverlay(side,group,side==='left'?0:w-t,0,0);}else panel(side==='left'?0:w-t,0,0,t,side==='left'?size.leftHeight:size.rightHeight,d,'#ffffff',side);}
  }
  panel(t,0,0,w-2*t,t,d,'#ffffff','base');
  const trim=unit.trim;
  const gw=Number(trim?.grooveWidth??12),gd=Number(trim?.grooveDepth??6),go=Number(trim?.grooveOffset??35);
  const led=trim?.led&&gw>0&&gd>0&&gd<t&&go>=0&&go+gw<d;
  if(led){
   // Three board sections leave a real open underside channel.
   panel(t,h-t,0,w-2*t,t,go,'#ffffff','top-front');
   panel(t,h-t+gd,go,w-2*t,t-gd,gw,'#ffffff','top-groove-ceiling');
   panel(t,h-t,go+gw,w-2*t,t,d-go-gw,'#ffffff','top-rear');
   const channel=new THREE.Mesh(box,material('#78818a'));channel.scale.set(w-2*t,Math.min(1,gd/3),gw);
   channel.position.set(w/2,h-t+gd-.5,go+gw/2);group.add(channel);
   const kelvin=trim.temperature??3000;
   const glow=kelvin<=3000?'#ffe2a1':kelvin<=4000?'#fff5dc':'#e5f4ff';
   const strip=new THREE.Mesh(box,material(glow));strip.scale.set(w-2*t,Math.min(1,gd/3),gw*.65);
   strip.position.set(w/2,h-t+gd-Math.min(1,gd/3)-.5,go+gw/2);group.add(strip);
   referenceOverlay('top',group,t,h-t,0);
   const light=new THREE.PointLight(glow,15000,Math.max(w,h),1.5);
   light.position.set(w/2,h-t-10,go+gw/2);group.add(light);
  }else panel(t,h-t,0,w-2*t,t,d,'#ffffff','top');
  if(trim?.cornice&&trim.cornice>0){
   const ch=Math.min(200,trim.cornice),cy=Math.max(h,size.leftHeight,size.rightHeight);
   panel(0,cy,-t,w,ch*.65,t,'#ffffff','cornice',group,undefined,unit.finishes?.front??unit.finishes?.body,frontImage,true);
   referenceOverlay('cornice',group,0,cy,-Math.max(t*1.5,Number(trim.corniceProjection??30)));
   panel(-t/2,cy+ch*.65,-t*1.5,w+t,ch*.35,t*1.5,'#ffffff','cornice-cap',group,undefined,unit.finishes?.front??unit.finishes?.body,frontImage);
  }
  panel(t,t,d-bt,w-2*t,h-2*t,bt,'#ffffff','back');
  size.shelfLevels.forEach((shelf,i)=>panel(t,h-shelf-t,d-bt-sd,w-2*t,t,sd,'#ffffff','shelf-'+i));
  }
  if(plinth?.draw)panel(plinth.start,-plinth.height,plinth.setback,plinth.length,plinth.height,plinth.thickness,'#ffffff','plinth',group,undefined,unit.finishes?.front??unit.finishes?.body,frontImage);
   const rail=hangingRailLayout(unit,size);
   if(rail){
    const hanger=new THREE.Group();hanger.name='Hanging rail';
    const chrome=focus?xrayMaterial:surface('#bac3cd','polished-chrome'),mount=focus?xrayMaterial:surface('#a5adb0','stainless-steel');
    const cylinder=(x:number,length:number,radius:number,mat:THREE.Material,y=rail.y,z=rail.fromFront)=>{
     const mesh=new THREE.Mesh(fixingCylinder,mat);
     mesh.rotation.z=Math.PI/2;mesh.scale.set(radius,length,radius);mesh.position.set(x,y,z);
     hanger.add(mesh);
    };
    const plate=HANGING_RAIL_PLATE_THICKNESS;
    cylinder(w/2,rail.length,rail.diameter/2,chrome);
    for(const direction of [1,-1]){
     const inner=direction===1?t:w-t;
     const railMount=events.current.showFixings&&focusedKey==='gable:'+(direction===1?1:2)?fixingHighlight:mount;
     cylinder(inner+direction*plate/2,plate,rail.mountRadius,railMount);
     cylinder(inner+direction*(plate+4),8,rail.diameter/2+2,railMount);
     for(const zOff of [-16,16])cylinder(inner+direction*(plate+.15),.3,1.8,focus?railMount:material('#505962'),rail.y,rail.fromFront+zOff);
    }
    group.add(hanger);
   }

  if(unit.custom)for(const piece of unit.pieces??[]){
    if(!pieceFits(piece,size)||piece.type==='door'||piece.type==='drawer')continue;
    panel(piece.x,h-piece.y-piece.height,piece.type==='shelf'?5:0,piece.width,piece.height,piece.type==='shelf'?sd:d-bt,'#ffffff',piece.id);
   }
   for(const f of doorFrameParts(size))panel(f.x,f.y,f.z,f.width,f.height,f.depth,'#ffffff',f.id,group,undefined,unit.finishes?.front??unit.finishes?.body,frontImage);
   const bank=internalDrawerBank(unit,size);
   if(bank?.valid){const seen={left:0,right:0};for(const f of bank.fillers){const number=++seen[f.side];panel(f.x,h-f.y-f.height,f.z,f.width,f.height,f.depth,'#ffffff',f.side+'-drawer-hinge-filler'+(number>1?'-'+number:''));}}
   for(const p of movingParts(unit,size)){
    const panelKey=visualPanelKey(unit,size,p.id);
    const side=p.hingeSide==='right'?'right':'left';
    const mountingKey=size.doorLayout?.frame?'door-frame-'+side+'-jamb:1':'gable:'+(side==='left'?1:2);
    const related=Boolean(focusedKey&&(focusedKey===panelKey||p.kind==='door'&&focusedKey===mountingKey||p.kind==='drawer'&&(['gable:1','gable:2','left-drawer-hinge-filler:1','right-drawer-hinge-filler:1'].includes(focusedKey))));
    const hardwareVisible=xray&&events.current.showFixings&&(!focus||related);
    const hideHardware=Boolean(focus&&(!related||!events.current.showFixings));
    const hardwareMaterial=hardwareVisible?(focus?fixingHighlight:fixingMaterial):hideHardware?xrayMaterial:material('#969ca1');
    const hardwareBox=(parent:THREE.Group,x:number,y:number,z:number,width:number,height:number,depth:number,mat=hardwareMaterial)=>{
    if(Math.min(width,height,depth)<=0)return;
    const mesh=new THREE.Mesh(box,mat);mesh.position.set(x+width/2,y+height/2,z+depth/2);mesh.scale.set(width,height,depth);
    if(hardwareVisible)mesh.renderOrder=101;
    parent.add(mesh);
   };
    if(!events.current.showDoors&&p.kind==='door')continue;
    if(!events.current.showDoors&&p.kind==='drawer'&&drawerGroupForPart(unit,p.id).drawerMode!=='internal')continue;
    if(p.kind==='door'&&unit.furnitureDoorPreview&&!p.rakeHeights&&!unit.doorLayout?.frame&&!unit.custom){
     const preview=unit.furnitureDoorPreview,leaves=furnitureDoorLeaves(size,p,doorIds.indexOf(p.id),doorIds.length,preview),finish=unit.finishes?.front??unit.finishes?.body;
     for(const data of leaves){
      const leaf=new THREE.Group();leaf.name=p.id;leaf.position.set(data.x,data.y,data.z);leaf.rotation.set(data.rx,data.ry,0);
      const x=data.left,y=data.bottom,ww=data.width,hh=data.height;
      const board=(a:number,b:number,z:number,c:number,f:number,g:number)=>panel(a,b,z,c,f,g,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      if(preview.style==='glass'){
       const rail=Math.min(50,ww*.2,hh*.2);
       board(x,y,0,rail,hh,t);board(x+ww-rail,y,0,rail,hh,t);board(x+rail,y,0,ww-2*rail,rail,t);board(x+rail,y+hh-rail,0,ww-2*rail,rail,t);
       hardwareBox(leaf,x+rail,y+rail,t/2-2,ww-2*rail,hh-2*rail,4,surface('#b9e8e0','clear-glass'));
      }else if(preview.style==='fluted'){
       board(x,y,Math.min(4,t*.3),ww,hh,t-Math.min(4,t*.3));const n=Math.max(2,Math.min(100,Math.floor(ww/18))),pitch=ww/n;
       for(let i=0;i<n;i++)board(x+i*pitch,y,0,pitch*.68,hh,Math.min(4,t*.3));
      }else if(preview.style==='curved'){
       const r=Math.max(ww/2+1,preview.curveRadius??ww),span=Math.asin(ww/(2*r));
       const a=Array.from({length:33},(_,i)=>{const a=-span+2*span*i/32;return new THREE.Vector2(x+ww/2+r*Math.sin(a),-(r*Math.cos(span)-r*Math.cos(a)));});
       const b=a.slice().reverse().map(v=>new THREE.Vector2(v.x,v.y-t));
       const geometry=new THREE.ExtrudeGeometry(new THREE.Shape([...a,...b]),{depth:hh,bevelEnabled:false});geometry.rotateX(-Math.PI/2);geometry.userData.machiningOwned=true;
       const mesh=new THREE.Mesh(geometry,surface('#ffffff',finish));mesh.position.y=y;mesh.userData={measureUnit:index,measurePart:p.id,motionPart:p.id};leaf.add(mesh);
      }else board(x,y,0,ww,hh,t);
      group.add(leaf);
     }
     continue;
    }
    if(p.kind==='door'){
     const m=doorMotion(unit,p),right=p.hingeSide==='right',pivotX=right?p.x+p.width:p.x,pose=doorSwingPose(size,p,m.angle),frame=size.doorLayout?.frame;
     const leaf=new THREE.Group();leaf.name=p.id;leaf.position.set(pose.x,p.y,pose.z);leaf.rotation.y=pose.rotation;
     const localX=pose.localX,leafZ=pose.localZ,handleX=localX+(p.handleX??p.width*.87);
     const style=unit.trim?.doorStyle??'flat';
     if(p.rakeHeights)rakePrism([[localX,0],[localX+p.width,0],[localX+p.width,p.rakeHeights[1]],[localX,p.rakeHeights[0]]],leafZ,t,p.id,leaf,p.id,unit.finishes?.front??unit.finishes?.body);
     else if(style==='flat')panel(localX,0,leafZ,p.width,p.height,t,'#ffffff',p.id,leaf,p.id,unit.finishes?.front??unit.finishes?.body,frontImage);
     else {
      const rail=Math.min(65,p.width*.22,p.height*.22),recess=Math.min(t*.35,6),finish=unit.finishes?.front??unit.finishes?.body;
      referenceOverlay(p.id,leaf,localX,0,-t);
      panel(localX,0,leafZ,rail,p.height,t,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      panel(localX+p.width-rail,0,leafZ,rail,p.height,t,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      panel(localX+rail,0,leafZ,p.width-2*rail,rail,t,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      panel(localX+rail,p.height-rail,leafZ,p.width-2*rail,rail,t,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      panel(localX+rail,rail,leafZ+recess,p.width-2*rail,p.height-2*rail,t-recess,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      if(style==='framed'){
       const bead=Math.min(8,rail/3);
       panel(localX+rail,rail,leafZ,p.width-2*rail,bead,recess,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
       panel(localX+rail,p.height-rail-bead,leafZ,p.width-2*rail,bead,recess,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
       panel(localX+rail,rail+bead,leafZ,bead,p.height-2*rail-2*bead,recess,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
       panel(localX+p.width-rail-bead,rail+bead,leafZ,bead,p.height-2*rail-2*bead,recess,'#ffffff',p.id,leaf,p.id,finish,frontImage,true);
      }
     }
     const handleHalf=Math.min(9,p.width*.08),hy=p.handleY??p.height/2;
     if(p.handleCount!==0){
      const horizontal=p.handleOrientation==='horizontal',span=p.handleCount===2?(p.handlePitch??0)+handleHalf*2:p.handleCount===1?handleHalf*2:p.height*.14;
      const hw=horizontal?span:handleHalf*2,hh=horizontal?handleHalf*2:span;
      panel(handleX-hw/2,hy-hh/2,leafZ-12,hw,hh,12,'#353535','door-handle-'+p.id.replace(/^door-/,''),leaf,p.id,unit.finishes?.handle);
     }
     for(const y of hideHardware?[]:m.positions){
      const offset=hingeCupOffset(p),cupX=right?-offset:offset;
      const visual=new THREE.Group(),mount=new THREE.Group();leaf.add(visual);group.add(mount);
      const cup=new THREE.Mesh(fixingCylinder,hardwareMaterial);
      cup.position.set(cupX,y,leafZ+t+2);cup.scale.set((p.cupDiameter??2*Math.min(17.5,p.width*.18))/2,4,(p.cupDiameter??2*Math.min(17.5,p.width*.18))/2);cup.rotation.x=Math.PI/2;
      if(hardwareVisible)cup.renderOrder=101;
      visual.add(cup);
      hardwareBox(visual,Math.min(cupX,right?-3:3),y-6,leafZ+t+2,Math.max(3,Math.abs(cupX)-3),12,8);
      if(frame){
       const inside=size.doorLayout?.mode==='internal',mx=right?w-frame.jambWidth:frame.jambWidth;
       const side=inside?(right?mx:mx-4):(right?w-frame.jambWidth/2-2:frame.jambWidth/2-2);
       const mountZ=inside?-frame.depth+Math.min(size.doorLayout?.setback??0,frame.depth-1):-frame.depth-3;
       hardwareBox(mount,side,p.y+y-12,mountZ,4,24,Math.min(22,frame.depth));
       const pin=new THREE.Mesh(fixingCylinder,hardwareMaterial);
       pin.position.set(pose.x,p.y+y,pose.z);pin.scale.set(3,24,3);mount.add(pin);
       const pivot=new THREE.Vector3(pose.x,p.y+y,pose.z),mountPoint=new THREE.Vector3(side+2,p.y+y,mountZ+Math.min(22,frame.depth)/2);
       const moving=new THREE.Vector3(cupX,y,leafZ+t+2).applyAxisAngle(new THREE.Vector3(0,1,0),pose.rotation).add(leaf.position);
       for(const [a,b] of [[mountPoint,pivot],[pivot,moving]]){const vector=b.clone().sub(a);if(vector.length()>.1){const link=new THREE.Mesh(box,hardwareMaterial);link.position.copy(a).lerp(b,.5);link.scale.set(5,8,vector.length());link.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),vector.normalize());mount.add(link);}}
      }else{
       const side=right?Math.min(w-t-2,pivotX-10):Math.max(t-2,pivotX+3);
       hardwareBox(mount,side,p.y+y-12,p.frontZ+t+8,4,24,40);
      }
      if(!hideHardware&&!frame&&doorHingeModel(unit,p.id)===blumHingeCad.id){
       // Do not transform individual unverified CAD links around different
       // guessed pivots. That separated the arm and caused intersecting faces.
       const pose=blumHingePreviewGeometry({width:w,thickness:t,pivotX,cupX,leafX:leaf.position.x,frontZ:p.frontZ+t,angle:m.angle,right});
       const bridge=new THREE.Group();group.add(bridge);
       // Capture this exact scene build. Stale async loads cannot attach to
       // a replacement cabinet after another material/door/position edit.
       void loadBlum(blumHingeCad.url).then(model=>{
        if(!model||disposed||!group.parent||visual.parent!==leaf)return;
        const cupModel=cadAssembly(model,blumHingeCad.cupAnchor,right,blumHingeCad.cupComponents,hardwareVisible);
        const fixedModel=cadAssembly(model,blumHingeCad.fixedAnchor,right,blumHingeCad.fixedComponents,hardwareVisible);
        if(!cupModel||!fixedModel)return;
        cupModel.position.set(cupX,y,blumHingeCad.cupClearance);cupModel.name=blumHingeCad.label;
        fixedModel.position.set(pose.mount[0],p.y+y,pose.mount[1]);fixedModel.name='Blum fixed arm';
        // Visual bridge is a connected, non-machining proxy, with its exact
        // endpoints at the real cup and fixed arm. The original source GLB
        // remains intact and downloadable. No claim of manufacturer motion.
        const first=new THREE.Vector3(pose.cupPin[0],p.y+y,pose.cupPin[1]);
        const last=new THREE.Vector3(pose.fixedPin[0],p.y+y,pose.fixedPin[1]);
        const direction=last.clone().sub(first),length=direction.length();
        if(length>.1){
         const joint=new THREE.Mesh(box,hardwareMaterial);
         joint.name='Hinge linkage preview';joint.position.copy(first).lerp(last,.5);
         joint.scale.set(8,10,length);joint.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.normalize());
         if(hardwareVisible)joint.renderOrder=101;
         bridge.add(joint);
        }
        // Replace the generic geometry only once the real components exist.
        // Mount/bridge groups already received the cabinet's leg-height offset.
        visual.clear();mount.clear();visual.add(cupModel);mount.add(fixedModel);scheduleFinishRender();
       });
      }
     }
     group.add(leaf);
    }else{
     const m=drawerMotion(unit,p);
     const drawer=new THREE.Group();drawer.name=p.id;drawer.position.set(p.x,p.y,p.frontZ-m.travel);
     const drawerIndex=Number(p.id.split('-')[1]),fitting=unit.drawerInserts?.[drawerIndex]??'plain',face=drawerFace(unit,drawerIndex);
     if(face.style==='glass'){
      const rail=Math.min(32,p.height/4,p.width/5);
      for(const x of [0,p.width-rail])panel(x,0,0,rail,p.height,t,'#ffffff',p.id,drawer,p.id,unit.finishes?.front??unit.finishes?.body,frontImage,true);
      for(const y of [0,p.height-rail])panel(rail,y,0,p.width-2*rail,rail,t,'#ffffff',p.id,drawer,p.id,unit.finishes?.front??unit.finishes?.body,frontImage,true);
      hardwareBox(drawer,rail,rail,t/2-2,p.width-2*rail,p.height-2*rail,4,surface('#b9e8e0','clear-glass'));
     }else panel(0,0,0,p.width,p.height,t,'#ffffff',p.id,drawer,p.id,unit.finishes?.front??unit.finishes?.body,frontImage);
     if(face.style==='handle'||face.style==='glass')panel(p.width*.35,(face.style==='glass'||fitting!=='plain'?p.height-12:p.height*.5)-5,-12,p.width*.3,10,12,'#353535','handle-'+p.id,drawer,p.id,unit.finishes?.handle);
     const envelope=drawerBoxGeometry(unit,size,p),{boxW,boxH,boxD,left,sideT,base,realLock,lock}=envelope,z=t;
     const accessory=pulloutKind(unit,p.id);
     if(accessory){
      // These inserts replace the ordinary drawer box entirely. The existing
      // material-matched drawer front and telescopic runner groups remain.
      const insert=new THREE.Group();insert.name=pulloutNames[accessory];drawer.add(insert);
      const finishes={timber:surface('#9f7651',unit.finishes?.body),steel:surface('#b9c3cf','stainless-steel'),bronze:material('#946540'),plastic:material('#e5e5e2')};
      pulloutParts(accessory,envelope,t).forEach((part,i)=>{
       const mat=hardwareVisible?hardwareMaterial:xray?xrayMaterial:finishes[part.finish];
       const mesh=new THREE.Mesh(part.kind==='box'?box:fixingCylinder,mat);
       mesh.name=part.name;
       if(part.kind==='box'){
        mesh.position.set(part.x+part.width/2,part.y+part.height/2,part.z+part.depth/2);
        mesh.scale.set(part.width,part.height,part.depth);
       }else{
        mesh.position.set(part.x,part.y,part.z);
        mesh.scale.set(part.radius,part.length,part.radius);
        if(part.axis==='z')mesh.rotation.x=Math.PI/2;
        else if(part.axis==='x')mesh.rotation.z=-Math.PI/2;
       }
       mesh.userData={measureUnit:index,measurePart:p.id+'-pullout-'+i,motionPart:p.id,measureSurfaceOnly:true};
       if(hardwareVisible)mesh.renderOrder=101;
       insert.add(mesh);
      });
     }else if(boxW>0&&boxH>sideT&&boxD>sideT){
      panel(left,base,z,boxW,sideT,boxD,'#dcdcdc',p.id+'-bottom',drawer,p.id,unit.finishes?.body,bodyImage);
      panel(left,base+sideT,z,sideT,boxH-sideT,boxD,'#ffffff',p.id+'-left',drawer,p.id,unit.finishes?.body,bodyImage);
      panel(left+boxW-sideT,base+sideT,z,sideT,boxH-sideT,boxD,'#ffffff',p.id+'-right',drawer,p.id,unit.finishes?.body,bodyImage);
      panel(left+sideT,base+sideT,z+boxD-sideT,boxW-2*sideT,boxH-sideT,sideT,'#ffffff',p.id+'-back',drawer,p.id,unit.finishes?.body,bodyImage);
     
      const inner=boxW-2*sideT,run=boxD-sideT;
      if(fitting==='tray'&&inner>40){
       const height=Math.min(35,boxH-sideT),cells=Math.max(2,Math.round(inner/110));
       for(let i=1;i<cells;i++)hardwareBox(drawer,left+sideT+inner*i/cells-2,base+sideT,z,4,height,run,material('#bdaf98'));
       for(let i=0;i<cells;i++)hardwareBox(drawer,left+sideT+inner*i/cells+(i?2:0),base+sideT,z+run/2-2,inner/cells-(i?2:0)-(i===cells-1?0:2),height,4,material('#bdaf98'));
      }
     }
     const mechanism=drawerRunnerMechanism(unit,size,p);
     if(!hideHardware&&mechanism){
      const steel=hardwareVisible?hardwareMaterial:surface('#838f9d','stainless-steel');
      const slide=hardwareVisible?hardwareMaterial:material('#b9c3cf');
      const bearing=hardwareVisible?hardwareMaterial:material('#56616d');
      const mounted=(parent:THREE.Group,x:number,y:number,z:number,width:number,height:number,depth:number,mat:THREE.Material)=>hardwareBox(parent,x,y,z,width,height,depth,mat);
      for(const rail of mechanism.sides){
       const side=rail.hand===1?'left':'right';
       const fixed=new THREE.Group(),carriage=new THREE.Group(),moving=new THREE.Group();
       fixed.name=p.id+' '+side+' fixed runner';carriage.name=p.id+' '+side+' intermediate carriage';moving.name=p.id+' '+side+' moving runner';
       // Cabinet rail never follows the drawer. The middle rail moves half
       // the travel; the inner rail is a child of the translating drawer.
       fixed.position.set(rail.track,rail.fixed.y,rail.fixed.z);group.add(fixed);
       carriage.position.set(rail.track,rail.carriage.y,rail.carriage.z);group.add(carriage);
       moving.position.set(rail.track-p.x,rail.moving.y-p.y,z);drawer.add(moving);
       const profile=(parent:THREE.Group,section:typeof rail.fixed,mat:THREE.Material,inner=false)=>{
        const w=section.width,h=section.height,l=section.length,lip=Math.min(2,w/4,h/3);
        // U-section, with overlapping lips and a visible dark guide channel.
        mounted(parent,-w/2,0,0,w,lip,l,mat);
        mounted(parent,-w/2,lip,0,lip,h-lip,l,mat);
        mounted(parent,w/2-lip,lip,0,lip,h-lip,l,mat);
        if(inner)mounted(parent,-w/2+lip,h-lip,0,w-2*lip,lip,l,mat);
        else if(l>12)mounted(parent,-w/2+lip,lip,3,w-2*lip,Math.min(2,h-lip),l-6,bearing);
       };
       profile(carriage,rail.carriage,slide);profile(moving,rail.moving,slide,true);
       // Preserve the supplied native CAD pair, including both handed
       // mounting housings, at its original 250.495 mm envelope. The
       // supplemental telescopic members move independently of the mount.
       // Only the uncovered rear guide is modeled for longer drawers.
       const stationary=new THREE.Group();fixed.add(stationary);
       const mountX=rail.face-rail.track,flange=Math.min(2,rail.fixed.height/3);
       const plateX=rail.hand===1?mountX:mountX-flange;
       const start=Math.min(mountX,-rail.fixed.width/2),end=Math.max(mountX,rail.fixed.width/2);
       const fixedProfile=(from:number,length:number)=>{
        if(length<=0)return;
        const segment=new THREE.Group();segment.position.z=from;stationary.add(segment);
        profile(segment,{...rail.fixed,length},steel);
        mounted(segment,plateX,0,0,flange,rail.fixed.height+rail.carriage.height,length,steel);
        mounted(segment,start,0,0,end-start,flange,length,steel);
       };
       fixedProfile(0,rail.fixed.length);
       if(rail.native){
        const native=rail.native,model=rail.hand===1?blumRunnerPositive:blumRunnerNegative;
        withBlum(model.url,(root,synchronous)=>{
         if(disposed||(!synchronous&&(!group.parent||!fixed.parent||!stationary.parent)))return;
         const actual=cadAssembly(root,[0,model.boundsMax[1],model.boundsMax[2]],false,undefined,hardwareVisible);
         if(!actual)return;
         actual.name=model.label;actual.position.set(native.x-rail.track,native.y-rail.fixed.y,native.z-rail.fixed.z);
         stationary.clear();stationary.add(actual);
         fixedProfile(native.length,native.continuation);scheduleFinishRender();
        });
       }
       // The upper guide sits directly against the drawer bottom. At full
       // extension the intermediate rail still overlaps both other members.
       if(lock===blumDrawerLock.id){
        const clip=rail.clip,clipX=clip.x-p.x;
        const mount=new THREE.Group();mount.name='Blum '+side+' drawer locking device';mount.position.set(clipX,base,z);drawer.add(mount);
        const lockMaterial=hardwareVisible?hardwareMaterial:material('#f58426');
        mounted(mount,rail.hand===1?0:-clip.width,-clip.height,0,clip.width,clip.height,clip.depth,lockMaterial);
        if(realLock)withBlum(blumDrawerLock.url,(root,synchronous)=>{
         if(disposed||(!synchronous&&(!group.parent||!drawer.parent||!mount.parent)))return;
         // Original-scale clip mounted flush beneath the drawer; the opposite
         // hand is a mirrored reference, not a different confirmed SKU.
         const actual=cadAssembly(root,[blumDrawerLock.boundsMax[0],blumDrawerLock.boundsMax[1],blumDrawerLock.boundsMax[2]],rail.hand===1,undefined,hardwareVisible);if(!actual)return;
         actual.name=mount.name;mount.clear();mount.add(actual);scheduleFinishRender();
        });
       }
      }
     }
     group.add(drawer);
    }
   }
   if(selected&&!size.raked){
   const outlineBox=new THREE.LineSegments(edges,activeLines);
   const overallHeight=Math.max(h,size.leftHeight,size.rightHeight);
   outlineBox.scale.set(w+4,overallHeight+4,d+4);
   outlineBox.position.set(w/2,overallHeight/2,d/2);
   group.add(outlineBox);
  }
  if(size.legHeight)for(const child of group.children)child.position.y+=size.legHeight;
  addFixingHardware();
  for(const p of unit.customHardware??[]){
   const front=fronts.find(f=>f.id===p.driverPart),progress=front?(front.kind==='door'?doorMotion(unit,front).angle/Math.max(1,doorMotion(unit,front).maxAngle):drawerMotion(unit,front).extension/100):p.progress;
   const hardware=placedFreeAsset(p,progress);hardware.name=p.asset.name;hardware.traverse(o=>{if(o instanceof THREE.Mesh)o.userData={...o.userData,measureUnit:index,measurePart:'custom:'+p.id,measureSurfaceOnly:true};});group.add(hardware);
  }
  return group;
 }
 let lastSceneProps:Props|undefined;
 const finishKeys=['body','front','handle'] as const;
 const otherUnitFields=(a:ReferenceDesign,b:ReferenceDesign)=>{
  const ignore=new Set(['finishes','adjacentUnits']);
  return Array.from(new Set([...Object.keys(a),...Object.keys(b)])).every(key=>ignore.has(key)||a[key as keyof ReferenceDesign]===b[key as keyof ReferenceDesign]);
 };
 function refreshFinishes(previous:Props,current:Props){
  if(previous.selectedIndices!==current.selectedIndices||previous.plan===current.plan||previous.draft!==current.draft||current.draft||previous.activeUnit!==current.activeUnit||previous.showDoors!==current.showDoors||previous.transparentWalls!==current.transparentWalls||previous.showUnitAxes!==current.showUnitAxes||previous.room!==current.room||previous.roomSelection!==current.roomSelection||previous.showFixings||current.showFixings||previous.fixingFocus!==current.fixingFocus||previous.fixingsAllUnits!==current.fixingsAllUnits||previous.hiddenIndices!==current.hiddenIndices||previous.assemblyView||current.assemblyView||JSON.stringify(previous.measurements)!==JSON.stringify(current.measurements))return false;
  const old=previous.plan.items,now=current.plan.items;
  if(old.length!==now.length||JSON.stringify(previous.plan.fillers)!==JSON.stringify(current.plan.fillers))return false;
  const changed=new Set<number>();
  for(let i=0;i<now.length;i++){
   const a=old[i],b=now[i];
   if(a.angle!==b.angle||a.origin[0]!==b.origin[0]||a.origin[1]!==b.origin[1]||!otherUnitFields(a.unit,b.unit))return false;
   if(!finishKeys.some(key=>a.unit.finishes?.[key]!==b.unit.finishes?.[key]))continue;
   // Custom images, profiled pieces and machining cores can require UV or geometry changes.
   if(b.unit.panelShape||b.unit.panelHoles?.length||Object.keys(b.unit.panelMachining??{}).length||Object.values(b.unit.finishImages??{}).some(isFinishImage))return false;
   changed.add(i);
  }
  if(!changed.size)return false;
  const swaps:{mesh:THREE.Mesh;id?:string;color:string;across:boolean}[]=[];
  let safe=true;
  build.traverse(object=>{
   if(!(object instanceof THREE.Mesh)||!changed.has(object.userData.measureUnit)||!object.userData.finishRole)return;
   const {finishRole:role,finishColor:color,grainAcross:across}=object.userData;
   if(Array.isArray(object.material)||(object.geometry!==box&&object.geometry!==crossGrainBox)){safe=false;return;}
   const finishes=now[object.userData.measureUnit].unit.finishes;
   const id=role==='front'?finishes?.front??finishes?.body:role==='handle'?finishes?.handle:finishes?.body;
   swaps.push({mesh:object,id,color,across:Boolean(across)});
  });
  if(!safe||!swaps.length)return false;
  for(const {mesh,id,color,across} of swaps){mesh.material=surface(color,id);mesh.geometry=across&&drawingFinish(id)?.pattern==='wood'?crossGrainBox:box;}
  trimVeneerCache();render();return true;
 }
 function refresh(){
  if(drag||staged||resizeDrag){updateAfterDrag=true;return;}
  updateAfterDrag=false;
  const previous=lastSceneProps,current=events.current;lastSceneProps=current;activeLines.color.set(current.reviewHighlight?'#facc15':'#29b6ff');
  if(previous&&refreshFinishes(previous,current))return;
  unitAxes.removeFromParent();
  assemblyController?.dispose();assemblyController=undefined;
  disposeImageGeometry(build);
  build.clear();
  roomFloorMesh=undefined;
  targets=[];
  const {plan,activeUnit,room,draft}=events.current;
  pruneImageSurfaces([...plan.items.map(item=>item.unit),...(draft?[draft]:[])]);
  const highlighted=new Set(events.current.selectedIndices??assemblyMembers(plan.items.map(item=>item.unit),activeUnit));
  groups=plan.items.map(item=>{
   const {size,unit,index,angle,origin}=item;
   const group=cabinet(unit,size,angle,!events.current.assemblyView&&(events.current.selectedIndices?highlighted.has(index):unit.constructionKind==='stairs'?index===activeUnit:highlighted.has(index)),index);
   group.position.set(origin[0],size.elevation,origin[1]);
   const shaped=size.solid&&(unit.panelShape||unit.profileOutline||unit.floorOutline||unit.panelHoles?.length||Object.keys(unit.panelMachining??{}).length>0)&&group.children[0] instanceof THREE.Mesh;
   if(shaped){
    const surface=group.children[0] as THREE.Mesh;
    surface.userData.index=index;
    targets.push(surface);
   }else{
    const hitbox=new THREE.Mesh(box,invisible);
    hitbox.scale.set(size.width,size.totalHeight-size.elevation,size.depth+(size.solid?0:size.thickness));
    hitbox.position.set(size.width/2,(size.totalHeight-size.elevation)/2,(size.depth-(size.solid?0:size.thickness))/2);
    hitbox.userData.index=index;
    group.add(hitbox);
    targets.push(hitbox);
   }
   build.add(group);
   return group;
  });
  if(events.current.showUnitAxes&&groups[0]){
   const {width,height,depth}=plan.items[0].size;
   unitAxes.scale.setScalar(THREE.MathUtils.clamp(Math.max(width,height,depth)*.24,100,420));
   groups[0].add(unitAxes);
  }
  const fillers=new Map<string,number>();
  for(const f of plan.fillers??[]){
   const group=new THREE.Group();
   group.rotation.y=-f.angle*Math.PI/2;
   group.position.set(f.origin[0],f.elevation,f.origin[1]);
   const owner=plan.items[f.owner]?.unit;
   const finish=f.fixingReturn?owner?.finishes?.body:owner?.finishes?.front??owner?.finishes?.body;
   const image=f.fixingReturn?owner?.finishImages?.body:owner?.finishImages?.front??(owner?.finishes?.front?undefined:owner?.finishImages?.body);
   const textured=isFinishImage(image);
   const kind=f.fixingReturn?'corner-filler-fixing-return':'corner-filler',counter=f.owner+':'+kind;
   const part=fillers.get(counter)??0;
   fillers.set(counter,part+1);
   const panelKey=kind+':'+(part+1);
   const ownerItem=plan.items[f.owner];
   const manual=owner?.panelMachining&&ownerItem?machiningPanels(owner,ownerItem.size,plan.fillers.filter(p=>p.owner===f.owner)).find(p=>p.key===panelKey&&p.operations.length):undefined;
   let geometry=textured?texturedBox(image,f.width,f.height,f.thickness):box;
   const project=(p:[number,number,number]):[number,number,number]=>{const [x,y,z]=boardPoint('back',...p,f.thickness);return [x/f.width-.5,y/f.height-.5,z/f.thickness-.5];};
   const made=manual?buildMachinedBoard(manual,true):undefined;
   if(made){if(geometry.userData.finishUV)geometry.dispose();geometry=mapGeometry(made.geometry,project);if(textured){const source=geometry;geometry=imageGeometry(source,image,(pos,n,i)=>{const x=(pos.getX(i)+.5)*f.width,y=(pos.getY(i)+.5)*f.height,z=(pos.getZ(i)+.5)*f.thickness;return Math.abs(n.getX(i))>.5?[z,y]:Math.abs(n.getY(i))>.5?[x,z]:[x,y];});source.dispose();}}
   const focused=events.current.pieceFocus;
   const faceMaterial=focused?(focused.unitIndex===f.owner&&focused.panelKey===panelKey?material('#ff9c32'):xrayMaterial):textured?imageSurface(image,finish):surface('#ffffff',finish);
   const mesh=new THREE.Mesh(geometry,made&&manual?[faceMaterial,manual.core==='same'?faceMaterial:coreSurface(manual.core)]:faceMaterial);
   mesh.userData={measureUnit:f.owner,measurePart:(f.fixingReturn?'filler-return-':'filler-')+part,finishRole:f.fixingReturn?'body':'front',finishColor:'#ffffff',grainAcross:false};
   mesh.scale.set(f.width,f.height,f.thickness);
   mesh.position.set(f.width/2,f.height/2,f.thickness/2);
   mesh.add(made?machiningEdges(geometry,lines):new THREE.LineSegments(edges,lines));
   if(made)addMachiningReferences(mesh,made.references,project);
   group.add(mesh);build.add(group);
  }
  handles=[];
  resizeTools.clear();
  const selected=plan.items[activeUnit];
  if(selected){
   const {origin,u,v,size,unit}=selected;
   const point=(x:number,y:number,z:number)=>new THREE.Vector3(origin[0]+u[0]*x+v[0]*z,size.elevation+y,origin[1]+u[1]*x+v[1]*z);
   const {width:w,depth:d,height:h,totalHeight}=size;
   if(!unit.panelShape||unit.panelShape.type==='round'){
    handles.push({axis:'width',point:point(w,totalHeight-size.elevation,0),direction:new THREE.Vector3(u[0],0,u[1]),value:w});
    if(unit.type!=='panel')handles.push({axis:'depth',point:point(w,totalHeight-size.elevation,d),direction:new THREE.Vector3(v[0],0,v[1]),value:d});
   }
   if(unit.type!=='worktop')handles.push({axis:'height',point:point(0,h+size.legHeight,0),direction:new THREE.Vector3(0,1,0),value:h});
   for(const handle of handles){
    const marker=new THREE.Mesh(toolGeometry,toolMaterial);
    marker.renderOrder=110;
    marker.position.copy(handle.point);
    resizeTools.add(marker);
   }
  }
  const height=Math.max(200,...plan.items.map(item=>item.size.totalHeight));
  bounds=plan.items.length?new THREE.Box3(new THREE.Vector3(plan.minX,0,plan.minZ),new THREE.Vector3(plan.maxX,height,plan.maxZ)):new THREE.Box3();
  build.updateMatrixWorld(true);
  for(const group of groups)group.traverse(object=>{if(object instanceof THREE.Mesh&&object.userData.motionPart)bounds.union(new THREE.Box3().setFromObject(object));});
  if(room?.visible){
   const roomGroup=new THREE.Group();
   const isolate=room.isolateLevel??Boolean(room.otherFloors?.length);
   for(const wall of isolate?activeWalls(room):room.walls){
    const a=wall.angle*Math.PI/180;
    const wallBlocks=roomWallBlocks(room,wall),shaped=Boolean(wall.curveSweep)||wallUsesInternalFace(wall,room);
    for(const [blockIndex,block] of Array.from(wallBlocks.entries())){
     let geometry:THREE.BufferGeometry=box;
     if(shaped){
      const shape=new THREE.Shape(wallCorners(wall,block.x-block.width/2,block.x+block.width/2,room).map(([x,z])=>new THREE.Vector2(x,z)));
      geometry=new THREE.ExtrudeGeometry(shape,{depth:block.height,bevelEnabled:false});
      geometry.rotateX(Math.PI/2);geometry.userData.machiningOwned=true;
     }
     const mesh=new THREE.Mesh(geometry,room.transparentWalls||room.power?.xray?transparentRoomMaterial:material('#f4f3ef'));
     mesh.userData={measureUnit:-1,measurePart:'room-wall:'+wall.id+':'+blockIndex};
     if(shaped)mesh.position.y=(wall.elevation??0)+block.y+block.height/2;
     else{mesh.scale.set(block.width,block.height,wall.thickness);mesh.rotation.y=-a;mesh.position.set(wall.x+Math.cos(a)*block.x,(wall.elevation??0)+block.y,wall.z+Math.sin(a)*block.x);}
     if(wallBlocks.length===1||events.current.roomSelection===wall.id){
      const outline=shaped?new THREE.EdgesGeometry(geometry,25):edges;if(shaped)outline.userData.machiningOwned=true;
      mesh.add(new THREE.LineSegments(outline,events.current.roomSelection===wall.id?activeLines:lines));
     }
     roomGroup.add(mesh);
    }
   }
   for(const f of isolate?(room.floor?[room.floor]:[]):allFloors(room)){
    const thickness=floorThickness(f);
    let geometry:THREE.BufferGeometry=box;
    const shaped=Boolean(f.outline?.length||f.holes?.length);
    if(shaped){const shape=new THREE.Shape(floorCorners(f).map(([x,z])=>new THREE.Vector2(x,z)));for(const h of f.holes??[]){const x=f.x+h.x,z=f.z+h.z;shape.holes.push(new THREE.Path([[x,z],[x,z+h.depth],[x+h.width,z+h.depth],[x+h.width,z]].map(([a,b])=>new THREE.Vector2(a,b))));}geometry=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});geometry.rotateX(Math.PI/2);geometry.userData.machiningOwned=true;}
    const mesh=new THREE.Mesh(geometry,material('#454b50'));
    mesh.userData={measureUnit:-1,measurePart:'room-floor'};
    if(f===room.floor)roomFloorMesh=mesh;
    if(shaped)mesh.position.y=f.elevation??0;
    else{mesh.scale.set(f.width,thickness,f.depth);mesh.position.set(f.x+f.width/2,(f.elevation??0)-thickness/2,f.z+f.depth/2);}
    const outline=shaped?new THREE.EdgesGeometry(geometry,25):edges;if(shaped)outline.userData.machiningOwned=true;
    mesh.add(new THREE.LineSegments(outline,events.current.roomSelection==='floor'?activeLines:lines));
    roomGroup.add(mesh);
   }
   for(const o of isolate?activeObjects(room):(room.objects??[])){
    if(![o.width,o.height,o.depth,o.elevation,o.x,o.z,o.angle].every(Number.isFinite)||Math.min(o.width,o.height,o.depth)<=0)continue;
    const pose=roomObjectPose(room,o),g=new THREE.Group();
    g.position.set(pose.x,pose.elevation,pose.z);g.rotation.y=-pose.angle*Math.PI/180;
    let measureBlock=0;
    const block=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,glass=false,xray=false)=>{
     if(Math.min(w,h,d)<=0)return;
     const m=new THREE.Mesh(box,xray?xrayMaterial:glass?surface('#b9e8e0','clear-glass'):material(color));
     m.userData={measureUnit:-1,measurePart:'room-object:'+o.id+':'+measureBlock++,...(o.roomDoor?{roomObjectId:o.id}:{})};
     m.position.set(x,y,z);m.scale.set(w,h,d);
     m.add(new THREE.LineSegments(edges,events.current.roomSelection===o.id?activeLines:lines));g.add(m);
    };
    const w=o.width,h=o.height,d=o.depth;
    const ellipsoid=(x:number,y:number,z:number,rx:number,ry:number,rz:number,color:string)=>{
     const mesh=new THREE.Mesh(roomModelSphere,material(color));mesh.position.set(x,y,z);mesh.scale.set(rx,ry,rz);
     mesh.userData={measureUnit:-1,measurePart:'room-object:'+o.id+':'+measureBlock++,measureSurfaceOnly:true};g.add(mesh);
    };
    if(o.freeBuild){
     const p=o.freeBuild,local:FreeBuildPlacement={...p,position:[0,0,0],rotation:[p.rotation[0],0,p.rotation[2]]};
     const model=placedFreeAsset(local),bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);model.traverse(m=>{if(m instanceof THREE.Mesh)m.userData={...m.userData,measureUnit:-1,measurePart:'custom:'+o.id,measureSurfaceOnly:true};});g.add(model);
    }else if(o.kind==='polyhaven'&&o.asset){
     // Bounding proxy stays until the genuine model has loaded. It is not a cut part.
     const proxy=new THREE.LineSegments(edges,events.current.roomSelection===o.id?activeLines:lines);proxy.scale.set(w,h,d);proxy.position.y=h/2;g.add(proxy);
     void loadRoomModel(o.asset).then(root=>{
      if(!root||disposed||roomGroup.parent!==build)return;
      const copy=root.clone(true),bounds=new THREE.Box3().setFromObject(copy),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const normalized=new THREE.Group();copy.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));normalized.add(copy);
      normalized.scale.set(w/size.x,h/size.y,d/size.z);
      let index=0;normalized.traverse(node=>{if(node instanceof THREE.Mesh)node.userData={measureUnit:-1,measurePart:'room-object:'+o.id+':model-'+index++,measureSurfaceOnly:true};});
      g.remove(proxy);g.add(normalized);measure.refresh(build,events.current.measurements);scheduleFinishRender();
     });
    }else if(o.kind==='person'){
     // 1750 mm adult scale silhouette; proportions follow edited dimensions.
     const cloth='#526273',skin='#c5aa91',shoe='#32373c';
     ellipsoid(0,h*.93,0,w*.20,h*.069,d*.34,skin);ellipsoid(0,h*.83,0,w*.09,h*.038,d*.18,skin);
     ellipsoid(0,h*.68,0,w*.37,h*.15,d*.36,cloth);ellipsoid(0,h*.49,0,w*.31,h*.09,d*.34,cloth);
     for(const side of [-1,1]){
      ellipsoid(side*w*.39,h*.64,0,w*.10,h*.13,d*.18,cloth);
      ellipsoid(side*w*.43,h*.45,0,w*.075,h*.11,d*.16,skin);
      ellipsoid(side*w*.18,h*.31,0,w*.14,h*.19,d*.23,'#394653');
      ellipsoid(side*w*.18,h*.10,0,w*.12,h*.10,d*.18,'#394653');
      ellipsoid(side*w*.18,h*.035,-d*.13,w*.13,h*.035,d*.35,shoe);
     }
    }else if(o.kind==='chair'||o.kind==='table'){
     const seat=o.kind==='chair',top=seat?h*.53:h,t=Math.min(w,d)*.07,legHeight=top-t;
     block(0,top-t/2,0,w,t,d,'#9b7955');
     for(const x of [-w*.40,w*.40])for(const z of [-d*.40,d*.40])block(x,legHeight/2,z,t,legHeight,t,'#77624e');
     if(seat){for(const x of [-w*.42,w*.42])block(x,(h+top)/2,d*.43,t,h-top,t,'#77624e');block(0,h-(h-top)*.28,d*.43,w,(h-top)*.55,t,'#b49a7f');}
    }else if(o.kind==='sofa'){
     block(0,h*.22,0,w,h*.36,d*.86,'#aaa59a');block(0,h*.49,-d*.01,w*.78,h*.20,d*.65,'#c6c1b6');block(0,h*.73,d*.36,w,h*.52,d*.25,'#aaa59a');
     for(const side of [-1,1])block(side*w*.44,h*.43,0,w*.12,h*.48,d*.86,'#aaa59a');
     for(const x of [-w*.43,w*.43])for(const z of [-d*.32,d*.32])block(x,h*.035,z,w*.035,h*.07,d*.05,'#48413c');
    }else if(o.kind==='plant'){
     block(0,h*.14,0,w*.58,h*.28,d*.58,'#b39a79');block(0,h*.47,0,w*.07,h*.62,d*.07,'#64724d');
     for(let i=0;i<9;i++){const a=i*2.39996;ellipsoid(Math.cos(a)*w*.22,h*(.50+i*.049),Math.sin(a)*d*.22,w*.25,h*.09,d*.20,i%2?'#6c8c59':'#486b46');}
    }else if(o.kind==='tv'){
     block(0,h/2,0,w,h,d,'#21262a');block(0,h/2,-d*.48,w*.96,h*.94,d*.035,'#3b4349');
    }else if(o.kind==='rug'){
     block(0,h/2,0,w,h,d,'#a8a095');
    }else if(o.kind==='door'&&o.roomDoor&&!roomDoorIssue(o.roomDoor)){
     const spec=openingInsideSign(room,o)===-1?{...o.roomDoor,swing:o.roomDoor.swing==='in'?'out' as const:'in' as const}:o.roomDoor,door=roomDoorGeometry(spec),xray=Boolean(spec.xray||events.current.showFixings);
     const pivot=new THREE.Group();pivot.position.set(door.pivotX,door.bottom,door.pivotZ);pivot.rotation.y=door.rotation;g.add(pivot);
     const leaf=new THREE.Group();leaf.position.set(door.leafX-door.pivotX,0,door.leafZ-door.pivotZ);pivot.add(leaf);
     for(const part of roomDoorMachining(spec)){
      const key='room-door-machining:'+JSON.stringify([part.centre,part.size,part.cuts]);
      let cached=shapes.get(key);
      if(!cached){const geometry=roomDoorPartGeometry(part);cached={geometry,outline:part.cuts.length?new THREE.EdgesGeometry():new THREE.EdgesGeometry(geometry,25),vertices:[]};shapes.set(key,cached);}
      const cutColour='#'+new THREE.Color(part.finish).lerp(new THREE.Color('#725638'),.45).getHexString();
      const mesh=new THREE.Mesh(cached.geometry,xray?xrayMaterial:part.cuts.length?[material(part.finish),material(cutColour)]:material(part.finish));
      mesh.userData={measureUnit:-1,measurePart:'room-object:'+o.id+':'+part.id,measureSurfaceOnly:true,roomObjectId:o.id};
      if(!part.cuts.length)mesh.add(new THREE.LineSegments(cached.outline,events.current.roomSelection===o.id?activeLines:lines));
      (part.parent==='leaf'?leaf:g).add(mesh);
     }
     for(const part of hardwarePrimitives(spec,door)){
      if(part.internal&&!xray)continue;
      const cyl=part.shape==='cylinder',m=new THREE.Mesh(cyl?fixingCylinder:box,material(part.color));
      m.position.set(part.x,part.y,part.z);
      if(cyl){
       if(part.axis==='x'){m.scale.set(part.h/2,part.w,part.d/2);m.rotation.z=-Math.PI/2;}
       else if(part.axis==='z'){m.scale.set(part.w/2,part.d,part.h/2);m.rotation.x=Math.PI/2;}
       else m.scale.set(part.w/2,part.h,part.d/2);
      }else m.scale.set(part.w,part.h,part.d);
      m.userData={roomObjectId:o.id,measureUnit:-1,measurePart:'room-object:'+o.id+':hardware-'+measureBlock++,measureSurfaceOnly:true};
      (part.parent==='leaf'?leaf:g).add(m);
     }
    }else if(o.kind==='door'||o.kind==='window'){
     const t=Math.min(45,o.width/8,o.height/8),w=o.width,h=o.height,d=o.depth;
     block(-w/2+t/2,h/2,0,t,h,d,'#e48136');block(w/2-t/2,h/2,0,t,h,d,'#e48136');
     block(0,h-t/2,0,w-2*t,t,d,'#e48136');
     if(o.kind==='window'){
      block(0,t/2,0,w-2*t,t,d,'#e48136');
      block(0,h/2,0,w-2*t,h-2*t,Math.min(12,d),'#b9e8e0',true);
      block(0,h/2,0,t,h-2*t,d,'#e48136');
      if(o.windowSill){const sill=o.windowSill;block(0,-sill.thickness/2,windowBoardOffset(room,o),w+2*sill.overhang,sill.thickness,sill.depth,'#e48136');}
     }else{
      block(0,(h-t)/2,0,w-2*t,h-t,Math.min(d,40),'#e48136');
      block(w/2-t*2,h*.46,-d/2-8,Math.min(80,w/4),12,16,'#91989e');
     }
    }else if(o.kind==='light'||o.kind==='lampshade'){
     const m=new THREE.Mesh(o.kind==='light'?fixingCylinder:fixingCone,material(o.kind==='light'?'#f6e5bb':'#e2d7be'));
     m.userData={measureUnit:-1,measurePart:'room-object:'+o.id+':0',measureSurfaceOnly:true};
     m.scale.set(o.width/2,o.height,o.depth/2);m.position.y=o.height/2;g.add(m);
    }else block(0,o.height/2,0,o.width,o.height,o.depth,o.kind==='pillar'?'#a1a8ad':'#ae9778');
    roomGroup.add(g);
   }
   if(room.power?.xray){
    const p=room.power,sim=powerPreview(p),floorY=room.floor?.elevation??0,nextLevel=allFloors(room).map(f=>f.elevation??0).filter(y=>y>floorY+.1).sort((a,b)=>a-b)[0]??Infinity;
    for(const l of p.links){const a=p.nodes.find(n=>n.id===l.from),b=p.nodes.find(n=>n.id===l.to);if(!a||!b)continue;if(isolate&&![a,b,...l.via].some(n=>n.y>=floorY&&n.y<nextLevel))continue;
     const geometry=new THREE.BufferGeometry().setFromPoints([a,...l.via,b].map(n=>new THREE.Vector3(n.x,n.y,n.z)));geometry.userData.machiningOwned=true;
     const color=sim.invalid.has(l.id)?'#e34f4f':sim.active.has(b.id)?'#ffc247':'#55b6da';
     const route=new THREE.Line(geometry,new THREE.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.9}));route.renderOrder=90;route.material.userData.machiningOwned=true;roomGroup.add(route);
    }
    for(const n of p.nodes){if(isolate&&(n.y<floorY||n.y>=nextLevel))continue;
     const on=sim.active.has(n.id),size=n.kind==='board'?140:n.kind==='switch'?65:85,m=new THREE.Mesh(box,material(on?'#ffbf35':n.kind==='board'?'#6a9abc':'#a7c7d7'));
     m.scale.set(size,n.kind==='board'?size*1.3:size,size*.55);m.position.set(n.x,n.y,n.z);roomGroup.add(m);
     if(n.kind==='lamp'&&on){const glow=new THREE.PointLight('#ffe3a3',14000,1000,1.7);glow.position.copy(m.position);roomGroup.add(glow);}
    }
   }
   build.add(roomGroup);
   if(roomGroup.children.length){roomGroup.updateMatrixWorld(true);bounds.union(new THREE.Box3().setFromObject(roomGroup));}
  }
  if(events.current.assemblyView==='exploded'){
   const parts:AssemblyComponent[]=[];
   const add=(root:THREE.Object3D,direction:THREE.Vector3,distance:number)=>parts.push({root,direction,distance,transparentInXray:false});
   for(let index=0;index<groups.length;index++){
    const group=groups[index];
    const item=plan.items[index];if(item.size.solid)continue;
    const distance=Math.max(100,Math.min(320,Math.max(item.size.width,item.size.height,item.size.depth)*.22));
    const movingIds=new Set(movingParts(item.unit,item.size).map(p=>p.id));
    const direct=[...group.children];
    // A built-up door, drawer or rebated top remains one assembly component.
    const regroup=(roots:THREE.Object3D[])=>{const g=new THREE.Group();group.add(g);for(const root of roots)g.add(root);return g;};
    const top=direct.filter(o=>typeof o.userData.measurePart==='string'&&o.userData.measurePart.startsWith('top-'));
    if(top.length)add(regroup(top),new THREE.Vector3(0,1,0),distance);
    for(const child of direct){
     if(top.includes(child))continue;
     if(child instanceof THREE.Group&&movingIds.has(child.name)){add(child,new THREE.Vector3(0,0,-1),distance*1.35);continue;}
     if(!(child instanceof THREE.Mesh)||typeof child.userData.measurePart!=='string')continue;
     const part=child.userData.measurePart as string;
     const direction=part==='left'?[-1,0,0]:part==='right'?[1,0,0]:part==='top'?[0,1,0]:part==='base'||part.startsWith('leg-')||part.startsWith('foot-')?[0,-1,0]:part==='back'?[0,0,1]:[0,0,-1];
     add(child,new THREE.Vector3(direction[0],direction[1],direction[2]),part.startsWith('shelf-')?distance*.7:distance);
    }
   }
   for(const child of [...build.children]){
    if(!(child instanceof THREE.Group)||groups.includes(child))continue;
    if(child.children.some(o=>typeof o.userData.measurePart==='string'&&o.userData.measurePart.startsWith('filler-'))){
     const direction=new THREE.Vector3(0,0,-1).applyQuaternion(child.quaternion);
     add(child,direction,120);
    }
   }
   assemblyController=createAssemblyView(parts,build);assemblyController.setView('exploded');
   build.updateMatrixWorld(true);bounds.union(new THREE.Box3().setFromObject(build));
  }
  const hidden=new Set(events.current.hiddenIndices??[]);
  if(room?.floor&&(room.isolateLevel??Boolean(room.otherFloors?.length))){const y=room.floor.elevation??0,upper=allFloors(room).map(f=>f.elevation??0).filter(v=>v>y+.1).sort((a,b)=>a-b)[0]??Infinity;for(const item of plan.items)if(item.size.elevation<y-.1||item.size.elevation>=upper)hidden.add(item.index);}
  if(hidden.size){
   groups.forEach((group,index)=>{group.visible=!hidden.has(index);});
   for(const child of build.children){
    const filler=child.children.find(o=>typeof o.userData.measurePart==='string'&&o.userData.measurePart.startsWith('filler-'));
    if(filler)child.visible=!hidden.has(Number(filler.userData.measureUnit));
   }
   targets=targets.filter(mesh=>!hidden.has(Number(mesh.userData.index)));
   if(hidden.has(activeUnit))resizeTools.clear();
   bounds=new THREE.Box3();
   for(const child of build.children)if(child.visible)bounds.union(new THREE.Box3().setFromObject(child));
  }
  if(bounds.isEmpty())bounds.set(new THREE.Vector3(0,0,0),new THREE.Vector3(1000,200,1000));
  const sceneSize=bounds.getSize(new THREE.Vector3()),sceneCentre=bounds.getCenter(new THREE.Vector3());
  const span=Math.max(sceneSize.x,sceneSize.z);
  const gridStep=Math.max(100,Math.ceil(span/8000)*100);
  const gridSize=Math.max(4000,Math.ceil(span*2/gridStep)*gridStep);
  if(grid){scene.remove(grid);grid.dispose();}
  grid=new THREE.GridHelper(gridSize,gridSize/gridStep,'#4c5157','#34383d');
  grid.position.set(sceneCentre.x,-1,sceneCentre.z);
  scene.add(grid);
  measure.refresh(build,events.current.measurements);
  trimVeneerCache();
  render();
 }
 function aim(clientX:number,clientY:number){
  const rect=canvas.getBoundingClientRect();
  const rotated=host.closest('.dj-quick-workspace.is-expanded')&&window.matchMedia('(orientation: portrait)').matches;
  const x=rotated?(clientY-rect.top)/rect.height:(clientX-rect.left)/rect.width;
  const y=rotated?(rect.right-clientX)/rect.width:(clientY-rect.top)/rect.height;
  cursor.set(x*2-1,1-y*2);
  ray.setFromCamera(cursor,camera);
  return Math.abs(cursor.x)<=1&&Math.abs(cursor.y)<=1;
 }
 function clearDrawerGhost(){disposeImageGeometry(drawerGhost);drawerGhost.clear();}
 function cancelDrawerStack(){if(!drawerGhostKey)return;drawerGhostKey='';clearDrawerGhost();render();}
 function insertDrawerStack(clientX:number,clientY:number,commit:boolean){
  const pending=events.current.drawerStage;
  if(!pending)return cancelDrawerStack();
  const stage=prepareDrawerStage(pending);
  const hit=aim(clientX,clientY)?ray.intersectObjects(targets.filter(t=>!events.current.hiddenIndices?.includes(Number(t.userData.index))),false)[0]:undefined;
  const index=Number(hit?.object.userData.index),group=groups[index],item=events.current.plan.items[index];
  if(!hit||!group||!item){cancelDrawerStack();if(commit)events.current.onDrawerStageError?.('Drop the stack inside a visible cabinet opening.');return;}
  if(Number(item.unit.drawers)>0&&stage.sourceIndex!==index&&!stage.design.independent){cancelDrawerStack();if(commit)events.current.onDrawerStageError?.('This is a connected or moving bank from another unit. Separate the new fitting first, or place the bank in its original unit.');return;}
  const local=group.worldToLocal(hit.point.clone()),offset=local.y-item.size.legHeight-(drawerStackUsesOpening(stage.design)?item.size.thickness:0)-drawerStackHeight(stage.design)/2;
  const result=drawerStackPlacement(item.unit,stage.design,offset),placement=result.placement;
  if(!placement){cancelDrawerStack();if(commit)events.current.onDrawerStageError?.(result.error??'Stack does not fit here.');return;}
  if(commit){cancelDrawerStack();events.current.onPlaceDrawerStack?.(index,placement.offset);return;}
  const key=index+':'+placement.offset+':'+JSON.stringify(stage.design.faces??[]);if(key===drawerGhostKey)return;drawerGhostKey=key;
  clearDrawerGhost();drawerGhost.position.copy(group.getWorldPosition(new THREE.Vector3()));drawerGhost.quaternion.copy(group.getWorldQuaternion(new THREE.Quaternion()));
  const shapes=drawerFronts(placement.unit,unitDimensions(placement.unit)??item.size).filter(p=>!placement.frontIds||placement.frontIds.includes(p.id));
  for(const p of shapes){
   const face=drawerFace(placement.unit,Number(p.id.split('-')[1])),profile=drawerFaceOutline(face,p.width,p.height);
   const notched=face.style==='notch'&&profile.length>4,t=item.size.thickness;
   const geometry=notched?new THREE.ExtrudeGeometry(new THREE.Shape(profile.map(([x,y])=>new THREE.Vector2(x,y))),{depth:t,bevelEnabled:false}):box;
   if(notched)geometry.userData.machiningOwned=true;
   const mesh=new THREE.Mesh(geometry,drawerGhostMaterial),outline=notched?machiningEdges(geometry,drawerGhostEdges):new THREE.LineSegments(edges,drawerGhostEdges);
   if(notched)mesh.position.set(p.x,item.size.height-p.y-p.height+item.size.legHeight,placement.frontZ);
   else{mesh.position.set(p.x+p.width/2,item.size.height-p.y-p.height/2+item.size.legHeight,placement.frontZ+t/2);mesh.scale.set(p.width,p.height,t);}
   mesh.renderOrder=990;outline.position.copy(mesh.position);outline.scale.copy(mesh.scale);outline.renderOrder=991;drawerGhost.add(mesh,outline);
  }
  render();
 }
 function floorPoint(){
  return ray.ray.intersectPlane(plane,new THREE.Vector3());
 }
 function handleDistance(point:THREE.Vector3){
  const screen=point.clone().project(camera);
  return Math.hypot((screen.x-cursor.x)*host.clientWidth/2,(screen.y-cursor.y)*host.clientHeight/2);
 }
 function startResize(event:globalThis.PointerEvent){
  if(!measurement.resize()||events.current.plan.items[events.current.activeUnit]?.unit.locked)return false;
  const handle=handles.map(candidate=>({candidate,distance:handleDistance(candidate.point)}))
   .filter(entry=>entry.distance<(event.pointerType==='touch'?24:16)).sort((a,b)=>a.distance-b.distance)[0]?.candidate;
  if(!handle)return false;
  const normal=camera.position.clone().sub(handle.point);
  normal.addScaledVector(handle.direction,-normal.dot(handle.direction)).normalize();
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,handle.point);
  const position=ray.ray.intersectPlane(plane,new THREE.Vector3());
  if(!position)return false;
  resizeDrag={pointer:event.pointerId,index:events.current.activeUnit,handle,plane,from:position.dot(handle.direction),value:handle.value};
  canvas.setPointerCapture(event.pointerId);
  event.preventDefault();
  event.stopImmediatePropagation();
  return true;
 }
 // Keep saved corners in component coordinates, but label them from the visible face.
 function visibleCornerOrder(index:number):PanelCorner[]{
  const item=events.current.plan.items[index],group=groups[index];
  if(!item||!group)return [cornerNames[1],cornerNames[0],cornerNames[3],cornerNames[2]];
  const {width,height,depth}=item.size;
  camera.updateMatrixWorld(true);
  group.updateWorldMatrix(true,false);
  const a=group.localToWorld(new THREE.Vector3(0,height/2,depth/2)).project(camera);
  const b=group.localToWorld(new THREE.Vector3(width,height/2,depth/2)).project(camera);
  return b.x>a.x?cornerNames.slice():[cornerNames[1],cornerNames[0],cornerNames[3],cornerNames[2]];
 }
 function radiusCorner(hit:THREE.Intersection,index:number,edgeOnly:boolean){
  const item=events.current.plan.items[index];
  if(!item.size.solid&&(edgeOnly||item.unit.custom||item.size.raked))return;
  const {width,height,depth}=item.size;
  const group=groups[index];
  const local=group.worldToLocal(hit.point.clone());
  const z=local.z>depth/2?depth:0;
  const corners=item.unit.type==='worktop'?[new THREE.Vector3(0,height,0),new THREE.Vector3(width,height,0),new THREE.Vector3(0,height,depth),new THREE.Vector3(width,height,depth)]:[new THREE.Vector3(0,item.size.legHeight,z),new THREE.Vector3(width,item.size.legHeight,z),new THREE.Vector3(0,height+item.size.legHeight,z),new THREE.Vector3(width,height+item.size.legHeight,z)];
  const projected=corners.map(point=>group.localToWorld(point).project(camera));
  const pointer=new THREE.Vector2(cursor.x*host.clientWidth/2,cursor.y*host.clientHeight/2);
  const screen=projected.map(point=>new THREE.Vector2(point.x*host.clientWidth/2,point.y*host.clientHeight/2));
  if(edgeOnly&&![[0,1],[0,2],[1,3],[2,3]].some(([i,j])=>{
   const vector=screen[j].clone().sub(screen[i]);
   const step=THREE.MathUtils.clamp(pointer.clone().sub(screen[i]).dot(vector)/Math.max(vector.lengthSq(),.001),0,1);
   return screen[i].clone().addScaledVector(vector,step).distanceTo(pointer)<14;
  }))return;
  const corner=screen.map(point=>point.distanceTo(pointer)).reduce((best,value,i,list)=>value<list[best]?i:best,0);
  return cornerNames[corner];
 }
 function roomDoorHit(){
  const meshes:THREE.Mesh[]=[];build.traverse(o=>{if(o instanceof THREE.Mesh&&typeof o.userData.roomObjectId==='string')meshes.push(o);});
  const hit=ray.intersectObjects(meshes,false)[0],cabinetHit=ray.intersectObjects(targets,false)[0];
  return hit&&(!cabinetHit||hit.distance<cabinetHit.distance)?hit.object.userData.roomObjectId as string:undefined;
 }
 let roomSelectionPointer:{id:number;x:number;y:number}|undefined;
 function start(event:globalThis.PointerEvent){
   if(event.pointerType==='touch'&&!measurement.moveMode()&&!measurement.resize())return;
  if(!event.isTrusted||event.button!==0||drag||staged||resizeDrag||!aim(event.clientX,event.clientY))return;
  if(measurement.enabled()){
   // A click places a measurement point; dragging remains available for orbit.
   // Touch is handled by touchGesture, which distinguishes taps from gestures.
   if(event.pointerType!=='touch')measurePointer={id:event.pointerId,x:event.clientX,y:event.clientY};
   return;
  }
  if(!events.current.editable)return;
  if(events.current.multiSelect||event.ctrlKey||event.metaKey){
   const hit=ray.intersectObjects(targets,false)[0];
   if(hit){event.preventDefault();event.stopImmediatePropagation();events.current.onSelect(Number(hit.object.userData.index),true);}
   return;
  }
  if(startResize(event))return;
  if(events.current.room?.visible&&!measurement.moveMode()&&!measurement.resize()){
   // Let OrbitControls handle every navigation drag, even when starting over geometry.
   roomSelectionPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
   return;
  }
  const roomDoor=roomDoorHit();if(roomDoor&&events.current.onSelectRoomDoor){events.current.onSelectRoomDoor(roomDoor);return;}
  const hit=ray.intersectObjects(targets,false)[0];
  if(hit)dragPlane.constant=-hit.point.y;
  if(!hit){roomSelectionPointer={id:event.pointerId,x:event.clientX,y:event.clientY};return;}
  const point=hit.point.clone();
  event.preventDefault();
  event.stopImmediatePropagation();
  const index=Number(hit.object.userData.index),group=groups[index];
   const memberIndices=assemblyMembers(events.current.plan.items.map(item=>item.unit),index);
   if(memberIndices.some(i=>events.current.plan.items[i].unit.locked)){events.current.onSelect(index);return;}
  const vertical=event.shiftKey&&Boolean(events.current.plan.items[index]);
  const normal=camera.getWorldDirection(new THREE.Vector3());
  const levelView=Math.abs(normal.y)<.04;normal.y=0;normal.normalize();
  const plane=(vertical||levelView)&&normal.lengthSq()>0?new THREE.Plane().setFromNormalAndCoplanarPoint(normal,hit.point):undefined;
  const startPoint=plane?ray.ray.intersectPlane(plane,new THREE.Vector3())??point:point;
  drag={pointer:event.pointerId,index,group,start:startPoint,origin:group.position.clone(),members:memberIndices.map(i=>({group:groups[i],origin:groups[i].position.clone()})),clientX:event.clientX,clientY:event.clientY,vertical,plane};
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor='grabbing';
  events.current.onSelect(index);
 }
 function move(event:globalThis.PointerEvent){
  if(event.isTrusted&&measurement.enabled()&&!drag&&!staged&&event.buttons===0){
   const snapped=aim(event.clientX,event.clientY)?measure.snap(cursor,host.clientWidth,host.clientHeight,15,measurement.mode()):undefined;
   if(measure.hover(snapped))render();
  }
  if(resizeDrag?.pointer===event.pointerId){
   aim(event.clientX,event.clientY);
   const {handle,plane,from}=resizeDrag;
   const point=ray.ray.intersectPlane(plane,new THREE.Vector3());
   if(point){
    resizeDrag.value=Math.round(THREE.MathUtils.clamp(handle.value+point.dot(handle.direction)-from,1,10000)*20)/20;
    const marker=resizeTools.children[handles.indexOf(handle)];
    marker.position.copy(handle.point).addScaledVector(handle.direction,resizeDrag.value-handle.value);
    marker.userData.value=resizeDrag.value;
    render();
   }
   return;
  }
  if(drag?.pointer!==event.pointerId)return;
  aim(event.clientX,event.clientY);
  const point=ray.ray.intersectPlane(drag.plane??dragPlane,new THREE.Vector3());
  if(!point)return;
  const round=(n:number)=>Math.round(n*20)/20;
  const delta=drag.vertical?{x:0,y:round(point.y-drag.start.y),z:0}:{x:round(point.x-drag.start.x),y:0,z:round(point.z-drag.start.z)};
  const props=events.current;
  const d=snapAssemblyTranslation(props.plan,drag.index,delta,props.placementSnap??'off',drag.vertical,props.room,props.hiddenIndices,props.seamOffset);
  for(const member of drag.members)member.group.position.copy(member.origin).add(new THREE.Vector3(d.x,d.y,d.z));
  render();
 }
 function finish(event:globalThis.PointerEvent){
  if(roomSelectionPointer?.id===event.pointerId){
   const initial=roomSelectionPointer;roomSelectionPointer=undefined;
   if(event.type==='pointerup'&&Math.hypot(event.clientX-initial.x,event.clientY-initial.y)<4&&aim(event.clientX,event.clientY)){
    const door=roomDoorHit(),hit=ray.intersectObjects(targets,false)[0];
    if(door&&events.current.onSelectRoomDoor)events.current.onSelectRoomDoor(door);
    else if(hit)events.current.onSelect(Number(hit.object.userData.index));
    else events.current.onDeselect?.();
   }
  }
  if(measurePointer?.id===event.pointerId){
   const start=measurePointer;measurePointer=undefined;
   if(event.type==='pointerup'&&measurement.enabled()&&Math.hypot(event.clientX-start.x,event.clientY-start.y)<5&&aim(event.clientX,event.clientY)){
    const point=measure.snap(cursor,host.clientWidth,host.clientHeight,15,measurement.mode());
    if(point){measure.pick(point);render();}
   }
   return;
  }
  if(resizeDrag?.pointer===event.pointerId){
   const {index,handle,value}=resizeDrag;
   resizeDrag=undefined;
   if(event.type==='pointerup'&&value!==handle.value)events.current.onResize(index,handle.axis,value);
   refresh();
   return;
  }
  if(drag?.pointer!==event.pointerId)return;
  const current=drag;
  const inside=aim(event.clientX,event.clientY);
  const point=inside&&ray.ray.intersectPlane(current.plane??dragPlane,new THREE.Vector3());
  drag=undefined;
  canvas.style.cursor='';
  for(const member of current.members)member.group.position.copy(member.origin);
  if(event.type==='pointerup'&&point&&Math.hypot(event.clientX-current.clientX,event.clientY-current.clientY)>=4){
   const x=Math.round((point.x-current.start.x)*20)/20,y=Math.round((point.z-current.start.z)*20)/20;
   if(current.vertical)events.current.onElevate(current.index,Math.max(0,current.origin.y+Math.round((point.y-current.start.y)*20)/20),true);
   else if(x||y)events.current.onMove(current.index,{x,y});
  }else if(event.type==='pointerup'&&inside&&event.pointerType==='touch'&&!measurement.moveMode()){
   const hit=ray.intersectObjects(targets,false)[0];
   const corner=hit&&radiusCorner(hit,current.index,true);
   if(corner)measurement.openRadius(current.index,corner);
  }
  if(updateAfterDrag)refresh();
  else render();
 }
 function contextHit(){
   const surfaces:THREE.Mesh[]=[];
   build.traverse(object=>{if(object instanceof THREE.Mesh&&typeof object.userData.measureUnit==='number'&&object.userData.measureUnit>=0&&object.userData.measurePart!==undefined&&!events.current.hiddenIndices?.includes(object.userData.measureUnit))surfaces.push(object);});
   return ray.intersectObjects(surfaces,false)[0]??ray.intersectObjects(targets,false)[0];
  }
  let contextStart:{x:number;y:number}|undefined;
 let contextDragged=false;
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==2)return;
  contextStart={x:event.clientX,y:event.clientY};
  contextDragged=false;
 },true);
 canvas.addEventListener('pointermove',event=>{
  if(!(event.buttons&2)||!contextStart||Math.hypot(event.clientX-contextStart.x,event.clientY-contextStart.y)<5)return;
  contextDragged=true;
  measurement.menu(null);
 },true);
 canvas.addEventListener('dblclick',event=>{
  if(!events.current.editable||events.current.drawerStage||measurement.enabled()||measurement.resize()||!aim(event.clientX,event.clientY))return;
  const roomDoor=roomDoorHit();if(roomDoor&&events.current.onToggleRoomDoor){events.current.onToggleRoomDoor(roomDoor);event.preventDefault();return;}
  const hit=contextHit(),id=hit?.object.userData.motionPart;
  if(hit&&typeof id==='string'&&id.startsWith('drawer-')){const index=Number(hit.object.userData.measureUnit);if(index>=0){event.preventDefault();events.current.onToggleMovingPart(index,id);}}
 });
 canvas.addEventListener('contextmenu',event=>{
  event.preventDefault();
  if(touchDevice||contextDragged||!events.current.editable||drag||staged||resizeDrag||!aim(event.clientX,event.clientY))return;
  const hit=contextHit();
  if(!hit){measurement.menu(null);return;}
  const index=Number(hit.object.userData.index??hit.object.userData.measureUnit);
  events.current.onSelect(index);
  measurement.menu({
   index,corner:radiusCorner(hit,index,false)??'top-right',motionPart:hit.object.userData.motionPart,
   x:(cursor.x+1)*host.clientWidth/2,y:(1-cursor.y)*host.clientHeight/2,
  });
 },true);

 function insert(clientX:number,clientY:number,commit:boolean){
  const draft=events.current.draft;
  const size=draft&&unitDimensions(draft);
  const point=aim(clientX,clientY)&&floorPoint();
  if(size&&draft&&point){
   const x=Math.round((point.x-size.width/2)*20)/20,y=Math.round((point.z-size.depth/2)*20)/20;
   if(commit)events.current.onPlace({x,y});
   else{
    if(!staged){staged=cabinet(draft,size,0,true);scene.add(staged);}
    const props=events.current,index=props.plan.items.length;
    const candidate:Plan['items'][number]={index,unit:{...draft,assemblyGroup:undefined},size,origin:[x,y],u:[1,0],v:[0,1],angle:0,corners:[[x,y],[x+size.width,y],[x+size.width,y+size.depth],[x,y+size.depth]]};
    const d=snapAssemblyTranslation({...props.plan,items:[...props.plan.items,candidate]},index,{x:0,y:0,z:0},props.placementSnap??'off',false,props.room,props.hiddenIndices,props.seamOffset);
    staged.position.set(x+d.x,size.elevation,y+d.z);
    render();
    return;
   }
  }
  cancelInsert();
 }
 function cancelInsert(){
  if(!staged)return;
  scene.remove(staged);
  disposeImageGeometry(staged);
  staged=undefined;
  if(updateAfterDrag)refresh();
  else render();
 }

 // Touch gestures are isolated from mouse orbit and object dragging.
 const fingers=new Map<number,THREE.Vector2>();
 let holdTimer:ReturnType<typeof setTimeout>|undefined;
 let touchStart:THREE.Vector2|undefined;
 let touchHit:PieceMenu|undefined;
 let touchMoved=false, multiTouch=false, held=false;
 function clearHold(){if(holdTimer!==undefined){clearTimeout(holdTimer);holdTimer=undefined;}}
 function localTouch(e:globalThis.PointerEvent){
  const rect=canvas.getBoundingClientRect();
  const rotated=host.closest('.dj-quick-workspace.is-expanded')&&window.matchMedia('(orientation: portrait)').matches;
  return new THREE.Vector2(rotated?e.clientY-rect.top:e.clientX-rect.left,rotated?rect.right-e.clientX:e.clientY-rect.top);
 }
 function touchGesture(e:globalThis.PointerEvent){
  if(e.pointerType!=='touch')return;
  e.preventDefault();e.stopImmediatePropagation();
  const p=localTouch(e);
  if(e.type==='pointerdown'){
   fingers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
   if(fingers.size>1){multiTouch=true;clearHold();if(drag){for(const member of drag.members)member.group.position.copy(member.origin);drag=undefined;canvas.style.cursor='';refresh();}if(resizeDrag){resizeDrag=undefined;refresh();}return;}
   touchStart=p.clone();touchMoved=false;multiTouch=false;held=false;touchHit=undefined;
   if(!measurement.enabled()&&measurement.resize()&&events.current.editable&&aim(e.clientX,e.clientY)&&startResize(e))return;
   if(aim(e.clientX,e.clientY)&&events.current.editable&&!measurement.enabled()){
    const hit=contextHit();
    if(hit){
     const index=Number(hit.object.userData.index??hit.object.userData.measureUnit);
     touchHit={index,corner:radiusCorner(hit,index,false)??'top-right',motionPart:hit.object.userData.motionPart,x:p.x,y:p.y,touch:true};
     if(measurement.moveMode()&&!events.current.plan.items[index]?.unit.locked){start(e);if(drag)return;}
     holdTimer=setTimeout(()=>{
      if(!touchHit||touchMoved||multiTouch||fingers.size!==1)return;
      held=true;events.current.onSelect(touchHit.index);measurement.menu(touchHit);
     },500);
    }
   }
   return;
  }
  const old=fingers.get(e.pointerId);
  if(!old)return;
  if(e.type==='pointermove'){
   if((drag?.pointer===e.pointerId||resizeDrag?.pointer===e.pointerId)&&!multiTouch){if(touchStart&&p.distanceTo(touchStart)>4){touchMoved=true;clearHold();move(e);}fingers.set(e.pointerId,p);return;}
   if(touchStart&&p.distanceTo(touchStart)>10){if(!touchMoved){touchMoved=true;clearHold();fingers.set(e.pointerId,p);return;}clearHold();}
   if(fingers.size===2){
    const other=Array.from(fingers.entries()).find(([id])=>id!==e.pointerId)?.[1];
    if(other){
     const before=old.distanceTo(other),after=p.distanceTo(other);
     if(before>8&&after>8){
      const offset=camera.position.clone().sub(controls.target);
      const distance=THREE.MathUtils.clamp(offset.length()*before/after,controls.minDistance,controls.maxDistance);
      const scale=2*offset.length()*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.max(1,host.clientHeight);
      const pan=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0).multiplyScalar(-(p.x-old.x)*scale/2)
        .addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrix,1),(p.y-old.y)*scale/2);
      controls.target.add(pan);
      camera.position.copy(controls.target).add(offset.setLength(distance));
      controls.update();render();
     }
    }
   }else if(!multiTouch&&!held&&touchMoved&&events.current.room?.visible&&roomCameraMode==='pan'){
    const scale=2*camera.position.distanceTo(controls.target)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/Math.max(1,host.clientHeight);
    const delta=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0).multiplyScalar(-(p.x-old.x)*scale)
      .addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrix,1),(p.y-old.y)*scale);
    camera.position.add(delta);controls.target.add(delta);controls.update();render();
   }else if(!multiTouch&&!held&&touchMoved){
    const offset=camera.position.clone().sub(controls.target);
    const spherical=new THREE.Spherical().setFromVector3(offset);
    spherical.theta-=(p.x-old.x)*.005;
    spherical.phi=THREE.MathUtils.clamp(spherical.phi-(p.y-old.y)*.005,controls.minPolarAngle,controls.maxPolarAngle);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
    controls.update();render();
   }
   fingers.set(e.pointerId,p);return;
  }
  clearHold();fingers.delete(e.pointerId);
  if(drag?.pointer===e.pointerId||resizeDrag?.pointer===e.pointerId){finish(e);if(!fingers.size){touchStart=undefined;touchHit=undefined;multiTouch=false;}return;}
  if(e.type==='pointerup'&&!multiTouch&&!touchMoved&&!held){
   if(measurement.enabled()&&aim(e.clientX,e.clientY)){
    const point=measure.snap(cursor,host.clientWidth,host.clientHeight,24,measurement.mode());
    if(point){measure.pick(point);render();}
   }else if(aim(e.clientX,e.clientY)){const roomDoor=roomDoorHit();if(roomDoor&&events.current.onSelectRoomDoor)events.current.onSelectRoomDoor(roomDoor);else if(touchHit)events.current.onSelect(touchHit.index);}
  }
  if(!fingers.size){touchStart=undefined;touchHit=undefined;multiTouch=false;}
 }
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(type,touchGesture,true);
 for(const [event,callback] of [['pointerdown',start],['pointermove',move],['pointerup',finish],['pointercancel',finish],['lostpointercapture',finish]] as const)canvas.addEventListener(event,callback,true);
 controls.addEventListener('change',render);
 // OrbitControls reads screen-space pointer deltas. Remap them when the
 // fullscreen surface is rotated, without changing the original raycast events.
 const orbitPointers=new Set<number>();
 function remapOrbit(event:globalThis.PointerEvent){
  const rotated=host.closest('.dj-quick-workspace.is-expanded')&&window.matchMedia('(orientation: portrait)').matches;
  if(event.pointerType==='touch'||!rotated||!event.isTrusted)return;
  if(event.type==='pointerdown'){
   if(drag||staged||resizeDrag)return;
   orbitPointers.add(event.pointerId);
  }
  if(!orbitPointers.has(event.pointerId))return;
  const rect=canvas.getBoundingClientRect();
  const mapped=new globalThis.PointerEvent(event.type,{bubbles:true,cancelable:true,pointerId:event.pointerId,pointerType:event.pointerType,isPrimary:event.isPrimary,button:event.button,buttons:event.buttons,clientX:rect.left+event.clientY-rect.top,clientY:rect.top+rect.right-event.clientX,ctrlKey:event.ctrlKey,shiftKey:event.shiftKey,altKey:event.altKey,metaKey:event.metaKey});
  event.stopImmediatePropagation();
  canvas.dispatchEvent(mapped);
  if(event.type==='pointerup'||event.type==='pointercancel')orbitPointers.delete(event.pointerId);
 }
 // Synthetic orbit events must not be interpreted as unit drags.
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel'] as const)canvas.addEventListener(type,remapOrbit,true);
 canvas.addEventListener('pointerleave',()=>{if(measure.hover())render();});
 const observer=new ResizeObserver(resize);
 observer.observe(host);
 resize();
 refresh();
 fit();
 return {refresh,fit,navigate,enterRoom,setRenderMode,saveRender,zoomRoom,setRoomCameraMode,insert,cancelInsert,insertDrawerStack,cancelDrawerStack,capture,thumbnail(){
  if(!canvas.width||!canvas.height||!build.children.length)return null;
  scene.background=new THREE.Color('#0b1118');
  fit('isometric');
  const target=document.createElement('canvas');target.width=canvas.width;target.height=canvas.height;const ctx=target.getContext('2d');
  if(!ctx)return canvas.toDataURL('image/webp',.86);
  ctx.drawImage(canvas,0,0);const scale=target.width/640,ox=42*scale,oy=target.height-40*scale;
  axisDirections.forEach(({label,color},index)=>{const end=compassLines[index],text=compassLabels[index];ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2*scale;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+(Number(end.getAttribute('x2'))-40)*scale,oy+(Number(end.getAttribute('y2'))-40)*scale);ctx.stroke();ctx.font=(12*scale)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,ox+(Number(text.getAttribute('x'))-40)*scale,oy+(Number(text.getAttribute('y'))-40)*scale);});
  return target.toDataURL('image/webp',.86);
 },visibleCornerOrder,clearMeasure(){
  measure.clear();
  render();
 },setMeasureCursor(enabled:boolean){
  canvas.style.cursor=enabled?'crosshair':'';
 },render,dispose(){
  disposed=true;
  if(finishFrame)cancelAnimationFrame(finishFrame);
  veneerDetails.forEach(entry=>{if(entry.timer!==undefined)window.clearTimeout(entry.timer);entry.preview?.dispose();entry.textures.forEach(t=>t.dispose());});veneerDetails.clear();
  observer.disconnect();canvas.removeEventListener('keydown',navigationKey);
  clearHold();
  assemblyController?.dispose();assemblyController=undefined;
  disposeImageGeometry(build);
  if(staged)disposeImageGeometry(staged);
  pruneImageSurfaces([]);
   controls.dispose();
  measure.dispose();
  sizeLabel.remove();
  toolGeometry.dispose();toolMaterial.dispose();
  shapes.forEach(shape=>{shape.geometry.dispose();shape.outline.dispose();});
  machiningLines.dispose();
  grid?.dispose();
  axes.dispose();
  axisLabels.forEach(sprite=>{sprite.material.map?.dispose();sprite.material.dispose();});
  box.dispose();
  crossGrainBox.dispose();
  drawerGhostMaterial.dispose();drawerGhostEdges.dispose();clearDrawerGhost();
  edges.dispose();
  lines.dispose();
  activeLines.dispose();
  invisible.dispose();
  materials.forEach(mat=>mat.dispose());coreMaterials.forEach(mat=>{mat.map?.dispose();mat.dispose();});
  finishMaps.forEach(map=>map.dispose());
   transparentRoomMaterial.dispose();xrayMaterial.dispose();fixingMaterial.dispose();fixingDark.dispose();fixingHighlight.dispose();fixingCylinder.dispose();fixingCone.dispose();fixingSphere.dispose();
  loadedRoomModels.forEach(disposeRoomModel);loadedRoomModels.clear();blumModels.clear();blumReady.clear();roomModels.clear();roomModelSphere.dispose();
  realisticMaterials.forEach(m=>m.dispose());keyLight.shadow.dispose();metalEnvironment?.dispose();pmrem.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  canvas.remove();
 }};
}

// Generate read-only previews from the same saved geometry and CAD renderer as the editor.
export async function renderSavedProjectThumbnail(host:HTMLDivElement,reference:ReferenceDesign,display?:{showDoors:boolean;transparentWalls:boolean;roomOnly?:boolean},signal?:AbortSignal):Promise<string|null>{
 if(signal?.aborted)return null;
 if(reference.freeBuildAsset){
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0b1118');
  const model=buildFreeAsset(reference.freeBuildAsset),bounds=new THREE.Box3().setFromObject(model);
  if(bounds.isEmpty()){disposeFreeAsset(model);return null;}
  let renderer:THREE.WebGLRenderer|undefined,grid:THREE.GridHelper|undefined,pmrem:THREE.PMREMGenerator|undefined,environment:THREE.WebGLRenderTarget|undefined;
  try{
   renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(1);renderer.setSize(640,480,false);
   const env=new RoomEnvironment();pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(env,.04);env.dispose();scene.environment=environment.texture;
   scene.add(model,new THREE.HemisphereLight('#ffffff','#445063',2.2));
   const light=new THREE.DirectionalLight('#ffffff',2.2);light.position.set(1,2,2);scene.add(light);
   const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),span=Math.max(1,size.x,size.y,size.z);
   grid=new THREE.GridHelper(span*5,30,'#35424c','#222c36');grid.position.set(center.x,bounds.min.y-.05,center.z);scene.add(grid);
   const camera=new THREE.PerspectiveCamera(42,4/3,.01,span*100+100);
   const direction=new THREE.Vector3(1,.8,1).normalize();
   camera.position.copy(center).addScaledVector(direction,fitCameraDistance(size,direction,camera.fov,camera.aspect)*1.03);
   camera.lookAt(center);renderer.render(scene,camera);
   return signal?.aborted?null:renderer.domElement.toDataURL('image/webp',.86);
  }finally{grid?.dispose();disposeFreeAsset(model);environment?.dispose();pmrem?.dispose();renderer?.dispose();renderer?.forceContextLoss();}
 }
 const raw=floorPlan(reference);if(!raw)return null;
 const roomOnly=display?.roomOnly??Boolean(reference.workspaceEmpty);
 const plan=roomOnly?{...raw,items:[],fillers:[],collisions:[],runs:[],minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0}:raw;
 const room=reference.room&&(roomOnly||reference.workspaceCategory==='floor-plan')?{...reference.room,visible:true}:reference.room;
 if(!plan.items.length&&(!room?.visible||!roomHasGeometry(room)))return null;
 const overlay=document.createElement('div'),compass=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(let i=0;i<3;i++){compass.append(document.createElementNS('http://www.w3.org/2000/svg','line'),document.createElementNS('http://www.w3.org/2000/svg','text'));}
 host.append(overlay,compass);
 const noop=()=>{},reject=()=>false;
 const props:Props={toolbarHost:null,plan,room,activeUnit:-1,draft:null,showDoors:display?.showDoors??true,transparentWalls:false,showFixings:false,fixingFocus:'all',fixingsAllUnits:false,showUnitAxes:false,editable:false,cameraAngle:'isometric',measurements:[],fallback:null,onToggleLock:noop,onOpenLegs:noop,onToggleMovingPart:noop,onOpenMovingFittings:noop,onDissect:noop,onDeleteObject:noop,onToggleUnitAxes:noop,onSelect:noop,onMove:noop,onRotate:noop,onEditDimensions:reject,onFlip:noop,onElevate:noop,onPlaceOnTop:noop,onUpsideDown:noop,onPlace:noop,onPlaceBeside:noop,onAddMeasurement:noop,onDeleteMeasurement:noop,onResize:noop,onRadius:reject};
 let runtime:Runtime|undefined;
 try{
  runtime=createWorkspace(host,overlay,compass,{current:props},{enabled:()=>false,mode:()=> 'smart',resize:()=>false,moveMode:()=>false,openRadius:noop,menu:noop,editDimension:noop,update:noop});
  // Let cabinet surfaces and lightweight room assets settle without keeping extra WebGL contexts alive.
  await new Promise<void>(resolve=>window.setTimeout(resolve,200));
  return signal?.aborted?null:runtime.thumbnail();
 }finally{runtime?.dispose();overlay.remove();compass.remove();host.replaceChildren();}
}

export default function Workspace3D(props:Props){
 const tr=useStaffTranslation();
 const host=useRef<HTMLDivElement>(null);
 const overlay=useRef<HTMLDivElement>(null);
 const compass=useRef<SVGSVGElement>(null);
 const resizing=useRef(false);
 const moving=useRef(false);
 const [moveEnabled,setMoveEnabled]=useState(false);
 const [renderMode,setRenderMode]=useState(false),[renderExposure,setRenderExposure]=useState(1);
 const [roomCameraMode,setRoomCameraMode]=useState<'orbit'|'pan'>('orbit');
 function setMoveMode(enabled:boolean){moving.current=enabled;setMoveEnabled(enabled);if(enabled){resizing.current=false;setResizeEnabled(false);if(measurementEnabled.current)toggleMeasure();}runtime.current?.render();}
 const [resizeEnabled,setResizeEnabled]=useState(false);
 const [mobileTools,setMobileTools]=useState(false);
 const [toolMenu,setToolMenu]=useState<'rotate'|'shape'|null>(null);
 useEffect(()=>{setMobileTools(window.matchMedia('(pointer: coarse)').matches);},[]);
 const [menu,setMenu]=useState<PieceMenu|null>(null);
 const menuElement=useRef<HTMLDivElement>(null);
 const [dimensions,setDimensions]=useState<{index:number;values:Partial<Record<UnitSizeField,string>>}|null>(null);
 const [dimensionError,setDimensionError]=useState('');
 const [driving,setDriving]=useState<{span:MeasuredSpan;value:string}|null>(null);
 const [drivingError,setDrivingError]=useState('');
 function openDrivingDimension(span:MeasuredSpan){setMenu(null);setDimensions(null);setRadius(null);setDriving({span,value:shelfMm(span.distance)});setDrivingError('');}
 const [radius,setRadius]=useState<{index:number;type:'bend'|'round';corner:PanelCorner;corners:PanelCorner[];labelCorners:PanelCorner[];value:string;reverse:boolean}|null>(null);
 const [radiusError,setRadiusError]=useState('');
 function openRadius(index:number,corner:PanelCorner|undefined,type?:'round'|'bend'){
  const item=events.current.plan.items[index];
  if(!item||item.unit.locked||!item.size.solid&&(item.size.raked||item.unit.custom||item.size.leftHeight!==item.size.height||item.size.rightHeight!==item.size.height))return;
  const existing=item.unit.panelShape;
  const chosen=item.unit.type==='worktop'||!item.size.solid?'round':type??existing?.type??'round';
  const {size}=item;
  const initial=chosen==='bend'?Math.ceil(Math.max(size.width*2/Math.PI,size.thickness)):Math.min(item.size.solid?50:size.thickness,size.width/2,(item.unit.type==='worktop'?size.depth:size.height)/2);
  const labelCorners=runtime.current?.visibleCornerOrder(index)??[cornerNames[1],cornerNames[0],cornerNames[3],cornerNames[2]];
  const selectedCorner=corner??labelCorners[3];
  setDimensions(null);setDriving(null);
  setRadius({
   index,type:chosen,labelCorners,corner:existing?.type==='round'?existing.corner:selectedCorner,corners:existing?.type==='round'?(existing.corners?.length?existing.corners:[existing.corner]):[selectedCorner],
   value:String(existing?.type===chosen?existing.radius:initial),reverse:existing?.type==='bend'&&Boolean(existing.reverse),
  });
  setRadiusError('');
 }
 const processedRadiusRequest=useRef<number|undefined>(undefined);
 useEffect(()=>{const req=props.radiusRequest;if(req&&processedRadiusRequest.current!==req.id){processedRadiusRequest.current=req.id;openRadius(req.index,undefined,req.type);}},[props.radiusRequest]);
 function openDimensions(index:number){
  const item=events.current.plan.items[index];
  if(!item)return;
  const {size,unit}=item;
  const fields:UnitSizeField[]=unit.type==='panel'?['width','height','thickness']:unit.type==='worktop'?['width','depth','thickness']:['width','height','depth'];
  setRadius(null);setDriving(null);
  setDimensions({index,values:Object.fromEntries(fields.map(field=>[field,shelfMm(size[field])]))});
  setDimensionError('');
 }
 useLayoutEffect(()=>{
  if(!menu||!menuElement.current||!host.current)return;
  const element=menuElement.current;
  element.style.left=Math.max(0,Math.min(menu.x,host.current.clientWidth-element.offsetWidth-4))+'px';
  element.style.top=Math.max(0,Math.min(menu.y,host.current.clientHeight-element.offsetHeight-4))+'px';
  element.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
  const close=(event:globalThis.PointerEvent)=>{
   if(!element.contains(event.target as Node))setMenu(null);
  };
  document.addEventListener('pointerdown',close,true);
  return ()=>document.removeEventListener('pointerdown',close,true);
 },[menu]);
 const runtime=useRef<Runtime|null>(null);
 const events=useRef(props);
 const drawerPointer=useRef<{id:number;x:number;y:number}|null>(null);
 const draftPointer=useRef<{id:number;x:number;y:number}|null>(null);
 const [unavailable,setUnavailable]=useState(false);
 const [measuring,setMeasuring]=useState(false);
 const [measureMode,setMeasureMode]=useState<MeasureMode>('smart');
 const measureModeRef=useRef<MeasureMode>('smart');
 const [measurement,setMeasurement]=useState<{value:CornerDistance|null;started:boolean}>({value:null,started:false});
 const measurementEnabled=useRef(false);
 function toggleMeasure(){
  const enabled=!measurementEnabled.current;
  measurementEnabled.current=enabled;
  if(enabled){resizing.current=false;setResizeEnabled(false);moving.current=false;setMoveEnabled(false);}
  setMeasuring(enabled);
  runtime.current?.setMeasureCursor(enabled);
  runtime.current?.clearMeasure();
 }
 const {plan,draft,activeUnit,onRotate,onPlaceBeside,captureRef}=props;
 const locked=Boolean(plan.items[activeUnit]?.unit.locked);
 const constraint=driving?drivingMeasurement(plan,driving.span,Number(driving.value)):null;
 const originalConstraint=driving?drivingMeasurement(plan,driving.span,driving.span.distance):null;
 events.current=props;
 const size=draft&&unitDimensions(draft);
 const example=size&&unitView(size,'isometric',props.showDoors);
 useEffect(()=>{
  if(!host.current||!overlay.current||!compass.current)return;
  let workspace:Runtime;
  try{workspace=createWorkspace(host.current,overlay.current,compass.current,events,{enabled:()=>measurementEnabled.current,mode:()=>measureModeRef.current,resize:()=>resizing.current,moveMode:()=>moving.current,openRadius,menu:setMenu,editDimension:openDrivingDimension,update:(value,started)=>setMeasurement(current=>!value&&!started&&!current.started?current:{value,started})});}
  catch{setUnavailable(true);return;}
  runtime.current=workspace;
  if(captureRef)captureRef.current=workspace.capture;
  return ()=>{
   if(captureRef?.current===workspace.capture)captureRef.current=null;
   workspace.dispose();
   runtime.current=null;
  };
 },[captureRef]);
 useEffect(()=>{runtime.current?.refresh();},[plan,activeUnit,props.selectedIndices,props.multiSelect,props.showDoors,props.transparentWalls,props.showUnitAxes,props.measurements,props.room,props.roomSelection,props.showFixings,props.fixingFocus,props.fixingsAllUnits,props.assemblyView,props.hiddenIndices,props.pieceFocus,props.reviewHighlight]);
 useEffect(()=>{runtime.current?.render();},[props.sectionCut]);
 useEffect(()=>{if(!props.drawerStage)runtime.current?.cancelDrawerStack();},[props.drawerStage]);
 useEffect(()=>{if(props.assemblyView)runtime.current?.fit();},[props.assemblyView]);
 useEffect(()=>{if(props.cameraAngle)runtime.current?.fit(props.cameraAngle);},[props.cameraAngle,props.cameraRequest]);
 const hasVisibleRoom=Boolean(props.room?.visible&&roomHasGeometry(props.room));
 useEffect(()=>{if(hasVisibleRoom)runtime.current?.fit();else{runtime.current?.setRoomCameraMode('orbit');setRoomCameraMode('orbit');}},[hasVisibleRoom]);
 useEffect(()=>{if(props.interiorRequest){setRenderMode(true);runtime.current?.enterRoom();}},[props.interiorRequest]);
 useEffect(()=>{runtime.current?.setRenderMode(renderMode,renderExposure);},[renderMode,renderExposure]);
 function chooseRoomCamera(mode:'orbit'|'pan'){
  setRoomCameraMode(mode);runtime.current?.setRoomCameraMode(mode);setMoveMode(false);
  if(resizing.current){resizing.current=false;setResizeEnabled(false);}
  if(measurementEnabled.current)toggleMeasure();
 }
 function toggleResize(){
  resizing.current=!resizing.current;
  setResizeEnabled(resizing.current);
  if(resizing.current){moving.current=false;setMoveEnabled(false);if(measuring)toggleMeasure();}
  runtime.current?.render();
 }
 function endDraft(event:PointerEvent<HTMLButtonElement>){
  const start=draftPointer.current;
  if(start?.id!==event.pointerId)return;
  draftPointer.current=null;
  if(event.type==='pointerup'&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>=4)runtime.current?.insert(event.clientX,event.clientY,true);
  else runtime.current?.cancelInsert();
 }
 function endDrawerDrag(event:PointerEvent<HTMLButtonElement>){
  const start=drawerPointer.current;if(start?.id!==event.pointerId)return;drawerPointer.current=null;
  if(event.type==='pointerup'&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>=4)runtime.current?.insertDrawerStack(event.clientX,event.clientY,true);
  else runtime.current?.cancelDrawerStack();
 }
 return <>
  {props.drawerStage&&<div className="dj-drawer-stage">
   <strong>{prepareDrawerStage(props.drawerStage).design.independent?'Independent fitting':props.drawerStage.design.heights.length+' drawer stack'} · {shelfMm(drawerStackHeight(props.drawerStage.design))} mm</strong>
   <small>Drag onto a cabinet at the desired height. The outline snaps into an available opening.</small>
   <button type="button" className="dj-drawer-stage-grip" disabled={unavailable||!props.editable} onPointerDown={event=>{if(event.button!==0)return;drawerPointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(drawerPointer.current?.id===event.pointerId)runtime.current?.insertDrawerStack(event.clientX,event.clientY,false);}} onPointerUp={endDrawerDrag} onPointerCancel={endDrawerDrag} onLostPointerCapture={endDrawerDrag}><span className="dj-drawer-grip-icon" aria-hidden="true">{props.drawerStage.design.heights.map((_,i)=><i key={i}/>)}</span>{prepareDrawerStage(props.drawerStage).design.independent?'Drag fitting to place':'Drag stack to place'}</button>
   <div className="dj-drawer-stage-actions"><button type="button" onClick={props.onPlaceDrawerStackSelected}>Place in selected unit</button>{props.drawerStage.sourceIndex!==undefined&&separateNewDrawerStage(props.drawerStage)&&<button type="button" onClick={props.onSeparateDrawerStage}>Separate new fitting</button>}<button type="button" onClick={props.onEditDrawerStage}>Edit</button><button type="button" onClick={props.onCancelDrawerStage}>Cancel</button></div>
  </div>}
  {draft&&<div className="dj-reference-stage">
   <div><strong>New unit</strong><p>Set its dimensions, then drag it into the 3D layout below.</p></div>
   <button type="button" className="dj-reference-draft-grip" disabled={!example||unavailable||!props.editable} aria-label="Drag new unit into the 3D layout"
    onPointerDown={event=>{
     if(event.button!==0)return;
     draftPointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
     event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event=>{if(draftPointer.current?.id===event.pointerId)runtime.current?.insert(event.clientX,event.clientY,false);}}
    onPointerUp={endDraft} onPointerCancel={endDraft} onLostPointerCapture={endDraft}>
    {example&&<svg width="108" height="96" viewBox={`-8 -8 ${example.width+16} ${example.height+16}`} aria-hidden="true">
     {example.faces.map(({fill,points},index)=><polygon key={index} fill={fill} stroke="#426455" vectorEffect="non-scaling-stroke" points={points.map(p=>p.join(',')).join(' ')}/>)}
    </svg>}
    Drag to place
   </button>
   <button type="button" disabled={!size||!props.editable} onClick={onPlaceBeside}>Place beside layout</button>
  </div>}
  {unavailable?<><p>Interactive 3D isn’t available on this device. Enable WebGL to use the 3D camera views.</p>{(plan.items.length>0?props.fallback:null)}</>:<div className="dj-reference-3d-frame">
   {props.room?.visible&&<div className="dj-reference-actions" style={{position:'absolute',bottom:12,left:12,zIndex:7,display:'flex',flexWrap:'wrap',maxWidth:'min(580px, calc(100% - 85px))',background:'#19242df5',padding:6,borderRadius:8,border:'1px solid #536e80'}} aria-label="Room navigation">
    <button type="button" aria-pressed={roomCameraMode==='orbit'&&!moveEnabled} onClick={()=>chooseRoomCamera('orbit')}>Orbit</button>
    <button type="button" aria-pressed={roomCameraMode==='pan'&&!moveEnabled} onClick={()=>chooseRoomCamera('pan')}>Pan</button>
    <button type="button" aria-pressed={moveEnabled} disabled={!props.editable||!plan.items.length} onClick={()=>setMoveMode(!moving.current)}>Move objects</button>
    <button type="button" aria-label="Zoom out" onClick={()=>runtime.current?.zoomRoom(1/1.35)}>−</button>
    <button type="button" aria-label="Zoom in" onClick={()=>runtime.current?.zoomRoom(1.35)}>+</button>
    <button type="button" onClick={()=>runtime.current?.fit()}>Fit</button>
    <button type="button" onClick={()=>runtime.current?.enterRoom()}>Walk inside</button>
    <button type="button" aria-pressed={renderMode} onClick={()=>{setRenderMode(v=>!v);if(!renderMode){setMoveMode(false);runtime.current?.enterRoom();}}}>{renderMode?'Return to CAD':'Render interior'}</button>
    {renderMode&&<><label>Exposure <input aria-label="Render brightness" type="range" min=".5" max="1.8" step=".1" value={renderExposure} onChange={e=>setRenderExposure(Number(e.target.value))}/></label><button type="button" onClick={()=>runtime.current?.saveRender()}>Save PNG</button></>}
    {([['↑','forward'],['←','left'],['→','right'],['↓','back'],['+Y','up'],['−Y','down']] as const).map(([label,dir])=><button type="button" aria-label={'Move camera '+dir} key={dir} onClick={()=>runtime.current?.navigate(dir)}>{label}</button>)}
   </div>}
   {props.toolbarHost&&createPortal(<div className="dj-reference-actions dj-reference-3d-tools" role="group" aria-label="Precision tools">
    <QuickDrawTool icon="fit" label="Fit" onClick={()=>runtime.current?.fit()}/>
    <QuickDrawTool icon="measure" label="Measure" aria-label="Measure any two points" disabled={!plan.items.length&&!props.room?.visible} aria-pressed={measuring} onClick={toggleMeasure}/>
    <QuickDrawTool icon="axes" label="Unit axis" aria-label={props.showUnitAxes?'Remove unit axis':'Restore unit axis'} aria-pressed={props.showUnitAxes} disabled={!props.editable||!plan.items.length} onClick={props.onToggleUnitAxes}/>
    </div>,props.toolbarHost)}
   {(props.transformHost??props.toolbarHost)&&createPortal(<div className="dj-reference-actions dj-reference-3d-tools" role="group" aria-label="Rotation and positioning">
    {mobileTools&&<QuickDrawTool icon="position" label={moveEnabled?'Moving':'Move'} aria-label="Move objects" aria-pressed={moveEnabled} disabled={!props.editable||!plan.items.length} onClick={()=>setMoveMode(!moving.current)}/>}
    {mobileTools?<button type="button" className="dj-quick-icon" disabled={!props.editable||activeUnit>=plan.items.length||locked} aria-expanded={toolMenu==='rotate'} onClick={()=>setToolMenu(v=>v==='rotate'?null:'rotate')}>Rotate ▾</button>:<label className="dj-quick-select"><span>Rotate</span><select aria-label="Rotate selected object" value="" disabled={!props.editable||activeUnit>=plan.items.length||locked} onChange={event=>{if(event.target.value)onRotate(activeUnit,Number(event.target.value));}}><option value="">Choose ▾</option><option value="-1">Left 90°</option><option value="1">Right 90°</option></select></label>}
<QuickDrawTool icon="resize" label="Resize" disabled={!props.editable||activeUnit>=plan.items.length||locked} aria-pressed={resizeEnabled} onClick={toggleResize}/>
    {mobileTools?<button type="button" className="dj-quick-icon" disabled={!props.editable||locked||!plan.items[activeUnit]||Boolean(plan.items[activeUnit]?.unit.custom)||Boolean(plan.items[activeUnit]?.size.raked)} aria-expanded={toolMenu==='shape'} onClick={()=>setToolMenu(v=>v==='shape'?null:'shape')}>Shape ▾</button>:<label className="dj-quick-select"><span>Shape</span><select aria-label="Unit or panel shape" value="" disabled={!props.editable||locked||!plan.items[activeUnit]||Boolean(plan.items[activeUnit]?.unit.custom)||Boolean(plan.items[activeUnit]?.size.raked)} onChange={event=>{if(event.target.value)openRadius(activeUnit,undefined,event.target.value as 'bend'|'round');}}><option value="">Choose ▾</option>{plan.items[activeUnit]?.unit.type==='panel'&&<option value="bend">Bend panel</option>}<option value="round">Round corners</option></select></label>}
    </div>,(props.transformHost??props.toolbarHost)!)}
   {measuring?<div className="dj-reference-measure-readout" style={{flexWrap:'wrap'}}>
    <label style={{display:'flex',gap:6,alignItems:'center',fontSize:12}}>Snap<select aria-label="Measurement snapping mode" value={measureMode} onChange={e=>{const mode=e.target.value as MeasureMode;measureModeRef.current=mode;setMeasureMode(mode);}}><option value="smart">Smart (corners / edges / faces)</option><option value="free">Free point (no snap)</option><option value="corners">Corners only</option></select></label>
    <p className="dj-reference-3d-hint" role="status">{measurement.value
     ?<><strong>{shelfMm(measurement.value.distance)} mm</strong><span> X {shelfMm(measurement.value.x)} · Y {shelfMm(measurement.value.y)} · Z {shelfMm(measurement.value.z)} mm{measurement.started?' · Pick second point to save':''}</span></>
     :measurement.started?'Pick the second point.':'Pick two points anywhere on visible geometry. Click a yellow dimension to edit its size or delete it.'}</p>
    {measurement.started&&<button type="button" onClick={()=>runtime.current?.clearMeasure()}>Clear measurement</button>}
   </div>:moveEnabled?<p className="dj-reference-3d-hint dj-quick-resize-hint">Drag any unlocked object to reposition it. Tap Move again to return to camera controls.</p>:resizeEnabled&&<p className="dj-reference-3d-hint dj-quick-resize-hint">Drag a blue corner to resize the object.</p>}
   <div className="dj-reference-3d-surface">
    <div ref={host} className="dj-reference-3d-host"/>
    <div ref={overlay} className="dj-reference-dimension-overlay"/>
    {mobileTools&&toolMenu&&<div className="dj-reference-radius-editor" role="group" aria-label={toolMenu==='rotate'?'Rotate selected object':'Shape selected object'}>
      {toolMenu==='rotate'?<><button type="button" disabled={locked||!props.editable||activeUnit>=plan.items.length} onClick={()=>{onRotate(activeUnit,-1);setToolMenu(null);}}>Rotate left 90°</button><button type="button" disabled={locked||!props.editable||activeUnit>=plan.items.length} onClick={()=>{onRotate(activeUnit,1);setToolMenu(null);}}>Rotate right 90°</button></>:<>{plan.items[activeUnit]?.unit.type==='panel'&&<button type="button" onClick={()=>{openRadius(activeUnit,undefined,'bend');setToolMenu(null);}}>Bend panel</button>}<button type="button" onClick={()=>{openRadius(activeUnit,undefined,'round');setToolMenu(null);}}>Round corners</button></>}
      <button type="button" onClick={()=>setToolMenu(null)}>Close</button>
    </div>}
    <svg ref={compass} className="dj-reference-axis-compass" viewBox="0 0 80 80" role="img" aria-label="3D view orientation">
     <circle cx="40" cy="40" r="39" fill="#16191d" fillOpacity=".88"/>
     {axisDirections.map(({label,color})=><g key={label}>
      <line x1="40" y1="40" x2="40" y2="40" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>
      <text x="40" y="40" fill={color} fontSize="12" fontWeight="700" textAnchor="middle" dominantBaseline="central">{label}</text>
     </g>)}
     <circle cx="40" cy="40" r="2" fill="#e6e9ed"/>
    </svg>
    {menu&&plan.items[menu.index]&&(()=>{
     const {unit,size}=plan.items[menu.index];
     const part=movingParts(unit,size).find(p=>p.id===menu.motionPart);
     const isOpen=part?(part.kind==='door'?doorMotion(unit,part).angle>0:drawerMotion(unit,part).extension>0):false;
     const single=unit.type==='panel';
     const item=(id:string,name:string,action:()=>void,disabled=false)=><button key={id} type="button" role="menuitem" disabled={disabled}
      onClick={()=>{setMenu(null);action();}}>{tr(name)}</button>;
     const blocked=Boolean(unit.locked),solid=single||unit.type==='worktop';
     const actions:Record<string,{label:string;run:()=>void;disabled?:boolean;visible?:boolean}>={
      'part-motion':{label:(isOpen?'Close ':'Open ')+(part?.label??''),run:()=>{if(part)props.onToggleMovingPart(menu.index,part.id);},visible:Boolean(part)},
      'part-edit':{label:part?.kind==='door'?'Edit door':'Edit drawer',run:()=>{if(part)props.onOpenMovingFittings(menu.index,part.kind);},visible:Boolean(part)},
      lock:{label:unit.locked?'Unlock position':'Lock position',run:()=>props.onToggleLock(menu.index)},
      duplicate:{label:single?'Duplicate panel':unit.type==='worktop'?'Duplicate worktop':'Duplicate unit',run:()=>props.onDuplicateObject?.(menu.index),visible:Boolean(props.onDuplicateObject)},
      delete:{label:'Delete object',run:()=>props.onDeleteObject(menu.index)},
      move:{label:'Move object',run:()=>setMoveMode(true),disabled:blocked},
      dissect:{label:'Dissect',run:()=>props.onDissect(menu.index)},
      dimensions:{label:'Edit dimensions',run:()=>openDimensions(menu.index),disabled:blocked},
      legs:{label:'Edit legs',run:()=>props.onOpenLegs(menu.index),visible:!solid,disabled:blocked},
      resize:{label:resizeEnabled?'Hide resize handles':'Resize corners',run:toggleResize,disabled:blocked},
      'rotate-left':{label:'Turn left 90°',run:()=>onRotate(menu.index,-1),disabled:blocked},
      'rotate-right':{label:'Turn right 90°',run:()=>onRotate(menu.index,1),disabled:blocked},
      round:{label:'Round corners',run:()=>openRadius(menu.index,menu.corner,'round'),visible:solid||!unit.custom&&!size.raked,disabled:blocked},
      bend:{label:'Bend panel',run:()=>openRadius(menu.index,menu.corner,'bend'),visible:single,disabled:blocked},
      'lay-flat':{label:unit.type==='worktop'?'Flip upright 90°':'Lay flat 90°',run:()=>props.onFlip(menu.index,true),visible:solid,disabled:blocked||Boolean(unit.panelShape||unit.panelHoles?.length)},
      'place-top':{label:'Place on top of unit',run:()=>props.onPlaceOnTop(menu.index),disabled:blocked},
      'upside-down':{label:'Flip upside down 180°',run:()=>props.onUpsideDown(menu.index),visible:solid,disabled:blocked},
      'flip-shape':{label:'Flip shape',run:()=>props.onFlip(menu.index),visible:solid,disabled:blocked||!unit.panelShape},
      'flip-handles':{label:'Flip door handles',run:()=>props.onFlip(menu.index),visible:!solid&&!unit.custom&&Number(unit.doors)>0,disabled:blocked},
      measure:{label:'Measure',run:()=>{if(!measuring)toggleMeasure();}},
      fit:{label:'Fit drawing to screen',run:()=>runtime.current?.fit()},
      axis:{label:props.showUnitAxes?'Hide unit axis':'Show unit axis',run:props.onToggleUnitAxes},
     };
     const ids=props.contextMenuItems?normalizeContextTools(props.contextMenuItems):defaultContextTools;
     const catalog=new Map(contextTools.map(t=>[t.id,t]));
     return <div ref={menuElement} className="dj-reference-piece-menu" role="menu" aria-label="Piece options" onContextMenu={event=>event.preventDefault()}
      onKeyDown={event=>{
       if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setMenu(null);return;}
       if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
       event.preventDefault();
       const entries=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
       const index=entries.indexOf(document.activeElement as HTMLButtonElement);
       entries[(index+(event.key==='ArrowDown'?1:entries.length-1))%entries.length]?.focus();
      }}>
      {ids.map(id=>{
       const action=actions[id];
       if(action)return action.visible===false?null:item(id,action.label,action.run,action.disabled||!props.editable);
       const tool=catalog.get(id);
       if(!tool||!props.onContextTool)return null;
       return item(id,tool.label,()=>props.onContextTool?.(menu.index,id),!props.editable||Boolean(props.draft));
      })}
      {props.onEditOptions&&<button type="button" className="dj-context-edit-entry" role="menuitem" onClick={()=>{setMenu(null);props.onEditOptions?.();}}>{tr('Edit options')}</button>}
     </div>;
    })()}
    {driving&&<form className="dj-reference-radius-editor dj-driving-dimension" aria-label="Edit measured dimension" onSubmit={event=>{
     event.preventDefault();
     if(!constraint?.ok||!props.onEditMeasurement)return;
     const error=props.onEditMeasurement(driving.span,Number(driving.value));
     if(error)setDrivingError(error);else setDriving(null);
    }}>
     <div className="dj-driving-heading"><strong>Edit dimension</strong><small>{shelfMm(driving.span.distance)} mm</small></div>
     <small>{originalConstraint?.ok?(originalConstraint.assembly?originalConstraint.assembly.indices.length+' connected pieces':plan.items[originalConstraint.index]?.unit.componentName||'Piece '+(originalConstraint.index+1))+' · '+originalConstraint.axis:'Enter the required measurement below.'}</small>
     <label>New measured span (mm)<input type="number" autoFocus min="1" max="10000" step=".01" inputMode="decimal" required value={driving.value} onFocus={event=>event.currentTarget.select()} onChange={event=>{setDriving({...driving,value:event.currentTarget.value});setDrivingError('');}}/></label>
     {constraint?.ok&&<div className="dj-driving-readout"><span>{constraint.assembly?'Measured span':'Overall '+constraint.axis}</span><b>{shelfMm(constraint.outer)} mm</b><span>Board thickness</span><b>{constraint.assembly?'All retained':shelfMm(plan.items[constraint.index].size.thickness)+' mm · unchanged'}</b></div>}
     <p>Connected pieces adjust automatically. Board thickness stays fixed. Explicit edits can move locked pieces; their locks remain enabled.</p>
     {constraint?.ok&&((constraint.assembly?.units??[{index:constraint.index,unit:constraint.unit}]).some(({unit})=>Object.values(unit.panelMachining??{}).some(record=>record.operations.length)))&&<p>Machining is retained; review changed drilling and cutouts in Dissect before CNC export.</p>}
     {constraint&&!constraint.ok&&<p role="status">{constraint.message}</p>}
     {drivingError&&<p role="alert">{drivingError}</p>}
     <button type="submit" disabled={!constraint?.ok||!props.editable}>Apply size</button>
     <div className="dj-reference-actions"><button type="button" onClick={()=>{props.onDeleteMeasurement(driving.span.id);setDriving(null);}}>Delete measurement</button><button type="button" onClick={()=>setDriving(null)}>Close</button></div>
    </form>}
    {dimensions&&plan.items[dimensions.index]&&<form className="dj-reference-radius-editor" onSubmit={event=>{
     event.preventDefault();
     const values=Object.fromEntries(Object.entries(dimensions.values).map(([key,value])=>[key,Number(value)]));
     if(props.onEditDimensions(dimensions.index,values))setDimensions(null);
     else setDimensionError('These dimensions do not fit the existing shelves, panels or radius.');
    }}>
     {Object.entries(dimensions.values).map(([key,value])=><label key={key}>{key[0].toUpperCase()+key.slice(1)} (mm)
      <input type="number" min="1" step="any" required value={value}
       onChange={event=>setDimensions({...dimensions,values:{...dimensions.values,[key]:event.target.value}})}/>
     </label>)}
     {dimensionError&&<p role="alert">{dimensionError}</p>}
     <div className="dj-reference-actions"><button type="submit">Apply dimensions</button><button type="button" onClick={()=>setDimensions(null)}>Close</button></div>
    </form>}
    {radius&&plan.items[radius.index]&&<form className="dj-reference-radius-editor" onSubmit={event=>{
     event.preventDefault();
     const value=Number(radius.value);
     if(radius.type==='round'&&!radius.corners.length){setRadiusError('Select at least one corner.');return;}
     const shape:PanelShape=radius.type==='round'?{type:'round',radius:value,corner:radius.corners[0]??radius.corner,corners:radius.corners}:{type:'bend',radius:value,reverse:radius.reverse};
     if(props.onRadius(radius.index,shape))setRadius(null);
     else setRadiusError(plan.items[radius.index].size.solid?'This radius does not fit the component or intersects a hole. Adjust the radius or hole position.':'The radius must fit within the unit’s gable thickness, and both gables must be full height.');
    }}>
     <label>{plan.items[radius.index].size.solid?'Panel shape':'Unit shape'}<select value={radius.type} onChange={event=>{
      const type=event.target.value as 'round'|'bend';
      const size=plan.items[radius.index].size;
      const value=type==='bend'?Math.ceil(Math.max(size.width*2/Math.PI,size.thickness)):Math.min(size.solid?50:size.thickness,size.width/2,(plan.items[radius.index].unit.type==='worktop'?size.depth:size.height)/2);
      setRadius({...radius,type,value:String(value)});
      setRadiusError('');
     }}><option value="round">Round corners</option>{plan.items[radius.index].unit.type==='panel'&&<option value="bend">Bend across the width</option>}</select></label>
     {radius.type==='round'?<fieldset><legend>Corners</legend>{cornerNames.map((label,i)=>{const corner=radius.labelCorners[i];return <label key={label} style={{display:'flex',alignItems:'center',gap:6}}><input type="checkbox" checked={radius.corners.includes(corner)} onChange={event=>{setRadius({...radius,corners:event.target.checked?[...radius.corners,corner]:radius.corners.filter(c=>c!==corner)});setRadiusError('');}}/>{plan.items[radius.index].unit.type==='worktop'?label.replace('bottom','front').replace('top','back').replace('-',' '):label.replace('-',' ')}</label>;})}</fieldset>:<label><input type="checkbox" checked={radius.reverse} onChange={event=>setRadius({...radius,reverse:event.target.checked})}/> Reverse bend</label>}
     <label>{radius.type==='bend'?'Centreline radius (mm)':'Corner radius (mm)'}<input type="number" min=".05" step="any" required value={radius.value} onChange={event=>setRadius({...radius,value:event.target.value})}/></label>
     {!plan.items[radius.index].size.solid&&<p>Round the selected carcass corners in front elevation (up to {shelfMm(plan.items[radius.index].size.thickness)} mm). Gables retain their rectangular CNC blank; roundovers are noted for manual finishing. Check fixing clearance before manufacturing.</p>}
     {radius.type==='bend'&&<p>The original width is the developed length along the centreline.</p>}
     {radiusError&&<p role="alert">{radiusError}</p>}
     <div className="dj-reference-actions"><button type="submit">Apply radius</button><button type="button" onClick={()=>{if(props.onRadius(radius.index,undefined))setRadius(null);}}>Remove shaping</button><button type="button" onClick={()=>setRadius(null)}>Close</button></div>
    </form>}
   </div>
  </div>}
 </>;
}







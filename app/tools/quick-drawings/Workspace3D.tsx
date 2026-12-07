'use client';

import {useEffect,useRef,useState,type PointerEvent} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {drawerFronts,doorFronts,floorPlan,pieceFits,unitDimensions,unitView,type DrawingPoint,type ReferenceDesign,type UnitDimensions,shelfMm} from '../../../lib/quickDrawings';

import {createCornerMeasure,type CornerDistance} from './cornerMeasure';

type Plan=NonNullable<ReturnType<typeof floorPlan>>;
export type WorkspaceImage={data:string;width:number;height:number};
type Props={
 plan:Plan;
 activeUnit:number;
 draft:ReferenceDesign|null;
 showDoors:boolean;
 transparentWalls:boolean;
 editable:boolean;
 onSelect:(index:number)=>void;
 onMove:(index:number,delta:DrawingPoint)=>void;
 onRotate:(delta:number)=>void;
 onPlace:(position:DrawingPoint)=>void;
 fallback:React.ReactNode;
 captureRef?:React.MutableRefObject<(()=>WorkspaceImage|null)|null>;
};
type Runtime=ReturnType<typeof createWorkspace>;

function createWorkspace(host:HTMLDivElement,events:React.MutableRefObject<Props>,measurement:{
 enabled:()=>boolean; update:(value:CornerDistance|null,started:boolean)=>void;
}){
 const scene=new THREE.Scene();
 scene.background=new THREE.Color('#000000');
 const axes=new THREE.AxesHelper(500);
 scene.add(axes);
 const axisLabels=new THREE.Group();
 for(const [label,color,x,y,z] of [['X','#ff4545',550,0,0],['Y','#55e477',0,550,0],['Z','#558cff',0,0,550]] as const){
  const surface=document.createElement('canvas');surface.width=128;surface.height=128;const ctx=surface.getContext('2d')!;ctx.font='bold 80px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(label,64,64);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(surface),depthTest:false}));sprite.position.set(x,y,z);sprite.scale.set(110,110,1);axisLabels.add(sprite);
 }
 scene.add(axisLabels);
 const renderer=new THREE.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','Interactive 3D layout');
 host.appendChild(canvas);
 const camera=new THREE.PerspectiveCamera(42,1,1,10000000);
 const controls=new OrbitControls(camera,canvas);
 controls.maxPolarAngle=Math.PI/2-.16;
 controls.minPolarAngle=.08;
 controls.minDistance=40;
 controls.maxDistance=200000;
 const build=new THREE.Group();
 scene.add(build);
 const box=new THREE.BoxGeometry(1,1,1);
 const edges=new THREE.EdgesGeometry(box);
 const lines=new THREE.LineBasicMaterial({color:'#444444',transparent:true,opacity:.9});
 const activeLines=new THREE.LineBasicMaterial({color:'#29b6ff'});
 const invisible=new THREE.MeshBasicMaterial({visible:false});
 const materials=new Map<string,THREE.MeshLambertMaterial>();
 scene.add(new THREE.HemisphereLight('#ffffff','#777777',2.0));
 const keyLight=new THREE.DirectionalLight('#ffffff',1.45);
 keyLight.position.set(-3000,6000,-4000);
 scene.add(keyLight);
 const ray=new THREE.Raycaster();
 const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 const dragPlane=plane.clone();
 const cursor=new THREE.Vector2();
 const measure=createCornerMeasure(scene,camera,measurement.update);
 let grid:THREE.GridHelper|undefined;
 let staged:THREE.Group|undefined;
 let drag:{pointer:number;index:number;group:THREE.Group;start:THREE.Vector3;origin:THREE.Vector3;clientX:number;clientY:number}|undefined;
 let groups:THREE.Group[]=[];
 let targets:THREE.Mesh[]=[];
 let bounds=new THREE.Box3();
 let updateAfterDrag=false;

 function render(){renderer.render(scene,camera);}
 function resize(){
  const {clientWidth:width,clientHeight:height}=host;
  if(!width||!height)return;
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height);
  render();
 }
 function fitDistance(view:THREE.PerspectiveCamera,size:THREE.Vector3){
  const halfField=THREE.MathUtils.degToRad(view.fov/2);
  const limitingAngle=Math.min(halfField,Math.atan(Math.tan(halfField)*view.aspect));
  return Math.max(500,size.length()*.58/Math.sin(limitingAngle));
 }
 function fit(){
  const centre=bounds.getCenter(new THREE.Vector3());
  const distance=fitDistance(camera,bounds.getSize(new THREE.Vector3()));
  controls.target.copy(centre);
  camera.position.copy(centre).add(new THREE.Vector3(.82,.64,-1).normalize().multiplyScalar(distance));
  controls.update();
  render();
 }
 function capture():WorkspaceImage|null {
  if(!groups.length||drag||staged||!canvas.width||!canvas.height)return null;
  const view=camera.clone();
  const centre=bounds.getCenter(new THREE.Vector3());
  const direction=camera.position.clone().sub(controls.target).normalize();
  view.position.copy(centre).addScaledVector(direction,fitDistance(view,bounds.getSize(new THREE.Vector3())));
  view.lookAt(centre);
  const background=scene.background;
  const selection=activeLines.color.clone();
  const restoreMeasure=measure.setVisible(false);
  try{
   scene.background=new THREE.Color('#ffffff');
   axes.visible=axisLabels.visible=false;
   if(grid)grid.visible=false;
   activeLines.color.copy(lines.color);
   renderer.render(scene,view);
   return {data:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
  }finally{
   scene.background=background;
   axes.visible=axisLabels.visible=true;
   if(grid)grid.visible=true;
   activeLines.color.copy(selection);
   restoreMeasure();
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
 function cabinet(unit:ReferenceDesign,size:UnitDimensions,angle:number,selected:boolean){
  const group=new THREE.Group();
  const {width:w,depth:d,height:h,thickness:t,backThickness:bt,shelfDepth:sd}=size;
  const outline=selected?activeLines:lines;
  group.rotation.y=-angle*Math.PI/2;
  const panel=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string)=>{
   if(Math.min(width,height,depth)<=0)return;
   const body=new THREE.Mesh(box,material(color));
   body.position.set(x+width/2,y+height/2,z+depth/2);
   body.scale.set(width,height,depth);
   body.add(new THREE.LineSegments(edges,outline));
   group.add(body);
  };
  if(size.solid){panel(0,0,0,w,h,d,'#ffffff');return group;}
  if(size.legHeight){
   const l=size.legHeight,inset=Math.min(65,w/4,d/4);
   for(const x of [inset,w-inset])for(const z of [inset,d-inset]){
    panel(x-18,0,z-18,36,l,36,'#292929');
    panel(x-30,0,z-30,60,l*.12,60,'#292929');
   }
   for(const child of group.children)child.position.y-=l;
  }
  if(!events.current.transparentWalls){
   panel(0,0,0,t,h,d,'#ffffff');
   panel(w-t,0,0,t,h,d,'#ffffff');
  }
  panel(t,0,0,w-2*t,t,d,'#ffffff');
  panel(t,h-t,0,w-2*t,t,d,'#ffffff');
  panel(t,t,d-bt,w-2*t,h-2*t,bt,'#ffffff');
  for(const shelf of size.shelfLevels)panel(t,h-shelf-t,5,w-2*t,t,sd,'#ffffff');
  if(unit.custom)for(const piece of unit.pieces??[]){
   if(!pieceFits(piece,size)||piece.type==='door'&&!events.current.showDoors)continue;
   const front=piece.type==='door'||piece.type==='drawer';
   panel(piece.x,h-piece.y-piece.height,front?-t:piece.type==='shelf'?5:0,piece.width,piece.height,front?t:piece.type==='shelf'?sd:d-bt,'#ffffff');
  }
  if(events.current.showDoors||unit.drawerMode==='internal')for(const p of drawerFronts(unit,size)){
   const frontZ=unit.drawerMode==='internal'?t:-t;
   panel(p.x,h-p.y-p.height,frontZ,p.width,p.height,t,'#ffffff');
   panel(p.x+p.width*.35,h-p.y-p.height*.5-5,frontZ-12,p.width*.3,10,12,'#353535');
  }
  if(events.current.showDoors)for(const {left,width,height,handleLeft,handleRight} of doorFronts(size)){
   panel(left,2.5,-t,width,height,t,'#ffffff');
   panel(handleLeft,h*.43,-t-12,handleRight-handleLeft,h*.14,12,'#353535');
  }
  if(selected){
   const outlineBox=new THREE.LineSegments(edges,activeLines);
   outlineBox.scale.set(w+4,h+4,d+4);
   outlineBox.position.set(w/2,h/2,d/2);
   group.add(outlineBox);
  }
  if(size.legHeight)for(const child of group.children)child.position.y+=size.legHeight;
  return group;
 }
 function refresh(){
  if(drag||staged){updateAfterDrag=true;return;}
  updateAfterDrag=false;
  build.clear();
  targets=[];
  const {plan,activeUnit}=events.current;
  groups=plan.items.map(item=>{
   const {size,unit,index,angle,origin}=item;
   const group=cabinet(unit,size,angle,index===activeUnit);
   group.position.set(origin[0],size.elevation,origin[1]);
   const hitbox=new THREE.Mesh(box,invisible);
   hitbox.scale.set(size.width,size.solid?size.height:size.totalHeight,size.depth+(size.solid?0:size.thickness));
   hitbox.position.set(size.width/2,(size.solid?size.height:size.totalHeight)/2,(size.depth-(size.solid?0:size.thickness))/2);
   hitbox.userData.index=index;
   group.add(hitbox);
   targets.push(hitbox);
   build.add(group);
   return group;
  });
  for(const f of plan.fillers??[]){const g=new THREE.Group();g.rotation.y=-f.angle*Math.PI/2;g.position.set(f.origin[0],f.elevation,f.origin[1]);const mesh=new THREE.Mesh(box,material('#ffffff'));mesh.scale.set(f.width,f.height,f.thickness);mesh.position.set(f.width/2,f.height/2,f.thickness/2);mesh.add(new THREE.LineSegments(edges,lines));g.add(mesh);build.add(g);}
  const height=Math.max(200,...plan.items.map(item=>item.size.totalHeight));
  bounds=new THREE.Box3(new THREE.Vector3(plan.minX,0,plan.minZ),new THREE.Vector3(plan.maxX,height,plan.maxZ));
  const gridStep=Math.max(100,Math.ceil(Math.max(plan.width,plan.depth)/8000)*100);
  const gridSize=Math.max(4000,Math.ceil(Math.max(plan.width,plan.depth)*3/gridStep)*gridStep);
  if(grid){scene.remove(grid);grid.dispose();}
  grid=new THREE.GridHelper(gridSize,gridSize/gridStep,'#666666','#303030');
  grid.position.set((plan.minX+plan.maxX)/2,-1,(plan.minZ+plan.maxZ)/2);
  scene.add(grid);
  measure.refresh(build);
  render();
 }
 function aim(clientX:number,clientY:number){
  const rect=canvas.getBoundingClientRect();
  const rotated=host.closest('.dj-reference-3d-frame.is-expanded')&&window.matchMedia('(orientation: portrait)').matches;
  const x=rotated?(clientY-rect.top)/rect.height:(clientX-rect.left)/rect.width;
  const y=rotated?(rect.right-clientX)/rect.width:(clientY-rect.top)/rect.height;
  cursor.set(x*2-1,1-y*2);
  ray.setFromCamera(cursor,camera);
  return Math.abs(cursor.x)<=1&&Math.abs(cursor.y)<=1;
 }
 function floorPoint(){
  return ray.ray.intersectPlane(plane,new THREE.Vector3());
 }
 function start(event:globalThis.PointerEvent){
  if(!event.isTrusted||event.button!==0||drag||staged||!aim(event.clientX,event.clientY))return;
  if(measurement.enabled()){
   const point=measure.snap(cursor,host.clientWidth,host.clientHeight,event.pointerType==='touch'?24:15);
   if(point){
    event.preventDefault();
    event.stopImmediatePropagation();
    measure.pick(point);
    render();
   }
   return;
  }
  if(!events.current.editable)return;
  const hit=ray.intersectObjects(targets,false)[0];
  if(hit)dragPlane.constant=-hit.point.y;
  const point=hit&&ray.ray.intersectPlane(dragPlane,new THREE.Vector3());
  if(!hit||!point)return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const index=Number(hit.object.userData.index),group=groups[index];
  drag={pointer:event.pointerId,index,group,start:point,origin:group.position.clone(),clientX:event.clientX,clientY:event.clientY};
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor='grabbing';
  events.current.onSelect(index);
 }
 function move(event:globalThis.PointerEvent){
  if(event.isTrusted&&measurement.enabled()&&!drag&&!staged&&event.buttons===0){
   const snapped=aim(event.clientX,event.clientY)?measure.snap(cursor,host.clientWidth,host.clientHeight,15):undefined;
   if(measure.hover(snapped))render();
  }
  if(drag?.pointer!==event.pointerId)return;
  aim(event.clientX,event.clientY);
  const point=ray.ray.intersectPlane(dragPlane,new THREE.Vector3());
  if(!point)return;
  drag.group.position.copy(point.sub(drag.start).add(drag.origin));
  render();
 }
 function finish(event:globalThis.PointerEvent){
  if(drag?.pointer!==event.pointerId)return;
  const current=drag;
  const inside=aim(event.clientX,event.clientY);
  const point=inside&&ray.ray.intersectPlane(dragPlane,new THREE.Vector3());
  drag=undefined;
  canvas.style.cursor='';
  current.group.position.copy(current.origin);
  if(event.type==='pointerup'&&point&&Math.hypot(event.clientX-current.clientX,event.clientY-current.clientY)>=4){
   const x=Math.round(point.x-current.start.x),y=Math.round(point.z-current.start.z);
   if(x||y)events.current.onMove(current.index,{x,y});
  }
  if(updateAfterDrag)refresh();
  else render();
 }
 function insert(clientX:number,clientY:number,commit:boolean){
  const draft=events.current.draft;
  const size=draft&&unitDimensions(draft);
  const point=aim(clientX,clientY)&&floorPoint();
  if(size&&draft&&point){
   const x=Math.round(point.x-size.width/2),y=Math.round(point.z-size.depth/2);
   if(commit)events.current.onPlace({x,y});
   else{
    if(!staged){staged=cabinet(draft,size,0,true);scene.add(staged);}
    staged.position.set(x,size.elevation,y);
    render();
    return;
   }
  }
  cancelInsert();
 }
 function cancelInsert(){
  if(!staged)return;
  scene.remove(staged);
  staged=undefined;
  if(updateAfterDrag)refresh();
  else render();
 }

 for(const [event,callback] of [['pointerdown',start],['pointermove',move],['pointerup',finish],['pointercancel',finish],['lostpointercapture',finish]] as const)canvas.addEventListener(event,callback,true);
 controls.addEventListener('change',render);
 // OrbitControls reads screen-space pointer deltas. Remap them when the
 // fullscreen surface is rotated, without changing the original raycast events.
 const orbitPointers=new Set<number>();
 function remapOrbit(event:globalThis.PointerEvent){
  const rotated=host.closest('.dj-reference-3d-frame.is-expanded')&&window.matchMedia('(orientation: portrait)').matches;
  if(!rotated||!event.isTrusted)return;
  if(event.type==='pointerdown'){
   if(drag||staged)return;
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
 return {refresh,fit,insert,cancelInsert,capture,clearMeasure(){
  measure.clear();
  render();
 },setMeasureCursor(enabled:boolean){
  canvas.style.cursor=enabled?'crosshair':'';
 },dispose(){
  observer.disconnect();
  controls.dispose();
  measure.dispose();
  grid?.dispose();
   axes.dispose();
   axisLabels.children.forEach(child=>{const sprite=child as THREE.Sprite;sprite.material.map?.dispose();sprite.material.dispose();});
  box.dispose();
  edges.dispose();
  lines.dispose();
  activeLines.dispose();
  invisible.dispose();
  materials.forEach(mat=>mat.dispose());
  renderer.dispose();
  renderer.forceContextLoss();
  canvas.remove();
 }};
}

export default function Workspace3D(props:Props){
 const host=useRef<HTMLDivElement>(null);
 const runtime=useRef<Runtime|null>(null);
 const events=useRef(props);
 const draftPointer=useRef<{id:number;x:number;y:number}|null>(null);
 const [unavailable,setUnavailable]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [measuring,setMeasuring]=useState(false);
 const [measurement,setMeasurement]=useState<{value:CornerDistance|null;started:boolean}>({value:null,started:false});
 const measurementEnabled=useRef(false);
 function toggleMeasure(){
  const enabled=!measurementEnabled.current;
  measurementEnabled.current=enabled;
  setMeasuring(enabled);
  runtime.current?.setMeasureCursor(enabled);
  runtime.current?.clearMeasure();
 }
 const frame=useRef<HTMLDivElement>(null);
 async function toggleFullscreen(){
  if(expanded){
   if(document.fullscreenElement===frame.current)await document.exitFullscreen().catch(()=>{});
   setExpanded(false);return;
  }
  setExpanded(true);
  try{
   if(frame.current?.requestFullscreen)await frame.current.requestFullscreen();
   if(document.fullscreenElement===frame.current){
    const orientation=screen.orientation as ScreenOrientation & {lock?:(value:string)=>Promise<void>};
    await orientation?.lock?.('landscape').catch(()=>{});
   }
  }catch{/* fixed-position fallback */}
 }
 useEffect(()=>{
  const changed=()=>{if(!document.fullscreenElement){setExpanded(false);screen.orientation?.unlock?.();}};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false);};
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('keydown',key);
  return ()=>{document.removeEventListener('fullscreenchange',changed);document.removeEventListener('keydown',key);};
 },[]);
 useEffect(()=>{
  if(!expanded)return;
  const previous=document.body.style.overflow;document.body.style.overflow='hidden';
  return ()=>{document.body.style.overflow=previous;};
 },[expanded]);
 const {plan,draft,activeUnit,onRotate,onPlace,captureRef}=props;
 events.current=props;
 const size=draft&&unitDimensions(draft);
 const example=size&&unitView(size,'isometric',props.showDoors);
 useEffect(()=>{
  if(!host.current)return;
  let workspace:Runtime;
  try{workspace=createWorkspace(host.current,events,{enabled:()=>measurementEnabled.current,update:(value,started)=>setMeasurement(current=>!value&&!started&&!current.started?current:{value,started})});}
  catch{setUnavailable(true);return;}
  runtime.current=workspace;
  if(captureRef)captureRef.current=workspace.capture;
  return ()=>{
   if(captureRef?.current===workspace.capture)captureRef.current=null;
   workspace.dispose();
   runtime.current=null;
  };
 },[captureRef]);
 useEffect(()=>{runtime.current?.refresh();},[plan,activeUnit,props.showDoors,props.transparentWalls]);
 function endDraft(event:PointerEvent<HTMLButtonElement>){
  const start=draftPointer.current;
  if(start?.id!==event.pointerId)return;
  draftPointer.current=null;
  if(event.type==='pointerup'&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>=4)runtime.current?.insert(event.clientX,event.clientY,true);
  else runtime.current?.cancelInsert();
 }
 return <>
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
   <button type="button" disabled={!size||!props.editable} onClick={()=>onPlace({x:plan.maxX+50,y:plan.minZ})}>Place beside layout</button>
  </div>}
  {unavailable?<><p>Interactive 3D isn’t available on this device. Use Top view to move units.</p>{(plan.items.length>0?props.fallback:null)}</>:<div ref={frame} className={'dj-reference-3d-frame'+(expanded?' is-expanded':'')}>
   <div className="dj-reference-actions dj-reference-3d-tools">
    <button type="button" disabled={!props.editable||activeUnit>=plan.items.length} onClick={()=>onRotate(-1)}>Rotate left 90°</button>
    <button type="button" disabled={!props.editable||activeUnit>=plan.items.length} onClick={()=>onRotate(1)}>Rotate right 90°</button>
    <button type="button" onClick={()=>runtime.current?.fit()}>Fit view</button>
    <button type="button" disabled={!plan.items.length} aria-pressed={measuring} onClick={toggleMeasure}>Measure corners</button>
    <button type="button" aria-pressed={expanded} onClick={toggleFullscreen}>{expanded?'Exit full screen':'Full screen'}</button>
   </div>
   {measuring?<div className="dj-reference-measure-readout">
    <p className="dj-reference-3d-hint" role="status">{measurement.value
     ?<><strong>{shelfMm(measurement.value.distance)} mm</strong><span> X {shelfMm(measurement.value.x)} · Y {shelfMm(measurement.value.y)} · Z {shelfMm(measurement.value.z)} mm</span></>
     :measurement.started?'Pick the second corner.':'Pick the first corner. Drag empty space to orbit.'}</p>
    {measurement.started&&<button type="button" onClick={()=>runtime.current?.clearMeasure()}>Clear measurement</button>}
   </div>:<p className="dj-reference-3d-hint">Drag a unit to move it. Drag empty space to orbit. Scroll or pinch to zoom.</p>}
   <div ref={host} className="dj-reference-3d-host"/>
  </div>}
 </>;
}

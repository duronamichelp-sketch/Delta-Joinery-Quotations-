'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {type MachiningPanel,type MachiningOperation,type MachiningFace} from '../../../lib/quickDrawMachining';
import {buildMachinedBoard,machiningReferences,mapGeometry,createBoardCoreMaterial,type ReferenceLine} from './machining3D';

import type {PanelAppearance} from './DissectUnit';
import {isUprightMachiningDatum} from '../../../lib/quickDrawMachining';
import type {HardwarePosition} from '../../../lib/quickDrawHardwareDrilling';

type P=[number,number,number];
export function uprightDatum(panel:MachiningPanel){
 return isUprightMachiningDatum(panel);
}
type Props={appearance?:PanelAppearance;panel:MachiningPanel;face:MachiningFace;placing?:boolean;pending?:MachiningOperation;hardwarePositions?:HardwarePosition[];onPosition:(x:number,y:number)=>void;onPick:(op:MachiningOperation)=>void;fallback:ReactNode};
export default function DissectPanel3D(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props);
 latest.current=props;
 const [unavailable,setUnavailable]=useState(false);
 const runtime=useRef<{update:()=>void;fit:(flat?:boolean)=>void;dispose:()=>void}|null>(null);
 useEffect(()=>{
  const root=host.current;if(!root)return;const el:HTMLDivElement=root;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}
  catch{setUnavailable(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor('#101820');
  renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
  renderer.domElement.style.display='block';renderer.domElement.style.touchAction='none';
  renderer.domElement.setAttribute('aria-label','Interactive upright panel. Click to position a feature; drag to orbit.');
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100000);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=false;controls.enablePan=true;controls.enableZoom=true;controls.enableRotate=true;
  controls.minZoom=.3;controls.maxZoom=12;
  const model=new THREE.Group(),faceLayer=new THREE.Group();scene.add(model,faceLayer);
  scene.add(new THREE.HemisphereLight('#ffffff','#48525c',2.2));
  const keyLight=new THREE.DirectionalLight('#ffffff',2.1);keyLight.position.set(-2,4,7);scene.add(keyLight);
  const rearLight=new THREE.DirectionalLight('#cbd9ea',1.25);rearLight.position.set(3,2,-6);scene.add(rearLight);
  const material=new THREE.MeshLambertMaterial({color:'#e4e6ea'});
  const cores=new Map<MachiningPanel['core'],THREE.MeshStandardMaterial>();
  const edgeMaterial=new THREE.LineBasicMaterial({color:'#566778'});
  const referenceMaterial=new THREE.LineBasicMaterial({color:'#f5a347',depthTest:true,depthWrite:false});
  const pendingMaterial=new THREE.LineBasicMaterial({color:'#ff9c36',depthTest:true,depthWrite:false});
  const datumMaterial=new THREE.LineBasicMaterial({color:'#f5a347',depthTest:true,depthWrite:false});
  function clear(group:THREE.Group){group.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line)o.geometry.dispose();});group.clear();}
  function dimensions(){const {panel}=latest.current,{length:l,width:w,thickness:t}=panel.part,vertical=uprightDatum(panel);return {vertical,t,w:vertical?w:l,h:vertical?l:w};}
  function project([x,y,z]:P):P{const {vertical,t}=dimensions();return vertical?[y,x,t-z]:[x,y,z];}
  function render(){renderer.render(scene,camera);}
  function resize(){
   const width=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight),aspect=width/height,{w,h,t}=dimensions();
   const span=Math.max(h,w/aspect,t)*1.10;
   camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();renderer.setSize(width,height,false);render();
  }
  function fit(flat=false){
   const {w,h,t}=dimensions(),span=Math.max(w,h,t),sign=latest.current.face==='A'?1:-1;
   controls.target.set(w/2,h/2,t/2);
   camera.position.set(w/2+(flat?0:span*.40)*sign,h/2+(flat?0:span*.13),t/2+sign*span*2.7);
   camera.up.set(0,1,0);camera.zoom=1;camera.near=.1;camera.far=span*20+1000;camera.updateProjectionMatrix();controls.update();resize();
  }
  function drawReferences(group:THREE.Group,refs:ReferenceLine[],mat:THREE.LineBasicMaterial){
   for(const ref of refs){const points=ref.points.map(p=>new THREE.Vector3(...project(p)));if(ref.closed)points.push(points[0].clone());const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),mat);line.renderOrder=5;group.add(line);}
  }
  let finishUrl:string|undefined,finishMap:THREE.Texture|undefined,disposed=false;
  function updateFinish(appearance:PanelAppearance){
   material.color.set(appearance.photo&&appearance.image?'#ffffff':appearance.color);
   if(finishUrl===appearance.image)return;
   finishUrl=appearance.image;finishMap?.dispose();finishMap=undefined;material.map=null;material.needsUpdate=true;
   if(!finishUrl)return;
   const url=finishUrl;
   new THREE.TextureLoader().load(url,map=>{if(disposed||finishUrl!==url){map.dispose();return;}map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;finishMap=map;material.map=map;material.needsUpdate=true;render();},undefined,()=>{if(!disposed&&finishUrl===url){material.color.set(appearance.color);render();}});
  }
  function update(){
   clear(model);clear(faceLayer);
   const {panel,pending,face,hardwarePositions}=latest.current,{vertical,t,w,h}=dimensions(),aHigh=!vertical;
   const appearance=latest.current.appearance??{color:'#e4e6ea',name:'Panel',photo:false,horizontalGrain:false};updateFinish(appearance);
   const built=buildMachinedBoard(panel,aHigh),geometry=mapGeometry(built.geometry,project,appearance.horizontalGrain);
   let core=cores.get(panel.core);if(!core){core=createBoardCoreMaterial(panel.core);cores.set(panel.core,core);}
   model.add(new THREE.Mesh(geometry,[material,panel.core==='same'?material:core]),new THREE.LineSegments(new THREE.EdgesGeometry(geometry,20),edgeMaterial));
   drawReferences(faceLayer,built.references,referenceMaterial);
   // Outlines and centre crosses are visual references only, never cut geometry.
   for(const p of hardwarePositions??[]){
    if(p.face!==face)continue;
    const high=p.face==='A'?aHigh:!aHigh,z=high?t+.15:-.15,r=p.diameter?p.diameter/2:Math.max(3,Math.min(panel.part.length,panel.part.width)*.012);
    const ring=Array.from({length:48},(_,i):P=>[p.x+r*Math.cos(i*Math.PI/24),p.y+r*Math.sin(i*Math.PI/24),z]);
    const d=Math.min(4,r);
    drawReferences(faceLayer,[{points:ring,closed:true},{points:[[p.x-d,p.y,z],[p.x+d,p.y,z]],closed:false},{points:[[p.x,p.y-d,z],[p.x,p.y+d,z]],closed:false}],referenceMaterial);
   }
   if(pending)drawReferences(faceLayer,machiningReferences(panel,aHigh,[pending]),pendingMaterial);
   // Show the exact datum corner and directions on the selected face.
   const z=face==='A'?t+.12:-.12,r=Math.max(2,Math.min(w,h)*.028);
   const datum=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,r,z),new THREE.Vector3(0,0,z),new THREE.Vector3(r,0,z)]);
   faceLayer.add(new THREE.Line(datum,datumMaterial));render();
  }
  const pointer=new THREE.Vector2(),ray=new THREE.Raycaster(),plane=new THREE.Plane(),hit=new THREE.Vector3();
  const active=new Set<number>();let start:{id:number;x:number;y:number}|null=null;
  function down(e:globalThis.PointerEvent){active.add(e.pointerId);if(active.size===1&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY};else start=null;}
  function move(e:globalThis.PointerEvent){if(start&&start.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)start=null;}
  function cancel(e:globalThis.PointerEvent){active.delete(e.pointerId);start=null;}
  function up(e:globalThis.PointerEvent){
   const beginning=start;const click=beginning!==null&&beginning.id===e.pointerId&&active.size===1&&Math.hypot(e.clientX-beginning.x,e.clientY-beginning.y)<=6;
   cancel(e);if(!click)return;
   const {panel,face,placing,onPosition,onPick}=latest.current,{vertical,t}=dimensions();
   const front=face==='A';if(front?camera.position.z<=t:camera.position.z>=0)return;
   const rect=renderer.domElement.getBoundingClientRect();
   pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
   ray.setFromCamera(pointer,camera);plane.set(new THREE.Vector3(0,0,1),front?-t:0);
   if(!ray.ray.intersectPlane(plane,hit))return;
   const x=vertical?hit.y:hit.x,y=vertical?hit.x:hit.y;
   if(x<0||y<0||x>panel.part.length||y>panel.part.width)return;
   const tol=Math.max(1,Math.min(panel.part.length,panel.part.width)*.009/camera.zoom);
   const existing=[...panel.operations].reverse().find(op=>{
    if(op.face!==face&&!op.through)return false;
    const dx=Math.abs(x-op.x),dy=Math.abs(y-op.y);
    return op.kind==='circle'?Math.hypot(dx,dy)<=Math.max(tol,op.diameter/2):op.kind==='mark'?Math.hypot(dx,dy)<=tol:dx<=op.width/2+tol&&dy<=op.height/2+tol;
   });
   if(existing&&!placing)onPick(existing);else if(placing)onPosition(x,y);
  }
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
  controls.addEventListener('change',render);
  const observer=new ResizeObserver(resize);observer.observe(el);
  runtime.current={update,fit,dispose:()=>{observer.disconnect();controls.removeEventListener('change',render);controls.dispose();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('lostpointercapture',cancel);clear(model);clear(faceLayer);disposed=true;finishMap?.dispose();material.dispose();cores.forEach(mat=>{mat.map?.dispose();mat.dispose();});edgeMaterial.dispose();referenceMaterial.dispose();pendingMaterial.dispose();datumMaterial.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();}};
  fit();update();
  return ()=>{runtime.current?.dispose();runtime.current=null;};
 },[]);
 useEffect(()=>{runtime.current?.update();},[props.panel,props.pending,props.face,props.hardwarePositions,props.appearance]);
 useEffect(()=>{runtime.current?.fit();},[props.face,props.panel.key,props.panel.part.length,props.panel.part.width,props.panel.part.thickness]);
 if(unavailable)return <>{props.fallback}<small>3D is unavailable on this device. Use the scaled face view to position features.</small></>;
 return <div className="dj-quick-fields">
  <div ref={host} className="dj-dissect-3d" />
  <div className="dj-reference-actions"><button type="button" onClick={()=>runtime.current?.fit()}>Reset 3D view</button><button type="button" onClick={()=>runtime.current?.fit(true)}>Straight-on face</button></div>
  <small>Drag to rotate, scroll or pinch to zoom. Click or tap the selected face to place a feature. Orange marks are reference geometry. The reverse face is viewed from behind, but the original coordinates remain unchanged.</small>
 </div>;
}


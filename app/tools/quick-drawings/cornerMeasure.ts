import * as THREE from 'three';
import {shelfMm,type CornerAnchor,type DrawingMeasure} from '../../../lib/quickDrawings';
import type {MeasuredSpan} from '../../../lib/quickDrawDimensionEdit';
export type CornerDistance={distance:number;x:number;y:number;z:number};
export type MeasureMode='smart'|'free'|'corners';
const boxCorners=[-.5,.5].flatMap(x=>[-.5,.5].flatMap(y=>[-.5,.5].map(z=>new THREE.Vector3(x,y,z))));
type Corner={anchor:CornerAnchor;mesh:THREE.Mesh;local:THREE.Vector3;point:THREE.Vector3};
const meshKey=({unit,part,mesh}:CornerAnchor)=>JSON.stringify([unit,part,mesh??0]);
const key=(a:CornerAnchor)=>JSON.stringify([a.unit,a.part,a.vertex,a.mesh??0]);
const offset=(a:THREE.Vector3,b:THREE.Vector3):CornerDistance=>({distance:a.distanceTo(b),x:Math.abs(a.x-b.x),y:Math.abs(a.y-b.y),z:Math.abs(a.z-b.z)});

export function createCornerMeasure(scene:THREE.Scene,camera:THREE.Camera,overlay:HTMLElement,events:{
 update:(value:CornerDistance|null,started:boolean)=>void; add:(from:CornerAnchor,to:CornerAnchor)=>void; remove:(id:string)=>void; edit?:(span:MeasuredSpan)=>boolean;
}){
 const marks=new THREE.Group();
 marks.renderOrder=101;
 scene.add(marks);
 const lineMaterial=new THREE.LineBasicMaterial({color:'#ffdf68',depthTest:false,depthWrite:false});
 const pointMaterial=new THREE.PointsMaterial({color:'#ffdf68',size:10,sizeAttenuation:false,depthTest:false,depthWrite:false});
 const previewGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
 const preview=new THREE.Line(previewGeometry,lineMaterial);
 const hoverGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3));
 const cursorMark=new THREE.Points(hoverGeometry,pointMaterial);
 preview.visible=cursorMark.visible=false;
 preview.frustumCulled=cursorMark.frustumCulled=false;
 preview.renderOrder=100;cursorMark.renderOrder=101;
 marks.add(preview,cursorMark);
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),projected=new THREE.Vector3();
 let corners:Corner[]=[];
 let meshes:THREE.Mesh[]=[];
 const meshAnchors=new Map<THREE.Mesh,CornerAnchor>();
 const meshByKey=new Map<string,THREE.Mesh>();
 let current:Corner|undefined;
 let hover:Corner|undefined;
 const saved=new Map<string,{line:THREE.Line;label:HTMLDivElement;from?:Corner;to?:Corner}>();
 function paint(){
  cursorMark.visible=Boolean(hover||current);
  const marker=hover??current;
  if(marker){
   const {x,y,z}=marker.point;
   hoverGeometry.attributes.position.setXYZ(0,x,y,z);
   hoverGeometry.attributes.position.needsUpdate=true;
  }
  preview.visible=Boolean(current&&hover);
  if(current&&hover)paintLine(preview,current.point,hover.point);
 }
 function paintLine(line:THREE.Line,a:THREE.Vector3,b:THREE.Vector3){
  const position=line.geometry.attributes.position;
  position.setXYZ(0,a.x,a.y,a.z);
  position.setXYZ(1,b.x,b.y,b.z);
  position.needsUpdate=true;
 }
 function clear(){
  current=hover=undefined;
  paint();
  events.update(null,false);
 }
 function refresh(build:THREE.Group,measurements:DrawingMeasure[]){
  meshes=[];
  corners=[];
  meshAnchors.clear();meshByKey.clear();
  const occurrences=new Map<string,number>();
  build.updateMatrixWorld(true);
  build.traverse(object=>{
   if(!(object instanceof THREE.Mesh)||object.userData.measurePart===undefined||!Number.isInteger(object.userData.measureUnit))return;
   if(!(Array.isArray(object.material)?object.material.some(m=>m.visible):object.material.visible))return;
   for(let p:THREE.Object3D|null=object;p;p=p.parent)if(!p.visible)return;
   const unit=Number(object.userData.measureUnit),part=String(object.userData.measurePart),id=JSON.stringify([unit,part]);
   const mesh=occurrences.get(id)??0;occurrences.set(id,mesh+1);
   const anchor:CornerAnchor={unit,part,mesh,vertex:-1};
   meshAnchors.set(object,anchor);meshByKey.set(meshKey(anchor),object);meshes.push(object);
   const vertices=(object.userData.measureVertices as THREE.Vector3[]|undefined)??(object.userData.measureSurfaceOnly?[]:boxCorners);
   vertices.forEach((local,vertex)=>{
    corners.push({anchor:{...anchor,vertex},mesh:object,local,point:local.clone().applyMatrix4(object.matrixWorld)});
   });
  });
  const found=new Map(corners.map(corner=>[key(corner.anchor),corner]));
  function resolve(anchor:CornerAnchor){
   if(anchor.local){
    const object=meshByKey.get(meshKey(anchor));
    if(!object||anchor.local.length!==3||!anchor.local.every(Number.isFinite))return;
    const local=new THREE.Vector3(...anchor.local);
    const dimensions=object.userData.measureBoxSize as [number,number,number]|undefined;
    if(anchor.boxLocal&&dimensions)local.addScalar(.5).multiply(new THREE.Vector3(...dimensions));
    return {anchor,mesh:object,local,point:local.clone().applyMatrix4(object.matrixWorld)};
   }
   return found.get(key(anchor))??(anchor.mesh===undefined?corners.find(c=>c.anchor.unit===anchor.unit&&c.anchor.part===anchor.part&&c.anchor.vertex===anchor.vertex):undefined);
  }
  const ids=new Set(measurements.map(item=>item.id));
  for(const [id,item] of Array.from(saved)){
   if(ids.has(id))continue;
   item.label.remove();
   item.line.removeFromParent();
   item.line.geometry.dispose();
   saved.delete(id);
  }
  for(const entry of measurements){
   let item=saved.get(entry.id);
   if(!item){
    const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
    const line=new THREE.Line(geometry,lineMaterial);
    line.frustumCulled=false;
    line.renderOrder=100;
    marks.add(line);
    const label=document.createElement('div'),select=document.createElement('button'),remove=document.createElement('button');
    label.className='dj-reference-dimension-tag';
    select.type=remove.type='button';
    select.onclick=()=>{
     const current=saved.get(entry.id);
     if(events.edit&&current?.from&&current.to){
      const a=current.from,b=current.to;
      const pa=a.local.clone().applyMatrix4(a.mesh.matrixWorld),pb=b.local.clone().applyMatrix4(b.mesh.matrixWorld);
      const delta=pb.sub(pa);
      const rectangular=[a,b].every(v=>(!v.mesh.userData.measureVertices||v.mesh.userData.measureBoxSize)&&!v.mesh.userData.measureSurfaceOnly);
      if(events.edit({id:entry.id,from:a.anchor,to:b.anchor,delta:delta.toArray() as [number,number,number],distance:delta.length(),rectangular})){
       remove.hidden=true;return;
      }
     }
     const open=remove.hidden;
     overlay.querySelectorAll<HTMLButtonElement>('.dj-reference-delete-dimension').forEach(button=>{button.hidden=true;});
     remove.hidden=!open;
    };
    remove.className='dj-reference-delete-dimension';
    remove.textContent='Delete';
    remove.setAttribute('aria-label','Delete measurement');
    remove.hidden=true;
    remove.onclick=()=>events.remove(entry.id);
    label.append(select,remove);
    overlay.append(label);
    item={line,label};
    saved.set(entry.id,item);
   }
   item.from=resolve(entry.from);
   item.to=resolve(entry.to);
  }
  const pending=current&&resolve(current.anchor);
  current=pending;
  hover=undefined;
  paint();
 }
 function pointAt(mesh:THREE.Mesh,world:THREE.Vector3):Corner|undefined{
  const base=meshAnchors.get(mesh);if(!base)return;
  const local=mesh.worldToLocal(world.clone());
  const dimensions=mesh.userData.measureBoxSize as [number,number,number]|undefined;
  const normalized=dimensions?local.clone().divide(new THREE.Vector3(...dimensions)).subScalar(.5):local;
  const anchor={...base,local:normalized.toArray() as [number,number,number],...(dimensions?{boxLocal:true}:{})};
  return {anchor,mesh,local,point:world.clone()};
 }
 function snap(cursor:THREE.Vector2,width:number,height:number,radius:number,mode:MeasureMode='smart',viewCamera:THREE.Camera=camera){
  const nearby:{corner:Corner;x:number;y:number;distance:number}[]=[];
  if(mode!=='free')for(const corner of corners){
   corner.point.copy(corner.local).applyMatrix4(corner.mesh.matrixWorld);
   projected.copy(corner.point).project(viewCamera);
   if(projected.z < -1||projected.z > 1)continue;
   const distance=Math.hypot((projected.x-cursor.x)*width/2,(projected.y-cursor.y)*height/2);
   if(distance<=radius)nearby.push({corner,x:projected.x,y:projected.y,distance});
  }
  nearby.sort((a,b)=>a.distance-b.distance);
  for(const {corner,x,y} of nearby){
   ray.setFromCamera(ndc.set(x,y),viewCamera);
   const closest=ray.intersectObjects(meshes,false)[0];
   if(!closest||closest.distance>=ray.ray.origin.distanceTo(corner.point)-.01)return corner;
  }
  if(mode==='corners')return;
  ray.setFromCamera(cursor,viewCamera);
  const hit=ray.intersectObjects(meshes,false)[0];
  if(!hit||!(hit.object instanceof THREE.Mesh))return;
  const mesh=hit.object;
  if(mode==='smart'){
   // Snap against the actual drawn perimeter/feature edges, not tessellation diagonals.
   const candidate=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
   let best=radius*.6,bestPoint:THREE.Vector3|undefined;
   for(const child of mesh.children){
    if(!(child instanceof THREE.LineSegments))continue;
    const position=child.geometry.getAttribute('position');
    if(!position||position.count>100000)continue;
    for(let i=0;i+1<position.count;i+=2){
     a.fromBufferAttribute(position,i).applyMatrix4(child.matrixWorld);b.fromBufferAttribute(position,i+1).applyMatrix4(child.matrixWorld);
     ray.ray.distanceSqToSegment(a,b,undefined,candidate);
     projected.copy(candidate).project(viewCamera);
     if(projected.z< -1||projected.z>1)continue;
     const distance=Math.hypot((projected.x-cursor.x)*width/2,(projected.y-cursor.y)*height/2);
     if(distance>=best)continue;
     // Keep the edge candidate near the hit surface; reject hidden rear edges.
     if(Math.abs(candidate.distanceTo(ray.ray.origin)-hit.distance)>Math.max(1,viewCamera.position.distanceTo(hit.point)*.02))continue;
     best=distance;bestPoint=candidate.clone();
    }
   }
   if(bestPoint){
    projected.copy(bestPoint).project(viewCamera);ray.setFromCamera(ndc.set(projected.x,projected.y),viewCamera);
    const closest=ray.intersectObjects(meshes,false)[0];
    if(!closest||closest.distance>=ray.ray.origin.distanceTo(bestPoint)-.05)return pointAt(mesh,bestPoint);
   }
  }
  return pointAt(mesh,hit.point);
 }
 function reportAnchor(anchor:CornerAnchor):THREE.Vector3|undefined{
  if(anchor.local){
   const object=meshByKey.get(meshKey(anchor));if(!object||anchor.local.length!==3||!anchor.local.every(Number.isFinite))return;
   const local=new THREE.Vector3(...anchor.local),dimensions=object.userData.measureBoxSize as [number,number,number]|undefined;
   if(anchor.boxLocal&&dimensions)local.addScalar(.5).multiply(new THREE.Vector3(...dimensions));
   return local.applyMatrix4(object.matrixWorld);
  }
  const corner=corners.find(c=>key(c.anchor)===key(anchor))??(anchor.mesh===undefined?corners.find(c=>c.anchor.unit===anchor.unit&&c.anchor.part===anchor.part&&c.anchor.vertex===anchor.vertex):undefined);
  return corner?.local.clone().applyMatrix4(corner.mesh.matrixWorld);
 }
 function pick(corner:Corner){
  hover=undefined;
  if(!current){
   current=corner;
   events.update(null,true);
  }else if(current.point.distanceTo(corner.point)>1e-6){
   const distance=offset(current.point,corner.point);
   events.add(current.anchor,corner.anchor);
   current=undefined;
   events.update(distance,false);
  }
  paint();
 }
 function layout(){
  for(const item of Array.from(saved.values())){
   const {from,to,line,label}=item;
   line.visible=Boolean(from&&to);
   label.hidden=!from||!to;
   if(!from||!to)continue;
   const a=from.point.copy(from.local).applyMatrix4(from.mesh.matrixWorld);
   const b=to.point.copy(to.local).applyMatrix4(to.mesh.matrixWorld);
   paintLine(line,a,b);
   projected.copy(a).lerp(b,.5).project(camera);
   label.hidden=projected.z < -1||projected.z > 1||Math.abs(projected.x)>1||Math.abs(projected.y)>1;
   if(label.hidden)continue;
   label.style.left=((projected.x+1)*50)+'%';
   label.style.top=((1-projected.y)*50)+'%';
   const button=label.firstElementChild!;
   const d=offset(a,b);
   const value=shelfMm(d.distance)+' mm';
   (button as HTMLButtonElement).title='X '+shelfMm(d.x)+' · Y '+shelfMm(d.y)+' · Z '+shelfMm(d.z)+' mm'+(events.edit?' — Click to edit dimension':'');
   if(button.textContent!==value)button.textContent=value;
  }
 }
 return {refresh,clear,snap,pick,layout,reportAnchor,reportSpans(ids:string[]){
  const selected=new Set(ids);
  return Array.from(saved.entries()).flatMap(([id,item])=>{
   if(!selected.has('saved:'+id)||!item.from||!item.to)return [];
   const from=item.from.local.clone().applyMatrix4(item.from.mesh.matrixWorld),to=item.to.local.clone().applyMatrix4(item.to.mesh.matrixWorld);
   return [{id:'saved:'+id,label:shelfMm(from.distanceTo(to))+' mm',from,to}];
  });
 },setVisible(visible:boolean){
  const previous=marks.visible;
  marks.visible=visible;
  return ()=>{marks.visible=previous;};
 },hover(point?:Corner){
  if(hover===point||hover&&point&&hover.mesh===point.mesh&&hover.point.distanceToSquared(point.point)<1e-8)return false;
  hover=point;
  if(current)events.update(hover?offset(current.point,hover.point):null,true);
  paint();
  return true;
 },dispose(){
  previewGeometry.dispose();hoverGeometry.dispose();
  for(const item of Array.from(saved.values())){item.line.geometry.dispose();item.label.remove();}
  lineMaterial.dispose();pointMaterial.dispose();
 }};
}


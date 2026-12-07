import * as THREE from 'three';
import {shelfMm,type CornerAnchor,type DrawingMeasure} from '../../../lib/quickDrawings';
export type CornerDistance={distance:number;x:number;y:number;z:number};
const boxCorners=[-.5,.5].flatMap(x=>[-.5,.5].flatMap(y=>[-.5,.5].map(z=>new THREE.Vector3(x,y,z))));
type Corner={anchor:CornerAnchor;mesh:THREE.Mesh;local:THREE.Vector3;point:THREE.Vector3};
const key=({unit,part,vertex}:CornerAnchor)=>[unit,part,vertex].join(':');
const offset=(a:THREE.Vector3,b:THREE.Vector3):CornerDistance=>({distance:a.distanceTo(b),x:Math.abs(a.x-b.x),y:Math.abs(a.y-b.y),z:Math.abs(a.z-b.z)});

export function createCornerMeasure(scene:THREE.Scene,camera:THREE.Camera,overlay:HTMLElement,events:{
 update:(value:CornerDistance|null,started:boolean)=>void; add:(from:CornerAnchor,to:CornerAnchor)=>void; remove:(id:string)=>void;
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
  build.updateMatrixWorld(true);
  build.traverse(object=>{
   if(!(object instanceof THREE.Mesh)||!object.material.visible||object.userData.measurePart===undefined)return;
   meshes.push(object);
   const vertices=(object.userData.measureVertices as THREE.Vector3[]|undefined)??boxCorners;
   vertices.forEach((local,vertex)=>{
    corners.push({anchor:{unit:object.userData.measureUnit,part:object.userData.measurePart,vertex},mesh:object,local,point:local.clone().applyMatrix4(object.matrixWorld)});
   });
  });
  const found=new Map(corners.map(corner=>[key(corner.anchor),corner]));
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
   item.from=found.get(key(entry.from));
   item.to=found.get(key(entry.to));
  }
  const pending=current&&found.get(key(current.anchor));
  current=pending;
  hover=undefined;
  paint();
 }
 function snap(cursor:THREE.Vector2,width:number,height:number,radius:number){
  const nearby:{corner:Corner;x:number;y:number;distance:number}[]=[];
  for(const corner of corners){
   projected.copy(corner.point).project(camera);
   if(projected.z < -1||projected.z > 1)continue;
   const distance=Math.hypot((projected.x-cursor.x)*width/2,(projected.y-cursor.y)*height/2);
   if(distance<=radius)nearby.push({corner,x:projected.x,y:projected.y,distance});
  }
  nearby.sort((a,b)=>a.distance-b.distance);
  for(const {corner,x,y} of nearby){
   ray.setFromCamera(ndc.set(x,y),camera);
   const closest=ray.intersectObjects(meshes,false)[0];
   if(!closest||closest.distance>=ray.ray.origin.distanceTo(corner.point)-.01)return corner;
  }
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
   const value=shelfMm(a.distanceTo(b))+' mm';
   if(button.textContent!==value)button.textContent=value;
  }
 }
 return {refresh,clear,snap,pick,layout,setVisible(visible:boolean){
  const previous=marks.visible;
  marks.visible=visible;
  return ()=>{marks.visible=previous;};
 },hover(point?:Corner){
  if(hover===point)return false;
  hover=point;
  paint();
  return true;
 },dispose(){
  previewGeometry.dispose();hoverGeometry.dispose();
  for(const item of Array.from(saved.values())){item.line.geometry.dispose();item.label.remove();}
  lineMaterial.dispose();pointMaterial.dispose();
 }};
}

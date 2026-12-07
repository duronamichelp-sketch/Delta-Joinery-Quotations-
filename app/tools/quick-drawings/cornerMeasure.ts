import * as THREE from 'three';

export type CornerDistance={distance:number;x:number;y:number;z:number};
const boxCorners=[-.5,.5].flatMap(x=>[-.5,.5].flatMap(y=>[-.5,.5].map(z=>new THREE.Vector3(x,y,z))));

export function createCornerMeasure(scene:THREE.Scene,camera:THREE.Camera,onUpdate:(value:CornerDistance|null,started:boolean)=>void){
 const markers=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
 const lineGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
 const points=new THREE.Points(markers,new THREE.PointsMaterial({color:'#ffdf68',size:10,sizeAttenuation:false,depthTest:false,depthWrite:false}));
 const line=new THREE.Line(lineGeometry,new THREE.LineBasicMaterial({color:'#ffdf68',depthTest:false,depthWrite:false}));
 points.renderOrder=101;
 line.renderOrder=100;
 points.frustumCulled=line.frustumCulled=false;
 scene.add(points,line);
 let start:THREE.Vector3|undefined;
 let end:THREE.Vector3|undefined;
 let hover:THREE.Vector3|undefined;
 let meshes:THREE.Mesh[]=[];
 let corners:THREE.Vector3[]=[];
 const ray=new THREE.Raycaster();
 const projected=new THREE.Vector3();
 const ndc=new THREE.Vector2();

 function paint(){
  const marked=[start,end,hover].filter((point):point is THREE.Vector3=>Boolean(point));
  marked.forEach((point,index)=>markers.attributes.position.setXYZ(index,point.x,point.y,point.z));
  markers.setDrawRange(0,marked.length);
  markers.attributes.position.needsUpdate=true;
  const target=end??hover;
  line.visible=Boolean(start&&target);
  if(start&&target){
   lineGeometry.attributes.position.setXYZ(0,start.x,start.y,start.z);
   lineGeometry.attributes.position.setXYZ(1,target.x,target.y,target.z);
   lineGeometry.attributes.position.needsUpdate=true;
  }
 }
 function clear(){
  start=end=hover=undefined;
  paint();
  onUpdate(null,false);
 }
 function refresh(build:THREE.Group){
  meshes=[];
  build.updateMatrixWorld(true);
  build.traverse(object=>{
   if(object instanceof THREE.Mesh&&object.material.visible)meshes.push(object);
  });
  const unique=new Map<string,THREE.Vector3>();
  for(const mesh of meshes)for(const vertex of boxCorners){
   const point=vertex.clone().applyMatrix4(mesh.matrixWorld);
   // Merge coincident vertices at panel joints without rounding the coordinates used for measurement.
   const key=point.toArray().map(value=>Math.round(value*1e6)).join(':');
   if(!unique.has(key))unique.set(key,point);
  }
  corners=Array.from(unique.values());
  clear();
 }
 function snap(cursor:THREE.Vector2,width:number,height:number,radius:number){
  const nearby:{point:THREE.Vector3;x:number;y:number;distance:number}[]=[];
  for(const point of corners){
   projected.copy(point).project(camera);
   if(projected.z < -1||projected.z > 1)continue;
   const distance=Math.hypot((projected.x-cursor.x)*width/2,(projected.y-cursor.y)*height/2);
   if(distance<=radius)nearby.push({point,x:projected.x,y:projected.y,distance});
  }
  nearby.sort((a,b)=>a.distance-b.distance);
  for(const {point,x,y} of nearby){
   ray.setFromCamera(ndc.set(x,y),camera);
   const closest=ray.intersectObjects(meshes,false)[0];
   // A selected point may lie precisely on an edge, where the ray can miss its face.
   if(!closest||closest.distance>=ray.ray.origin.distanceTo(point)-.01)return point;
  }
 }
 function pick(point:THREE.Vector3){
  hover=undefined;
  if(!start||end){
   start=point;
   end=undefined;
   onUpdate(null,true);
  }else if(start.distanceTo(point)>1e-6){
   end=point;
   onUpdate({distance:start.distanceTo(point),x:Math.abs(start.x-point.x),y:Math.abs(start.y-point.y),z:Math.abs(start.z-point.z)},true);
  }
  paint();
 }
 paint();
 return {refresh,clear,snap,pick,setVisible(visible:boolean){
  const previousLine=line.visible,previousPoints=points.visible;
  line.visible=previousLine&&visible;
  points.visible=previousPoints&&visible;
  return ()=>{line.visible=previousLine;points.visible=previousPoints;};
 },hover(point?:THREE.Vector3){
  if(hover===point)return false;
  hover=point;
  paint();
  return true;
 },dispose(){
  markers.dispose();
  lineGeometry.dispose();
  points.material.dispose();
  line.material.dispose();
 }};
}

import * as THREE from 'three';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {STLExporter} from 'three/examples/jsm/exporters/STLExporter.js';
import {buildFreeAsset,disposeFreeAsset,defaultPart,validateFreeBuild,type FreeBuildAsset,type FreePart,type Vec3} from './freeBuild';

import {MAX_IMPORT_TRIANGLES} from './freeBuildMesh';
export const MAX_IMPORT_BYTES=25*1024*1024;
export function importModel(data:ArrayBuffer,filename:string,id:string,unitScale=1,axis:'z'|'y'='z'):FreePart{
 if(!data.byteLength||data.byteLength>MAX_IMPORT_BYTES)throw new Error('Choose a model file under 25 MB.');
 if(!Number.isFinite(unitScale)||unitScale<=0)throw new Error('Invalid model units.');
 const ext=filename.split('.').pop()?.toLowerCase();
 if(ext!=='stl'&&ext!=='obj')throw new Error('Supported formats: STL and OBJ.');
 if(ext==='stl'){
  if(data.byteLength<84)throw new Error('Invalid STL file.');
  const count=new DataView(data).getUint32(80,true);
  const binary=84+count*50===data.byteLength;
  if(binary&&count>MAX_IMPORT_TRIANGLES)throw new Error('Model exceeds 50,000 triangles; simplify the mesh before import.');
  if(!binary){
   const prefix=new TextDecoder().decode(data.slice(0,16));
   if(!prefix.startsWith('solid'))throw new Error('Invalid or truncated binary STL.');
   const matches=new TextDecoder().decode(data).match(/\bfacet\s+normal\b/g);
   if(!matches||matches.length>MAX_IMPORT_TRIANGLES)throw new Error('Invalid or oversized ASCII STL.');
  }
 }
 const root=ext==='stl'?new THREE.Mesh(new STLLoader().parse(data)):new OBJLoader().parse(new TextDecoder().decode(data));
 root.updateMatrixWorld(true);
 const coords:number[]=[];const box=new THREE.Box3(),v=new THREE.Vector3();
 try{
  root.traverse(o=>{
   if(!(o as THREE.Mesh).isMesh)return;
   const g=(o as THREE.Mesh).geometry as THREE.BufferGeometry, pos=g.getAttribute('position'),index=g.getIndex();
   if(!pos||pos.itemSize!==3)return;
   const count=index?index.count:pos.count;
   if(count%3||coords.length/9+count/3>MAX_IMPORT_TRIANGLES)throw new Error('Model exceeds 50,000 triangles; simplify the mesh before import.');
   for(let i=0;i<count;i++){
    v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld);
    if(axis==='z')v.set(v.x,v.z,-v.y);
    v.multiplyScalar(unitScale);
    if(![v.x,v.y,v.z].every(Number.isFinite))throw new Error('Model contains invalid coordinates.');
    box.expandByPoint(v);coords.push(v.x,v.y,v.z);
   }
  });
  const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  const dims=size.toArray() as Vec3;
  if(!coords.length||dims.some(n=>!Number.isFinite(n)||n<.05||n>10000))throw new Error('The model must have three non-zero dimensions between 0.05 and 10,000 mm.');
  const c=center.toArray();
  const vertices=coords.map((x,i)=>Math.round((x-c[i%3])/dims[i%3]*1e7)/1e7);
  return {...defaultPart(id,filename.replace(/\.[^.]+$/,'').slice(0,100)||'Imported model'),size:dims,material:'plastic',mesh:{format:ext,vertices}};
 }finally{root.traverse(o=>{const drawable=o as THREE.Mesh;if(drawable.isMesh||(o as THREE.Line).isLine||(o as THREE.Points).isPoints){drawable.geometry.dispose();for(const m of Array.isArray(drawable.material)?drawable.material:[drawable.material])m.dispose();}});}
}
export type MeshCheck={triangles:number;boundaryEdges:number;nonManifoldEdges:number;degenerate:number};
export function checkTriangles(positions:THREE.BufferAttribute|THREE.InterleavedBufferAttribute):MeshCheck{
 const edges=new Map<string,{count:number;direction:number}>(),result={triangles:positions.count/3,boundaryEdges:0,nonManifoldEdges:0,degenerate:0};
 const key=(i:number)=>[positions.getX(i),positions.getY(i),positions.getZ(i)].map(x=>Math.round(x*10000)).join(',');
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 for(let i=0;i<positions.count;i+=3){
  const k=[key(i),key(i+1),key(i+2)];
  a.fromBufferAttribute(positions,i);b.fromBufferAttribute(positions,i+1);c.fromBufferAttribute(positions,i+2);
  if(new Set(k).size!==3||b.sub(a).cross(c.sub(a)).lengthSq()<1e-14){result.degenerate++;continue;}
  for(let j=0;j<3;j++){const x=k[j],y=k[(j+1)%3],forward=x<y,e=forward?x+'|'+y:y+'|'+x;const n=edges.get(e)??{count:0,direction:0};n.count++;n.direction+=forward?1:-1;edges.set(e,n);}
 }
 edges.forEach(n=>{if(n.count===1)result.boundaryEdges++;else if(n.count!==2||n.direction!==0)result.nonManifoldEdges++;});
 return result;
}
// Export a single part, positioned on Z=0, in printer (Z-up) millimetres.
// Assembly overlap and blind-bore preview geometry are not Boolean solids.
export function preparePrint(asset:FreeBuildAsset,part:FreePart){
 const error=validateFreeBuild({...asset,parts:[{...part,weldTo:undefined}]});if(error)throw new Error(error);
 if(part.holes.some(b=>b.depth>0&&b.depth<part.size[2]))throw new Error('Blind bores need solid-union processing before print export.');
 const root=buildFreeAsset({...asset,parts:[{...part,position:[0,0,0],moving:false,weldTo:undefined}]});
 const list:number[]=[];
 try{
  root.updateMatrixWorld(true);
  root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const g=o.geometry as THREE.BufferGeometry,p=g.getAttribute('position'),idx=g.getIndex(),v=new THREE.Vector3();
   for(let i=0;i<(idx?idx.count:p.count);i++){v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);list.push(v.x,-v.z,v.y);}
  });
 }finally{disposeFreeAsset(root);}
 if(!list.length)throw new Error('No printable geometry.');
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(list,3));geom.computeBoundingBox();
 const bounds=geom.boundingBox!,size=bounds.getSize(new THREE.Vector3()).toArray() as Vec3;
 geom.translate(-bounds.min.x,-bounds.min.y,-bounds.min.z);geom.computeVertexNormals();
 const check=checkTriangles(geom.getAttribute('position'));
 return {geom,size,check};
}
export function exportPrintSTL(asset:FreeBuildAsset,part:FreePart){
 const {geom,check}=preparePrint(asset,part);
 try{
  if(check.boundaryEdges||check.nonManifoldEdges||check.degenerate)throw new Error('Mesh is open, non-manifold or degenerate. Repair before exporting for print.');
  const mesh=new THREE.Mesh(geom);try{return new STLExporter().parse(mesh,{binary:true});}finally{(mesh.material as THREE.Material).dispose();}
 }finally{geom.dispose();}
}

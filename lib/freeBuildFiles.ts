import * as THREE from 'three';
import {buildFreeAsset,disposeFreeAsset,validateFreeBuild,defaultPart,buildMaterials,freeShapes,type FreeBuildAsset,type FreePart,type Vec3} from './freeBuild';
export function parseCabtrixAsset(text:string):FreeBuildAsset{
 const f=JSON.parse(text),a=f?.format==='cabtrix-free-build'&&f.version===1?f.asset:f;
 const vec=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 if(!a||typeof a.id!=='string'||typeof a.name!=='string'||!Array.isArray(a.parts)||a.parts.length>100||!a.motion||!['fixed','slide','rotate'].includes(a.motion.kind)||![0,1,2].includes(a.motion.axis)||!vec(a.motion.pivot)||!Number.isFinite(a.motion.amount))throw Error('This is not a supported CABTRIX Free Build file.');
 if(a.parts.some((p:FreePart)=>!p||typeof p.id!=='string'||typeof p.name!=='string'||!Object.prototype.hasOwnProperty.call(freeShapes,p.shape)||!Object.prototype.hasOwnProperty.call(buildMaterials,p.material)||!vec(p.size)||!vec(p.position)||!vec(p.rotation)||!Array.isArray(p.holes)||p.holes.some(b=>!b||typeof b.id!=='string'||![b.x,b.y,b.diameter,b.depth].every(Number.isFinite))))throw Error('The file contains invalid part data.');
 if(new Set(a.parts.map((p:FreePart)=>p.id)).size!==a.parts.length)throw Error('Duplicate part identifiers.');
 const err=validateFreeBuild(a);if(err)throw Error(err);return a;
}
export function serializeCabtrixAsset(a:FreeBuildAsset){return JSON.stringify({format:'cabtrix-free-build',version:1,units:'mm',asset:a},null,2);}
export function meshPartFromGeometry(g:THREE.BufferGeometry,id:string,name:string):FreePart{
 const geo=g.index?g.toNonIndexed():g,attr=geo.getAttribute('position');
 if(!attr||attr.count<3||attr.count%3!==0||attr.count>120000)throw Error('Import a mesh with 40,000 triangles or fewer.');
 geo.computeBoundingBox();const b=geo.boundingBox!,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),dims=size.toArray() as Vec3;
 if(dims.some(n=>!Number.isFinite(n)||n<.05||n>10000))throw Error('The STL must have valid 3D dimensions between 0.05 and 10,000 mm.');
 const positions:number[]=[];for(let i=0;i<attr.count;i++)positions.push((attr.getX(i)-center.x)/size.x,(attr.getY(i)-center.y)/size.y,(attr.getZ(i)-center.z)/size.z);
 if(geo!==g)geo.dispose();return {...defaultPart(id,name),shape:'mesh',size:dims,mesh:positions,material:'pla'};
}
export function freeBuildPrintData(asset:FreeBuildAsset){
 const err=validateFreeBuild(asset);if(err)throw Error(err);
 const root=buildFreeAsset(asset,0),triangles:number[][]=[],edgeCounts=new Map<string,number>(),boxes:THREE.Box3[]=[];
 root.updateMatrixWorld(true);
 const v=new THREE.Vector3();
 const key=(a:number[])=>a.map(n=>Math.round(n*10000)).join(',');
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return;
  const g=o.geometry,position=g.getAttribute('position'),index=g.getIndex(),count=index?.count??position.count;
  boxes.push(new THREE.Box3().setFromObject(o));
  for(let i=0;i+2<count;i+=3){
   const ps=[0,1,2].map(j=>{const k=index?index.getX(i+j):i+j;return v.fromBufferAttribute(position,k).applyMatrix4(o.matrixWorld).toArray();});
   const keys=ps.map(key);if(new Set(keys).size<3)continue;
   const ab=new THREE.Vector3().fromArray(ps[1]).sub(new THREE.Vector3().fromArray(ps[0])),ac=new THREE.Vector3().fromArray(ps[2]).sub(new THREE.Vector3().fromArray(ps[0])),n=ab.cross(ac);
   if(n.lengthSq()<1e-14)continue;triangles.push([...n.normalize().toArray(),...ps.flat()]);
   for(let j=0;j<3;j++){const edge=[keys[j],keys[(j+1)%3]].sort().join('|');edgeCounts.set(edge,(edgeCounts.get(edge)??0)+1);}
  }
 });
 disposeFreeAsset(root);
 if(!triangles.length||triangles.length>1000000)throw Error('There is no printable geometry, or the model exceeds the export limit.');
 const warnings:string[]=[];
 if(Array.from(edgeCounts.values()).some(n=>n!==2))warnings.push('Some mesh edges are open or non-manifold. Repair the mesh in your slicer before printing.');
 if(asset.parts.some(p=>p.holes.some(h=>h.depth>0&&h.depth<p.size[2])))warnings.push('Blind bores create internal layered surfaces. Check and repair in the slicer.');
 if(boxes.some((a,i)=>boxes.slice(i+1).some(b=>{const q=a.clone().intersect(b).getSize(new THREE.Vector3());return q.x>.001&&q.y>.001&&q.z>.001;})))warnings.push('Solids may intersect. STL exports separate shells; use slicer repair/union if a single solid is needed.');
 const data=new ArrayBuffer(84+50*triangles.length),view=new DataView(data);view.setUint32(80,triangles.length,true);
 triangles.forEach((t,i)=>t.forEach((n,j)=>view.setFloat32(84+i*50+j*4,n,true)));
 return {data,warnings,triangles:triangles.length};
}

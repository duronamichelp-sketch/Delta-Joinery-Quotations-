import * as THREE from 'three';
import type {FreePart} from './freeBuild';
export const MAX_IMPORT_TRIANGLES=50000;
export type MeshData={format:'stl'|'obj';vertices:number[]};
export function validMesh(mesh:MeshData){
 return (mesh.format==='stl'||mesh.format==='obj')&&Array.isArray(mesh.vertices)&&mesh.vertices.length>=9&&mesh.vertices.length%9===0&&mesh.vertices.length<=MAX_IMPORT_TRIANGLES*9&&mesh.vertices.every(n=>Number.isFinite(n)&&Math.abs(n)<=.500001);
}
export function importedGeometry(p:FreePart){
 if(!p.mesh||!validMesh(p.mesh))throw new Error('Invalid imported mesh.');
 const g=new THREE.BufferGeometry();const v=new Float32Array(p.mesh.vertices.length);
 for(let i=0;i<v.length;i++)v[i]=p.mesh.vertices[i]*p.size[i%3];
 g.setAttribute('position',new THREE.BufferAttribute(v,3));g.computeVertexNormals();return g;
}

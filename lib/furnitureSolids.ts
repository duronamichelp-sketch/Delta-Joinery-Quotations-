import * as THREE from 'three';
import {validFurnitureProfile,type ProfilePoint} from './furnitureProfiles';
import {inspectMesh,repairMesh,commitMesh,meshForPart,type MeshEdit,type Face} from './freeBuildMesh';
import {degrees,type FreePart,type Vec3} from './freeBuild';
import {solidBoolean} from './freeBuildBoolean';
function ring(points:ProfilePoint[]){
 const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxX=Math.max(...points.map(p=>p[0])),maxY=Math.max(...points.map(p=>p[1]));
 if(!validFurnitureProfile(points.map(([x,y])=>[x-minX,y-minY]),maxX-minX,maxY-minY))throw Error('Use a simple, non-crossing profile with 3–64 vertices.');
 const area=points.reduce((s,[x,y],i)=>{const [a,b]=points[(i+1)%points.length];return s+x*b-y*a;},0);
 return area<0?points.slice().reverse():points.slice();
}
function solidFromRings(rings:Vec3[][],first:ProfilePoint[],last:ProfilePoint[]):MeshEdit{
 const n=first.length,m=rings.length,faces:Face[]=[];
 if(n!==last.length||rings.some(r=>r.length!==n)||m<2)throw Error('Profiles must have the same number of ordered vertices.');
 const caps=(p:ProfilePoint[])=>THREE.ShapeUtils.triangulateShape(p.map(v=>new THREE.Vector2(...v)),[]);
 caps(first).forEach(([a,b,c])=>faces.push([c,b,a]));
 caps(last).forEach(([a,b,c])=>faces.push([(m-1)*n+a,(m-1)*n+b,(m-1)*n+c]));
 for(let i=0;i<m-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)*n+(j+1)%n,d=(i+1)*n+j;faces.push([a,b,c],[a,c,d]);}
 const mesh=repairMesh({vertices:rings.flat(),faces});
 if(!inspectMesh(mesh).closed)throw Error('This profile creates an invalid or open solid. Adjust the vertices.');
 return mesh;
}
export function loftFurniture(part:FreePart,start:ProfilePoint[],end:ProfilePoint[],depth:number,offset:ProfilePoint=[0,0]){
 const a=ring(start),b=ring(end);
 if(a.length!==b.length||!Number.isFinite(depth)||depth<.05||depth>10000||!offset.every(Number.isFinite))throw Error('Use matching profiles and a positive loft depth.');
 const rings:Vec3[][]=[a.map(([x,y])=>[x,y,0]),b.map(([x,y])=>[x+offset[0],y+offset[1],depth])];
 return commitMesh(part,solidFromRings(rings,a,b));
}
export function sweepFurniture(part:FreePart,profile:ProfilePoint[],path:Vec3[]){
 const a=ring(profile);
 if(path.length<2||path.length>60||path.some(p=>p.length!==3||!p.every(Number.isFinite)))throw Error('Use 2–60 valid X,Y,Z path points.');
 const centers=path.map(p=>new THREE.Vector3(...p)),segments=centers.slice(1).map((p,i)=>p.clone().sub(centers[i]));
 const radius=Math.max(...a.map(p=>Math.hypot(...p)));
 if(segments.some(d=>d.length()<Math.max(.05,radius*.15)))throw Error('Path points are too close for this profile.');
 const dirs=segments.map(d=>d.clone().normalize()),tangents=centers.map((_,i)=>i===0?dirs[0]:i===centers.length-1?dirs[dirs.length-1]:dirs[i-1].clone().add(dirs[i]).normalize());
 if(tangents.some(t=>t.length()<.9)||dirs.some((d,i)=>i>0&&d.dot(dirs[i-1])<-.5))throw Error('Path turns too sharply. Add intermediate path points.');
 let normal=new THREE.Vector3(1,0,0);if(Math.abs(normal.dot(tangents[0]))>.9)normal.set(0,1,0);
 normal.addScaledVector(tangents[0],-normal.dot(tangents[0])).normalize();
 const rings:Vec3[][]=centers.map((p,i)=>{
  if(i)normal.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(tangents[i-1],tangents[i])).normalize();
  const binormal=tangents[i].clone().cross(normal).normalize();
  return a.map(([x,y])=>p.clone().addScaledVector(normal,x).addScaledVector(binormal,y).toArray() as Vec3);
 });
 return commitMesh(part,solidFromRings(rings,a,a));
}

function partBounds(p:FreePart){
 const box=new THREE.Box3(),euler=new THREE.Euler(...p.rotation.map(degrees) as Vec3),position=new THREE.Vector3(...p.position);
 for(const vertex of meshForPart(p).vertices)box.expandByPoint(new THREE.Vector3(...vertex).applyEuler(euler).add(position));
 return box;
}
export function trimFurniture(target:FreePart,tools:FreePart[]){
 let current=target,count=0;
 for(const tool of tools){
  if(tool.id===target.id)continue;
  const overlap=partBounds(current).intersect(partBounds(tool)).getSize(new THREE.Vector3());
  if(Math.min(overlap.x,overlap.y,overlap.z)<.001)continue;
  const before=Math.abs(inspectMesh(meshForPart(current)).volume);
  const next=solidBoolean(current,tool,'subtract'),after=Math.abs(inspectMesh(meshForPart(next)).volume);
  if(before-after>.001){current=next;count++;}
 }
 return {part:current,count};
}

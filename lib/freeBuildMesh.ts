import * as THREE from 'three';
import {buildFreeAsset,disposeFreeAsset,degrees,type FreePart,type Vec3,type FreeBuildAsset} from './freeBuild';

export type Face=[number,number,number];
export type MeshEdit={vertices:Vec3[];faces:Face[]};
export type MeshSelection={kind:'vertex'|'edge'|'face';ids:number[]};
export const EDIT_TRIANGLE_LIMIT=40000;
const mm=(v:number)=>Math.round(v*100000)/100000;
const vec=(p:Vec3)=>new THREE.Vector3(...p);
const triplet=(p:THREE.Vector3)=>p.toArray() as Vec3;
const key=(p:Vec3,t=.00001)=>p.map(n=>Math.round(n/t)).join(',');
const edgeKey=(a:number,b:number)=>a<b?a+':'+b:b+':'+a;
export function meshFromTriangles(positions:number[],tolerance=.00001):MeshEdit{
 const vertices:Vec3[]=[],faces:Face[]=[],weld=new Map<string,number>();
 for(let i=0;i+8<positions.length;i+=9){
  const face: number[]=[];
  for(let j=0;j<3;j++){const v=positions.slice(i+j*3,i+j*3+3) as Vec3,k=key(v,tolerance);let id=weld.get(k);if(id===undefined){id=vertices.length;vertices.push(v);weld.set(k,id);}face.push(id);}
  faces.push(face as Face);
 }
 return {vertices,faces};
}
export function geometryTriangles(g:THREE.BufferGeometry,matrix?:THREE.Matrix4){
 const p=g.getAttribute('position'),index=g.getIndex(),out:number[]=[],v=new THREE.Vector3();
 if(!p)return out;for(let i=0;i<(index?.count??p.count);i++){v.fromBufferAttribute(p,index?index.getX(i):i);if(matrix)v.applyMatrix4(matrix);out.push(v.x,v.y,v.z);}
 return out;
}
export function meshForPart(p:FreePart):MeshEdit{
 if(p.shape==='mesh')return meshFromTriangles((p.mesh??[]).map((n,i)=>n*p.size[i%3]));
 const a:FreeBuildAsset={id:'edit',name:'edit',parts:[{...p,position:[0,0,0],rotation:[0,0,0],moving:false,weldTo:undefined}],motion:{kind:'fixed',axis:1,amount:0,pivot:[0,0,0]}};
 const root=buildFreeAsset(a);root.updateMatrixWorld(true);const positions:number[]=[];
 root.traverse(m=>{if(m instanceof THREE.Mesh)geometryTriangles(m.geometry,m.matrixWorld).forEach(v=>positions.push(v));});disposeFreeAsset(root);
 return meshFromTriangles(positions);
}
export function commitMesh(p:FreePart,m:MeshEdit):FreePart{
 if(!m.faces.length||m.faces.length>200000)throw Error('Use 1–200,000 triangles per mesh.');
 const referenced=Array.from(new Set(m.faces.flat())),box=new THREE.Box3();
 referenced.forEach(i=>{const v=m.vertices[i];if(!v||!v.every(Number.isFinite))throw Error('Invalid mesh coordinates.');box.expandByPoint(vec(v));});
 const center=box.getCenter(new THREE.Vector3()),size=triplet(box.getSize(new THREE.Vector3()));
 if(size.some(n=>n<.05||n>10000))throw Error('Mesh dimensions must be 0.05–10,000 mm in each axis.');
 const shift=center.clone().applyEuler(new THREE.Euler(...p.rotation.map(degrees) as Vec3)),position=triplet(vec(p.position).add(shift));
 const mesh=m.faces.flatMap(f=>f.flatMap(i=>m.vertices[i].map((n,j)=>(n-center.getComponent(j))/size[j])));
 return {...p,shape:'mesh',size,position,mesh,holes:[],profile:undefined};
}
function edges(m:MeshEdit){
 const map=new Map<string,{face:number;a:number;b:number}[]>();
 m.faces.forEach((f,i)=>{for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=edgeKey(a,b),v=map.get(k)??[];v.push({face:i,a,b});map.set(k,v);}});
 return map;
}
const faceNormal=(m:MeshEdit,f:Face)=>vec(m.vertices[f[1]]).sub(vec(m.vertices[f[0]])).cross(vec(m.vertices[f[2]]).sub(vec(m.vertices[f[0]])));
export function inspectMesh(m:MeshEdit){
 let degenerate=0,volume=0;
 for(const f of m.faces){const [a,b,c]=f.map(i=>vec(m.vertices[i]));if(new Set(f).size!==3||b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-14)degenerate++;volume+=a.dot(b.clone().cross(c))/6;}
 const edgeList=Array.from(edges(m).values()),boundary=edgeList.filter(v=>v.length===1).length,nonManifold=edgeList.filter(v=>v.length>2).length,flipped=edgeList.filter(v=>v.length===2&&v[0].a===v[1].a).length;
 return {vertices:m.vertices.length,faces:m.faces.length,boundary,nonManifold,degenerate,flipped,volume,closed:!boundary&&!nonManifold&&!degenerate&&!flipped&&Math.abs(volume)>1e-8};
}
export function repairMesh(m:MeshEdit):MeshEdit{
 // Weld duplicate coordinates, remove zero-area/duplicate triangles and consistently orient each connected shell.
 const welded=meshFromTriangles(m.faces.flatMap(f=>f.flatMap(i=>m.vertices[i])));
 const seen=new Set<string>(),faces=welded.faces.filter(f=>{const k=[...f].sort((a,b)=>a-b).join(',');if(seen.has(k)||new Set(f).size!==3||faceNormal(welded,f).lengthSq()<1e-14)return false;seen.add(k);return true;});
 const result={vertices:welded.vertices,faces:faces.map(f=>[...f] as Face)},map=edges(result),visited=new Set<number>(),shells:number[][]=[];
 for(let seed=0;seed<faces.length;seed++){
  if(visited.has(seed))continue;const stack=[seed],component:number[]=[];visited.add(seed);
  while(stack.length){const i=stack.pop()!,f=result.faces[i];component.push(i);for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],adj=map.get(edgeKey(a,b));if(adj?.length!==2)continue;const n=adj.find(v=>v.face!==i)!.face;if(visited.has(n))continue;const nf=result.faces[n],same=nf.some((v,k)=>v===a&&nf[(k+1)%3]===b);if(same)result.faces[n]=[nf[0],nf[2],nf[1]];visited.add(n);stack.push(n);}}
  shells.push(component);
  const volume=component.reduce((sum,i)=>{const [a,b,c]=result.faces[i].map(k=>vec(result.vertices[k]));return sum+a.dot(b.cross(c))/6;},0);
  if(volume<0)component.forEach(i=>{const f=result.faces[i];result.faces[i]=[f[0],f[2],f[1]];});
 }
 // A fully enclosed void must face inward; disjoint outer shells face outward.
 if(shells.length>1){
  const axis=new THREE.Vector3(1,.371,.217).normalize(),hit=new THREE.Vector3();
  for(const shell of shells){
   const origin=vec(result.vertices[result.faces[shell[0]][0]]),ray=new THREE.Ray(origin,axis);let nesting=0;
   for(const other of shells){if(other===shell)continue;const hits:number[]=[];
    for(const f of other){const [a,b,c]=result.faces[f].map(k=>vec(result.vertices[k]));if(ray.intersectTriangle(a,b,c,false,hit)){const dist=hit.distanceTo(origin);if(dist>1e-6&&!hits.some(d=>Math.abs(d-dist)<1e-6))hits.push(dist);}}
    if(hits.length%2)nesting++;
   }
   if(nesting%2)shell.forEach(i=>{const f=result.faces[i];result.faces[i]=[f[0],f[2],f[1]];});
  }
 }
 return result;
}
export function coplanarRegion(m:MeshEdit,seed:number){
 const f=m.faces[seed];if(!f)return [];const normal=faceNormal(m,f).normalize(),origin=vec(m.vertices[f[0]]),map=edges(m),selected=new Set<number>([seed]),queue=[seed];
 while(queue.length){const i=queue.pop()!,v=m.faces[i];for(let j=0;j<3;j++)for(const n of map.get(edgeKey(v[j],v[(j+1)%3]))??[]){if(selected.has(n.face))continue;const face=m.faces[n.face];if(faceNormal(m,face).normalize().dot(normal)>.9999&&face.every(k=>Math.abs(vec(m.vertices[k]).sub(origin).dot(normal))<.001)){selected.add(n.face);queue.push(n.face);}}}
 return Array.from(selected);
}
export function pickMesh(m:MeshEdit,faceIndex:number,point:Vec3,kind:MeshSelection['kind'],region=true):MeshSelection{
 const face=m.faces[faceIndex];if(!face)return {kind,ids:[]};if(kind==='face')return {kind,ids:region?coplanarRegion(m,faceIndex):[faceIndex]};
 const p=vec(point);if(kind==='vertex')return {kind,ids:[face.slice().sort((a,b)=>vec(m.vertices[a]).distanceToSquared(p)-vec(m.vertices[b]).distanceToSquared(p))[0]]};
 const line=new THREE.Line3(),nearest=new THREE.Vector3();const pairs=face.map((a,i)=>[a,face[(i+1)%3]]).sort((a,b)=>{const distance=(e:number[])=>{line.set(vec(m.vertices[e[0]]),vec(m.vertices[e[1]]));line.closestPointToPoint(p,true,nearest);return nearest.distanceToSquared(p);};return distance(a)-distance(b);});return {kind,ids:pairs[0]};
}
export function selectionVertices(m:MeshEdit,s:MeshSelection){return s.kind==='face'?Array.from(new Set(s.ids.flatMap(i=>m.faces[i]??[]))):s.ids;}
export function moveSelection(m:MeshEdit,s:MeshSelection,delta:Vec3):MeshEdit{
 const ids=new Set(selectionVertices(m,s));if(!ids.size)throw Error('Pick a mesh vertex, edge or face first.');
 return {...m,vertices:m.vertices.map((v,i)=>ids.has(i)?v.map((n,j)=>mm(n+delta[j])) as Vec3:v)};
}
export function extrudeRegion(m:MeshEdit,ids:number[],distance:number,inset=0):MeshEdit{
 if(!ids.length||(!distance&&!inset)||!Number.isFinite(distance)||inset<0||inset>=.95)throw Error('Select a planar face and enter an extrusion distance or inset.');
 const group=new Set(ids),normal=faceNormal(m,m.faces[ids[0]]).normalize(),origin=vec(m.vertices[m.faces[ids[0]][0]]);
 if(ids.some(i=>!m.faces[i]||faceNormal(m,m.faces[i]).normalize().dot(normal)<.9999||m.faces[i].some(k=>Math.abs(vec(m.vertices[k]).sub(origin).dot(normal))>.005)))throw Error('Extrude or inset one coplanar connected face region at a time.');
 const used=Array.from(new Set(ids.flatMap(i=>m.faces[i]))),centroid=used.reduce((v,i)=>v.add(vec(m.vertices[i])),new THREE.Vector3()).divideScalar(used.length),vertices=m.vertices.map(v=>[...v] as Vec3),replacement=new Map<number,number>();
 for(const i of used){const point=vec(m.vertices[i]).lerp(centroid,inset).addScaledVector(normal,distance);replacement.set(i,vertices.length);vertices.push(triplet(point));}
 const faces=m.faces.filter((_,i)=>!group.has(i)).map(f=>[...f] as Face),boundary=edges(m);
 for(const i of ids){const f=m.faces[i];faces.push(f.map(k=>replacement.get(k)!) as Face);for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],adj=boundary.get(edgeKey(a,b))??[];if(adj.some(q=>q.face!==i&&group.has(q.face)))continue;const aa=replacement.get(a)!,bb=replacement.get(b)!;faces.push([a,b,bb],[a,bb,aa]);}}
 if(faces.length>EDIT_TRIANGLE_LIMIT)throw Error('This edit exceeds the 40,000-triangle interactive limit.');
 return {vertices,faces};
}
export function subdivideMesh(m:MeshEdit):MeshEdit{
 if(m.faces.length*4>EDIT_TRIANGLE_LIMIT)throw Error('Subdivision would exceed the 40,000-triangle interactive limit.');
 const vertices=m.vertices.map(v=>[...v] as Vec3),faces:Face[]=[],middle=new Map<string,number>();
 const mid=(a:number,b:number)=>{const k=edgeKey(a,b),existing=middle.get(k);if(existing!==undefined)return existing;const i=vertices.length;vertices.push(triplet(vec(vertices[a]).add(vec(vertices[b])).multiplyScalar(.5)));middle.set(k,i);return i;};
 for(const [a,b,c] of m.faces){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);faces.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}return {vertices,faces};
}
export function mirrorMesh(m:MeshEdit,axis:0|1|2){return {vertices:m.vertices.map(v=>v.map((n,i)=>i===axis?-n:n) as Vec3),faces:m.faces.map(f=>[f[0],f[2],f[1]] as Face)};}
export function smoothSelection(m:MeshEdit,s:MeshSelection,strength=.25){
 const ids=new Set(selectionVertices(m,s));if(!ids.size)throw Error('Select a mesh element first.');const neighbours=m.vertices.map(()=>new Set<number>());
 for(const f of m.faces)for(let i=0;i<3;i++){neighbours[f[i]].add(f[(i+1)%3]);neighbours[f[(i+1)%3]].add(f[i]);}
 return {...m,vertices:m.vertices.map((v,i)=>{if(!ids.has(i)||!neighbours[i].size)return v;const mean=Array.from(neighbours[i]).reduce((a,j)=>a.add(vec(m.vertices[j])),new THREE.Vector3()).divideScalar(neighbours[i].size);return triplet(vec(v).lerp(mean,strength));})};
}
export function fillMeshHoles(m:MeshEdit){
 // Fill simple closed, planar boundary loops only. Reject non-manifold or branching boundaries.
 const map=edges(m),border=Array.from(map.values()).filter(v=>v.length===1).map(v=>v[0]),out=new Map<number,number>(),incoming=new Set<number>();
 for(const e of border){if(out.has(e.b)||incoming.has(e.a))throw Error('Boundary branches: repair or edit it manually.');out.set(e.b,e.a);incoming.add(e.a);}
 const faces=m.faces.map(f=>[...f] as Face);for(const seed of Array.from(out.keys())){if(!out.has(seed))continue;const loop:number[]=[];let at=seed;
  while(out.has(at)){loop.push(at);const next=out.get(at)!;out.delete(at);at=next;if(at===seed)break;}
  if(at!==seed||loop.length<3||loop.length>1000)throw Error('Only closed boundary loops with up to 1,000 vertices can be filled.');
  const vs=loop.map(i=>vec(m.vertices[i])),normal=new THREE.Vector3();for(let i=1;i+1<vs.length;i++)normal.add(vs[i].clone().sub(vs[0]).cross(vs[i+1].clone().sub(vs[0])));normal.normalize();
  if(normal.lengthSq()<.5||vs.some(v=>Math.abs(v.clone().sub(vs[0]).dot(normal))>.05))throw Error('Non-planar boundary: fill it with explicit face edits.');
  const u=vs[1].clone().sub(vs[0]).normalize(),v=new THREE.Vector3().crossVectors(normal,u);
  const pts=vs.map(p=>new THREE.Vector2(p.dot(u),p.dot(v)));for(const t of THREE.ShapeUtils.triangulateShape(pts,[])){const f=t.map(i=>loop[i]) as Face;if(faceNormal(m,f).dot(normal)<0)faces.push([f[0],f[2],f[1]]);else faces.push(f);}
 }
 return repairMesh({...m,faces});
}

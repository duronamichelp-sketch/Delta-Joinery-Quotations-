import * as THREE from 'three';
import {degrees,type FreePart,type Vec3} from './freeBuild';
import {meshForPart,commitMesh,meshFromTriangles,inspectMesh,repairMesh,type MeshEdit} from './freeBuildMesh';
type V=THREE.Vector3;
type Polygon={vertices:V[];normal:V;w:number};
const EPS=1e-5;
function polygon(vertices:V[]):Polygon|undefined{
 if(vertices.length<3)return;const a=vertices[0],normal=new THREE.Vector3();
 for(let i=1;i+1<vertices.length;i++){normal.crossVectors(vertices[i].clone().sub(a),vertices[i+1].clone().sub(a));if(normal.lengthSq()>EPS*EPS)break;}
 if(normal.lengthSq()<EPS*EPS)return;normal.normalize();return {vertices,normal,w:normal.dot(a)};
}
function flip(p:Polygon){return {vertices:p.vertices.slice().reverse(),normal:p.normal.clone().negate(),w:-p.w};}
function split(plane:Polygon,p:Polygon,front:Polygon[],back:Polygon[],cf:Polygon[],cb:Polygon[]){
 const types=p.vertices.map(v=>{const t=plane.normal.dot(v)-plane.w;return t>EPS?1:t< -EPS?2:0;}),kind=types.reduce<number>((a,b)=>a|b,0);
 if(!kind){(plane.normal.dot(p.normal)>0?cf:cb).push(p);return;}if(kind===1){front.push(p);return;}if(kind===2){back.push(p);return;}
 const f:V[]=[],b:V[]=[];
 for(let i=0;i<p.vertices.length;i++){const j=(i+1)%p.vertices.length,vi=p.vertices[i],vj=p.vertices[j],ti=types[i],tj=types[j];if(ti!==2)f.push(vi);if(ti!==1)b.push(vi);if((ti|tj)===3){const direction=vj.clone().sub(vi),t=(plane.w-plane.normal.dot(vi))/plane.normal.dot(direction),v=vi.clone().addScaledVector(direction,t);f.push(v);b.push(v);}}
 const fp=polygon(f),bp=polygon(b);if(fp)front.push(fp);if(bp)back.push(bp);
}
class Node{
 plane?:Polygon;polygons:Polygon[]=[];front?:Node;back?:Node;
 constructor(polygons:Polygon[]=[]){if(polygons.length)this.build(polygons);}
 invert(){this.polygons=this.polygons.map(flip);if(this.plane)this.plane=flip(this.plane);this.front?.invert();this.back?.invert();[this.front,this.back]=[this.back,this.front];}
 clip(polygons:Polygon[]):Polygon[]{if(!this.plane)return polygons.slice();let front:Polygon[]=[],back:Polygon[]=[];for(const p of polygons)split(this.plane,p,front,back,front,back);if(this.front)front=this.front.clip(front);if(this.back)back=this.back.clip(back);else back=[];return [...front,...back];}
 clipTo(other:Node){this.polygons=other.clip(this.polygons);this.front?.clipTo(other);this.back?.clipTo(other);}
 all():Polygon[]{return [...this.polygons,...(this.front?.all()??[]),...(this.back?.all()??[])];}
 build(polygons:Polygon[]){if(!polygons.length)return;if(!this.plane)this.plane=polygons[0];const front:Polygon[]=[],back:Polygon[]=[];for(const p of polygons)split(this.plane,p,front,back,this.polygons,this.polygons);if(front.length){if(!this.front)this.front=new Node();this.front.build(front);}if(back.length){if(!this.back)this.back=new Node();this.back.build(back);}}
}
function toPolygons(mesh:MeshEdit,matrix:THREE.Matrix4){
 return mesh.faces.flatMap(f=>{const p=polygon(f.map(i=>new THREE.Vector3(...mesh.vertices[i]).applyMatrix4(matrix)));return p?[p]:[];});
}
function transform(p:FreePart){return new THREE.Matrix4().compose(new THREE.Vector3(...p.position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.rotation.map(degrees) as Vec3)),new THREE.Vector3(1,1,1));}
function triangulate(polygons:Polygon[]):MeshEdit{
 // A split plane can create a T-junction on the neighbouring polygon. Insert
 // all known boundary vertices on each edge before triangulating its convex face.
 const all=new Map<string,V>();
 for(const p of polygons)for(const v of p.vertices)all.set(v.toArray().map(n=>Math.round(n/EPS)).join(','),v);
 const vertices=Array.from(all.values()),out:number[]=[];
 if(vertices.length>10000||polygons.length>20000)throw Error('Boolean result is too complex for the interactive solid editor.');
 for(const p of polygons){const ring:V[]=[];
  for(let i=0;i<p.vertices.length;i++){const a=p.vertices[i],b=p.vertices[(i+1)%p.vertices.length],d=b.clone().sub(a),len=d.lengthSq();if(len<EPS*EPS)continue;
   ring.push(a);const inline:{v:V;t:number}[]=[];for(const v of vertices){const ap=v.clone().sub(a),t=ap.dot(d)/len;if(t<=EPS||t>=1-EPS)continue;if(ap.addScaledVector(d,-t).lengthSq()<EPS*EPS)inline.push({v,t});}
   inline.sort((x,y)=>x.t-y.t);for(const q of inline)if(q.v.distanceToSquared(ring[ring.length-1])>EPS*EPS)ring.push(q.v);
  }
  if(ring.length<3)continue;
  const c=ring.reduce((sum,v)=>sum.add(v),new THREE.Vector3()).divideScalar(ring.length);
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(a.clone().sub(c).cross(b.clone().sub(c)).lengthSq()>1e-14)out.push(...c.toArray(),...a.toArray(),...b.toArray());}
 }
 return repairMesh(meshFromTriangles(out,EPS));
}
export type BooleanOperation='union'|'subtract'|'intersect';
export function solidBoolean(target:FreePart,tool:FreePart,operation:BooleanOperation):FreePart{
 const m=repairMesh(meshForPart(target)),n=repairMesh(meshForPart(tool));
 if(m.faces.length+n.faces.length>6000)throw Error('Solid booleans support up to 6,000 input triangles. Simplify dense imported meshes first.');
 if(!inspectMesh(m).closed||!inspectMesh(n).closed)throw Error('Both objects must be closed, consistently oriented solids. Use Mesh repair first.');
 const inverse=transform(target).invert(),a=new Node(toPolygons(m,new THREE.Matrix4())),b=new Node(toPolygons(n,inverse.multiply(transform(tool))));
 if(operation==='union'){a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());}
 else if(operation==='subtract'){a.invert();a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());a.invert();}
 else{a.invert();b.clipTo(a);b.invert();a.clipTo(b);b.clipTo(a);a.build(b.all());a.invert();}
 const result=triangulate(a.all());if(!result.faces.length)throw Error('This operation would leave no solid.');
 const check=inspectMesh(result);if(!check.closed)throw Error('The boolean would create an open or non-manifold mesh. No objects were changed. Adjust the tool position.');
 return commitMesh(target,result);
}

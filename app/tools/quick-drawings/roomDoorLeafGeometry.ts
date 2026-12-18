import * as THREE from 'three';
import type {RoomDoorSpec} from '../../../lib/quickDrawRoomDoor';
import {roomDoorMachining,type DoorMachinedPart,type DoorCut} from '../../../lib/quickDrawRoomDoorMachining';

type Polygon=THREE.Vector3[];
type Plane={n:THREE.Vector3;d:number};
type Solid={faces:Polygon[];planes:Plane[];bounds:THREE.Box3};
const eps=1e-5;
function normal(p:Polygon){return p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();}
function solid(faces:Polygon[]):Solid{
 const all=faces.flat(),centre=new THREE.Box3().setFromPoints(all).getCenter(new THREE.Vector3());
 for(const face of faces)if(normal(face).dot(centre.clone().sub(face[0]))>0)face.reverse();
 return {faces,planes:faces.map(p=>{const n=normal(p);return {n,d:n.dot(p[0])};}),bounds:new THREE.Box3().setFromPoints(all)};
}
function prism(axis:'x'|'z',a:number,b:number,ring:[number,number][]):Solid{
 const at=(v:[number,number],z:number)=>axis==='x'?new THREE.Vector3(z,v[1],v[0]):new THREE.Vector3(v[0],v[1],z);
 const lo=ring.map(p=>at(p,a)),hi=ring.map(p=>at(p,b)),faces=[lo.slice(),hi.slice()];
 for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;faces.push([lo[i],lo[j],hi[j],hi[i]]);}
 return solid(faces);
}
function rect(x:number,y:number,w:number,h:number):[number,number][]{return [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];}
function cutter(p:DoorMachinedPart,c:DoorCut):Solid{
 const index=c.axis==='x'?0:2,across=c.axis==='x'?2:0,[x,y]=[c.centre[across],c.centre[1]];
 const start=c.centre[index]+c.sign*.15,finish=c.centre[index]-c.sign*c.depth;
 // A through cut must extend past the far skin, not leave a zero-thickness face there.
 const minimum=p.centre[index]-p.size[index]/2,maximum=p.centre[index]+p.size[index]/2;
 const end=finish<=minimum+eps?minimum-.15:finish>=maximum-eps?maximum+.15:finish;
 const ring=c.shape==='circle'?Array.from({length:24},(_,i):[number,number]=>[x+Math.cos(i*Math.PI/12)*c.width/2,y+Math.sin(i*Math.PI/12)*c.height/2]):rect(x,y,c.width,c.height);
 return prism(c.axis,Math.min(start,end),Math.max(start,end),ring);
}
function clean(poly:Polygon):Polygon{
 const out=poly.filter((v,i)=>!i||v.distanceToSquared(poly[i-1])>eps*eps);
 if(out.length>1&&out[0].distanceToSquared(out[out.length-1])<=eps*eps)out.pop();
 if(out.length<3)return [];
 const area=new THREE.Vector3();for(let i=1;i+1<out.length;i++)area.add(out[i].clone().sub(out[0]).cross(out[i+1].clone().sub(out[0])));
 return area.lengthSq()>eps*eps?out:[];
}
function split(poly:Polygon,plane:Plane):[Polygon,Polygon]{
 const inside:Polygon=[],outside:Polygon=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=plane.n.dot(a)-plane.d,db=plane.n.dot(b)-plane.d;
  if(da<=eps)inside.push(a);if(da>=-eps)outside.push(a);
  if((da>eps&&db< -eps)||(da< -eps&&db>eps)){const point=a.clone().lerp(b,da/(da-db));inside.push(point);outside.push(point);}
 }
 return [clean(inside),clean(outside)];
}
function intersection(poly:Polygon,planes:Plane[]):Polygon{
 let current=poly;for(const plane of planes){current=split(current,plane)[0];if(!current.length)break;}return current;
}
function coplanar(poly:Polygon,p:Plane){return poly.every(v=>Math.abs(p.n.dot(v)-p.d)<=eps);}
function difference(poly:Polygon,cut:Solid,keepCoplanar=false):Polygon[]{
 if(!new THREE.Box3().setFromPoints(poly).intersectsBox(cut.bounds))return [poly];
 if(!intersection(poly,cut.planes).length)return [poly];
 if(keepCoplanar&&cut.planes.some(p=>coplanar(poly,p)))return [poly];
 let remainder=poly;const result:Polygon[]=[];
 for(const plane of cut.planes){
  if(coplanar(remainder,plane))continue;
  const [inside,outside]=split(remainder,plane);if(outside.length)result.push(outside);remainder=inside;if(!remainder.length)break;
 }
 return result;
}
/** Surface of a rectangular timber component minus the union of convex, axis-aligned pockets and cylindrical bores.
 * Cut boundaries are actual triangles, not painted markers. All dimensions use the same machining schedule as Dissect.
 */
export function roomDoorPartGeometry(p:DoorMachinedPart):THREE.BufferGeometry{
 const [x,y,z]=p.centre,[w,h,t]=p.size,stock=prism('z',z-t/2,z+t/2,rect(x,y,w,h)),cuts=p.cuts.map(c=>cutter(p,c)),pos:number[]=[];
 const emit=(polys:Polygon[],reverse=false)=>{for(const poly of polys)for(let i=1;i+1<poly.length;i++){const a=poly[0],b=poly[i],c=poly[i+1];if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<=eps*eps)continue;for(const v of reverse?[a,c,b]:[a,b,c])pos.push(v.x,v.y,v.z);}};
 for(const face of stock.faces){let polygons=[face];for(const cut of cuts)polygons=polygons.flatMap(poly=>difference(poly,cut));emit(polygons);}
 const outerCount=pos.length/3;
 for(let i=0;i<cuts.length;i++)for(const face of cuts[i].faces){
  const clipped=intersection(face,stock.planes);if(!clipped.length||stock.planes.some(plane=>coplanar(clipped,plane)))continue;
  let polygons=[clipped];for(let j=0;j<cuts.length;j++)if(j!==i)polygons=polygons.flatMap(poly=>difference(poly,cuts[j],j>i&&cuts[j].planes.some(plane=>coplanar(poly,plane)&&plane.n.dot(normal(face))>.99)));
  emit(polygons,true);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.addGroup(0,outerCount,0);if(pos.length/3>outerCount)geometry.addGroup(outerCount,pos.length/3-outerCount,1);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}
export function roomDoorLeafGeometry(s:RoomDoorSpec){return roomDoorPartGeometry(roomDoorMachining(s)[0]);}

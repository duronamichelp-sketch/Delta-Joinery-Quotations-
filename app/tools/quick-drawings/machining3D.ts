import * as THREE from 'three';
import {validateFeature,featureRect,featureMark,type MachiningPanel,type MachiningOperation} from '../../../lib/quickDrawMachining';

type P=[number,number];
type V=[number,number,number];
type Void={ring:P[];low:number;high:number;edged?:boolean;bounds:[number,number,number,number]};
export type BoardFrame='front'|'back'|'gable'|'horizontal';
export type ReferenceLine={points:V[];closed:boolean};
const eps=1e-5;
const area=(p:P[])=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2;
function ring(points:P[],ccw:boolean){
 const clean=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>eps);
 if(clean.length>1&&Math.hypot(clean[0][0]-clean[clean.length-1][0],clean[0][1]-clean[clean.length-1][1])<eps)clean.pop();
 return (area(clean)>0)===ccw?clean:clean.reverse();
}
function circle(x:number,y:number,d:number):P[]{return Array.from({length:64},(_,i)=>{const a=i*Math.PI*2/64;return [x+d/2*Math.cos(a),y+d/2*Math.sin(a)];});}
function contour(op:MachiningOperation):P[]{return op.kind==='circle'?circle(op.x,op.y,op.diameter):featureRect(op);}
function bounds(p:P[]):[number,number,number,number]{return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
const overlaps=(a:Void,b:Void)=>a.bounds[0]<=b.bounds[2]+eps&&a.bounds[2]>=b.bounds[0]-eps&&a.bounds[1]<=b.bounds[3]+eps&&a.bounds[3]>=b.bounds[1]-eps;
// References use the exact same panel datum; offset by a fraction of a
// millimetre to prevent z-fighting. Never show a location mark as a cut.
export function machiningReferences(panel:MachiningPanel,aHigh:boolean,ops=panel.operations):ReferenceLine[]{
 const t=panel.part.thickness,output:ReferenceLine[]=[];
 for(const op of ops){
  if(validateFeature(panel,op))continue;
  const high=op.face==='A'?aHigh:!aHigh;
  const faces=op.through&&op.kind!=='mark'?[false,true]:[high];
  for(const upper of faces){
   const z=upper?t+.08:-.08;
   if(op.kind==='mark')for(const [a,b] of featureMark(op,panel.part.length,panel.part.width))output.push({points:[[...a,z],[...b,z]],closed:false});
   else output.push({points:contour(op).map(([x,y]):V=>[x,y,z]),closed:true});
  }
 }
 return output;
}
// Mesh is generated in actual panel millimetres: X and Y in the panel
// plane, Z from 0 to thickness. Both face caps and blind-pocket floors
// are triangulated independently; hole walls are real surfaces.
export function buildMachinedBoard(panel:MachiningPanel,aHigh:boolean){
 const {length:w,width:h,thickness:t}=panel.part;
 const outer=ring(panel.outline,true),voids:Void[]=[],references:MachiningOperation[]=[];
 const add=(points:P[],low:number,high:number,edged=false)=>{const r=ring(points,false);voids.push({ring:r,low,high,edged,bounds:bounds(r)});};
 for(const hole of panel.legacyHoles)add(circle(hole.x,hole.y,hole.diameter),0,t);
 for(const op of panel.operations){
  if(validateFeature(panel,op))continue;
  if(op.kind==='mark'||panel.record?.signature!==panel.signature){references.push(op);continue;}
  const points=contour(op),b=bounds(points),highFace=op.face==='A'?aHigh:!aHigh;
  const cut:Void={ring:points,bounds:b,low:op.through||!highFace?0:t-op.depth,high:op.through||highFace?t:op.depth};
  // Keep the actual mesh manifold: touching/overlapping features and
  // edge-breakouts remain explicit reference outlines, not false cuts.
  if(b[0]<=eps||b[1]<=eps||b[2]>=w-eps||b[3]>=h-eps||voids.some(v=>overlaps(v,cut))){references.push(op);continue;}
  add(points,cut.low,cut.high,Boolean(op.edged));
 }
 const positions:number[]=[],cutCore:number[]=[],rawUV:number[]=[];
 let materialIndex=0;
 const tri=(a:V,b:V,c:V)=>{positions.push(...a,...b,...c);cutCore.push(materialIndex,materialIndex,materialIndex);for(const point of [a,b,c])rawUV.push(...coreUV(point,a,b,c));};
 function cap(contour:P[],holes:P[][],z:number,up:boolean){
  const outer2=contour.map(([x,y])=>new THREE.Vector2(x,y)),holes2=holes.map(r=>r.map(([x,y])=>new THREE.Vector2(x,y)));
  const all=[...contour,...holes.flat()];
  for(const ids of THREE.ShapeUtils.triangulateShape(outer2,holes2)){
   const a=all[ids[0]],b=all[ids[1]],c=all[ids[2]];
   const positive=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0;
   if(positive===up)tri([...a,z],[...b,z],[...c,z]);else tri([...a,z],[...c,z],[...b,z]);
  }
 }
 function wall(points:P[],lo:number,hi:number){
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];tri([...a,lo],[...b,lo],[...b,hi]);tri([...a,lo],[...b,hi],[...a,hi]);}
 }
 cap(outer,voids.filter(v=>v.low===0).map(v=>v.ring),0,false);
 cap(outer,voids.filter(v=>v.high===t).map(v=>v.ring),t,true);
 wall(outer,0,t);
 for(const v of voids){materialIndex=v.edged||panel.core==='same'?0:1;wall(v.ring,v.low,v.high);materialIndex=panel.core==='same'?0:1;if(v.low>0)cap(v.ring,[],v.low,true);if(v.high<t)cap(v.ring,[],v.high,false);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(rawUV,2));applyCoreGroups(geometry,cutCore);geometry.userData.machiningOwned=true;
 geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,references:machiningReferences(panel,aHigh,references)};
}
// Right-handed panel datum mapped to the original local box axes.
// Front: X along width, Y vertical. Gable: X vertical, Y front-to-back.
// Horizontal: X across, Y front-to-back. Back: X vertical, Y across.
export function boardPoint(frame:BoardFrame,x:number,y:number,z:number,thickness:number):V{
 switch(frame){
  case 'gable':return [z,x,y];
  case 'horizontal':return [x,thickness-z,y];
  case 'back':return [y,x,thickness-z];
  default:return [x,y,z];
 }
}
export function mapGeometry(geometry:THREE.BufferGeometry,project:(p:V)=>V,grainAcross=false){
 const p=geometry.getAttribute('position');
 for(let i=0;i<p.count;i++)p.setXYZ(i,...project([p.getX(i),p.getY(i),p.getZ(i)]));
 p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const normal=geometry.getAttribute('normal'),uv=new Float32Array(p.count*2),bounds=geometry.boundingBox!,raw=geometry.getAttribute('cutCore'),oldUV=geometry.getAttribute('uv');
 const sx=Math.max(eps,bounds.max.x-bounds.min.x),sy=Math.max(eps,bounds.max.y-bounds.min.y),sz=Math.max(eps,bounds.max.z-bounds.min.z);
 for(let i=0;i<p.count;i++){
  if(raw?.getX(i)===1&&oldUV){uv[i*2]=oldUV.getX(i);uv[i*2+1]=oldUV.getY(i);continue;}
  const x=(p.getX(i)-bounds.min.x)/sx,y=(p.getY(i)-bounds.min.y)/sy,z=(p.getZ(i)-bounds.min.z)/sz;
  const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
  const [u,v]=nx>=ny&&nx>=nz?[z,y]:ny>=nz?[x,z]:[x,y];
  uv[i*2]=grainAcross?v:u;uv[i*2+1]=grainAcross?1-u:v;
 }
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.userData.machiningOwned=true;return geometry;
}

// Material groups distinguish original laminate from newly exposed board.
export function coreUV(p:V,a:V,b:V,c:V):[number,number]{
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
 const nx=Math.abs(y*w-z*v),ny=Math.abs(z*u-x*w),nz=Math.abs(x*v-y*u);
 return nx>=ny&&nx>=nz?[p[1]/64,p[2]/64]:ny>=nz?[p[0]/64,p[2]/64]:[p[0]/64,p[1]/64];
}
export function applyCoreGroups(geometry:THREE.BufferGeometry,flags:number[]){
 geometry.setAttribute('cutCore',new THREE.Float32BufferAttribute(flags,1));geometry.clearGroups();
 let start=0;
 for(let i=1;i<=flags.length;i++)if(i===flags.length||flags[i]!==flags[start]){geometry.addGroup(start,i-start,flags[start]);start=i;}
}
export function createBoardCoreMaterial(core:MachiningPanel['core']){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');const colors=core==='black-mdf'?['#393534','#514b47','#282524']:core==='mdf'?['#ae8b63','#a17d55','#ba9871']:core==='plywood'?['#c4a57b','#947755','#dfc8a4']:core==='solid'?['#b28b60','#92704c','#c9a477']:['#a89070','#d1b894','#806b52','#bea17b','#e0c7a6','#9a8265'];
 if(ctx){
  let seed=2179;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,256,256);
  if(core==='chipboard'){
   for(let i=0;i<4500;i++){const x=rnd()*256,y=rnd()*256,l=2+rnd()*14,h=1+rnd()*4;ctx.save();ctx.translate(x,y);ctx.rotate(rnd()*Math.PI);ctx.fillStyle=colors[Math.floor(rnd()*colors.length)];ctx.beginPath();ctx.moveTo(-l/2,0);ctx.lineTo(-l*.3,-h/2);ctx.lineTo(l*.35,-h*.35);ctx.lineTo(l/2,h*.2);ctx.lineTo(l*.15,h/2);ctx.lineTo(-l*.35,h*.35);ctx.closePath();ctx.fill();ctx.restore();}
  }else if(core==='plywood'||core==='solid'){for(let i=0;i<150;i++){ctx.fillStyle=colors[i%colors.length];ctx.fillRect(0,rnd()*256,256,1+rnd()*3);}}
  else {for(let i=0;i<10000;i++){ctx.fillStyle=colors[Math.floor(rnd()*colors.length)];ctx.fillRect(rnd()*256,rnd()*256,1,1);}}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({color:'#ffffff',map,roughness:.98});
 }
 return new THREE.MeshStandardMaterial({color:colors[0],roughness:1});
}

import * as THREE from 'three';
import type {FreePart} from './freeBuild';
export type ProfilePoint=[number,number];
const area=(p:ProfilePoint[])=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-a[1]*b[0];},0)/2;
export function validProfile(p:ProfilePoint[]){
 if(!p||p.length<3||p.length>256||p.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))||Math.abs(area(p))<.000001)return false;
 const cross=(a:ProfilePoint,b:ProfilePoint,c:ProfilePoint)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.000001)return false;for(let j=i+2;j<p.length;j++){if(i===0&&j===p.length-1)continue;const c=p[j],d=p[(j+1)%p.length];if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0&&Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))+1e-9&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))+1e-9)return false;}}
 return true;
}
export function circularRing(x:number,y:number,r:number,n=64):ProfilePoint[]{return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);}
function orient(p:ProfilePoint[],ccw:boolean){return (area(p)>0)===ccw?p:p.slice().reverse();}
export function makeProfileSolid(p:FreePart,outline:ProfilePoint[],holes:{x:number;y:number;diameter:number;depth:number}[]){
 const d=p.size[2],front=-d/2,back=d/2,outer=orient(outline,true),bores=holes.map(h=>({ring:orient(circularRing(h.x,h.y,h.diameter/2),false),end:h.depth===0||h.depth>=d?back:front+h.depth}));
 if(p.shape==='tube')bores.push({ring:orient(circularRing(0,0,p.size[0]*.275),false),end:back});
 const triangles:number[]=[];
 const tri=(a:number[],b:number[],c:number[])=>triangles.push(...a,...b,...c);
 const cap=(outline:ProfilePoint[],holes:ProfilePoint[][],z:number,positive:boolean)=>{
  const pts=[...outline,...holes.flat()],is=THREE.ShapeUtils.triangulateShape(outline.map(v=>new THREE.Vector2(...v)),holes.map(r=>r.map(v=>new THREE.Vector2(...v))));
  for(const [i,j,k] of is){const a=pts[i],b=pts[j],c=pts[k],sign=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(sign)<1e-12)continue;if((sign>0)===positive)tri([...a,z],[...b,z],[...c,z]);else tri([...a,z],[...c,z],[...b,z]);}
 };
 const wall=(ring:ProfilePoint[],a:number,b:number)=>{for(let i=0;i<ring.length;i++){const u=ring[i],v=ring[(i+1)%ring.length];tri([...u,a],[...v,a],[...v,b]);tri([...u,a],[...v,b],[...u,b]);}};
 cap(outer,bores.map(h=>h.ring),front,false);cap(outer,bores.filter(h=>h.end===back).map(h=>h.ring),back,true);wall(outer,front,back);
 for(const h of bores){wall(h.ring,front,h.end);if(h.end<back)cap(orient(h.ring,true),[],h.end,false);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(triangles,3));g.computeVertexNormals();return g;
}
export function profileFromPoints(points:ProfilePoint[],radius=0):{profile:ProfilePoint[];width:number;height:number}{
 if(!validProfile(points))throw Error('The closed outline must contain at least three non-crossing points.');
 let sampled:ProfilePoint[]=points;
 if(radius>0){sampled=[];for(let i=0;i<points.length;i++){const p=points[i],a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length],al=Math.hypot(a[0]-p[0],a[1]-p[1]),bl=Math.hypot(b[0]-p[0],b[1]-p[1]),t=Math.min(radius,al*.45,bl*.45),start:ProfilePoint=[p[0]+(a[0]-p[0])*t/al,p[1]+(a[1]-p[1])*t/al],end:ProfilePoint=[p[0]+(b[0]-p[0])*t/bl,p[1]+(b[1]-p[1])*t/bl];for(let j=0;j<=8;j++){const u=j/8,v=1-u;sampled.push([v*v*start[0]+2*v*u*p[0]+u*u*end[0],v*v*start[1]+2*v*u*p[1]+u*u*end[1]]);}}}
 if(!validProfile(sampled))throw Error('The rounded outline crosses itself. Reduce the corner rounding.');
 const l=Math.min(...sampled.map(p=>p[0])),r=Math.max(...sampled.map(p=>p[0])),b=Math.min(...sampled.map(p=>p[1])),t=Math.max(...sampled.map(p=>p[1])),width=r-l,height=t-b;
 if(width<.05||height<.05||width>10000||height>10000)throw Error('Profile width and height must be 0.05–10,000 mm.');
 return {width,height,profile:sampled.map(([x,y])=>[(x-(l+r)/2)/width,(y-(b+t)/2)/height])};
}

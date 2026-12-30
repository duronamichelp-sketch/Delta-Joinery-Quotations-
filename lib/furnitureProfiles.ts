export type ProfilePoint=[number,number];
export type ProfileMode='custom'|'chamfer'|'taper'|'notch'|'curve';
const cross=(a:ProfilePoint,b:ProfilePoint,c:ProfilePoint)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a:ProfilePoint,b:ProfilePoint,p:ProfilePoint)=>Math.abs(cross(a,b,p))<1e-7&&p[0]>=Math.min(a[0],b[0])-1e-7&&p[0]<=Math.max(a[0],b[0])+1e-7&&p[1]>=Math.min(a[1],b[1])-1e-7&&p[1]<=Math.max(a[1],b[1])+1e-7;
function intersects(a:ProfilePoint,b:ProfilePoint,c:ProfilePoint,d:ProfilePoint){
 const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
 return (x*y<0&&z*w<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
export function validFurnitureProfile(points:ProfilePoint[],width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||points.length<3||points.length>64)return false;
 if(points.some(p=>p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[1]<0||p[0]>width||p[1]>height))return false;
 let area=0;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<.001)return false;
  area+=a[0]*b[1]-b[0]*a[1];
  for(let j=i+1;j<points.length;j++){if(j===i+1||i===0&&j===points.length-1)continue;if(intersects(a,b,points[j],points[(j+1)%points.length]))return false;}
 }
 return Math.abs(area)>.001;
}
export function rectangleProfile(w:number,h:number):ProfilePoint[]{return [[0,0],[w,0],[w,h],[0,h]];}
export function furnitureProfile(mode:Exclude<ProfileMode,'custom'>,w:number,h:number,x:number,y:number,side:'left'|'right'='right'):ProfilePoint[]|null{
 if(!(w>0&&h>0&&x>0&&x<w&&(mode==='taper'||y>0&&y<h)))return null;
 let points:ProfilePoint[];
 switch(mode){
  case 'chamfer':points=[[0,0],[w,0],[w,h-y],[w-x,h],[0,h]];break;
  case 'taper':points=[[0,0],[w,0],[w-x,h],[0,h]];break;
  case 'notch':points=[[0,0],[w,0],[w,h-y],[w-x,h-y],[w-x,h],[0,h]];break;
  case 'curve':points=[[0,0],[w,0],[w,h-y],...Array.from({length:24},(_,i):ProfilePoint=>{const t=(i+1)*Math.PI/48;return [w-x+x*Math.cos(t),h-y+y*Math.sin(t)];}),[0,h]];break;
 }
 if(side==='left')points=points.map(([a,b])=>[w-a,b]).reverse() as ProfilePoint[];
 return validFurnitureProfile(points,w,h)?points:null;
}
export function parseFurnitureProfile(value:string):ProfilePoint[]|null{
 const lines=value.trim().split(/\n+/);if(lines.length<3||lines.length>64)return null;
 const result:ProfilePoint[]=[];
 for(const line of lines){const parts=line.trim().split(/[,;\s]+/);if(parts.length!==2||parts.some(p=>!p.trim()||!Number.isFinite(Number(p))))return null;result.push([Number(parts[0]),Number(parts[1])]);}
 return result;
}

export type BendArc={length:number;radius:number};
export function multiArcStrip(arcs:BendArc[],width:number,thickness:number,reverse=false){
 if(arcs.length<2||arcs.length>6||!Number.isFinite(width)||width<=0||!Number.isFinite(thickness)||thickness<=0||arcs.some(a=>!Number.isFinite(a.length)||a.length<=0||!Number.isFinite(a.radius)||Math.abs(a.radius)<=thickness/2))return null;
 const sum=arcs.reduce((s,a)=>s+a.length,0);if(!Number.isFinite(sum)||sum<=0)return null;
 let x=0,z=thickness/2,heading=0;
 const a:ProfilePoint[]=[[0,0]],b:ProfilePoint[]=[[0,thickness]];
 for(const arc of arcs){
  const length=arc.length*width/sum,r=arc.radius*(reverse?-1:1),angle=length/r;
  if(Math.abs(angle)>Math.PI)return null;
  const steps=Math.max(2,Math.ceil(Math.abs(angle)*8));
  for(let i=1;i<=steps;i++){
   const h=heading+angle*i/steps,cx=x+r*(Math.sin(h)-Math.sin(heading)),cz=z+r*(Math.cos(heading)-Math.cos(h));
   a.push([cx+thickness/2*Math.sin(h),cz-thickness/2*Math.cos(h)]);
   b.push([cx-thickness/2*Math.sin(h),cz+thickness/2*Math.cos(h)]);
  }
  x+=r*(Math.sin(heading+angle)-Math.sin(heading));z+=r*(Math.cos(heading)-Math.cos(heading+angle));heading+=angle;
 }
 const points=[...a,...b.slice().reverse()];
 // Check non-adjacent edges, including curves doubling back through themselves.
 for(let i=0;i<points.length;i++)for(let j=i+2;j<points.length;j++){
  if(i===0&&j===points.length-1)continue;
  if(intersects(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length]))return null;
 }
 return {points,corners:[0,a.length-1,a.length,points.length-1]};
}

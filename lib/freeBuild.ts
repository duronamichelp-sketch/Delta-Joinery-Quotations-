import * as THREE from 'three';
import {importedGeometry,validMesh,type MeshData} from './freeBuildMesh';
export type Vec3=[number,number,number];
export type BuildMaterial='steel'|'stainless'|'aluminium'|'brass'|'plastic'|'wood';
export const buildMaterials:Record<BuildMaterial,{label:string;color:string;metalness:number}>={steel:{label:'Mild steel',color:'#78838d',metalness:.78},stainless:{label:'Stainless steel',color:'#b8c5cc',metalness:.9},aluminium:{label:'Aluminium',color:'#d0d5da',metalness:.7},brass:{label:'Brass',color:'#b38a45',metalness:.75},plastic:{label:'Plastic',color:'#343e51',metalness:0},wood:{label:'Timber',color:'#bd9165',metalness:0}};
export type Bore={id:string;x:number;y:number;diameter:number;depth:number}; // XY from centre, bore from front, 0 depth = through
export type FreeShape='plate'|'cylinder'|'tube'|'triangle'|'hexagon'|'angle'|'channel';
export const freeShapes:Record<FreeShape,{label:string;size:Vec3}>={plate:{label:'Plate / block',size:[80,60,5]},cylinder:{label:'Cylinder',size:[25,25,30]},tube:{label:'Tube / ring',size:[32,32,30]},triangle:{label:'Triangle / gusset',size:[60,60,5]},hexagon:{label:'Hexagon',size:[35,35,12]},angle:{label:'L angle',size:[50,50,40]},channel:{label:'U channel',size:[50,40,40]}};
export const roundShape=(shape:FreeShape)=>shape==='cylinder'||shape==='tube';
export type FreePart={id:string;name:string;shape:FreeShape;size:Vec3;position:Vec3;rotation:Vec3;material:BuildMaterial;moving:boolean;weldTo?:string;holes:Bore[];mesh?:MeshData};
export type FreeBuildAsset={id:string;name:string;parts:FreePart[];motion:{kind:'fixed'|'slide'|'rotate';axis:0|1|2;amount:number;pivot:Vec3}};
export type FreeBuildPlacement={id:string;asset:FreeBuildAsset;position:Vec3;rotation:Vec3;progress:number;driverPart?:string};
export const defaultPart=(id:string,name='Plate'):FreePart=>({id,name,shape:'plate',size:[80,60,5],position:[0,0,0],rotation:[0,0,0],material:'steel',moving:false,holes:[]});
export const newAsset=(id:string,name:string):FreeBuildAsset=>({id,name,parts:[defaultPart(id+'-base')],motion:{kind:'fixed',axis:1,amount:90,pivot:[0,0,0]}});
export const degrees=(n:number)=>n*Math.PI/180;
export function partMoves(asset:FreeBuildAsset,part:FreePart){
 let p=part;const seen=new Set<string>();
 while(p.weldTo&&!seen.has(p.id)){seen.add(p.id);const parent=asset.parts.find(q=>q.id===p.weldTo);if(!parent)break;p=parent;}
 return p.moving;
}
export function canWeld(asset:FreeBuildAsset,id:string,target:string){
 let p=asset.parts.find(q=>q.id===target);const visited=new Set<string>();
 while(p){if(p.id===id||visited.has(p.id))return false;visited.add(p.id);p=asset.parts.find(q=>q.id===p!.weldTo);}
 return true;
}
function outline(part:FreePart):[number,number][]{
 const [w,h]=part.size,x=w/2,y=h/2,t=Math.min(w,h)*.18;
 switch(part.shape){
 case 'triangle':return [[-x,-y],[x,-y],[-x,y]];
 case 'hexagon':return [[-x,0],[-x/2,-y],[x/2,-y],[x,0],[x/2,y],[-x/2,y]];
 case 'angle':return [[-x,-y],[x,-y],[x,-y+t],[-x+t,-y+t],[-x+t,y],[-x,y]];
 case 'channel':return [[-x,-y],[x,-y],[x,y],[x-t,y],[x-t,-y+t],[-x+t,-y+t],[-x+t,y],[-x,y]];
 default:return [[-x,-y],[x,-y],[x,y],[-x,y]];
 }
}
function insideOutline(vertices:[number,number][],x:number,y:number,r:number){
 let inside=false;
 for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
 const [ax,ay]=vertices[j],[bx,by]=vertices[i],dx=bx-ax,dy=by-ay;
 if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
 if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<=r)return false;
 }return inside;
}
export function boreValid(part:FreePart,b:Bore,other:Bore[]=part.holes){
 const [w,,d]=part.size,r=b.diameter/2;
 if(![b.x,b.y,b.diameter,b.depth].every(Number.isFinite)||r<=0||b.depth<0||b.depth>d)return false;
 if(roundShape(part.shape)){const radial=Math.hypot(b.x,b.y);if(radial+r>=w/2||part.shape==='tube'&&radial-r<=w*.275)return false;}
 else if(!insideOutline(outline(part),b.x,b.y,r))return false;
 return !other.some(q=>q.id!==b.id&&Math.hypot(q.x-b.x,q.y-b.y)<(q.diameter+b.diameter)/2+.01);
}
export function hingePreset(id:()=>string,kind:'butt'|'piano'|'pivot',x=0):{parts:FreePart[];motion:FreeBuildAsset['motion']}{
 const h=kind==='piano'?150:kind==='pivot'?35:60, w=kind==='pivot'?24:36, radius=kind==='pivot'?5:4;
 const leaf=(moving:boolean):FreePart=>({...defaultPart(id(),moving?'Moving hinge leaf':'Fixed hinge leaf'),size:[w,h,3],position:[x+(moving?1:-1)*(w/2+radius),0,0],moving,holes:[-h*.3,h*.3].map(y=>({id:id(),x:0,y,diameter:4,depth:0}))});
 const a=leaf(false),b=leaf(true),parts=[a,b];const n=kind==='piano'?7:3,step=h/n;
 for(let i=0;i<n;i++){const moving=i%2===1;parts.push({...defaultPart(id(),'Hinge knuckle '+(i+1)),shape:'tube',size:[radius*2,radius*2,step-1],position:[x,-h/2+step*(i+.5),0],rotation:[90,0,0],weldTo:(moving?b:a).id});}
 parts.push({...defaultPart(id(),'Hinge pin'),shape:'cylinder',size:[radius,radius,h+2],position:[x,0,0],rotation:[90,0,0]});
 return {parts,motion:{kind:'rotate',axis:1,amount:90,pivot:[x,0,0]}};
}
export function validateFreeBuild(a:FreeBuildAsset){
 if(!a.name.trim()||!a.parts.length)return 'Enter a name and add at least one solid.';
 if(a.parts.length>100)return 'Maximum 100 solids per assembly.';
 for(const p of a.parts){if(![...p.size,...p.position,...p.rotation].every(Number.isFinite)||p.size.some(n=>n<.05||n>10000))return 'Check solid dimensions.';
 if(p.mesh&&(!validMesh(p.mesh)||p.holes.length))return 'Check imported mesh data; imported meshes cannot have parametric bores.';
 if(p.holes.length>30||p.holes.some(b=>!boreValid(p,b)))return 'Check bore size, depth and distance from edges or other bores.';
 if(p.weldTo&&!canWeld(a,p.id,p.weldTo))return 'Circular weld links are not allowed.';}
 if(![a.motion.amount,...a.motion.pivot].every(Number.isFinite))return 'Invalid mechanism dimensions.';
 return '';
}
function section(part:FreePart,holes:Bore[]){
 const [w,h]=part.size,s=new THREE.Shape();
 if(roundShape(part.shape)){s.absarc(0,0,w/2,0,Math.PI*2,false);if(part.shape==='tube'){const inner=new THREE.Path();inner.absarc(0,0,w*.275,0,Math.PI*2,true);s.holes.push(inner);}}
 else{const points=outline(part);s.moveTo(...points[0]);points.slice(1).forEach(p=>s.lineTo(...p));s.closePath();}
 for(const b of holes){const p=new THREE.Path();p.absarc(b.x,b.y,b.diameter/2,0,Math.PI*2,true);s.holes.push(p);}return s;
}
export function buildFreeAsset(asset:FreeBuildAsset,progress=0,selected?:string){
 const root=new THREE.Group(), moving=new THREE.Group(), movingContent=new THREE.Group(), motion=asset.motion;
 root.add(moving);moving.add(movingContent);const pivot=new THREE.Vector3(...motion.pivot);
 moving.position.copy(pivot);movingContent.position.copy(pivot).negate();
 const amount=motion.amount*Math.max(0,Math.min(1,progress));
 if(motion.kind==='rotate')moving.rotation.set(...([0,1,2].map(n=>n===motion.axis?degrees(amount):0) as Vec3));
 if(motion.kind==='slide')moving.position.setComponent(motion.axis,pivot.getComponent(motion.axis)+amount);
 for(const p of asset.parts){
  const [w,h,d]=p.size;if(![w,h,d].every(n=>Number.isFinite(n)&&n>=.05))continue;
  const g=new THREE.Group();g.name=p.name;g.userData.freeBuildPartGroup=p.id;g.position.set(...p.position);g.rotation.set(...p.rotation.map(degrees) as Vec3);
  const preset=buildMaterials[p.material]??buildMaterials.steel;
  const mat=new THREE.MeshStandardMaterial({color:selected===p.id?'#efad54':preset.color,metalness:preset.metalness,roughness:.43});
  mat.userData.freeBuildOwned=true;
  if(p.mesh){
   if(!validMesh(p.mesh)){mat.dispose();continue;}
   const geo=importedGeometry(p);geo.userData.machiningOwned=true;
   const mesh=new THREE.Mesh(geo,mat);mesh.userData.freeBuildPart=p.id;g.add(mesh);
   (partMoves(asset,p)?movingContent:root).add(g);continue;
  }
  const holes=p.holes.filter(b=>boreValid(p,b)),cuts=Array.from(new Set([0,d,...holes.filter(b=>b.depth>0&&b.depth<d).map(b=>b.depth)])).sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const from=cuts[i-1],to=cuts[i],shape=section(p,holes.filter(b=>b.depth===0||b.depth>=to-.00001));
   const geo=new THREE.ExtrudeGeometry(shape,{depth:to-from,bevelEnabled:false,curveSegments:32});geo.translate(0,0,from-d/2);geo.userData.machiningOwned=true;
   const mesh=new THREE.Mesh(geo,mat);mesh.userData.freeBuildPart=p.id;g.add(mesh);
   const edgeGeo=new THREE.EdgesGeometry(geo,30);edgeGeo.userData.machiningOwned=true;const lineMat=new THREE.LineBasicMaterial({color:'#26343e'});lineMat.userData.freeBuildOwned=true;
   g.add(new THREE.LineSegments(edgeGeo,lineMat));
  }
  (partMoves(asset,p)?movingContent:root).add(g);
 }
 return root;
}
export function disposeFreeAsset(root:THREE.Object3D){const mats=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){if(o.geometry.userData.machiningOwned)o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.userData.freeBuildOwned)mats.add(m);}});mats.forEach(m=>m.dispose());}
export function freeAssetBounds(asset:FreeBuildAsset,progress=0){const g=buildFreeAsset(asset,progress);const box=new THREE.Box3().setFromObject(g);disposeFreeAsset(g);return box;}
export function placedFreeAsset(p:FreeBuildPlacement,progress=p.progress){const g=buildFreeAsset(p.asset,progress);g.position.set(...p.position);g.rotation.set(...p.rotation.map(degrees) as Vec3);return g;}



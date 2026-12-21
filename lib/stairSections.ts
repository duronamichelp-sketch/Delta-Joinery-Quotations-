import {fromTemplate,unitDimensions,type ReferenceDesign} from './quickDrawings';
import type {StairSpec,StairSection} from './cabtrixStairs';
type P=[number,number];
const mm=(n:number)=>Math.round(n*20)/20;
const rad=Math.PI/180;
type Cell={at:(distance:number,offset:number)=>P;length:number;global:number;curve:boolean;heading:(d:number)=>number};
export function stairCells(p:StairSpec){
 const sections=p.sections?.length?p.sections:[{kind:'straight' as const,length:p.run,steps:p.steps-1,radius:1000,sweep:90}];
 if(sections.length>8)throw Error('Use up to eight stair sections.');
 let x=0,z=0,a=p.direction==='left'?Math.PI:0,distance=0;const cells:Cell[]=[];
 for(const sec of sections){
  if(!Number.isInteger(sec.steps)||sec.steps<1||sec.steps>40)throw Error('Each section needs a valid tread count.');
  const curved=sec.kind==='curve',sweep=curved?sec.sweep*rad:0,L=curved?Math.abs(sweep)*sec.radius:sec.length;
  if(!Number.isFinite(L)||L<=0||L>15000||curved&&(!Number.isFinite(sec.radius)||sec.radius<=p.width/2+40||!Number.isFinite(sec.sweep)||Math.abs(sec.sweep)<5||Math.abs(sec.sweep)>270))throw Error('Curve radius must exceed half the stair width and sweep must be 5–270 degrees.');
  const k=curved?sweep/L:0,sx=x,sz=z,sa=a,heading=(d:number)=>sa+k*d;
  const point=(d:number,offset:number):P=>{const ang=heading(d),xx=sx+(Math.abs(k)<1e-10?Math.cos(sa)*d:(Math.sin(ang)-Math.sin(sa))/k),zz=sz+(Math.abs(k)<1e-10?Math.sin(sa)*d:(Math.cos(sa)-Math.cos(ang))/k);return [xx-Math.sin(ang)*offset,zz+Math.cos(ang)*offset];};
  const cell=L/sec.steps;
  if(cell<20||p.nosing>=cell||p.riser>=cell)throw Error('A section has too little going for the selected nosing/riser thickness.');
  for(let i=0;i<sec.steps;i++){const start=i*cell;cells.push({at:(d,offset)=>point(start+d,offset),heading:d=>heading(start+d),length:cell,global:distance+start,curve:curved});}
  [x,z]=point(L,0);a=heading(L);distance+=L;
 }
 if(cells.length<1||cells.length>40)throw Error('Choose a total of 1–40 treads.');
 return {cells,distance,finish:{x,z,a}};
}
function strip(cell:Cell,from:number,to:number,left:number,right:number):P[]{
 const segments=cell.curve?Math.min(28,Math.max(3,Math.ceil(Math.abs(cell.heading(to)-cell.heading(from))/rad/5))):1;
 const path=(offset:number)=>Array.from({length:segments+1},(_,i)=>cell.at(from+(to-from)*i/segments,offset));
 return [...path(left),...path(right).reverse()];
}
export function generateSectionFlight(p:StairSpec,add:(u:ReferenceDesign,label:string)=>void){
 const {cells,distance,finish}=stairCells(p),count=cells.length,r=p.rise/(count+1),w=p.width;
 if(![p.rise,w,p.tread,p.nosing,p.riser,p.landing,p.stringerThickness,p.stringerHeight].every(Number.isFinite)||p.rise<=0||p.rise>10000||w<150||w>3000||p.tread<10||p.tread>=r||p.nosing<0||p.riser<3||p.landing<0||p.landing>3000||p.stringers&&(p.stringerThickness<10||p.stringerThickness>=w/2||p.stringerHeight<40))throw Error('Review floor rise, tread, riser, stair width and stringer dimensions.');
 const mats=p.materials??{};
 const innerHalf=w/2-(p.stringers?p.stringerThickness:0),clearWidth=innerHalf*2;
 function solid(poly:P[],bottom:number,height:number,material:string|undefined,label:string,cut?:ReferenceDesign['referenceCut'],rail?:{to:[number,number,number];diameter:number;material?:string}){
  const minX=Math.min(...poly.map(a=>a[0])),minZ=Math.min(...poly.map(a=>a[1])),maxX=Math.max(...poly.map(a=>a[0])),maxZ=Math.max(...poly.map(a=>a[1]));
  const width=Math.max(1,Math.ceil((maxX-minX)*20)/20),depth=Math.max(1,Math.ceil((maxZ-minZ)*20)/20);
  const x=mm(minX),z=mm(minZ);
  const u:ReferenceDesign={...fromTemplate('worktop'),width:String(width),depth:String(depth),height:String(mm(height)),thickness:String(mm(height)),elevation:String(mm(bottom)),floorOutline:poly.map(([a,b])=>[Math.max(0,mm(a-minX)),Math.max(0,mm(b-minZ))]),placement:{x,y:z,angle:0},finishes:{body:material},referenceCut:cut,...(rail?{stairRailTo:rail.to,stairRailDiameter:rail.diameter,stairRailMaterial:rail.material}:{})};
  if(!unitDimensions(u))throw Error('Invalid generated profile for '+label);add(u,label);
 }
 function riserAt(cell:Cell,d:number,index:number,bottom:number,height:number){
  const [x,z]=cell.at(d,0),a=cell.heading(d),c=Math.cos(a),s=Math.sin(a),q=(along:number,side:number):P=>[x+c*along-s*side,z+s*along+c*side];
  solid([q(0,-innerHalf),q(p.riser,-innerHalf),q(p.riser,innerHalf),q(0,innerHalf)],bottom,height,mats.riser,'Riser '+index,{length:clearWidth,width:height,thickness:p.riser,note:'Straight radial riser; reference blank'});
 }
 const bal=p.balusters,positions:{point:P;y:number;side:number}[]=[];
 if(bal&&bal.style!=='none'&&(![bal.size,bal.height,bal.spacing,bal.rail].every(Number.isFinite)||bal.size<10||bal.size>=w/3||bal.height<100||bal.height>2000||bal.spacing<bal.size||bal.spacing>1000||bal.rail<10||bal.rail>160))throw Error('Check spindle size, height, spacing and rail size.');
 cells.forEach((cell,i)=>{
  const top=(i+1)*r;
  solid(strip(cell,-p.nosing,cell.length,-innerHalf,innerHalf),top-p.tread,p.tread,mats.tread,'Tread '+(i+1));
  if(p.closed)riserAt(cell,0,i+1,i*r,r-p.tread);
  if(p.stringers)for(const side of [-1,1]){
   const edge=side*w/2,inner=edge-side*p.stringerThickness;
   solid(strip(cell,0,cell.length,Math.min(edge,inner),Math.max(edge,inner)),Math.max(0,top-p.tread-p.stringerHeight),Math.min(p.stringerHeight,top-p.tread),mats.stringer,'Segmented stringer reference '+(i+1),undefined);
  }
  if(bal&&bal.style!=='none'){
   const sides=bal.side==='both'?[-1,1]:[bal.side==='left'?-1:1];
   const per=Math.max(1,Math.ceil(cell.length/bal.spacing));
   for(const side of sides)for(let j=0;j<per;j++){const point=cell.at((j+.5)*cell.length/per,side*(w/2-bal.size*.7));positions.push({point,y:top,side});}
  }
 });
 const last=cells[cells.length-1];
 if(p.closed)riserAt(last,last.length,count+1,count*r,p.landing?r-p.tread:r);
 if(p.landing>0){
  const {x,z,a}=finish,c=Math.cos(a),s=Math.sin(a),pt=(d:number,o:number):P=>[x+c*d-s*o,z+s*d+c*o];
  solid([pt(0,-w/2),pt(p.landing,-w/2),pt(p.landing,w/2),pt(0,w/2)],p.rise-p.tread,p.tread,mats.tread,'Top landing');
 }
 if(bal&&bal.style!=='none'){
  if(positions.length>140)throw Error('Too many balusters (maximum 140). Increase spacing.');
  for(let i=0;i<positions.length;i++){
   const a=positions[i],b=positions.slice(i+1).find(p=>p.side===a.side),radius=bal.size/2;
   const poly:P[]=bal.style==='round'?Array.from({length:20},(_,i)=>[a.point[0]+radius*Math.cos(i*Math.PI/10),a.point[1]+radius*Math.sin(i*Math.PI/10)]):[[-radius,-radius],[radius,-radius],[radius,radius],[-radius,radius]].map(([x,z])=>[x+a.point[0],z+a.point[1]] as P);
   solid(poly,a.y,bal.height,mats.baluster,'Spindle '+(i+1),{length:bal.height,width:bal.size,thickness:bal.size,note:bal.style+' visual spindle reference'},b?{to:[b.point[0]-a.point[0],b.y-a.y,b.point[1]-a.point[1]],diameter:bal.rail,material:mats.rail}:undefined);
  }
 }
 return {count,distance,r};
}

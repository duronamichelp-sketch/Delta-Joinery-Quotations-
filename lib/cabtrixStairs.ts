import {generateSectionFlight} from './stairSections';
import {fromTemplate,unitDimensions,type ReferenceDesign} from './quickDrawings';
import {rakeMetrics} from './rakeGeometry';
export type UnderstairsSpec={high:number;low:number;width:number;depth:number;thickness:number;back:number;legs:number;clearance:number;maxBay:number;shelves:number;doors:boolean;leftFiller?:number;rightFiller?:number;topFiller?:boolean;plinth?:boolean;highSide:'left'|'right'};
export type StairSection={kind:'straight'|'curve';length:number;steps:number;radius:number;sweep:number};
export type StairSpec={sections?:StairSection[];materials?:{tread?:string;riser?:string;stringer?:string;baluster?:string;rail?:string};balusters?:{style:'none'|'square'|'round';side:'left'|'right'|'both';height:number;size:number;spacing:number;rail:number};rise:number;run:number;width:number;steps:number;tread:number;nosing:number;riser:number;closed:boolean;stringers:boolean;stringerThickness:number;stringerHeight:number;landing:number;direction:'left'|'right'};
export type ConstructionSpec={kind:'stairs';values:StairSpec}|{kind:'under-stairs';values:UnderstairsSpec};
export const defaultUnderstairs:UnderstairsSpec={high:2400,low:400,width:3000,depth:550,thickness:18.5,back:18.5,legs:100,clearance:10,maxBay:600,shelves:1,doors:true,highSide:'right'};
export const defaultStairs:StairSpec={rise:2800,run:3600,width:900,steps:15,tread:32,nosing:20,riser:18.5,closed:true,stringers:true,stringerThickness:38,stringerHeight:240,landing:0,direction:'right'};
const mm=(n:number)=>Math.round(n*20)/20;
const number=(n:number)=>Number.isFinite(n);
export function constructionComponents(spec:ConstructionSpec,id:()=>string):{units:ReferenceDesign[];message:string}{
 const group={id:id(),name:spec.kind==='stairs'?'Stair flight':'Under-stairs cabinets'};
 const out:ReferenceDesign[]=[];
 const add=(unit:ReferenceDesign,label:string)=>{const materials=spec.kind==='stairs'?spec.values.materials:undefined;const body=unit.finishes?.body??(label.startsWith('Tread')||label==='Top landing'?materials?.tread:label.startsWith('Riser')?materials?.riser:label.toLowerCase().includes('stringer')?materials?.stringer:undefined);out.push({...unit,finishes:body?{...unit.finishes,body}:unit.finishes,id:id(),name:label,componentName:label,assemblyGroup:group,constructionKind:spec.kind});};
 if(spec.kind==='under-stairs'){
  const p=spec.values,{high,low,width,depth,thickness:t,legs,clearance,maxBay,shelves}=p;
  if(![high,low,width,depth,t,p.back,legs,clearance,maxBay,shelves].every(number)||high<=low||low<0||high>10000||width<150||width>10000||t<6||t>60||depth<=p.back+5||depth>3000||p.back<3||legs<0||clearance<0||maxBay<150||maxBay>1200||shelves<0||shelves>12||!Number.isInteger(shelves))throw Error('Check all cabinet dimensions, board thicknesses and shelf count.');
  const slope=(high-low)/width,vertical=t*Math.hypot(1,slope);
  // From the front negative Z, increasing local X appears leftward.
  const lf=p.leftFiller??0,rf=p.rightFiller??0;
  if(![lf,rf].every(n=>number(n)&&n>=0&&n<=300)||lf+rf>=width-150||legs>1000)throw Error('Check filler widths and leg height.');
  const at=(x:number)=>p.highSide==='left'?low+slope*x:high-slope*x;
  const minX=rf,maxX=width-lf;
  // A true zero-height stair end cannot house a cabinet. Leave the unusable wedge explicit.
  const minimum=legs+clearance+Math.max(p.doors?130:60,t+vertical+(shelves+1)*t+15);
  const omit=Math.max(0,Math.ceil((minimum-low)/slope*20)/20);
  const start=Math.max(minX,p.highSide==='left'?omit:0),finish=Math.min(maxX,p.highSide==='right'?width-omit:width);
  if(finish-start<150)throw Error('Not enough usable height for a cabinet. Reduce shelves, legs or clearance.');
  const usable=finish-start,count=Math.ceil(usable/maxBay);
  if(count>50||usable/count<150)throw Error('Adjust the maximum cabinet width or available span.');
  for(let i=0;i<count;i++){
   const x=mm(start+i*usable/count),end=mm(start+(i+1)*usable/count),w=mm(end-x);
   const l=mm(at(x)-legs-clearance),r=mm(at(end)-legs-clearance);
   const unit:ReferenceDesign={...fromTemplate('cabinet'),width:String(w),height:String(Math.max(l,r)),depth:String(depth),thickness:String(t),backThickness:String(p.back),shelves:String(shelves),doors:p.doors?'1':'0',legHeight:String(legs),trim:p.plinth?{plinth:true,continuousPlinth:true}:undefined,rakedTop:true,sideHeights:{left:String(l),right:String(r)},doorHandles:[l>r?'right':'left'],placement:{x,y:0,angle:0}};
   if(!unitDimensions(unit))throw Error('Cabinet '+(i+1)+' does not have enough internal space. Adjust dimensions or shelves.');
   add(unit,'Under-stairs unit '+(i+1));
  }
  const filler=(label:string,x:number,w:number,bottomL:number,bottomR:number,topL:number,topR:number)=>{
   if(w<1||Math.min(topL-bottomL,topR-bottomR)<.05)return;
   const y=mm(Math.min(bottomL,bottomR)),h=mm(Math.max(topL,topR)-y);
   if(h<1)return;
   const outline:[number,number][]=[[0,mm(bottomL-y)],[mm(w),mm(bottomR-y)],[mm(w),mm(topR-y)],[0,mm(topL-y)]];
   add({...fromTemplate('panel'),width:String(mm(w)),height:String(h),depth:String(t),thickness:String(t),elevation:String(y),profileOutline:outline,placement:{x:mm(x),y:-t,angle:0}},label);
  };
  filler('Right scribe filler',0,rf,legs,legs,at(0)-clearance,at(rf)-clearance);
  filler('Left scribe filler',width-lf,lf,legs,legs,at(width-lf)-clearance,at(width)-clearance);
  if(p.topFiller&&clearance>=1)filler('Sloping top filler',start,usable,at(start)-clearance,at(finish)-clearance,at(start),at(finish));
  out[0].constructionSpec=spec;
  return {units:out,message:count+' fitted cabinet'+(count===1?'':'s')+' · '+mm(Math.atan(slope)*180/Math.PI)+'° incline'+(omit?' · '+mm(omit)+' mm low-end wedge left clear':'')};
 }
 const p=spec.values,{rise,run,width,steps,tread,nosing,riser,landing}=p;
 if(p.sections?.length||p.balusters?.style&&p.balusters.style!=='none'){const r=generateSectionFlight(p,add);if(out.length>195)throw Error('Use fewer components per assembly (maximum 195). Split into separate flights if needed.');out[0].constructionSpec=spec;return {units:out,message:r.count+' treads / '+(r.count+1)+' risers · '+mm(r.r)+' mm uniform rise · '+mm(r.distance)+' mm centreline run'};}
 if(![rise,run,width,steps,tread,nosing,riser,landing,p.stringerThickness,p.stringerHeight].every(number)||!Number.isInteger(steps)||steps<2||steps>40||rise<=0||rise>10000||run<=0||run>10000||width<150||width>3000||landing<0||run+landing>10000||tread<10||riser<3||nosing<0||p.stringerThickness<10||p.stringerHeight<40)throw Error('Check the stair dimensions and step count.');
 const r=rise/steps,g=run/(steps-1);
 if(tread>=r||riser>=g||nosing>=g||p.stringers&&(p.stringerThickness*2>=width||p.stringerHeight>=rise||p.stringerThickness>1000))throw Error('Tread, riser, nosing or stringer dimensions exceed the stair geometry.');
 const sign=p.direction==='right'?1:-1;
 const orient=(x:number,span:number)=>sign>0?x:run-x-span;
 const make=(type:'panel'|'worktop',w:number,h:number,d:number,t:number,x:number,z:number,elev:number,angle=0):ReferenceDesign=>({...fromTemplate(type),width:String(mm(w)),height:String(mm(h)),depth:String(mm(d)),thickness:String(t),elevation:String(mm(elev)),placement:{x:mm(x),y:mm(z),angle}});
 for(let i=0;i<steps;i++){
  const x=i*g,top=(i+1)*r;
  // Treads extend toward the lower step; first nosing projects past the first riser.
  if(i<steps-1)add(make('worktop',g+nosing,tread,width,tread,orient(x-nosing,g+nosing),0,top-tread),'Tread '+(i+1));
  if(p.closed){
   const rx=sign>0?x+riser:run-x;
   add(make('panel',width,i===steps-1&&!landing?r:r-tread,riser,riser,rx,0,i*r,1),'Riser '+(i+1));
  }
 }
 if(landing>0)add(make('worktop',landing,tread,width,tread,sign>0?run:-landing,0,rise-tread),'Top landing');
 if(p.stringers){
  // Reference stringers have sloped ends; not a structurally sized load-bearing detail.
  const h=p.stringerHeight,y=Math.max(0,rise-h),lo=Math.max(0,r-h),profile:[number,number][] = sign>0?[[0,lo],[run,y],[run,rise],[0,r]]:[[0,y],[run,lo],[run,r],[0,rise]];
  for(const z of [0,width-p.stringerThickness]){
   add({...make('panel',run,rise,p.stringerThickness,p.stringerThickness,0,z,0),profileOutline:profile},z===0?'Left stringer reference':'Right stringer reference');
  }
 }
 out[0].constructionSpec=spec;
 return {units:out,message:steps+' risers / '+(steps-1)+' treads · '+mm(r)+' mm rise · '+mm(g)+' mm going · '+mm(Math.atan2(r,g)*180/Math.PI)+'° pitch'};
}
export function constructionHasSpecial(design:ReferenceDesign){return [design,...(design.adjacentUnits??[])].some(u=>u.rakedTop||u.profileOutline||u.floorOutline||u.constructionKind==='stairs');}
export function constructionFitSummary(p:UnderstairsSpec){const m=rakeMetrics(p.width,p.low,p.high,p.thickness);return Number.isFinite(m.angle)?mm(m.angle):0;}

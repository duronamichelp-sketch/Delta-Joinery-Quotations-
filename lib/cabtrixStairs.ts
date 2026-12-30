import {generateSectionFlight} from './stairSections';
import {fromTemplate,unitDimensions,type ReferenceDesign} from './quickDrawings';
import {rakeMetrics} from './rakeGeometry';
export type UnderstairsSpec={high:number;low:number;width:number;depth:number;thickness:number;back:number;legs:number;clearance:number;maxBay:number;shelves:number;doors:boolean;leftFiller?:number;rightFiller?:number;topFiller?:boolean;sourceStairId?:string;plinth?:boolean;highSide:'left'|'right'};
export type StairSection={kind:'straight'|'curve';length:number;steps:number;radius:number;sweep:number};
export type StairSpec={sections?:StairSection[];materials?:{tread?:string;riser?:string;stringer?:string;baluster?:string;rail?:string};balusters?:{style:'none'|'square'|'round';side:'left'|'right'|'both';height:number;size:number;spacing:number;rail:number};rise:number;run:number;width:number;steps:number;tread:number;nosing:number;riser:number;closed:boolean;stringers:boolean;stringerThickness:number;stringerHeight:number;housingDepth?:number;landing:number;direction:'left'|'right'};
export type ConstructionSpec={kind:'stairs';values:StairSpec}|{kind:'under-stairs';values:UnderstairsSpec};
export const defaultUnderstairs:UnderstairsSpec={high:2400,low:400,width:3000,depth:550,thickness:18.5,back:18.5,legs:100,clearance:10,maxBay:600,shelves:1,doors:true,highSide:'right'};
export const defaultStairs:StairSpec={rise:2800,run:3600,width:900,steps:15,tread:32,nosing:20,riser:18.5,closed:true,stringers:true,stringerThickness:38,stringerHeight:240,housingDepth:12,landing:0,direction:'right'};
const mm=(n:number)=>Math.round(n*20)/20;
const number=(n:number)=>Number.isFinite(n);
export function constructionComponents(spec:ConstructionSpec,id:()=>string):{units:ReferenceDesign[];message:string}{
 const group={id:id(),name:spec.kind==='stairs'?'Stair flight':'Under-stairs cabinets'};
 const out:ReferenceDesign[]=[];
 const add=(unit:ReferenceDesign,label:string)=>{const materials=spec.kind==='stairs'?spec.values.materials:undefined;const body=unit.finishes?.body??(label.startsWith('Tread')||label==='Top landing'?materials?.tread:label.startsWith('Riser')?materials?.riser:label.toLowerCase().includes('stringer')?(materials?.stringer??'solid-oak'):undefined);const part:ReferenceDesign={...unit,finishes:body?{...unit.finishes,body}:unit.finishes,id:id(),name:label,componentName:label,assemblyGroup:group,constructionKind:spec.kind};const dimensions=stringerDimensions(part);if(dimensions&&part.referenceCut)part.referenceCut={...part.referenceCut,length:dimensions.blankLength,width:dimensions.boardWidth};out.push(part);};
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
  const fitStart=p.highSide==='left'?omit:0,fitEnd=p.highSide==='right'?width-omit:width;
  const start=Math.max(minX,fitStart+rf),finish=Math.min(maxX,fitEnd-lf);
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
  const sideClearance=p.topFiller?0:clearance;
  filler('Right scribe filler',start-rf,rf,legs,legs,at(start-rf)-sideClearance,at(start)-sideClearance);
  filler('Left scribe filler',finish,lf,legs,legs,at(finish)-sideClearance,at(finish+lf)-sideClearance);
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
 const make=(type:'panel'|'worktop',w:number,h:number,d:number,t:number,x:number,z:number,elev:number,angle=0):ReferenceDesign=>({...fromTemplate(type),width:String(mm(w)),height:String(mm(h)),depth:String(mm(d)),thickness:String(mm(t)),elevation:String(mm(elev)),placement:{x:mm(x),y:mm(z),angle}});
 const st=p.stringerThickness,housing=p.stringers?(p.housingDepth??Math.min(12,st/3)):0;
 if(p.stringers&&(!number(housing)||housing<1||housing>st-5))throw Error('Housing depth must leave at least 5 mm of outer stringer material.');
 const inset=p.stringers?st-housing:0,insideWidth=width-2*inset;
 const pockets:{x:number;y:number;width:number;height:number}[]=[];
 for(let i=0;i<steps;i++){
  const x=i*g,top=(i+1)*r;
  if(i<steps-1){
   add(make('worktop',g+nosing,tread,insideWidth,tread,orient(x-nosing,g+nosing),inset,top-tread),'Tread '+(i+1));
   pockets.push({x:x-nosing,y:top-tread,width:g+nosing,height:tread});
  }
  if(p.closed){
   const rh=i===steps-1&&!landing?r:r-tread,rx=sign>0?x+riser:run-x;
   add(make('panel',insideWidth,rh,riser,riser,rx,inset,i*r,1),'Riser '+(i+1));
   pockets.push({x,y:i*r,width:riser,height:rh});
  }
 }
 if(landing>0){add(make('worktop',landing,tread,insideWidth,tread,sign>0?run:-landing,inset,rise-tread),'Top landing');pockets.push({x:run,y:rise-tread,width:Math.min(landing,riser),height:tread});}
 if(p.stringers){
  // Housed straight stringers: an unbroken outer skin and a routed inner face.
  const pitch=r/g,margin=25,h=p.stringerHeight,from=-nosing,to=run+riser;
  const upper=(x:number)=>r+(x+nosing)*pitch+margin;
  const lower=(x:number)=>upper(x)-h;
  if(h<r+(nosing+riser)*pitch+margin)throw Error('Increase stringer height to contain the tread and riser housings.');
  const floorCross=from-lower(from)/pitch;
  const lowSide=mm(Math.max(from,Math.min(to,floorCross)));
  const normal:[number,number][]=[[from,Math.max(0,lower(from))]];
  if(lowSide>from&&lowSide<to)normal.push([lowSide,0]);
  normal.push([to,Math.max(0,lower(to))],[to,upper(to)],[from,upper(from)]);
  const origin=sign>0?from:run-to,span=mm(to-from);
  const profile=normal.map(([x,y])=>[mm((sign>0?x:run-x)-origin),mm(y)] as [number,number]);
  const height=Math.max(...profile.map(p=>p[1]));
  const slots=pockets.map(q=>({x:mm(orient(q.x,q.width)-origin),y:mm(q.y),width:mm(q.width),height:mm(q.height)}));
  for(const z of [0,width-st]){
   const near=z===0,label=near?'Left stringer reference':'Right stringer reference';
   add({...make('panel',span,height,st,st,origin,z,0),profileOutline:profile,stairHousing:{depth:mm(housing),innerFace:near?'far':'near',pockets:slots},referenceCut:{length:span,width:height,thickness:st,note:'Housed stringer. Inner face routing '+mm(housing)+' mm deep. Profile X/Y: '+profile.map(q=>q.join(',')).join(' / ')+'; slots X,Y,W,H: '+slots.map(q=>[q.x,q.y,q.width,q.height].join(',')).join(' / ')}},label);
  }
 }
 out[0].constructionSpec=spec;
 return {units:out,message:steps+' risers / '+(steps-1)+' treads · '+mm(r)+' mm rise · '+mm(g)+' mm going · '+mm(Math.atan2(r,g)*180/Math.PI)+'° pitch'};
}
export function constructionHasSpecial(design:ReferenceDesign){return [design,...(design.adjacentUnits??[])].some(u=>u.furnitureDoorPreview||u.rakedTop||u.profileOutline||u.floorOutline||u.panelShape?.type==='bend'&&u.panelShape.arcs||u.constructionKind==='stairs');}
export function constructionFitSummary(p:UnderstairsSpec){const m=rakeMetrics(p.width,p.low,p.high,p.thickness);return Number.isFinite(m.angle)?mm(m.angle):0;}

/** Match a straight stair to its actual lower stringer edge, including its placed orientation. */
export function straightStringerFit(unit:ReferenceDesign){
 const points=unit.profileOutline;
 if(unit.constructionKind!=='stairs'||!unit.componentName?.startsWith('Left stringer')||!points?.length)return null;
 const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length]})).filter(({a,b})=>Math.abs(a[0]-b[0])>1&&Math.abs(a[1]-b[1])>1);
 const edge=edges.sort((a,b)=>(a.a[1]+a.b[1])-(b.a[1]+b.b[1]))[0];
 if(!edge)return null;
 const [left,right]=[edge.a,edge.b].sort((a,b)=>a[0]-b[0]);
 const width=mm(right[0]-left[0]),high=Math.max(left[1],right[1]),low=Math.min(left[1],right[1]);
 if(width<150||high<=low)return null;
 return {offsetX:left[0],width,high:mm(high),low:mm(low),highSide:(right[1]>left[1]?'left':'right') as UnderstairsSpec['highSide']};
}

/** Upgrade old generated straight flights in place, preserving project and component identity.
 * Incomplete/customised groups are deliberately left alone rather than silently rebuilding them. */
export function upgradeLegacyHousedFlights(design:ReferenceDesign):ReferenceDesign{
 const parts=[design,...(design.adjacentUnits??[])];
 let updated:ReferenceDesign[]|undefined;
 for(const source of parts){
  const spec=source.constructionSpec,group=source.assemblyGroup;
  if(spec?.kind!=='stairs'||!group||!spec.values.stringers||spec.values.sections?.length||spec.values.balusters?.style&&spec.values.balusters.style!=='none')continue;
  const members=parts.map((u,i)=>({u,i})).filter(({u})=>u.assemblyGroup?.id===group.id);
  if(!members.some(({u})=>u.componentName?.startsWith('Left stringer')&&!u.stairHousing))continue;
  const anchor=members.find(({u})=>u.componentName==='Tread 1')?.u;
  if(!anchor?.placement)continue;
  try{
   const fresh=constructionComponents(spec,()=> '').units;
   const byName=new Map(fresh.map(u=>[u.componentName,u]));
   if(members.length!==fresh.length||members.some(({u})=>!u.placement||!byName.has(u.componentName)))continue;
   const f=byName.get('Tread 1')!;
   const rotation=anchor.placement.angle,angle=rotation*Math.PI/2,c=Math.cos(angle),si=Math.sin(angle);
   // Use the centre of the original tread so the stair remains centred even
   // when the legacy tread ran through both outside stringer faces.
   const newCentre=f.placement!.y+Number(f.depth)/2;
   const oldX=anchor.placement.x-si*Number(anchor.depth)/2;
   const oldZ=anchor.placement.y+c*Number(anchor.depth)/2;
   const dx=oldX-(f.placement!.x*c-newCentre*si),dz=oldZ-(f.placement!.x*si+newCentre*c);
   const elev=Number(anchor.elevation??0)-Number(f.elevation??0);
   if(![dx,dz,elev].every(Number.isFinite))continue;
   // Reject separately rotated or repositioned parts, instead of moving a
   // user-edited flight unexpectedly. Horizontal and vertical tolerances
   // allow the legacy tread and riser widths and old stringer profiles.
   if(members.some(({u})=>{const n=byName.get(u.componentName)!;const x=dx+n.placement!.x*c-n.placement!.y*si,z=dz+n.placement!.x*si+n.placement!.y*c;return u.placement!.angle!==(n.placement!.angle+rotation)%4||Math.abs(Number(u.elevation??0)-Number(n.elevation??0)-elev)>Math.max(1,spec.values.tread)||!u.componentName?.includes('stringer')&&Math.hypot(u.placement!.x-x,u.placement!.y-z)>spec.values.stringerThickness+1;}))continue;
   const next=members.map(({u,i})=>{
    const n=byName.get(u.componentName)!,p=n.placement!;
    return {i,u:{...u,width:n.width,height:n.height,depth:n.depth,thickness:n.thickness,profileOutline:n.profileOutline,floorOutline:n.floorOutline,stairHousing:n.stairHousing,referenceCut:n.referenceCut,elevation:String(mm(Number(n.elevation??0)+elev)),placement:{x:mm(dx+p.x*c-p.y*si),y:mm(dz+p.x*si+p.y*c),angle:(p.angle+rotation)%4}}};
   });
   if(next.some(({u})=>!unitDimensions(u)))continue;
   updated??=parts.slice();for(const {i,u} of next)updated[i]=u;
  }catch{/* Leave the saved assembly unchanged if its dimensions no longer fit. */}
 }
 return updated?{...updated[0],adjacentUnits:updated.slice(1).map(u=>({...u,adjacentUnits:undefined}))}:design;
}

/** Actual straight stringer blank measured along and perpendicular to the pitch. */
export function stringerDimensions(unit:ReferenceDesign){
 const points=unit.profileOutline;
 if(unit.constructionKind!=='stairs'||!unit.componentName?.toLowerCase().includes('stringer')||!points?.length)return null;
 const slopes=points.map((a,i)=>({a,b:points[(i+1)%points.length]})).filter(({a,b})=>Math.abs(a[0]-b[0])>1&&Math.abs(a[1]-b[1])>1);
 const edge=slopes.sort((a,b)=>Math.hypot(b.b[0]-b.a[0],b.b[1]-b.a[1])-Math.hypot(a.b[0]-a.a[0],a.b[1]-a.a[1]))[0];
 if(!edge)return null;
 const dx=edge.b[0]-edge.a[0],dy=edge.b[1]-edge.a[1],length=Math.hypot(dx,dy),c=dx/length,k=dy/length;
 const along=points.map(([x,y])=>x*c+y*k),across=points.map(([x,y])=>-x*k+y*c);
 const xs=points.map(p=>p[0]);
 return {boardWidth:mm(Math.max(...across)-Math.min(...across)),blankLength:mm(Math.max(...along)-Math.min(...along)),slopeLength:mm(length),horizontalRun:mm(Math.max(...xs)-Math.min(...xs)),thickness:Number(unit.thickness)};
}


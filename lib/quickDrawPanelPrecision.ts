import {centreDimensions,isUprightMachiningDatum,featureOutline,grooveEndpoints,validateFeature,type MachiningPanel,type MachiningOperation} from './quickDrawMachining';

export type Point2=[number,number];
export type SnapMode='smart'|'centre'|'edge'|'grid'|'off';
export type PrecisionPoint={point:Point2;label:string};
export type MeasureMode='distance'|'horizontal'|'vertical'|'angle'|'ordinate'|'chain'|'baseline';
const distance=(a:Point2,b:Point2)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const round=(n:number)=>Math.round(n*1e6)/1e6;
export const toDisplay=(panel:Pick<MachiningPanel,'key'>,[x,y]:Point2):Point2=>isUprightMachiningDatum(panel)?[y,x]:[x,y];
export const toDatum=toDisplay;
export function displaySize(panel:MachiningPanel):Point2{const d=centreDimensions(panel,{x:0,y:0});return [d.width,d.height];}
function nearestSegment(p:Point2,a:Point2,b:Point2):Point2{
 const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;
 return [a[0]+x*t,a[1]+y*t];
}
export function snapPanelPoint(panel:MachiningPanel,p:Point2,tolerance:number,mode:SnapMode,grid=10,references:Point2[]=[]):PrecisionPoint{
 const [w,h]=displaySize(panel),raw:Point2=[Math.max(0,Math.min(w,p[0])),Math.max(0,Math.min(h,p[1]))];
 if(mode==='off')return {point:raw.map(v=>Math.round(v*20)/20) as Point2,label:'Free'};
 if(mode==='grid')return {point:[Math.max(0,Math.min(w,Math.round(raw[0]/grid)*grid)),Math.max(0,Math.min(h,Math.round(raw[1]/grid)*grid))],label:'Grid'};
 const candidates:{point:Point2;label:string;priority:number}[]=[];
 const add=(q:Point2,label:string,priority:number)=>{if(distance(q,raw)<=tolerance)candidates.push({point:q,label,priority});};
 const contour=(pts:Point2[],label:string,vertices=true)=>{
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length];
   if(mode!=='centre'&&vertices){add(a,label+' endpoint',1);add([(a[0]+b[0])/2,(a[1]+b[1])/2],label+' midpoint',2);}
   if(mode!=='centre')add(nearestSegment(raw,a,b),label+' edge',3);
  }
 };
 contour(panel.outline.map(q=>toDisplay(panel,q)),'Panel');
 if(mode!=='edge')add([w/2,h/2],'Panel centre',0);
 for(const q of references)if(mode!=='edge')add(toDisplay(panel,q),'Hardware centre',0);
 const features=panel.operations.filter(o=>!validateFeature(panel,o));
 for(const op of features){
  const centre=toDisplay(panel,[op.x,op.y]);if(mode!=='edge')add(centre,'Feature centre',0);
  if(op.kind==='mark')continue;
  if(op.kind==='circle'){
   const r=op.diameter/2;
   if(mode!=='centre'){
    for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2])add([centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a)],'Quadrant',1);
    const a=Math.atan2(raw[1]-centre[1],raw[0]-centre[0]);add([centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a)],'Bore edge',3);
   }
  }else{
   const outline=featureOutline(op);
   if(mode!=='centre'){
    add(toDisplay(panel,outline.start),'Endpoint',1);
    let from=outline.start;const q=toDatum(panel,raw);
    for(const seg of outline.segments){
     add(toDisplay(panel,seg.end),'Endpoint',1);
     if(seg.kind==='line'){
      add(toDisplay(panel,[(from[0]+seg.end[0])/2,(from[1]+seg.end[1])/2]),'Midpoint',2);
      add(toDisplay(panel,nearestSegment(q,from,seg.end)),'Profile edge',3);
     }else{
      const [cx,cy]=seg.centre,r=distance(from,seg.centre),a=Math.atan2(from[1]-cy,from[0]-cx),end=Math.atan2(seg.end[1]-cy,seg.end[0]-cx);
      let sweep=end-a;while(sweep>=0)sweep-=Math.PI*2;
      const at=(theta:number):Point2=>[cx+r*Math.cos(theta),cy+r*Math.sin(theta)];
      add(toDisplay(panel,at(a+sweep/2)),'Arc midpoint',2);
      const relative=(theta:number)=>((a-theta)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
      const theta=Math.atan2(q[1]-cy,q[0]-cx);
      if(relative(theta)<=-sweep+1e-8)add(toDisplay(panel,at(theta)),'Arc edge',3);
      for(const quadrant of [0,Math.PI/2,Math.PI,3*Math.PI/2])if(relative(quadrant)<=-sweep+1e-8)add(toDisplay(panel,at(quadrant)),'Quadrant',1);
     }
     from=seg.end;
    }
   }
   if(op.kind==='groove'&&mode==='smart'){const ends=grooveEndpoints(op);add(toDisplay(panel,ends.start),'Groove start',1);add(toDisplay(panel,ends.end),'Groove end',1);}
  }
 }
 for(const hole of panel.legacyHoles){const q=toDisplay(panel,[hole.x,hole.y]),r=hole.diameter/2;if(mode!=='edge')add(q,'Hole centre',0);if(mode!=='centre'){const a=Math.atan2(raw[1]-q[1],raw[0]-q[0]);add([q[0]+r*Math.cos(a),q[1]+r*Math.sin(a)],'Hole edge',3);}}
 // At coincident centres, identify the actual machined feature rather
 // than the generic panel centre. Do not disturb nearest-point ordering.
 const generic=(label:string)=>label==='Panel centre'?1:0;
 candidates.sort((a,b)=>a.priority-b.priority||distance(a.point,raw)-distance(b.point,raw)||generic(a.label)-generic(b.label));
 return candidates[0]?{point:candidates[0].point.map(round) as Point2,label:candidates[0].label}:{point:raw.map(v=>Math.round(v*20)/20) as Point2,label:'Free'};
}
export function measurePoints(a:Point2,b:Point2,c?:Point2){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
 const denom=c?distance(a,b)*distance(b,c):0;
 const angle=c?(denom>1e-12?Math.acos(Math.max(-1,Math.min(1,((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/denom)))*180/Math.PI:NaN):Math.atan2(dy,dx)*180/Math.PI;
 return {dx:Math.abs(dx),dy:Math.abs(dy),length,angle};
}
export function grooveFromEndpoints(a:Point2,b:Point2){
 return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,width:distance(a,b),angle:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI};
}
export function mirrorFeature(panel:MachiningPanel,op:MachiningOperation,axis:'horizontal'|'vertical'):MachiningOperation{
 const [w,h]=displaySize(panel),[x,y]=toDisplay(panel,[op.x,op.y]),p=toDatum(panel,axis==='horizontal'?[w-x,y]:[x,h-y]);
 const reflectX=isUprightMachiningDatum(panel)?axis==='vertical':axis==='horizontal';
 // Keep local start and end associated with the same physical end after reflection.
 const angle=(op.angle??0)*Math.PI/180,dx=Math.cos(angle)*(reflectX?-1:1),dy=Math.sin(angle)*(reflectX?1:-1);
 return {...op,x:p[0],y:p[1],angle:op.kind==='circle'||op.kind==='mark'?undefined:Math.atan2(dy,dx)*180/Math.PI};
}


// Labels refer to physical edges in Face A's fixed machining datum, not the camera.
export function edgeLabels(panel:MachiningPanel){
 const d=centreDimensions(panel,{x:0,y:0});
 const depthEdges=/^(gable|divider|left-drawer-hinge-filler|right-drawer-hinge-filler):/.test(panel.key);
 return {left:depthEdges?'Front':'Left',right:depthEdges?'Back':'Right',bottom:d.nearLabel,top:d.farLabel};
}

// Initial LED channel is internal, long-axis, and immediately valid for a standard board.
export function defaultLEDGroove(panel:MachiningPanel):MachiningOperation{
 const [w,h]=displaySize(panel),[x,y]=toDatum(panel,[w/2,h/2]),long=Math.max(w,h);
 const direction=grooveFromEndpoints(toDatum(panel,[0,0]),toDatum(panel,w>=h?[1,0]:[0,1]));
 return {id:'draft',kind:'groove',face:'A',purpose:'LED groove',x,y,width:long-Math.min(20,long*.2),height:Math.min(12,Math.min(w,h)*.5),depth:Math.max(.05,Math.min(9,panel.part.thickness-.05)),diameter:0,through:false,angle:direction.angle,roundStart:false,roundEnd:false};
}

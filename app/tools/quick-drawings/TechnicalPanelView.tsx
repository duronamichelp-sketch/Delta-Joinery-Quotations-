'use client';
import {useId,useState,useRef,type PointerEvent} from 'react';
import {featureOutline,featureSize,isUprightMachiningDatum,validateFeature,type MachiningPanel,type MachiningOperation,type MachiningFace} from '../../../lib/quickDrawMachining';
import {displaySize,edgeLabels,measurePoints,snapPanelPoint,toDisplay,type Point2,type SnapMode,type MeasureMode,type PrecisionPoint} from '../../../lib/quickDrawPanelPrecision';
import type {HardwarePosition} from '../../../lib/quickDrawHardwareDrilling';
import type {PanelAppearance} from './DissectUnit';
type Props={appearance?:PanelAppearance;panel:MachiningPanel;face:MachiningFace;references:HardwarePosition[];pending:MachiningOperation[];centre?:Point2;selected:string|null;interaction:'place'|'select'|'measure'|'pan';snap:SnapMode;grid:boolean;gridSize:number;showReferences:boolean;showDimensions:boolean;measureMode:MeasureMode;points:Point2[];onPoint:(p:Point2)=>void;onPick:(op:MachiningOperation)=>void};
const fmt=(n:number)=>String(Math.round(n*100)/100);
const dist=(a:Point2,b:Point2)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const tag=(op:MachiningOperation,i:number)=>(op.kind==='circle'?'H':op.kind==='groove'?'G':op.kind==='mark'?'R':op.through?'C':'P')+String(i+1).padStart(3,'0');
export {tag as operationTag};
function pathFor(panel:MachiningPanel,op:MachiningOperation){
 const profile=featureOutline(op),p=(q:Point2)=>toDisplay(panel,q),s=p(profile.start);
 let d='M '+s.join(' '),from=profile.start;
 for(const seg of profile.segments){
  const end=p(seg.end);
  if(seg.kind==='line')d+=' L '+end.join(' ');
  else{const r=dist(from,seg.centre);d+=' A '+r+' '+r+' 0 0 '+(isUprightMachiningDatum(panel)?1:0)+' '+end.join(' ');}
  from=seg.end;
 }
 return d+' Z';
}
export default function TechnicalPanelView(props:Props){
 const {panel,face,pending,centre,selected,interaction,snap,grid,gridSize,showReferences,showDimensions,measureMode,points,onPoint,onPick}=props;
 const appearance=props.appearance??{color:'#b9c5d0',name:'Panel',photo:false,horizontalGrain:false,image:undefined},edges=edgeLabels(panel);
 const [w,h]=displaySize(panel),span=Math.max(w,h),margin=span*.14,uid=useId().replace(/:/g,'');
 const svg=useRef<SVGSVGElement>(null),drag=useRef<{id:number;x:number;y:number;cx:number;cy:number;pan:boolean;moved:boolean}|null>(null);
 const [view,setView]=useState({zoom:1,cx:w/2,cy:h/2});
 const [hover,setHover]=useState<PrecisionPoint|null>(null);
 const vw=(w+2*margin)/view.zoom,vh=(h+2*margin)/view.zoom;
 const fs=span*.023/view.zoom,tick=span*.009/view.zoom,stroke=1.2;
 const visible=panel.operations.filter(o=>(o.face===face||o.through)&&!validateFeature(panel,o));
 const refs=showReferences?props.references.filter(p=>p.face===face):[];
 const refPoints=refs.map(p=>[p.x,p.y] as Point2);
 const label=(p:Point2,value:string,color='#e2e8f0',anchor:'start'|'middle'|'end'='middle')=><text x={p[0]} y={-p[1]} transform="scale(1 -1)" fill={color} fontSize={fs} textAnchor={anchor} stroke="#101822" strokeWidth={fs*.17} paintOrder="stroke" pointerEvents="none">{value}</text>;
 const cross=(p:Point2,color:string,r=tick)=><path d={'M '+(p[0]-r)+' '+p[1]+' h '+2*r+' M '+p[0]+' '+(p[1]-r)+' v '+2*r} stroke={color} strokeWidth={1.3} vectorEffect="non-scaling-stroke" fill="none" pointerEvents="none"/>;
 const line=(a:Point2,b:Point2,color='#5ebaff',dashed=false)=><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={stroke} strokeDasharray={dashed?'4 3':undefined} vectorEffect="non-scaling-stroke" pointerEvents="none"/>;
 function screen(e:{clientX:number;clientY:number}){const matrix=svg.current?.getScreenCTM();if(!matrix)return null;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return {point:[p.x,h-p.y] as Point2,scale:Math.max(.000001,Math.hypot(matrix.a,matrix.b))};}
 function pickAt(e:{clientX:number;clientY:number}){const raw=screen(e);if(!raw)return null;const [x,y]=raw.point;if(x< -8/raw.scale||x>w+8/raw.scale||y< -8/raw.scale||y>h+8/raw.scale)return null;return snapPanelPoint({...panel,operations:visible},raw.point,10/raw.scale,snap,gridSize,refPoints);}
 function down(e:PointerEvent<SVGSVGElement>){if(e.button!==0&&e.button!==1)return;const pan=interaction==='pan'||e.button===1;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,pan,moved:false};e.currentTarget.setPointerCapture(e.pointerId);if(pan)e.preventDefault();}
 function move(e:PointerEvent<SVGSVGElement>){
  const d=drag.current;
  if(d?.id===e.pointerId){
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(Math.hypot(dx,dy)>4)d.moved=true;
   if(d.pan){const m=svg.current?.getScreenCTM();if(m){const s=Math.max(.000001,Math.hypot(m.a,m.b));setView(v=>({...v,cx:d.cx-dx/s,cy:d.cy-dy/s}));}return;}
  }
  setHover(pickAt(e));
 }
 function up(e:PointerEvent<SVGSVGElement>){
  const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;
  if(d.pan||d.moved)return;
  if(interaction==='select'){
   const raw=screen(e);if(!raw)return;
   // Hit-test the actual cut silhouette, not the surrounding bounding box.
   const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-machining-id]')?.getAttribute('data-machining-id');
   const op=visible.find(o=>o.id===hit);
   if(op){onPick(op);return;}
   const q=pickAt(e);if(q)onPoint(q.point);
  }else{const q=pickAt(e);if(q)onPoint(q.point);}
 }
 function zoom(mult:number){setView(v=>({...v,zoom:Math.min(16,Math.max(.5,v.zoom*mult))}));}
 function shape(op:MachiningOperation,i:number,isPending=false){
  const p=toDisplay(panel,[op.x,op.y]),active=op.id===selected,fill=isPending?'#f59e0b':op.through?'#16212a':'#aa9274',ink=isPending?'#ffbf57':active?'#38bdf8':op.kind==='mark'?'#f2a94f':'#334e69';
  const common={fill:op.kind==='mark'?'none':fill,fillOpacity:isPending?.3:1,stroke:ink,strokeWidth:active?2.3:1.4,vectorEffect:'non-scaling-stroke' as const,'data-machining-id':isPending?undefined:op.id};
  return <g key={op.id+(isPending?'-draft':'')} style={{cursor:interaction==='select'?'pointer':undefined}}>
   {op.kind==='circle'?<circle cx={p[0]} cy={p[1]} r={op.diameter/2} {...common}/>:op.kind==='mark'?<g {...common}><circle cx={p[0]} cy={p[1]} r={tick*1.6} fill="transparent"/>{cross(p,ink,tick*1.2)}</g>:<path d={pathFor(panel,op)} {...common}/>}
   {cross(p,active?'#38bdf8':isPending?'#ffbf57':'#304a62',tick*.7)}
   {!isPending&&showDimensions&&label([p[0]+tick*1.5,p[1]+tick*1.5],tag(op,i),active?'#71d7ff':'#e6edf6','start')}
  </g>;
 }
 function guide(p:Point2){
  if(p[0]<0||p[0]>w||p[1]<0||p[1]>h)return null;
  const offset=margin*.38,top=h+offset,right=w+offset;
  return <g>
   {line([0,p[1]],[w,p[1]],'#2499d7',true)}{line([p[0],0],[p[0],h],'#2499d7',true)}
   {line([0,h],[0,top])}{line([w,h],[w,top])}{line([p[0],p[1]],[p[0],top],'#5ebaff',true)}{line([0,top],[w,top])}
   {label([p[0]/2,top+tick],fmt(p[0]))}{label([(p[0]+w)/2,top+tick],fmt(w-p[0]))}
   {line([w,0],[right,0])}{line([w,h],[right,h])}{line([p[0],p[1]],[right,p[1]],'#5ebaff',true)}{line([right,0],[right,h])}
   {label([right+tick,(p[1]+h)/2],fmt(h-p[1]),'#c6e8ff','start')}{label([right+tick,p[1]/2],fmt(p[1]),'#c6e8ff','start')}
   {cross(p,'#ffb84f',tick*1.3)}
  </g>;
 }
 const measureActive=interaction==='measure';
 const measuring=measureActive?(points.length&&hover&&((measureMode==='angle'&&points.length<3)||(measureMode!=='angle'&&measureMode!=='ordinate'&&(points.length<2||measureMode==='chain'||measureMode==='baseline')))?[...points,hover.point]:points):[];
 function dimensions(){
  if(!measureActive||!measuring.length)return null;
  if(measureMode==='ordinate')return guide(measuring[measuring.length-1]);
  const pairs:{a:Point2;b:Point2}[]=[];
  for(let i=1;i<measuring.length;i++)pairs.push({a:measureMode==='baseline'?measuring[0]:measuring[i-1],b:measuring[i]});
  return <g>{measuring.map((p,i)=><g key={i}>{cross(p,'#f9d66d')}{label([p[0]+tick,p[1]+tick],String(i+1),'#ffe8a6','start')}</g>)}
   {pairs.map(({a,b},i)=>{const m=measurePoints(a,b),end:Point2=measureMode==='horizontal'?[b[0],a[1]]:measureMode==='vertical'?[a[0],b[1]]:b;const value=measureMode==='horizontal'?m.dx:measureMode==='vertical'?m.dy:m.length;return <g key={i}>{line(a,end,'#f9d66d')}{line(end,b,'#f9d66d',true)}{measureMode!=='angle'&&label([(a[0]+end[0])/2,(a[1]+end[1])/2+tick],fmt(value)+' mm','#ffe8a6')}</g>;})}
   {measureMode==='angle'&&measuring.length===3&&label([measuring[1][0],measuring[1][1]+tick*3],fmt(measurePoints(measuring[0],measuring[1],measuring[2]).angle)+'°','#ffe8a6')}
  </g>;
 }
 const draftLine=interaction==='place'&&points.length===1&&hover?[points[0],hover.point] as [Point2,Point2]:null;
 const cursor=hover?.point,readout=cursor?'X '+fmt(toDisplay(panel,cursor)[0])+'  Y '+fmt(toDisplay(panel,cursor)[1])+' mm  ·  '+hover?.label:'Move over panel';
 const outline=panel.outline.map(q=>toDisplay(panel,q).join(',')).join(' ');
 return <div className="dj-tech-view">
  <div className="dj-tech-view-bar"><div className="dj-tech-icon-group"><button type="button" aria-label="Zoom out" onClick={()=>zoom(1/1.35)}>−</button><button type="button" aria-label="Zoom in" onClick={()=>zoom(1.35)}>+</button><button type="button" onClick={()=>setView({zoom:1,cx:w/2,cy:h/2})}>Fit</button></div><small>{Math.round(view.zoom*100)}% · {face==='B'?'Face B · reference orientation':'Face A'}</small></div>
  <svg ref={svg} className={'dj-tech-svg is-'+interaction} viewBox={[view.cx-vw/2,view.cy-vh/2,vw,vh].join(' ')} preserveAspectRatio="xMidYMid meet" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null;}} onPointerLeave={()=>{if(!drag.current)setHover(null);}} aria-label="Technical panel plan">
   <defs><pattern id={uid+'grid'} width={gridSize} height={gridSize} patternUnits="userSpaceOnUse"><path d={'M '+gridSize+' 0 H0 V'+gridSize} fill="none" stroke="#304254" strokeWidth=".65" vectorEffect="non-scaling-stroke"/></pattern><pattern id={uid+'major'} width={gridSize*5} height={gridSize*5} patternUnits="userSpaceOnUse"><path d={'M '+gridSize*5+' 0 H0 V'+gridSize*5} fill="none" stroke="#45566a" strokeWidth=".9" vectorEffect="non-scaling-stroke"/></pattern>{appearance.image&&<pattern id={uid+'finish'} width={appearance.horizontalGrain?1200:600} height={appearance.horizontalGrain?600:1200} patternUnits="userSpaceOnUse"><image href={appearance.image} width={600} height={1200} preserveAspectRatio="none" transform={appearance.horizontalGrain?'translate(1200 0) rotate(90)':undefined}/></pattern>}</defs>
   <g transform={'translate(0 '+h+') scale(1 -1)'}>
    {grid&&<><rect x={view.cx-vw} y={h-view.cy-vh} width={2*vw} height={2*vh} fill={'url(#'+uid+'grid)'}/><rect x={view.cx-vw} y={h-view.cy-vh} width={2*vw} height={2*vh} fill={'url(#'+uid+'major)'}/></>}
    <polygon points={outline} fill={appearance.color} stroke="#e1e9f1" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
    {appearance.image&&<polygon points={outline} fill={'url(#'+uid+'finish)'} style={{mixBlendMode:appearance.photo?'normal':'multiply'}} pointerEvents="none"/>}
    {label([w/2,h+margin*.72],edges.top.toUpperCase(),'#fbbf24')}
    {label([w/2,-margin*.72],edges.bottom.toUpperCase(),'#fbbf24')}
    {label([-margin*.56,h*.63],edges.left.toUpperCase(),'#fbbf24','end')}
    {label([w+margin*.56,h*.63],edges.right.toUpperCase(),'#fbbf24','start')}
    {panel.legacyHoles.map((o,i)=>{const p=toDisplay(panel,[o.x,o.y]);return <g key={'legacy-'+i}><circle cx={p[0]} cy={p[1]} r={o.diameter/2} fill="#16212a" stroke="#51677e" vectorEffect="non-scaling-stroke"/>{cross(p,'#728fa8')}</g>;})}
    {refs.map(p=>{const q=toDisplay(panel,[p.x,p.y]);return <g key={p.id}><circle cx={q[0]} cy={q[1]} r={p.diameter?p.diameter/2:Math.max(3,span*.004)} fill="none" stroke="#e59536" strokeWidth="1.3" strokeDasharray="3 2" vectorEffect="non-scaling-stroke"/>{cross(q,'#d98420',tick*.65)}</g>;})}
    {visible.map(op=>shape(op,panel.operations.indexOf(op)))}
    {pending.filter(op=>!validateFeature(panel,op)).map((op,i)=>shape(op,i,true))}
    {showDimensions&&<g>{line([0,-margin*.32],[w,-margin*.32])}{line([0,0],[0,-margin*.43])}{line([w,0],[w,-margin*.43])}{label([w/2,-margin*.28],fmt(w)+' mm')}{line([-margin*.32,0],[-margin*.32,h])}{line([0,0],[-margin*.43,0])}{line([0,h],[-margin*.43,h])}{label([-margin*.36,h/2],fmt(h),'#c6e8ff','end')}</g>}
    <circle cx="0" cy="0" r={tick*.7} fill="#f3a347"/>{label([-tick,-tick*1.5],'0,0','#ffc271','end')}
    {showDimensions&&centre&&!measureActive&&guide(centre)}
    {draftLine&&<g>{line(draftLine[0],draftLine[1],'#ffb84f',true)}{label([(draftLine[0][0]+draftLine[1][0])/2,(draftLine[0][1]+draftLine[1][1])/2+tick],fmt(dist(...draftLine))+' mm','#ffc271')}</g>}
    {dimensions()}
    {cursor&&interaction!=='pan'&&<g>{line([cursor[0],0],[cursor[0],h],'#6c9bb6',true)}{line([0,cursor[1]],[w,cursor[1]],'#6c9bb6',true)}<circle cx={cursor[0]} cy={cursor[1]} r={tick*.7} fill="none" stroke="#ffe0a2" vectorEffect="non-scaling-stroke"/>{cross(cursor,'#ffc271',tick)}</g>}
   </g>
  </svg>
  <div className="dj-tech-status"><small>{readout}</small><small>{grid?'Grid '+gridSize+' mm':'Grid off'} · Snap {snap}</small></div>
 </div>;
}


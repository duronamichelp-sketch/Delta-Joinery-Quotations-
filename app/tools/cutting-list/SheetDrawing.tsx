'use client';
import React,{useEffect,useId,useRef,useState} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
import {edgesOnSheet,edgingDescription,edgingSizesOnSheet,fmt,snapPosition,startCorners,ticks,type PartEdge,type Placement,type Position,type Settings} from '../../../lib/cuttingList';
import './cutting-list.css';

const edgingColor='#702da3';

type MovePanel=(piece:Placement,position:Position)=>void;
type Drag={
 piece:Placement;
 pointerId:number;
 clientX:number;
 clientY:number;
 frame:number|null;
 lock?:Partial<Position>;
};

export default function SheetDrawing({sheet,settings,label,onMove,selectedPanel,onSelect,compactLabels=false}:{
 sheet:Placement[];settings:Settings;label:string;onMove?:MovePanel;selectedPanel?:string;onSelect?:(id:string)=>void;compactLabels?:boolean;
}){
 const tr=useStaffTranslation();
 const drag=useRef<Drag|null>(null);
 const ghost=useRef<SVGGElement>(null);
 const guide=useRef<SVGRectElement>(null);
 const [activePiece,setActivePiece]=useState<Placement|null>(null);
 useEffect(()=>()=>{if(drag.current?.frame!=null)cancelAnimationFrame(drag.current.frame)},[]);
 const grainPattern=useId();
 const grainEnabled=settings.grainEnabled!==false;
 const length=ticks(settings.length),width=ticks(settings.width),trim=ticks(settings.trim);
 const scale=Math.min(540/length,300/width);
 const drawingWidth=length*scale,drawingHeight=width*scale;
 const left=(600-drawingWidth)/2,top=48+(300-drawingHeight)/2;
 const right=left+drawingWidth,grainY=top-13;
 const corner=settings.startCorner??'top-left';
 const startX=corner.endsWith('right')?right-trim*scale:left+trim*scale;
 const startY=corner.startsWith('bottom')?top+drawingHeight-trim*scale:top+trim*scale;
 const startTextX=startX+(corner.endsWith('right')?-11:11);
 const startTextY=startY+(corner.startsWith('bottom')?-10:11);
 const bounds={usableL:length-2*trim,usableW:width-2*trim,kerf:ticks(settings.kerf)};
 const transform=({x,y}:Position)=>`translate(${left+(trim+x)*scale} ${top+(trim+y)*scale})`;
 const start=(event:React.PointerEvent<SVGGElement>,piece:Placement)=>{
  if(!onMove||event.button!==0||drag.current)return;
  const svg=event.currentTarget.ownerSVGElement;
  if(!svg)return;
  event.preventDefault();
  onSelect?.(piece.id);
  svg.setPointerCapture(event.pointerId);
  drag.current={piece,pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,frame:null};
  setActivePiece(piece);
 };
 const targetFor=(svg:SVGSVGElement,active:Drag,clientX:number,clientY:number)=>{
  const matrix=svg.getScreenCTM();
  if(!matrix)return null;
  const dx=clientX-active.clientX,dy=clientY-active.clientY;
  if(Math.hypot(dx,dy)<2)return null;
  const inverse=matrix.inverse();
  const delta=new DOMPoint(dx,dy,0,0).matrixTransform(inverse);
  const position={
   x:active.piece.x+delta.x/scale,
   y:active.piece.y+delta.y/scale,
  };
  return {position,range:8*Math.hypot(inverse.a,inverse.b)/scale};
 };
 const sample=(svg:SVGSVGElement,active:Drag,clientX:number,clientY:number)=>{
  const target=targetFor(svg,active,clientX,clientY);
  if(!target)return null;
  const placement=snapPosition(active.piece,target.position,sheet,bounds,target.range,active.lock);
  active.lock=placement?{
   x:Math.abs(placement.x-target.position.x)>1?placement.x:undefined,
   y:Math.abs(placement.y-target.position.y)>1?placement.y:undefined,
  }:undefined;
  return {position:target.position,placement};
 };
 const move=(event:React.PointerEvent<SVGSVGElement>)=>{
  const active=drag.current;
  if(!active||active.pointerId!==event.pointerId)return;
  if(active.frame!==null)cancelAnimationFrame(active.frame);
  const {clientX,clientY,currentTarget:svg}=event;
  active.frame=requestAnimationFrame(()=>{
   active.frame=null;
   const update=sample(svg,active,clientX,clientY);
   const preview=ghost.current,snapGuide=guide.current;
   if(!preview||!snapGuide)return;
   preview.setAttribute('transform',transform(update?.position??active.piece));
   preview.dataset.invalid=String(Boolean(update&&!update.placement));
   const placement=update?.placement;
   const showGuide=placement&&update&&Math.hypot(placement.x-update.position.x,placement.y-update.position.y)*scale>1;
   snapGuide.setAttribute('visibility',showGuide?'visible':'hidden');
   if(placement)snapGuide.setAttribute('transform',transform(placement));
  });
 };
 const finish=(event:React.PointerEvent<SVGSVGElement>)=>{
  const active=drag.current;
  if(!active||active.pointerId!==event.pointerId)return;
  if(active.frame!==null)cancelAnimationFrame(active.frame);
  const target=event.type==='pointerup'?sample(event.currentTarget,active,event.clientX,event.clientY):null;
  drag.current=null;
  setActivePiece(null);
  if(target?.placement)onMove?.(active.piece,target.placement);
 };
 const panel=(part:Placement)=>{
  const w=part.w*scale,h=part.h*scale;
  const edges=edgesOnSheet(part);
  // Inset the marks so each line belongs to just one panel, even with zero kerf.
  const inset=Math.min(3,w/4,h/4);
  const x1=inset,x2=w-inset,y1=inset,y2=h-inset;
  const edgePaths:Record<PartEdge,string>={
   top:`M${x1} ${y1} H${x2}`,
   right:`M${x2} ${y1} V${y2}`,
   bottom:`M${x1} ${y2} H${x2}`,
   left:`M${x1} ${y1} V${y2}`,
  };
  const edgingTitle=edges.length?' · Edging on sheet: '+edgingDescription(edges,edgingSizesOnSheet(part)):'';
  const dimensions=`${Number(fmt(part.w))} × ${Number(fmt(part.h))} mm`;
  const rotatedLabel=w<h&&w<dimensions.length*7;
  const labelWidth=rotatedLabel?h:w;
  const labelHeight=rotatedLabel?w:h;
  const sizeFor=(text:string)=>Math.min(13,labelWidth/(text.length*0.68+1),labelHeight*0.35);
  const lineOffset=Math.min(8,labelHeight/4);
  const dimensionSize=sizeFor(dimensions),displayName=compactLabels&&part.assemblyRef?part.assemblyRef:part.name;
  return <>
   <title>{part.name+' · '+dimensions+(part.grain?' · Grain locked left to right':'')+edgingTitle}</title>
   <rect className="dj-cut-panel-outline" width={w} height={h} fill="#e4be8d" stroke="#423a31"/>
   {grainEnabled&&<rect width={w} height={h} fill={`url(#${grainPattern})`}/>}
   {part.grain&&w>=28&&h>=32&&<path d={`M${w/2-9} 7h18m-4-3 4 3-4 3m-10-6-4 3 4 3`} fill="none" stroke="#173d2b" strokeWidth="1.3" pointerEvents="none"/>}
   {edges.length>0&&<path d={edges.map(edge=>edgePaths[edge]).join(' ')} fill="none" stroke={edgingColor} strokeWidth={Math.min(3.2,inset*1.1)} strokeLinecap="round" pointerEvents="none"/>}
   <g transform={`translate(${w/2} ${h/2})${rotatedLabel?' rotate(-90)':''}`} textAnchor="middle" dominantBaseline="central" fill="#1b241a" paintOrder="stroke" stroke="#f1d8b8" strokeWidth={Math.min(2.5,dimensionSize/5)}>
    <text y={-lineOffset} fontSize={sizeFor(displayName)} fontWeight="600">{displayName}</text>
    <text y={lineOffset} fontSize={dimensionSize} fontWeight="700">{dimensions}</text>
   </g>
  </>;
 };

 return <svg className={onMove?'dj-cut-sheet-drawing dj-cut-interactive-sheet':'dj-cut-sheet-drawing'} viewBox="0 0 600 384" width="100%" onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} role={onMove?'group':'img'} aria-label={label+', start at '+startCorners[corner]+(grainEnabled?', grain left to right':', no grain')}>
  <rect x="0" y="0" width="600" height="384" rx="8" fill="#f7f5ef"/>
  {grainEnabled&&<defs>
   <pattern id={grainPattern} width="160" height="52" patternUnits="userSpaceOnUse">
    <g fill="none" stroke="#674020" strokeWidth="0.9" opacity="0.45">
     <path d="M0 5 C35 5 54 1 82 4 S129 8 160 5 M0 12 C30 12 49 17 70 14 S112 9 160 12 M0 20 C41 20 57 16 81 20 S121 25 160 20 M0 29 C36 29 56 24 83 28 S126 32 160 29 M0 38 C29 38 55 42 79 38 S127 34 160 38 M0 46 C31 46 53 43 79 46 S132 50 160 46"/>
     <path d="M27 29 Q54 19 78 28 Q56 34 27 29 M36 29 Q54 24 68 28 Q54 31 36 29"/>
    </g>
   </pattern>
  </defs>}
  <rect x={left} y={top} width={drawingWidth} height={drawingHeight} fill="#ddd9d0" stroke="#263d2e" strokeWidth="2"/>
  <rect x={left+trim*scale} y={top+trim*scale} width={(length-2*trim)*scale} height={(width-2*trim)*scale} fill="#f3e4cd"/>
  {grainEnabled&&<rect x={left} y={top} width={drawingWidth} height={drawingHeight} fill={`url(#${grainPattern})`}/>}
  {sheet.map(part=><g key={part.id} transform={transform(part)} visibility={activePiece?.id===part.id?'hidden':undefined} className={onMove?'dj-cut-draggable':undefined}
   role={onSelect?'button':undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?'Select '+part.name:undefined} aria-pressed={onSelect?selectedPanel===part.id:undefined}
   onPointerDown={event=>start(event,part)}
   onKeyDown={onSelect?event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect(part.id);}
   }:undefined}>
   {panel(part)}
  </g>)}
  <g className="dj-cut-start-marker" pointerEvents="none">
   <title>{'Cutting start · '+startCorners[corner]}</title>
   <circle cx={startX} cy={startY} r="5" fill="#176246" stroke="#f7f5ef" strokeWidth="2"/>
   <text x={startTextX} y={startTextY} textAnchor={corner.endsWith('right')?'end':'start'} fontSize="13" fontWeight="700" fill="#174632" paintOrder="stroke" stroke="#f7f5ef" strokeWidth="3">{tr("Start")}</text>
  </g>
  {activePiece&&<>
   <g ref={ghost} className="dj-cut-drag-ghost" transform={transform(activePiece)} aria-hidden="true">
    {panel(activePiece)}
   </g>
   <rect ref={guide} className="dj-cut-snap-guide" width={activePiece.w*scale} height={activePiece.h*scale} visibility="hidden"/>
  </>}
  {grainEnabled&&<>
   <path d={`M${left} ${grainY}H${right} M${left+6} ${grainY-5}l-6 5 6 5 M${right-6} ${grainY-5}l6 5 -6 5`} fill="none" stroke="#173d2b" strokeWidth="2"/>
  <text x="300" y={grainY-9} textAnchor="middle" fontSize="16" fontWeight="700" fill="#173d2b">{tr("Grain left to right")}</text>
  </>}
  <text x="300" y="370" textAnchor="middle" fontSize="17" fontWeight="700" fill="#173d2b">{settings.length} × {settings.width} mm</text>
 </svg>;
}

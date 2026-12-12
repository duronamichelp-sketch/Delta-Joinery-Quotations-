'use client';
import {useState} from 'react';
import {fixingSchedule,fixingWarnings} from '../../../lib/quickDrawFixings';
import {drawingCutParts,floorPlan,panelProfile,type ReferenceDesign} from '../../../lib/quickDrawings';
export default function ProductionTools({design,empty}:{design:ReferenceDesign;empty:boolean}){
 const [waste,setWaste]=useState('0');
 const plan=empty?null:floorPlan(design);
 const rows=(plan?.items??[]).flatMap(item=>drawingCutParts(item.unit,item.size,plan?.fillers.filter(f=>f.owner===item.index)).flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({...p,unitIndex:item.index,id:'U'+(item.index+1)+'-P'+(i+1)+'-'+(j+1)}))));
 const area=rows.reduce((sum,p)=>sum+p.length*p.width/1e6,0);
 const edgeLength=rows.reduce((sum,p)=>{const e=p.edgingSizes;return sum+(e?((e.left?p.width:0)+(e.right?p.width:0)+(e.top?p.length:0)+(e.bottom?p.length:0))/1000:0);},0);
 const overlaps:string[]=[];
 const items=plan?.items??[];
 const fixings=new Map<string,{label:string;quantity:number}>();
 for(const item of items)for(const f of fixingSchedule(item.unit,item.size)){const prev=fixings.get(f.id);fixings.set(f.id,{label:f.label,quantity:(prev?.quantity??0)+f.quantity});}
 const boards=new Map<number,number>();for(const p of rows)boards.set(p.thickness,(boards.get(p.thickness)??0)+p.length*p.width/1e6);
 const edges=new Map<string,number>();for(const p of rows)for(const edge of ['top','right','bottom','left'] as const){const value=p.edgingSizes?.[edge];if(value){const key=String(value);edges.set(key,(edges.get(key)??0)+(edge==='top'||edge==='bottom'?p.length:p.width)/1000);}}
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j];
  const axes=[a.u,a.v,b.u,b.v];
  const intersects=axes.every(axis=>{
   const range=(item:typeof a)=>{const v=item.corners.map(p=>p[0]*axis[0]+p[1]*axis[1]);return [Math.min(...v),Math.max(...v)];};
   const ar=range(a),br=range(b);return Math.min(ar[1],br[1])-Math.max(ar[0],br[0])>.05;
  });
  if(intersects&&Math.min(a.size.totalHeight,b.size.totalHeight)-Math.max(a.size.elevation,b.size.elevation)>.05)overlaps.push('Units '+(i+1)+' and '+(j+1));
 }

 return <div className="dj-quick-fields">
  <strong>Manufacturing check</strong>
  {!plan?<p>Place valid units first.</p>:<><small>{overlaps.length?overlaps.join('; ')+' — possible overlap.':'No overlapping component bounds detected.'} Oriented component envelope check; verify shaped panels, internal clearances and intentional joints.</small>
  <strong>Overall component dimensions (mm)</strong>
  {items.map(i=><small key={i.index}>U{i.index+1} · {i.unit.componentName||i.unit.type} · {i.size.width} × {i.size.height} × {i.size.depth}</small>)}
  <strong>Panel schedule · {rows.length} pieces · {area.toFixed(2)} m² net</strong>
  <label>Waste allowance (%)<input type="number" min="0" value={waste} onChange={e=>setWaste(e.target.value)}/></label>
  <strong>Board quantities by thickness</strong>
  {Array.from(boards).map(([thickness,m2])=><small key={thickness}>{thickness} mm · {m2.toFixed(2)} m² net · {(m2*(1+Math.max(0,Number(waste)||0)/100)).toFixed(2)} m² with allowance</small>)}
  <strong>Edging · {edgeLength.toFixed(2)} m</strong>
  {Array.from(edges).map(([edge,m])=><small key={edge}>{edge} · {m.toFixed(2)} m</small>)}
  <strong>Screws and fixing assemblies (estimated)</strong>
  {Array.from(fixings).map(([id,f])=><small key={id}>{f.label} × {f.quantity}</small>)}
  {items.flatMap(i=>fixingWarnings(i.unit,i.size).map((w,j)=><small key={i.index+'-'+j}>Unit {i.index+1}: {w}</small>))}
  <small>Quantities use cabinet joint defaults and saved fixing settings; verify actual hardware before ordering. Sheet nesting is calculated separately in Cutting List.</small>
  <strong>LED channel schedule</strong>
  {items.filter(i=>!i.size.solid&&i.unit.trim?.led).map(i=>{const g=i.unit.trim!,gw=Number(g.grooveWidth??12),gd=Number(g.grooveDepth??6),go=Number(g.grooveOffset??35);const valid=gw>0&&gd>0&&gd<i.size.thickness&&go>=0&&go+gw<i.size.depth;return <small key={i.index}>U{i.index+1}: {valid?((i.size.width-2*i.size.thickness)/1000).toFixed(3)+' m LED strip and channel; groove '+gw+' × '+gd+' mm; offset '+go+' mm from front; underside':'Invalid groove dimensions — correct before machining'}</small>;})}
  {rows.map(p=><div key={p.id}><strong>{p.id}</strong> · {p.name}<small> {p.length.toFixed(2)} × {p.width.toFixed(2)} × {p.thickness} mm</small></div>)}</>}
 </div>;
}

export function downloadDxf(design:ReferenceDesign){
 const plan=floorPlan(design);if(!plan)return;
 const items=plan.items;
 const rows=items.flatMap(item=>drawingCutParts(item.unit,item.size,plan.fillers.filter(f=>f.owner===item.index)).flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({...p,unitIndex:item.index,id:'U'+(item.index+1)+'-P'+(i+1)+'-'+(j+1)}))));
 if(!rows.length)return;
  let dxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
  let x=0;
  for(const p of rows){
   const item=items.find(i=>i.index===p.unitIndex);
   const profile=item?.size.solid&&item.unit.panelShape?.type==='round'?panelProfile(item.unit,item.size):null;
   const pts=profile?profile.points.map(([px,py])=>[x+px,py]):[[x,0],[x+p.length,0],[x+p.length,p.width],[x,p.width]];
   for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];dxf+='0\nLINE\n8\n'+p.id+'\n10\n'+a[0]+'\n20\n'+a[1]+'\n30\n0\n11\n'+b[0]+'\n21\n'+b[1]+'\n31\n0\n';}
   if(item?.size.solid)for(const h of item.unit.panelHoles??[])dxf+='0\nCIRCLE\n8\n'+p.id+'-HOLES\n10\n'+(x+h.x)+'\n20\n'+h.y+'\n30\n0\n40\n'+h.diameter/2+'\n';
   if(p.name==='Top panel'&&item?.unit.trim?.led){
    const g=item.unit.trim,gw=Number(g.grooveWidth??12),gd=Number(g.grooveDepth??6),go=Number(g.grooveOffset??35);
    if(gw>0&&gd>0&&gd<p.thickness&&go>=0&&go+gw<p.width){
     const layer=p.id+'-GROOVE-D'+String(gd).replace('.','_');
     for(const y of [go,go+gw])dxf+='0\nLINE\n8\n'+layer+'\n10\n'+x+'\n20\n'+y+'\n30\n0\n11\n'+(x+p.length)+'\n21\n'+y+'\n31\n0\n';
    }
   }
   x+=p.length+20;
  }
  const url=URL.createObjectURL(new Blob([dxf+'0\nENDSEC\n0\nEOF\n'],{type:'application/dxf'}));
  const link=document.createElement('a');link.href=url;link.download='panel-blanks-mm.dxf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }

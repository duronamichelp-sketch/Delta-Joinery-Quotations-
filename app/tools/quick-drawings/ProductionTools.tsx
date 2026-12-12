'use client';
import {useState} from 'react';
import {drawingCutParts,floorPlan,panelProfile,type ReferenceDesign} from '../../../lib/quickDrawings';
export default function ProductionTools({design,empty}:{design:ReferenceDesign;empty:boolean}){
 const [rate,setRate]=useState(''),[labour,setLabour]=useState(''),[waste,setWaste]=useState('15'),[edgeRate,setEdgeRate]=useState('0'),[hours,setHours]=useState('0'),[hourRate,setHourRate]=useState('0');
 const plan=empty?null:floorPlan(design);
 const rows=(plan?.items??[]).flatMap(item=>drawingCutParts(item.unit,item.size,plan?.fillers.filter(f=>f.owner===item.index)).flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({...p,unitIndex:item.index,id:'U'+(item.index+1)+'-P'+(i+1)+'-'+(j+1)}))));
 const area=rows.reduce((sum,p)=>sum+p.length*p.width/1e6,0);
 const edgeLength=rows.reduce((sum,p)=>{const e=p.edgingSizes;return sum+(e?((e.left?p.width:0)+(e.right?p.width:0)+(e.top?p.length:0)+(e.bottom?p.length:0))/1000:0);},0);
 const total=area*(1+Number(waste)/100)*Number(rate)+edgeLength*Number(edgeRate)+Number(hours)*Number(hourRate)+Number(labour);
 const validCost=rate!==''&&[rate,waste,edgeRate,hours,hourRate,labour].every(v=>Number.isFinite(Number(v))&&Number(v)>=0);
 const overlaps:string[]=[];
 const items=plan?.items??[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j];
  const axes=[a.u,a.v,b.u,b.v];
  const intersects=axes.every(axis=>{
   const range=(item:typeof a)=>{const v=item.corners.map(p=>p[0]*axis[0]+p[1]*axis[1]);return [Math.min(...v),Math.max(...v)];};
   const ar=range(a),br=range(b);return Math.min(ar[1],br[1])-Math.max(ar[0],br[0])>.05;
  });
  if(intersects&&Math.min(a.size.totalHeight,b.size.totalHeight)-Math.max(a.size.elevation,b.size.elevation)>.05)overlaps.push('Units '+(i+1)+' and '+(j+1));
 }
 function downloadDxf(){
  let dxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
  let x=0;
  for(const p of rows){
   const item=items.find(i=>i.index===p.unitIndex);
   const profile=item?.size.solid&&item.unit.panelShape?.type==='round'?panelProfile(item.unit,item.size):null;
   const pts=profile?profile.points.map(([px,py])=>[x+px,py]):[[x,0],[x+p.length,0],[x+p.length,p.width],[x,p.width]];
   for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];dxf+='0\nLINE\n8\n'+p.id+'\n10\n'+a[0]+'\n20\n'+a[1]+'\n30\n0\n11\n'+b[0]+'\n21\n'+b[1]+'\n31\n0\n';}
   if(item?.size.solid)for(const h of item.unit.panelHoles??[])dxf+='0\nCIRCLE\n8\n'+p.id+'-HOLES\n10\n'+(x+h.x)+'\n20\n'+h.y+'\n30\n0\n40\n'+h.diameter/2+'\n';
   x+=p.length+20;
  }
  const url=URL.createObjectURL(new Blob([dxf+'0\nENDSEC\n0\nEOF\n'],{type:'application/dxf'}));
  const link=document.createElement('a');link.href=url;link.download='panel-blanks-mm.dxf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="dj-quick-fields">
  <strong>Manufacturing check</strong>
  {!plan?<p>Place valid units first.</p>:<><small>{overlaps.length?overlaps.join('; ')+' — possible overlap.':'No overlapping component bounds detected.'} Oriented component envelope check; verify shaped panels, internal clearances and intentional joints.</small>
  <strong>Overall component dimensions (mm)</strong>
  {items.map(i=><small key={i.index}>U{i.index+1} · {i.unit.componentName||i.unit.type} · {i.size.width} × {i.size.height} × {i.size.depth}</small>)}
  <strong>Panel schedule · {rows.length} pieces · {area.toFixed(2)} m² net</strong>
  <button type="button" disabled={!rows.length} onClick={downloadDxf}>Export DXF panel blanks (mm)</button>
  <small>Includes rounded profiles (segmented approximation) and through-hole circles for solid panels. Bent panels are exported flat at developed length. Not a nested layout or verified CNC toolpath.</small>
  <label>Board cost per m² (€)<input type="number" min="0" value={rate} onChange={e=>setRate(e.target.value)}/></label>
  <label>Waste allowance (%)<input type="number" min="0" value={waste} onChange={e=>setWaste(e.target.value)}/></label>
  <label>Edging rate per metre (€)<input type="number" min="0" value={edgeRate} onChange={e=>setEdgeRate(e.target.value)}/></label>
  <small>Specified edging: {edgeLength.toFixed(2)} m (straight blank edges)</small>
  <label>Labour hours<input type="number" min="0" value={hours} onChange={e=>setHours(e.target.value)}/></label>
  <label>Hourly labour rate (€)<input type="number" min="0" value={hourRate} onChange={e=>setHourRate(e.target.value)}/></label>
  <label>Additional machining cost (€)<input type="number" min="0" value={labour} onChange={e=>setLabour(e.target.value)}/></label>
  <strong>Estimated cost: {validCost?'€'+total.toFixed(2):'Enter valid rates'}</strong>
  <small>Excludes VAT and hardware. Single blended board rate; waste allowance is an estimate, not sheet optimisation.</small>
  {rows.map(p=><div key={p.id}><strong>{p.id}</strong> · {p.name}<small> {p.length.toFixed(2)} × {p.width.toFixed(2)} × {p.thickness} mm</small></div>)}</>}
 </div>;
}

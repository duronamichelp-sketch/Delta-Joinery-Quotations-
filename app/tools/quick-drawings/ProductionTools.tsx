'use client';
import {useState} from 'react';
import {drawingCutParts,floorPlan,type ReferenceDesign} from '../../../lib/quickDrawings';
export default function ProductionTools({design,empty}:{design:ReferenceDesign;empty:boolean}){
 const [rate,setRate]=useState(''),[labour,setLabour]=useState('');
 const plan=empty?null:floorPlan(design);
 const rows=(plan?.items??[]).flatMap(item=>drawingCutParts(item.unit,item.size,plan?.fillers.filter(f=>f.owner===item.index)).flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({...p,id:'U'+(item.index+1)+'-P'+(i+1)+'-'+(j+1)}))));
 const area=rows.reduce((sum,p)=>sum+p.length*p.width/1e6,0);
 const overlaps:string[]=[];
 const items=plan?.items??[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
  const a=items[i],b=items[j];
  const ranges=(item:typeof a)=>[item.corners.map(p=>p[0]),item.corners.map(p=>p[1]),[item.size.elevation,item.size.totalHeight]].map(v=>[Math.min(...v),Math.max(...v)]);
  const ar=ranges(a),br=ranges(b);
  if(ar.every((r,k)=>Math.min(r[1],br[k][1])-Math.max(r[0],br[k][0])>.05))overlaps.push('Units '+(i+1)+' and '+(j+1));
 }
 function downloadDxf(){
  let dxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
  let x=0;
  for(const p of rows){
   const pts=[[x,0],[x+p.length,0],[x+p.length,p.width],[x,p.width]];
   for(let i=0;i<4;i++){const a=pts[i],b=pts[(i+1)%4];dxf+='0\nLINE\n8\n'+p.id+'\n10\n'+a[0]+'\n20\n'+a[1]+'\n30\n0\n11\n'+b[0]+'\n21\n'+b[1]+'\n31\n0\n';}
   x+=p.length+20;
  }
  const url=URL.createObjectURL(new Blob([dxf+'0\nENDSEC\n0\nEOF\n'],{type:'application/dxf'}));
  const link=document.createElement('a');link.href=url;link.download='panel-blanks-mm.dxf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="dj-quick-fields">
  <strong>Manufacturing check</strong>
  {!plan?<p>Place valid units first.</p>:<><small>{overlaps.length?overlaps.join('; ')+' — possible overlap.':'No overlapping component bounds detected.'} Bounding-box check only; verify shaped panels and intentional joints.</small>
  <strong>Overall component dimensions (mm)</strong>
  {items.map(i=><small key={i.index}>U{i.index+1} · {i.unit.componentName||i.unit.type} · {i.size.width} × {i.size.height} × {i.size.depth}</small>)}
  <strong>Panel schedule · {rows.length} pieces · {area.toFixed(2)} m² net</strong>
  <button type="button" disabled={!rows.length} onClick={downloadDxf}>Export DXF panel blanks (mm)</button>
  <small>Rectangular blanks only; not a nested sheet layout or CNC toolpath. Curves and holes are excluded.</small>
  <label>Board cost per m² (€)<input type="number" min="0" value={rate} onChange={e=>setRate(e.target.value)}/></label>
  <label>Labour / machining (€)<input type="number" min="0" value={labour} onChange={e=>setLabour(e.target.value)}/></label>
  <strong>Estimated net cost: {rate!==''&&Number(rate)>=0&&Number(labour)>=0?'€'+(area*Number(rate)+Number(labour)).toFixed(2):'Enter rates'}</strong>
  <small>Excludes waste, edging, VAT and hardware. Single blended board rate.</small>
  {rows.map(p=><div key={p.id}><strong>{p.id}</strong> · {p.name}<small> {p.length.toFixed(2)} × {p.width.toFixed(2)} × {p.thickness} mm</small></div>)}</>}
 </div>;
}

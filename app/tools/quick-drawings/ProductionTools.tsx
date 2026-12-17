'use client';
import {useStaffTranslation} from '../../staffLanguage';
import {useState} from 'react';
import {fixingSchedule,fixingWarnings} from '../../../lib/quickDrawFixings';
import {floorPlan,internalDrawerBank,type ReferenceDesign} from '../../../lib/quickDrawings';
import {movingHardwareSchedule} from '../../../lib/quickDrawMotion';
import {assemblyPieces} from '../../../lib/quickDrawGroups';
export default function ProductionTools({design,empty}:{design:ReferenceDesign;empty:boolean}){
 const tr=useStaffTranslation();

 const [waste,setWaste]=useState('0');
 const plan=empty?null:floorPlan(design);
 const rows=plan?assemblyPieces(plan).map(({item,panel,assemblyRef})=>({...panel.part,quantity:1,unitIndex:item.index,id:assemblyRef})):[];
 const area=rows.reduce((sum,p)=>sum+p.length*p.width/1e6,0);
 const edgeLength=rows.reduce((sum,p)=>{const e=p.edgingSizes;return sum+(e?((e.left?p.width:0)+(e.right?p.width:0)+(e.top?p.length:0)+(e.bottom?p.length:0))/1000:0);},0);
 const overlaps:string[]=[];
 const items=plan?.items??[];
 const fixings=new Map<string,{label:string;quantity:number}>();
 for(const item of items)for(const f of fixingSchedule(item.unit,item.size,item,items)){const prev=fixings.get(f.id);fixings.set(f.id,{label:f.label,quantity:(prev?.quantity??0)+f.quantity});}
 const drawerHardware=new Map<string,number>();
 for(const item of items)if(internalDrawerBank(item.unit,item.size))for(const row of movingHardwareSchedule(item.unit,item.size).filter(row=>row.component.startsWith('Drawer ')))drawerHardware.set(row.label,(drawerHardware.get(row.label)??0)+row.quantity);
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
  <strong>{tr("Manufacturing check")}</strong>
  {!plan?<p>Place valid units first.</p>:<><small>{overlaps.length?overlaps.join('; ')+' — possible overlap.':'No overlapping component bounds detected.'} Oriented component envelope check; verify shaped panels, internal clearances and intentional joints.</small>
  <strong>Overall component dimensions (mm)</strong>
  {items.map(i=><small key={i.index}>U{i.index+1} · {i.unit.componentName||i.unit.type} · {i.size.width} × {i.size.height} × {i.size.depth}</small>)}
  <strong>Panel schedule · {rows.length} pieces · {area.toFixed(2)} m² net</strong>
  <label>{tr("Waste allowance (%)")}<input type="number" min="0" value={waste} onChange={e=>setWaste(e.target.value)}/></label>
  <strong>Board quantities by thickness</strong>
  {Array.from(boards).map(([thickness,m2])=><small key={thickness}>{thickness} mm · {m2.toFixed(2)} m² net · {(m2*(1+Math.max(0,Number(waste)||0)/100)).toFixed(2)} m² with allowance</small>)}
  <strong>Edging · {edgeLength.toFixed(2)} m</strong>
  {Array.from(edges).map(([edge,m])=><small key={edge}>{edge} · {m.toFixed(2)} m</small>)}
  <strong>Screws and fixing assemblies (estimated)</strong>
  {Array.from(fixings).map(([id,f])=><small key={id}>{f.label} × {f.quantity}</small>)}
  {items.flatMap(i=>fixingWarnings(i.unit,i.size,i,items).map((w,j)=><small key={i.index+'-'+j}>Unit {i.index+1}: {w}</small>))}
  <small>Quantities use cabinet joint defaults and saved fixing settings; verify actual hardware before ordering. Sheet nesting is calculated separately in Cutting List.</small>
  {drawerHardware.size>0&&<><strong>Internal drawer hardware</strong>{Array.from(drawerHardware).map(([label,quantity])=><small key={label}>{label} × {quantity}</small>)}<small>Locking devices are separate hardware, not sheet material. Confirm the handed articles and runner length before ordering.</small></>}
  {items.map(i=>{const bank=internalDrawerBank(i.unit,i.size);return bank&&(!bank.valid||bank.shelfConflict)?<small role="alert" key={i.index}>Unit {i.index+1}: {!bank.valid?'Internal drawer fillers or spacing do not fit.':'Shelf crosses the internal drawer bank. Adjust before manufacture.'}</small>:null;})}
  <strong>LED channel schedule</strong>
  {items.filter(i=>!i.size.solid&&i.unit.trim?.led).map(i=>{const g=i.unit.trim!,gw=Number(g.grooveWidth??12),gd=Number(g.grooveDepth??6),go=Number(g.grooveOffset??35);const valid=gw>0&&gd>0&&gd<i.size.thickness&&go>=0&&go+gw<i.size.depth;return <small key={i.index}>U{i.index+1}: {valid?((i.size.width-2*i.size.thickness)/1000).toFixed(3)+' m LED strip and channel; groove '+gw+' × '+gd+' mm; offset '+go+' mm from front; underside':'Invalid groove dimensions — correct before machining'}</small>;})}
  {rows.map(p=><div key={p.id}><strong>{p.id}</strong> · {p.name}<small> {p.length.toFixed(2)} × {p.width.toFixed(2)} × {p.thickness} mm</small></div>)}</>}
 </div>;
}

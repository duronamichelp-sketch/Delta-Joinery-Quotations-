'use client';
import {useState} from 'react';
import {multiArcStrip,type BendArc} from '../../../lib/furnitureProfiles';
import type {ReferenceDesign,PanelShape} from '../../../lib/quickDrawings';
export default function MultiBendEditor({unit,onChange,onOffset,open}:{open?:boolean;unit:ReferenceDesign;onChange:(shape:PanelShape|undefined)=>void;onOffset:(radiusOffset:number)=>void}){
 const w=Number(unit.width),t=Number(unit.thickness),existing=unit.panelShape?.type==='bend'?unit.panelShape.arcs:undefined;
 const [arcs,setArcs]=useState<BendArc[]>(existing??[{length:w/2,radius:Math.max(w,t*2)},{length:w/2,radius:-Math.max(w,t*2)}]);
 const [offset,setOffset]=useState('30');
 const shape=multiArcStrip(arcs,w,t),blocked=unit.locked||unit.profileOutline||unit.floorOutline||unit.constructionKind||unit.panelHoles?.length||Object.keys(unit.panelMachining??{}).length;
 return <details className="dj-quick-fields" open={open||undefined}><summary>Multi-point / variable-radius bending</summary>
 {blocked?<small>Unlock the panel and remove existing profile or machining before bending.</small>:<>
 <small>Each segment follows a circular arc. Negative radius bends the opposite way. Segment lengths are scaled to the developed panel width.</small>
 {arcs.map((a,i)=><div key={i} style={{display:'grid',gridTemplateColumns:'1fr 1fr auto',gap:4}}><label>Length (mm)<input type="number" step=".05" value={a.length} onChange={e=>setArcs(rows=>rows.map((r,j)=>i===j?{...r,length:Number(e.target.value)}:r))}/></label><label>Radius (mm)<input type="number" step=".05" value={a.radius} onChange={e=>setArcs(rows=>rows.map((r,j)=>i===j?{...r,radius:Number(e.target.value)}:r))}/></label><button type="button" disabled={arcs.length<=2} onClick={()=>setArcs(rows=>rows.filter((_,j)=>i!==j))}>×</button></div>)}
 <button type="button" disabled={arcs.length>=6} onClick={()=>setArcs(rows=>[...rows,{length:w/3,radius:w}])}>Add bend segment</button>
 <button type="button" onClick={()=>setArcs(rows=>rows.map(a=>({...a,radius:-a.radius})))}>Reverse curvature</button>
 <button type="button" disabled={!shape} onClick={()=>onChange({type:'bend',radius:Math.abs(arcs[0].radius),arcs})}>Apply multi-radius bend</button>
 {!shape&&<small>Invalid or intersecting curve. Increase the bend radius or adjust segment lengths.</small>}
 {existing&&<><button type="button" onClick={()=>onChange(undefined)}>Straighten panel</button><label>Radius offset (mm)<input type="number" step=".05" value={offset} onChange={e=>setOffset(e.target.value)}/></label><button type="button" disabled={!Number.isFinite(Number(offset))} onClick={()=>onOffset(Number(offset))}>Create offset-radius copy</button></>}
 <small>Design geometry only; multi-radius machining is not validated.</small>
 </>}
 </details>;
}

'use client';
import {useState} from 'react';
import {furnitureProfile,parseFurnitureProfile,rectangleProfile,validFurnitureProfile,type ProfileMode,type ProfilePoint} from '../../../lib/furnitureProfiles';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export default function FurnitureProfileEditor({unit,onChange,focus}:{focus?:string;unit:ReferenceDesign;onChange:(points:ProfilePoint[]|undefined)=>void}){
 const w=Number(unit.width),h=Number(unit.type==='worktop'?unit.depth:unit.height),initial=unit.type==='worktop'?unit.floorOutline:unit.profileOutline;
 const [mode,setMode]=useState<ProfileMode>(focus==='custom-profile'?'custom':focus==='taper'?'taper':focus==='notch'?'notch':'chamfer');
 const [x,setX]=useState(String(Math.round(w/4))),[y,setY]=useState(String(Math.round(h/4)));
 const [side,setSide]=useState<'left'|'right'>('right');
 const [raw,setRaw]=useState((initial??rectangleProfile(w,h)).map(p=>p.join(', ')).join('\n'));
 const selected=mode==='custom'?parseFurnitureProfile(raw):furnitureProfile(mode,w,h,Number(x),Number(y),side);
 const valid=selected&&validFurnitureProfile(selected,w,h);
 const blocked=Boolean(unit.locked||unit.constructionKind||unit.panelShape||unit.panelHoles?.length||Object.keys(unit.panelMachining??{}).length);
 return <details className="dj-quick-fields" open={['custom-profile','chamfer','taper','notch'].includes(focus??'')||undefined}><summary>Advanced outline shaping</summary>
  {blocked?<p>Unlock this component and use a plain panel without existing radius, holes or machining. Generated construction pieces must be edited in their designer.</p>:<>
  <label>Shape<select value={mode} onChange={e=>setMode(e.target.value as ProfileMode)}><option value="chamfer">Chamfer corner</option><option value="taper">Taper / angled cut</option><option value="notch">Corner cutout</option><option value="curve">Elliptical corner</option><option value="custom">Custom outline / vertices</option></select></label>
  {mode==='custom'?<label>Vertices (X, Y mm), one per line<textarea rows={7} value={raw} onChange={e=>setRaw(e.target.value)}/></label>:<>
   <label>Horizontal cut (mm)<input type="number" step=".05" min=".05" max={w} value={x} onChange={e=>setX(e.target.value)}/></label>
   {mode!=='taper'&&<label>Vertical cut (mm)<input type="number" step=".05" min=".05" max={h} value={y} onChange={e=>setY(e.target.value)}/></label>}
   <label>Corner<select value={side} onChange={e=>setSide(e.target.value as 'left'|'right')}><option value="right">Top right</option><option value="left">Top left</option></select></label>
  </>}
  <svg viewBox={`-5 -5 ${Math.max(w,1)+10} ${Math.max(h,1)+10}`} style={{width:'100%',height:130,background:'#13181d'}} aria-label="Outline preview">
   <rect width={w} height={h} fill="none" stroke="#71808b" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/>
   {valid&&<polygon points={selected!.map(([a,b])=>a+','+(h-b)).join(' ')} fill="#c6cdd1" stroke="#6daadc" vectorEffect="non-scaling-stroke"/>}
  </svg>
  {!valid&&<small>Enter a closed, non-crossing outline within the component dimensions.</small>}
  <button type="button" disabled={!valid} onClick={()=>onChange(selected!)}>Apply outline</button>
  {initial&&<><button type="button" onClick={()=>onChange(initial.map(([a,b])=>[w-a,b]).reverse() as ProfilePoint[])}>Mirror outline</button><button type="button" onClick={()=>onChange(undefined)}>Restore rectangle</button></>}
  <small>Furniture geometry only. Review machining and production separately for custom profiles.</small>
  </>}
 </details>;
}

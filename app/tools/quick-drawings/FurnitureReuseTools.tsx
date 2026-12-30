'use client';
import {useEffect,useState} from 'react';
import {portableFurnitureComponent,type RepeatAxis} from '../../../lib/furnitureReuse';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
type Preset={id:string;name:string;unit:ReferenceDesign};
export default function FurnitureReuseTools({unit,storageKey,onRepeat,onInsert}:{unit?:ReferenceDesign;storageKey:string;onRepeat:(count:number,step:number,axis:RepeatAxis)=>void;onInsert:(unit:ReferenceDesign)=>void}){
 const [axis,setAxis]=useState<RepeatAxis>('x'),[count,setCount]=useState('3'),[step,setStep]=useState('100');
 const [presets,setPresets]=useState<Preset[]>([]),[name,setName]=useState(''),[status,setStatus]=useState('');
 useEffect(()=>{try{const rows=JSON.parse(localStorage.getItem(storageKey)||'[]');setPresets(Array.isArray(rows)?rows.filter(p=>typeof p?.id==='string'&&typeof p?.name==='string'&&p?.unit):[]);}catch{setPresets([]);}},[storageKey]);
 const component=unit&&portableFurnitureComponent(unit);
 function persist(next:Preset[]){try{localStorage.setItem(storageKey,JSON.stringify(next));setPresets(next);setStatus('Component library saved on this device.');}catch{setStatus('Could not save your library on this device.');}}
 return <>
  {component&&<details className="dj-quick-fields"><summary>Repeat component</summary>
   <label>Direction<select value={axis} onChange={e=>setAxis(e.target.value as RepeatAxis)}><option value="x">Across X</option><option value="y">Vertical Y</option><option value="z">Depth Z</option></select></label>
   <label>Additional copies<input type="number" min="1" max="30" value={count} onChange={e=>setCount(e.target.value)}/></label>
   <label>Centre-to-centre spacing (mm)<input type="number" step=".05" value={step} onChange={e=>setStep(e.target.value)}/></label>
   <button type="button" disabled={!Number.isInteger(Number(count))||Number(count)<1||Number(count)>30||!Number.isFinite(Number(step))||Math.abs(Number(step))<.05} onClick={()=>onRepeat(Number(count),Number(step),axis)}>Create pattern</button>
  </details>}
  <details className="dj-quick-fields"><summary>Custom component library</summary>
   <small>Saved on this device, separately for your account.</small>
   {component&&<><label>Component name<input maxLength={70} value={name} onChange={e=>setName(e.target.value)} placeholder={unit?.componentName||'My component'}/></label>
   <button type="button" disabled={presets.length>=100||!name.trim()} onClick={()=>{persist([...presets,{id:crypto.randomUUID(),name:name.trim(),unit:{...component,componentName:name.trim()}}]);setName('');}}>Save selected component</button></>}
   {presets.map(p=><div key={p.id} style={{display:'flex',gap:4}}><button type="button" style={{flex:1}} onClick={()=>onInsert(p.unit)}>Insert {p.name}</button><button type="button" aria-label={'Remove '+p.name} onClick={()=>{if(window.confirm('Remove '+p.name+' from the component library?'))persist(presets.filter(v=>v.id!==p.id));}}>×</button></div>)}
   {!presets.length&&<small>No components saved.</small>}{status&&<small role="status">{status}</small>}
  </details>
 </>;
}

'use client';
import {useState} from 'react';
import {portableFurnitureComponent,type RepeatAxis} from '../../../lib/furnitureReuse';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export type FurniturePreset={id:string;name:string;unit:ReferenceDesign};
export default function FurnitureReuseTools({unit,presets,onSave,onRemove,onRepeat,onInsert,focus}:{focus?:string;unit?:ReferenceDesign;presets:FurniturePreset[];onSave:(name:string,unit:ReferenceDesign)=>Promise<void>;onRemove:(id:string)=>Promise<void>;onRepeat:(count:number,step:number,axis:RepeatAxis)=>void;onInsert:(unit:ReferenceDesign)=>void}){
 const [axis,setAxis]=useState<RepeatAxis>('x'),[count,setCount]=useState('3'),[step,setStep]=useState('100');
 const [name,setName]=useState(''),[status,setStatus]=useState(''),[saving,setSaving]=useState(false);
 const component=unit&&portableFurnitureComponent(unit);
 async function persist(action:()=>Promise<void>){setSaving(true);try{await action();setStatus('Component library saved to your account.');}catch(e){setStatus(e instanceof Error?e.message:'Could not save your library.');}finally{setSaving(false);}}
 return <>
  {component&&<details className="dj-quick-fields" open={focus==='repeat'||undefined}><summary>Repeat component</summary>
   <label>Direction<select value={axis} onChange={e=>setAxis(e.target.value as RepeatAxis)}><option value="x">Across X</option><option value="y">Vertical Y</option><option value="z">Depth Z</option></select></label>
   <label>Additional copies<input type="number" min="1" max="30" value={count} onChange={e=>setCount(e.target.value)}/></label>
   <label>Centre-to-centre spacing (mm)<input type="number" step=".05" value={step} onChange={e=>setStep(e.target.value)}/></label>
   <button type="button" disabled={!Number.isInteger(Number(count))||Number(count)<1||Number(count)>30||!Number.isFinite(Number(step))||Math.abs(Number(step))<.05} onClick={()=>onRepeat(Number(count),Number(step),axis)}>Create pattern</button>
  </details>}
  <details className="dj-quick-fields" open={focus==='components'||undefined}><summary>Custom component library</summary>
   <small>Saved to your signed-in account.</small>
   {component&&<><label>Component name<input maxLength={70} value={name} onChange={e=>setName(e.target.value)} placeholder={unit?.componentName||'My component'}/></label>
   <button type="button" disabled={saving||presets.length>=100||!name.trim()} onClick={()=>void persist(async()=>{await onSave(name.trim(),component);setName('');})}>Save selected component</button></>}
   {presets.map(p=><div key={p.id} style={{display:'flex',gap:4}}><button type="button" style={{flex:1}} onClick={()=>onInsert(p.unit)}>Insert {p.name}</button><button type="button" aria-label={'Remove '+p.name} onClick={()=>{if(window.confirm('Remove '+p.name+' from the component library?'))void persist(()=>onRemove(p.id));}}>×</button></div>)}
   {!presets.length&&<small>No components saved.</small>}{status&&<small role="status">{status}</small>}
  </details>
 </>;
}

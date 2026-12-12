'use client';
import {useState} from 'react';
import {importHardwareCad,disposeHardwareCad} from './hardwareCad';
import {doorMotion,drawerMotion,hingeTypes,runnerTypes,drawerSystems,hardwareDocumentation,movingParts,updateMotion,type DrawerSystem,type HingeType,type RunnerType} from '../../../lib/quickDrawMotion';
import type {ReferenceDesign,UnitDimensions} from '../../../lib/quickDrawings';

export default function MovingFittings({unit,size,kind,onChange,onPreview}:{unit:ReferenceDesign;size:UnitDimensions;kind:'door'|'drawer';onChange:(change:(unit:ReferenceDesign)=>ReferenceDesign)=>void;onPreview:()=>void}){
 const [cadError,setCadError]=useState('');
 const documentation=(id:string)=>{
  const docs=hardwareDocumentation(id);
  return docs&&<a href={docs.url} target="_blank" rel="noreferrer">{docs.name}</a>;
 };
 const parts=movingParts(unit,size),items=parts.filter(p=>p.kind===kind);
 if(!items.length)return null;
 function changePart(id:string,value:number){
  onChange(current=>{const p=parts.find(item=>item.id===id);return p?updateMotion(current,parts,p,value):current;});
  onPreview();
 }
 return <div className="dj-quick-fields">
  <strong>{kind==='door'?'Door operation and hinges':'Drawer operation and runners'}</strong>
  <div className="dj-reference-actions">
   <button type="button" onClick={()=>{onChange(current=>items.reduce((next,p)=>updateMotion(next,parts,p,p.kind==='door'?doorMotion(next,p).maxAngle:100),current));onPreview();}}>Open all {kind==='door'?'doors':'drawers'}</button>
   <button type="button" onClick={()=>{onChange(current=>items.reduce((next,p)=>updateMotion(next,parts,p,0),current));onPreview();}}>Close all {kind==='door'?'doors':'drawers'}</button>
  </div>
  {items.map((p,index)=>{
   if(p.kind==='door'){
    const m=doorMotion(unit,p);
    const patch=(fields:NonNullable<NonNullable<ReferenceDesign['motion']>['doors']>[string])=>onChange(current=>({...current,motion:{...current.motion,doors:{...current.motion?.doors,[p.id]:{...current.motion?.doors?.[p.id],...fields}}}}));
    return <details key={p.id} open={index===0||undefined}><summary>{p.label} · {Math.round(m.angle)}°</summary>
     <div className="dj-quick-fields">
      <label>Hinge type<select value={m.hinge} onChange={event=>{const hinge=event.target.value as HingeType;const max=hingeTypes.find(h=>h.id===hinge)?.angle??110;patch({hinge,angle:Math.min(m.angle,max)});onPreview();}}>{hingeTypes.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
      {documentation(m.hinge)}
      {m.hinge!=='none'&&<div className="dj-reference-dimensions">
       <label>Hinges per door<select value={m.count} onChange={event=>{patch({count:Number(event.target.value)});onPreview();}}>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
       <label>End inset (mm)<input type="number" inputMode="decimal" min="0" max={p.height/2} step="1" key={p.id+':'+m.inset} defaultValue={m.inset} onBlur={event=>{const n=Number(event.currentTarget.value);if(!event.currentTarget.value.trim()||!Number.isFinite(n)||n<0||n>p.height/2){event.currentTarget.value=String(m.inset);return;}patch({inset:n});onPreview();}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/></label>
      </div>}
      <label>Opening angle ({Math.round(m.angle)}°)<input type="range" min="0" max={m.maxAngle} step="1" value={m.angle} onChange={event=>changePart(p.id,Number(event.target.value))}/></label>
      <button type="button" onClick={()=>changePart(p.id,m.angle>0?0:m.maxAngle)}>{m.angle>0?'Close door':'Open door'}</button>
     </div>
    </details>;
   }
   const m=drawerMotion(unit,p);
   return <details key={p.id} open={index===0||undefined}><summary>{p.label} · {Math.round(m.travel)} mm extended</summary><div className="dj-quick-fields">
    <label>Drawer box system<select value={m.system??''} onChange={event=>{
     const system=event.currentTarget.value as DrawerSystem|'';
     onChange(current=>({...current,motion:{...current.motion,drawers:{...current.motion?.drawers,[p.id]:{...current.motion?.drawers?.[p.id],system:system||undefined}}}}));
     onPreview();
    }}>
     <option value="">Custom drawer box</option>
     {drawerSystems.map(system=><option key={system.id} value={system.id}>{system.label}</option>)}
    </select></label>
    {!m.system&&<label>Runner type<select value={m.runner} onChange={event=>{const runner=event.target.value as RunnerType;onChange(current=>({...current,motion:{...current.motion,drawers:{...current.motion?.drawers,[p.id]:{...current.motion?.drawers?.[p.id],runner}}}}));onPreview();}}>{runnerTypes.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label>}
    {documentation(m.system??m.runner)}
    <label>Import actual hardware assembly (GLB)<input type="file" accept=".glb" onChange={async event=>{
     const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(!file)return;
     setCadError('');
     try{
      if(file.size>500000)throw new Error('Use an optimised GLB under 500 KB for drawing storage.');
      const buffer=await file.arrayBuffer();
      const model=await importHardwareCad(buffer,{width:Math.min(p.width,size.width-2*size.thickness),height:p.height,depth:p.boxDepth??0});
      const {x,y,z}=model.size;disposeHardwareCad(model.object);
      const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Cannot read model'));reader.readAsDataURL(file);});
      onChange(current=>({...current,motion:{...current.motion,drawers:{...current.motion?.drawers,[p.id]:{...current.motion?.drawers?.[p.id],cad:{name:file.name.replace(/\.glb$/i,''),data,width:x,height:y,depth:z}}}}}));
      onPreview();
     }catch(error){setCadError(error instanceof Error?error.message:'Cannot import model');}
    }}/></label>
    {cadError&&<small role="alert">{cadError}</small>}
    {m.cad&&<div><strong>{m.cad.name}</strong><small> {Math.round(m.cad.width)} × {Math.round(m.cad.height)} × {Math.round(m.cad.depth)} mm</small><button type="button" onClick={()=>{onChange(current=>({...current,motion:{...current.motion,drawers:{...current.motion?.drawers,[p.id]:{...current.motion?.drawers?.[p.id],cad:undefined}}}}));onPreview();}}>Remove imported assembly</button></div>}
    <small>Import an authorised, closed-position GLB with Y up and front facing negative Z. Models with an authored Open, Opening or Extension animation use that animation; other assemblies move as one part.</small>
    <label>Extension ({Math.round(m.extension)}%)<input type="range" min="0" max="100" step="5" value={m.extension} onChange={event=>changePart(p.id,Number(event.target.value))}/></label>
    <button type="button" onClick={()=>changePart(p.id,m.extension>0?0:100)}>{m.extension>0?'Close drawer':'Open drawer'}</button>
   </div></details>;
  })}
  <small>{kind==='drawer'?'Drawer travel is schematic. Confirm fitting clearances and drilling for the exact system. Internal drawers open the cabinet doors before extending.':'Opening angles and hinge placement are schematic. Confirm the selected hinge manufacturer’s drilling pattern.'}</small>
 </div>;
}

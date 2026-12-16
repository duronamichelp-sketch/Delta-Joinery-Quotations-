import {useState,type FormEvent} from 'react';
import {edgeBandLabel,edgeBandPresets,type EdgeBandSize} from '../../lib/cuttingList';

export default function EdgeBandSizePicker({label,size,emptyLabel,onChange}:{label:string;size?:EdgeBandSize;emptyLabel:string;onChange:(size?:EdgeBandSize)=>void}){
 const preset=edgeBandPresets.find(item=>item.thickness===size?.thickness&&item.width===size?.width);
 const [custom,setCustom]=useState(false);
 const [thickness,setThickness]=useState('');
 const [width,setWidth]=useState('');
 const selected=custom?'custom':preset?edgeBandLabel(preset):size?'current':'';

 function apply(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const next={thickness:Number(thickness),width:Number(width),name:size?.name};
  if(![next.thickness,next.width].every(value=>Number.isFinite(value)&&value>0))return;
  onChange(next);
  setCustom(false);
 }

 return <div>
  <label>{label}<select value={selected} onChange={event=>{
   const value=event.currentTarget.value;
   if(value==='custom'){
    setThickness(size?String(size.thickness):'');
    setWidth(size?String(size.width):'');
    setCustom(true);
    return;
   }
   setCustom(false);
   if(value!=='current'){const next=edgeBandPresets.find(item=>edgeBandLabel(item)===value);onChange(next?{...next,name:size?.name}:undefined);}
  }}>
   <option value="">{emptyLabel}</option>
   {edgeBandPresets.map(item=><option key={edgeBandLabel(item)} value={edgeBandLabel(item)}>{edgeBandLabel(item)}</option>)}
   {size&&!preset&&<option value="current">{edgeBandLabel(size)}</option>}
   <option value="custom">Custom size</option>
  </select></label>
  {size&&!custom&&<label>Edging name<input type="text" value={size.name??''} placeholder="e.g. Oak, white ABS" onChange={event=>onChange({...size,name:event.currentTarget.value})}/></label>}
  {custom&&<form onSubmit={apply}>
   <label>Thickness (mm)<input type="number" inputMode="decimal" step="any" min=".01" required value={thickness} onChange={event=>setThickness(event.currentTarget.value)}/></label>
   <label>Width (mm)<input type="number" inputMode="decimal" step="any" min=".01" required value={width} onChange={event=>setWidth(event.currentTarget.value)}/></label>
   <button type="submit">Apply size</button>
   <button type="button" onClick={()=>setCustom(false)}>Cancel</button>
  </form>}
 </div>;
}

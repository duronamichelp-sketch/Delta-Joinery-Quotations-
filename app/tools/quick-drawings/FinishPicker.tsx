import {useState} from 'react';
import {drawingFinish,finishGroups,finishSearchKey,type DrawingFinishes} from '../../../lib/quickDrawFinishes';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

type Target=keyof DrawingFinishes;

export default function FinishPicker({unit,onChange}:{unit:ReferenceDesign;onChange:(target:Target,id:string)=>void}){
 const [target,setTarget]=useState<Target>('body');
 const [search,setSearch]=useState('');
 const solid=unit.type==='panel'||unit.type==='worktop';
 const activeTarget=solid?'body':target;
 const selected=drawingFinish(unit.finishes?.[activeTarget]);
 const terms=finishSearchKey(search.trim()).split(/\s+/).filter(Boolean);
 const groups=finishGroups.map(group=>({...group,finishes:group.finishes.filter(finish=>{
  const label=finishSearchKey([group.label,finish.name,finish.code,finish.texture].join(' '));
  return terms.every(term=>label.includes(term)||term==='lisa'&&finish.id==='lissa-oak');
 })})).filter(group=>group.finishes.length);

 return <>
  {!solid&&<label>Apply to<select value={activeTarget} onChange={event=>setTarget(event.currentTarget.value as Target)}>
   <option value="body">Cabinet body and shelves</option>
   <option value="front">Doors and drawer fronts</option>
   <option value="handle">Handles</option>
  </select></label>}
  <label>Search finishes<input type="search" value={search} onChange={event=>setSearch(event.currentTarget.value)} placeholder="Name, FINSA code or material"/></label>
  <div className="dj-finish-current">
   <span>{selected?.name??(activeTarget==='front'?'Matches cabinet body':'Default finish')}</span>
   {selected&&<button type="button" onClick={()=>onChange(activeTarget,'')}>Reset finish</button>}
  </div>
  {groups.length?groups.map(group=><div key={group.label} className="dj-finish-group">
   <h3>{group.label}</h3>
   <div className="dj-finish-grid">{group.finishes.map(finish=><button type="button" key={finish.id} aria-pressed={selected?.id===finish.id} onClick={()=>onChange(activeTarget,finish.id)}>
    <span className="dj-finish-chip" aria-hidden="true" data-pattern={finish.pattern} style={{backgroundColor:finish.color}}/>
    <span>{finish.name}{(finish.code||finish.texture)&&<small>{[finish.code,finish.texture].filter(Boolean).join(' · ')}</small>}</span>
   </button>)}</div>
  </div>):<p role="status">No matching finishes.</p>}
 </>;
}

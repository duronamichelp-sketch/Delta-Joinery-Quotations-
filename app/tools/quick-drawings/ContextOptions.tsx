'use client';
import {useState} from 'react';
import {contextTools,defaultContextTools,contextPresets,normalizeContextTools} from '../../../lib/quickDrawTools';
import {useStaffTranslation} from '../../staffLanguage';

export default function ContextOptions({items,onSave,onCancel}:{items:string[];onSave:(ids:string[])=>void;onCancel:()=>void}){
 const tr=useStaffTranslation();
 const [chosen,setChosen]=useState(()=>normalizeContextTools(items));
 const [search,setSearch]=useState('');
 const definitions=new Map(contextTools.map(t=>[t.id,t]));
 const available=contextTools.filter(t=>!chosen.includes(t.id)&&[t.label,t.group].some(s=>s.toLowerCase().includes(search.trim().toLowerCase())));
 const groups=Array.from(new Set(available.map(t=>t.group)));
 function move(i:number,by:number){setChosen(old=>{const to=i+by;if(to<0||to>=old.length)return old;const next=[...old];[next[i],next[to]]=[next[to],next[i]];return next;});}
 return <div className="dj-context-editor">
  <div className="dj-context-intro"><div><h3>{tr('Your right-click workspace')}</h3><p>Choose the commands you use most. The menu automatically hides commands that do not apply to the selected piece.</p></div><div className="dj-context-presets">{contextPresets.map(p=><button type="button" key={p.name} onClick={()=>setChosen(normalizeContextTools([...p.ids]))}>{p.name} preset</button>)}<button type="button" onClick={()=>setChosen([...defaultContextTools])}>Restore defaults</button></div></div>
  <div className="dj-context-columns">
   <section><header><strong>Current menu ({chosen.length})</strong><small>Move your most-used tools to the top.</small></header>
    <div className="dj-context-scroll">{chosen.map((id,i)=>{const t=definitions.get(id);if(!t)return null;return <div className="dj-context-row" key={id}><span className="dj-context-index">{String(i+1).padStart(2,'0')}</span><div><b>{tr(t.label)}</b><small>{tr(t.group)}</small></div><button type="button" title="Move up" aria-label={'Move '+t.label+' up'} disabled={i===0} onClick={()=>move(i,-1)}>↑</button><button type="button" title="Move down" aria-label={'Move '+t.label+' down'} disabled={i===chosen.length-1} onClick={()=>move(i,1)}>↓</button><button type="button" aria-label={'Remove '+t.label} onClick={()=>setChosen(old=>old.filter(x=>x!==id))}>Remove</button></div>;})}
    {!chosen.length&&<p>No shortcuts selected. Edit options will always remain available.</p>}</div>
   </section>
   <section><header><strong>Available tools ({available.length})</strong><input type="search" aria-label="Search tools" placeholder="Search all tools..." value={search} onChange={e=>setSearch(e.target.value)}/></header>
    <div className="dj-context-scroll">{groups.map(group=><div key={group}><h4>{tr(group)}</h4>{available.filter(t=>t.group===group).map(t=><div className="dj-context-row" key={t.id}><div><b>{tr(t.label)}</b></div><button type="button" aria-label={'Add '+t.label} onClick={()=>setChosen(old=>old.includes(t.id)?old:[...old,t.id])}>+ Add</button></div>)}</div>)}{!available.length&&<p>No matching tools.</p>}</div>
   </section>
  </div>
  <footer><small>Preferences are saved for your account on this browser. The drawing and CNC data are unchanged.</small><button type="button" onClick={onCancel}>Cancel</button><button type="button" className="dj-context-save" onClick={()=>onSave(normalizeContextTools(chosen))}>Save menu</button></footer>
 </div>;
}

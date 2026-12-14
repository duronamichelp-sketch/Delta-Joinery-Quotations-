'use client';
import {useEffect,useState} from 'react';
import {useDeltaAccount} from '../../CloudSync';
import {read} from '../../../lib/data';
import type {MachiningKind} from '../../../lib/quickDrawMachining';
const key='dj_machining_presets' as const;
type Shape={kind:MachiningKind;purpose:string;diameter:string;width:string;height:string;through:boolean;depth:string;edged:boolean};
type Preset=Shape&{id:string;name:string;category:string};
const categories=['Sockets','Vents','Hinges','Shelf supports','Screws','Grooves','Other'];
function library():Preset[]{const v=read<unknown>(key,[]);return Array.isArray(v)?v.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&typeof p.category==='string'&&['circle','rectangle','groove','mark'].includes(p.kind)):[];}
export default function MachiningPresets({values,onApply}:{values:Shape;onApply:(shape:Shape)=>void}){
 const account=useDeltaAccount();
 const [items,setItems]=useState<Preset[]>([]);
 const [category,setCategory]=useState('Sockets'),[selected,setSelected]=useState(''),[name,setName]=useState(''),[custom,setCustom]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{const refresh=()=>setItems(library());refresh();const handler=(event:Event)=>{if((event as CustomEvent).detail===key)refresh();};window.addEventListener('dj-cloud-received',handler);return()=>window.removeEventListener('dj-cloud-received',handler);},[account?.email]);
 const groups=Array.from(new Set([...categories,...items.map(p=>p.category)]));
 async function persist(next:Preset[]){if(!account){setMessage('Sign in to save presets.');return false;}setBusy(true);try{await account.saveTool(key,next);setItems(library());setMessage('Saved to your account.');return true;}catch(e){setMessage(e instanceof Error?e.message:'Cloud save failed.');return false;}finally{setBusy(false);}}
 async function save(){
  const n=name.trim(),c=category==='__new'?custom.trim():category;
  if(!n||!c){setMessage('Enter a preset name and category.');return;}
  const positive=(s:string)=>Number.isFinite(Number(s))&&Number(s)>0;
  if((values.kind==='circle'&&!positive(values.diameter))||(['rectangle','groove'].includes(values.kind)&&(!positive(values.width)||!positive(values.height)))||(values.kind!=='mark'&&!values.through&&!positive(values.depth))){setMessage('Enter valid dimensions and depth first.');return;}
  const current=library(),existing=current.find(p=>p.category.toLowerCase()===c.toLowerCase()&&p.name.toLowerCase()===n.toLowerCase());
  if(existing&&!window.confirm('Replace this saved preset?'))return;
  const {kind,purpose,diameter,width,height,through,depth,edged}=values;
  const entry:Preset={id:existing?.id??crypto.randomUUID(),name:n,category:c,kind,purpose:purpose.trim()||n,diameter,width,height,through,depth,edged};
  if(await persist([...current.filter(p=>p.id!==entry.id),entry])){setCategory(c);setSelected(entry.id);}
 }
 function choose(id:string){setSelected(id);const p=items.find(p=>p.id===id);if(!p)return;const {kind,purpose,diameter,width,height,through,depth,edged}=p;onApply({kind,purpose,diameter,width,height,through,depth,edged:Boolean(edged)});setName(p.name);setMessage('Preset loaded. Enter centre X and Y, or click the panel.');}
 return <div className="dj-machining-presets dj-quick-fields">
  <strong>Saved machining presets</strong>
  <div className="dj-reference-dimensions"><label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setSelected('');}}>{groups.map(c=><option key={c}>{c}</option>)}<option value="__new">New category…</option></select></label>
  <label>Saved size<select value={selected} onChange={e=>choose(e.target.value)}><option value="">Choose preset</option>{items.filter(p=>p.category===category).map(p=><option key={p.id} value={p.id}>{p.name} · {p.kind==='circle'?'Ø '+p.diameter:p.kind==='mark'?'Mark':p.width+' × '+p.height} {p.kind==='mark'?'':'mm'}</option>)}</select></label></div>
  {category==='__new'&&<label>New category<input value={custom} onChange={e=>setCustom(e.target.value)} maxLength={60}/></label>}
  <label>Preset name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Double socket box" maxLength={60}/></label>
  <div className="dj-reference-actions"><button type="button" disabled={busy||!account} onClick={save}>Save current dimensions</button>{selected&&<button type="button" disabled={busy} onClick={async()=>{if(window.confirm('Delete this saved preset?')&&await persist(library().filter(p=>p.id!==selected)))setSelected('');}}>Delete preset</button>}</div>
  {message&&<small role="status">{message}</small>}
  <small>Presets save shape, dimensions and depth, not coordinates or machining face. Choose the face and centre for each placement.</small>
 </div>;
}
